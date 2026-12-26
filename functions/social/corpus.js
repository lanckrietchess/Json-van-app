/* social / corpus.js (build 9.89.0, LC122b): the Full DM Corpus Analysis and the Champion vs Challenger generator.
   Pure functions (no network, no database): smm.js loads the rows, calls these, stores the snapshot and the proposal.
   corpus(data)             every stored DM of a workspace -> aggregated metrics (all counts, no raw conversations):
                              openers / questions / CTAs / step transitions ranked by reply, progress and wins (Wilson lower bound,
                              so 2 lucky leads never top the list), dead ends (our last message before a thread went cold) per step,
                              phrases that stall versus phrases that get answers (2- and 3-word phrases, lift), the funnel per step,
                              objections with the step they show up at and how often they were recovered, the effect of our response
                              time, message length, a question, personalisation; totals.
   insights(m, stages)      plain-English findings from those numbers, worst first, each with its evidence.
   pickTarget(m, ...)       the weakest / highest-leverage step without a running or proposed challenger.
   ruleChallenger(...)      a challenger without AI: the workspace's own best opener when it clearly beats the champion, otherwise a
                              rewrite of the champion by sales / copywriting rules (one clear question, short, personal, pre-empt
                              the objection of that step), with the hypothesis that says why.
   aiPrompt / parseAi       ONE compact AI call per run: only the aggregates of the target step and a few scrubbed examples, never
                              the conversations; the answer must be JSON and keep the placeholders, else the rules are used. */
const H = 3600e3, D = 24 * H, REPLY_WINDOW = 72 * H;
export const PLACEHOLDERS = ["{first_name}", "{handle}", "{topic}", "{keyword}", "{roadmap_link}", "{offer_link}"];
const STOP = new Set("a an the and or but so to of in on at for with from by is are was were be been am i you he she it we they me my your our their this that these those do does did have has had will would can could just not no yes ok okay hey hi hello there here what how when where which who why if then than as up out about into over also too very really more most some any all".split(" "));
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ms = (t) => (t instanceof Date ? t.getTime() : t ? Date.parse(t) : NaN);
const r1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 1000) / 10);   // share -> percent with one decimal
const med = (a) => { a = a.filter((x) => isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const i = a.length >> 1; return a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2; };
export function wilson(k, n, z) { if (!n) return 0; z = z || 1.64; const p = k / n, d = 1 + z * z / n; return (p + z * z / (2 * n) - z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d; }
export function scrub(s) {
  return String(s || "").replace(/https?:\/\/\S+/g, "[link]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/@[\w.]{2,30}/g, "@[user]").replace(/\+?\d[\d \-]{7,}\d/g, "[phone]");
}
/* the lead's own name becomes {first_name}, the workspace's links their placeholders: so one script sent to 40 people is one group */
export function templ(text, name, settings) {
  let t = String(text || "");
  const st = settings || {};
  if (st.roadmap_link) t = t.split(st.roadmap_link).join("{roadmap_link}");
  if (st.offer_link) t = t.split(st.offer_link).join("{offer_link}");
  for (const w of String(name || "").split(/\s+/).filter((x) => x.length >= 2 && /^[\p{L}'-]+$/u.test(x))) t = t.replace(new RegExp("(^|[^\\p{L}])" + esc(w) + "(?![\\p{L}])", "giu"), "$1{first_name}");
  return t;
}
export function sig(text) {
  return String(text || "").toLowerCase().replace(/https?:\/\/\S+/g, "{link}").replace(/@[\w.]{2,30}/g, "{handle}").replace(/\d+/g, "{n}")
    .replace(/[^\p{L}\p{N}{}?_\s]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 90);
}
const lastQuestion = (t) => { const parts = String(t || "").split(/(?<=[.!?])\s+/).filter((x) => x.includes("?")); return parts.length ? parts[parts.length - 1].trim() : ""; };
const CTA = /(https?:\/\/|\{roadmap_link\}|\{offer_link\}|\/buy\/|\bbook\b|\bsign ?up\b|\bjoin\b|\bclick\b|\btap\b|\bcheck (it|this) out\b|\bthe link\b|\bstart (here|now|today)\b|\btry it\b)/i;
const words = (s) => sig(s).replace(/\{[a-z_]+\}|\?/g, " ").split(" ").filter(Boolean);
function grams(s) {
  const w = words(s), out = new Set();
  for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n); if (g.some((x) => !STOP.has(x) && x.length > 2)) out.add(g.join(" ")); }
  return out;
}
function bucket(x, edges, labels) { for (let i = 0; i < edges.length; i++) if (x < edges[i]) return labels[i]; return labels[labels.length - 1]; }
const RT_EDGES = [0.25, 1, 6, 24], RT_LABELS = ["under 15 min", "15-60 min", "1-6 h", "6-24 h", "over 24 h"];
const LEN_EDGES = [61, 161, 301], LEN_LABELS = ["up to 60 characters", "61-160", "161-300", "over 300"];

function addGroup(map, key, ex, row) {
  let g = map.get(key);
  if (!g) { g = { sig: key, example: ex, n: 0, replied: 0, progressed: 0, won: 0, leads: new Set(), stage: row.stage }; map.set(key, g); }
  g.n++; if (row.replied) g.replied++; if (row.progressed) g.progressed++; if (row.won) g.won++; g.leads.add(row.lead);
  return g;
}
function rank(map, min, metric) {
  const k = metric || "replied";
  return [...map.values()].filter((g) => g.n >= min).map((g) => ({ text: g.example, sig: g.sig, n: g.n, leads: g.leads.size, stage: g.stage,
    reply: r1(g.replied / g.n), progress: r1(g.progressed / g.n), won: r1(g.won / g.n), score: Math.round(1000 * wilson(g[k], g.n)) / 10 }))
    .sort((a, b) => b.score - a.score || b.n - a.n);
}

export function corpus(data) {
  const now = ms(data.now) || Date.now(), st = data.settings || {};
  const leads = new Map((data.leads || []).map((l) => [l.id, l]));
  const byLead = new Map();
  for (const m of data.messages || []) { if (!leads.has(m.lead_id)) continue; (byLead.get(m.lead_id) || byLead.set(m.lead_id, []).get(m.lead_id)).push(m); }
  const hist = new Map();
  for (const h of data.hist || []) (hist.get(h.lead_id) || hist.set(h.lead_id, []).get(h.lead_id)).push(h);
  const obj = st.objections || { price: ["expensive", "price", "cost", "how much", "money"], time: ["no time", "busy", "later", "not now"], doubt: ["does it work", "scam", "not sure", "think about it"], coach: ["already have a coach", "my coach"], level: ["too low", "beginner", "too good"] };
  const openers = new Map(), questions = new Map(), ctas = new Map(), trans = new Map(), dead = new Map();
  const gramsRep = new Map(), gramsNo = new Map(); let nRep = 0, nNo = 0;
  const rt = new Map(RT_LABELS.map((l) => [l, { label: l, n: 0, answered: 0, progressed: 0 }]));
  const len = new Map(LEN_LABELS.map((l) => [l, { label: l, n: 0, replied: 0 }]));
  const qa = { question: { n: 0, replied: 0 }, statement: { n: 0, replied: 0 } }, pers = { personal: { n: 0, replied: 0 }, generic: { n: 0, replied: 0 } };
  /* 9.91.0: the workspace's own steps: the last one is the closing step (won / stalled), the working steps are 1 .. LAST */
  const FINAL = Math.max(0, ...(data.stages || []).map((x) => +x.n || 0)), LAST = FINAL ? Math.max(1, FINAL - 1) : 5;
  const objs = {}; const stageStats = {};
  for (let s = 1; s <= LAST; s++) stageStats[s] = { stage: s, reached: 0, advanced: 0, cold: 0, won: 0, sent: 0, replied: 0, hours: [], dead: new Map() };
  let threads = 0, nIn = 0, nOut = 0, firstRep = [], openersN = 0, openersRep = 0, won = 0, inboundFirst = 0;
  const advancedAfter = (lid, t, from) => (hist.get(lid) || []).some((h) => !h.outcome && h.to_stage > from && h.to_stage <= LAST && ms(h.at) > t && ms(h.at) <= t + 7 * D);
  for (const [lid, list] of byLead) {
    list.sort((a, b) => ms(a.at) - ms(b.at));
    const L = leads.get(lid); threads++;
    const isWon = L.outcome === "won"; if (isWon) won++;
    if (list[0].dir === "in") inboundFirst++;
    let firstOut = -1;
    for (let i = 0; i < list.length; i++) {
      const m = list[i], t = ms(m.at);
      if (m.dir === "in") {
        nIn++;
        const low = String(m.body || "").toLowerCase();
        for (const k of Object.keys(obj)) if ((obj[k] || []).some((w) => w && low.includes(String(w).toLowerCase()))) {
          const o = objs[k] || (objs[k] = { objection: k, leads: new Set(), stages: {}, recovered: new Set() });
          o.leads.add(lid); o.stages[m.stage || 0] = (o.stages[m.stage || 0] || 0) + 1;
          if (advancedAfter(lid, t, m.stage || 0) || (isWon && ms(L.won_at) > t)) o.recovered.add(lid);
        }
        const nx = list[i + 1];
        if (nx && nx.dir === "out") {
          const hrs = (ms(nx.at) - t) / H, b = rt.get(bucket(hrs, RT_EDGES, RT_LABELS));
          const back = list.slice(i + 2).find((x) => x.dir === "in");
          if (now - ms(nx.at) > REPLY_WINDOW || back) { b.n++; if (back && ms(back.at) - ms(nx.at) <= REPLY_WINDOW) b.answered++; if (advancedAfter(lid, ms(nx.at), nx.stage || 0) || isWon) b.progressed++; }
        }
        continue;
      }
      nOut++;
      const nextIn = list.slice(i + 1).find((x) => x.dir === "in");
      const mature = nextIn || now - t > REPLY_WINDOW;           // too fresh to judge: left out of every rate
      const replied = !!(nextIn && ms(nextIn.at) - t <= REPLY_WINDOW);
      const after = list[i + 1] ? (list[i + 1].stage || 0) : (L.outcome ? Math.min(LAST, L.max_stage || 0) : (L.stage || 0));
      const progressed = advancedAfter(lid, t, after) || (isWon && (!L.won_at || ms(L.won_at) > t));
      const text = templ(m.body, L.display_name, st), key = sig(text);
      const row = { lead: lid, replied, progressed, won: isWon, stage: after };
      if (firstOut < 0) {
        firstOut = i;
        if (mature) { openersN++; if (replied) openersRep++; addGroup(openers, key, text, { lead: lid, replied: !!nextIn, progressed: (L.max_stage || 0) >= 3 || isWon, won: isWon, stage: 1 }); }
        if (L.first_reply_at && L.opener_at) firstRep.push((ms(L.first_reply_at) - ms(L.opener_at)) / H);
      }
      if (!mature) continue;
      const q = lastQuestion(text);
      if (q) addGroup(questions, sig(q), q, row);
      if (CTA.test(text)) addGroup(ctas, key, text, row);
      if (i !== firstOut && after >= 1 && after <= LAST) addGroup(trans, after + "|" + key, text, row);
      const g = grams(text);
      if (replied) { nRep++; for (const x of g) gramsRep.set(x, (gramsRep.get(x) || 0) + 1); } else { nNo++; for (const x of g) gramsNo.set(x, (gramsNo.get(x) || 0) + 1); }
      const lb = len.get(bucket(String(m.body || "").length, LEN_EDGES, LEN_LABELS)); lb.n++; if (replied) lb.replied++;
      const qk = q ? qa.question : qa.statement; qk.n++; if (replied) qk.replied++;
      const pk = /\{first_name\}/.test(text) ? pers.personal : pers.generic; pk.n++; if (replied) pk.replied++;
      const ss = stageStats[Math.max(1, Math.min(LAST, after || 1))]; ss.sent++; if (replied) ss.replied++;
      if (i === list.length - 1 && !isWon && now - t > REPLY_WINDOW) {
        const dk = (after || 1) + "|" + key, dg = dead.get(dk) || { stage: after || 1, sig: key, text, n: 0 }; dg.n++; dead.set(dk, dg);
      }
    }
  }
  // the funnel per step, from the leads and their step history
  for (const L of leads.values()) {
    if (!byLead.has(L.id) && !(L.max_stage > 0)) continue;
    const mx = L.max_stage || 0, H2 = (hist.get(L.id) || []).slice().sort((a, b) => ms(a.at) - ms(b.at));
    for (let s = 1; s <= LAST; s++) {
      if (mx < s) continue;
      const S = stageStats[s]; S.reached++;
      if (mx > s || L.outcome === "won") S.advanced++;
      if (L.outcome === "won" && mx === s) S.won++;
      const enter = H2.find((h) => h.to_stage === s), leave = H2.find((h) => h.from_stage === s && h.to_stage > s);
      if (enter && leave) S.hours.push((ms(leave.at) - ms(enter.at)) / H);
    }
    const list = byLead.get(L.id) || [], last = list.length ? ms(list[list.length - 1].at) : 0;
    const coldStage = L.outcome === "stalled" || L.outcome === "lost" ? Math.min(LAST, Math.max(1, mx)) : !L.outcome && mx >= 1 && mx <= LAST && last && now - last > 7 * D ? mx : 0;
    if (coldStage && mx === coldStage) stageStats[coldStage].cold++;
  }
  for (const d of dead.values()) { const S = stageStats[Math.max(1, Math.min(LAST, d.stage))]; S.dead.set(d.sig, d); }
  const names = {}; for (const s of data.stages || []) names[s.n] = s.name;
  const funnel = Array.from({ length: LAST }, (_, i) => i + 1).map((s) => { const S = stageStats[s];
    return { stage: s, name: names[s] || "Step " + s, reached: S.reached, advanced: S.advanced, cold: S.cold, drop: S.reached ? r1(1 - S.advanced / S.reached) : null,
      reply: S.sent ? r1(S.replied / S.sent) : null, sent: S.sent, median_hours: med(S.hours) == null ? null : Math.round(med(S.hours) * 10) / 10,
      dead_ends: [...S.dead.values()].sort((a, b) => b.n - a.n).slice(0, 3).map((d) => ({ text: d.text, n: d.n })),
      objections: Object.values(objs).map((o) => ({ objection: o.objection, n: o.stages[s] || 0 })).filter((o) => o.n).sort((a, b) => b.n - a.n).slice(0, 3) }; });
  const phr = (a, b, na, nb) => [...new Set([...a.keys()])].map((g) => { const x = a.get(g) || 0, y = b.get(g) || 0; return { phrase: g, in_these: x, in_others: y, lift: Math.round(10 * ((x + 1) / (na + 1)) / ((y + 1) / (nb + 1))) / 10 }; })
    .filter((p) => p.in_these >= 3 && p.lift >= 1.5).sort((p, q) => q.lift * Math.log(1 + q.in_these) - p.lift * Math.log(1 + p.in_these)).slice(0, 8);
  const rate = (o) => ({ n: o.n, reply: o.n ? r1(o.replied / o.n) : null });
  return {
    totals: { threads, messages: nIn + nOut, in: nIn, out: nOut, leads: leads.size, openers: openersN, reply_rate: openersN ? r1(openersRep / openersN) : null,
      won, inbound_first: inboundFirst, median_first_reply_hours: med(firstRep) == null ? null : Math.round(med(firstRep) * 10) / 10,
      first: (data.messages || []).length ? new Date(Math.min(...data.messages.map((m) => ms(m.at)))).toISOString() : null },
    openers: rank(openers, 2).slice(0, 12),
    questions: rank(questions, 3).slice(0, 10),
    ctas: rank(ctas, 2, "progressed").slice(0, 8),
    transitions: rank(trans, 3, "progressed").map((x) => Object.assign(x, { stage: +String(x.sig).split("|")[0], sig: String(x.sig).split("|").slice(1).join("|") })).slice(0, 15),
    dead_ends: [...dead.values()].filter((d) => d.n >= 2).sort((a, b) => b.n - a.n).slice(0, 10).map((d) => ({ stage: d.stage, text: d.text, n: d.n })),
    stall_phrases: phr(gramsNo, gramsRep, nNo, nRep), reply_phrases: phr(gramsRep, gramsNo, nRep, nNo),
    funnel,
    objections: Object.values(objs).map((o) => ({ objection: o.objection, leads: o.leads.size, recovered: r1(o.recovered.size / Math.max(1, o.leads.size)),
      stage: +Object.keys(o.stages).sort((a, b) => o.stages[b] - o.stages[a])[0] || null })).sort((a, b) => b.leads - a.leads),
    response_time: [...rt.values()].map((b) => ({ label: b.label, n: b.n, answered: b.n ? r1(b.answered / b.n) : null, progressed: b.n ? r1(b.progressed / b.n) : null })),
    length: [...len.values()].map((b) => ({ label: b.label, n: b.n, reply: b.n ? r1(b.replied / b.n) : null })),
    question: { with_question: rate(qa.question), without: rate(qa.statement) },
    personal: { with_name: rate(pers.personal), without: rate(pers.generic) },
  };
}

/* findings, worst first; each has the numbers behind it */
export function insights(m) {
  const out = [], push = (kind, severity, stage, text, evidence) => out.push({ kind, severity, stage: stage || null, text, evidence: evidence || null });
  const t = m.totals || {};
  if ((t.threads || 0) < 5) push("data", 1, null, "Only " + (t.threads || 0) + " conversations stored. Sync or import your DMs: the numbers mean little under 20 threads.");
  const f = (m.funnel || []).filter((s) => s.reached >= 5 && s.drop != null).sort((a, b) => b.reached * b.drop - a.reached * a.drop);
  if (f[0]) { const s = f[0], d = s.dead_ends[0];
    push("drop", 3, s.stage, "Step " + s.stage + " (" + s.name + ") loses " + s.drop + "% of the " + s.reached + " leads that reach it." + (d ? " Most often the last message before silence was: “" + d.text.slice(0, 90) + "” (" + d.n + "×)." : ""), { reached: s.reached, advanced: s.advanced, cold: s.cold }); }
  const op = (m.openers || []).filter((o) => o.n >= 3);
  if (op.length >= 2) { const a = op[0], b = op[op.length - 1];
    if (a.reply - b.reply >= 10) push("opener", 2, 1, "Your best opener gets " + a.reply + "% replies (" + a.n + " leads): “" + a.text.slice(0, 90) + "”. The weakest gets " + b.reply + "% (" + b.n + ").", { best: a, worst: b }); }
  const rtv = (m.response_time || []).filter((b) => b.n >= 5);
  if (rtv.length >= 2) { const fast = rtv[0], slow = rtv[rtv.length - 1];
    if (fast.answered - slow.answered >= 10) push("speed", 2, null, "When you answer " + fast.label + " they write back " + fast.answered + "% of the time; " + slow.label + " only " + slow.answered + "%. Speed is part of the script.", { fast, slow }); }
  const ln = (m.length || []).filter((b) => b.n >= 5).sort((a, b) => b.reply - a.reply);
  if (ln.length >= 2 && ln[0].reply - ln[ln.length - 1].reply >= 10) push("length", 2, null, "Messages of " + ln[0].label + " get " + ln[0].reply + "% replies, " + ln[ln.length - 1].label + " " + ln[ln.length - 1].reply + "%.", { best: ln[0], worst: ln[ln.length - 1] });
  const q = m.question || {};
  if ((q.with_question || {}).n >= 5 && (q.without || {}).n >= 5) { const d = q.with_question.reply - q.without.reply;
    if (Math.abs(d) >= 10) push("question", 2, null, d > 0 ? "Ending on a question gets " + q.with_question.reply + "% replies versus " + q.without.reply + "% without one." : "Your statements get more replies (" + q.without.reply + "%) than your questions (" + q.with_question.reply + "%): check which questions stall.", q); }
  const p = m.personal || {};
  if ((p.with_name || {}).n >= 5 && (p.without || {}).n >= 5 && Math.abs(p.with_name.reply - p.without.reply) >= 10) push("personal", 1, null, "Using their name: " + p.with_name.reply + "% replies, without: " + p.without.reply + "%.", p);
  const sp = (m.stall_phrases || [])[0];
  if (sp) push("phrase", 2, null, "“" + sp.phrase + "” shows up in " + sp.in_these + " messages that got no answer and " + sp.in_others + " that did (" + sp.lift + "× more often in dead ends).", sp);
  const rp = (m.reply_phrases || [])[0];
  if (rp) push("phrase_good", 1, null, "“" + rp.phrase + "” works: " + rp.in_these + " answered messages use it (" + rp.lift + "×).", rp);
  const ob = (m.objections || [])[0];
  if (ob && ob.leads >= 3) push("objection", 2, ob.stage, "The objection “" + ob.objection + "” came from " + ob.leads + " leads" + (ob.stage ? ", mostly at step " + ob.stage : "") + "; " + ob.recovered + "% of them still went on. Answer it before they raise it.", ob);
  const ct = (m.ctas || [])[0];
  if (ct && ct.n >= 3) push("cta", 1, ct.stage, "Your strongest call to action moves " + ct.progress + "% of leads on (" + ct.n + " sends): “" + ct.text.slice(0, 90) + "”.", ct);
  return out.sort((a, b) => b.severity - a.severity);
}

const BENCH_REPLY = 45, BENCH_ADVANCE = 50;
/* the step to test next: the most leads LOST there (openers without a reply, leads that reached a step and went no further), skipping steps that already have a running / proposed challenger */
export function pickTarget(m, stages, busy) {
  const taken = new Set((busy || []).map((t) => t.target + "|" + (t.target === "opener" ? "" : t.stage)));
  const S = new Map((stages || []).map((s) => [s.n, s])), t = m.totals || {}, c = [];
  const FIN = Math.max(0, ...(stages || []).map((x) => +x.n || 0)) || 6;
  if (!taken.has("opener|")) {
    const rate = t.reply_rate == null ? null : t.reply_rate;
    c.push({ target: "opener", stage: null, metric: "reply", baseline: rate, n: t.openers || 0,
      leverage: t.openers >= 5 && rate != null ? (t.openers || 0) * (1 - rate / 100) * (rate < BENCH_REPLY ? 1.1 : 1) : 0.001,
      reason: t.openers >= 5 ? "Only " + rate + "% of " + t.openers + " openers get a reply." : "Not enough DMs yet: start where every conversation starts, the opener." });
  }
  for (const f of m.funnel || []) {
    if (f.stage < 2 || f.stage >= FIN || taken.has("stage|" + f.stage)) continue;
    const st = S.get(f.stage); if (!st || !String(st.script || "").trim()) continue;
    if (f.reached < 5 || f.drop == null) continue;
    c.push({ target: "stage", stage: f.stage, metric: "progress", baseline: r1(f.advanced / f.reached), n: f.reached,
      leverage: f.reached * (f.drop / 100) * (f.drop > 100 - BENCH_ADVANCE ? 1.1 : 1), reason: "Step " + f.stage + " (" + f.name + ") loses " + f.drop + "% of " + f.reached + " leads." });
  }
  c.sort((a, b) => b.leverage - a.leverage);
  return c[0] || null;
}

const ASK = { 1: "What is your rating right now, and on which site?", 2: "Where do you want to be in 3 months, and what holds you back most?", 3: "Want the roadmap I use for players at your rating?", 4: "Which step of the roadmap hit home for you?", 5: "Want me to help you pick the right plan?" };
const PRE = { price: "No pitch: the roadmap is free.", time: "Three times twenty minutes a week is enough.", doubt: "It is the same plan I used to climb to 2105.", coach: "It works next to any coach you have.", level: "It starts at your level." };
const sentences = (t) => String(t || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter(Boolean);
const norm = (t) => String(t || "").toLowerCase().replace(/\s+/g, " ").trim();
/* a challenger without AI, always different from the champion, keeps the placeholders */
export function ruleChallenger(tg, champion, m, settings) {
  const champ = String(champion || "").trim(), stage = tg.target === "opener" ? 1 : tg.stage, ev = [], principles = [];
  // 1. the workspace's own data: an opener that clearly beats the champion
  if (tg.target === "opener") {
    const cs = sig(champ), best = (m.openers || []).find((o) => o.n >= 5 && o.sig !== cs);
    const champRow = (m.openers || []).find((o) => o.sig === cs);
    const base = champRow ? champRow.reply : tg.baseline;
    if (best && base != null && best.reply >= base + 8 && best.score > (champRow ? champRow.score : 0)) {
      return { text: best.text, proposed_by: "data", hypothesis: { bottleneck: tg.reason, why: "Your own DMs: this opener got " + best.reply + "% replies over " + best.n + " leads, the champion " + base + "%.",
        principle: "Proof beats opinion: re-test the message that already worked, now head to head.", expected: "Reply rate from " + base + "% toward " + best.reply + "%.", metric: tg.metric, evidence: [best] } };
    }
  }
  // 2. a rewrite by rules: drop filler and the greeting, keep one short sentence, pre-empt the step's objection, end on ONE question
  const s = sentences(champ), qs = s.filter((x) => x.includes("?"));
  if (qs.length > 1) principles.push("one clear question instead of " + qs.length);
  if (!qs.length) principles.push("end on one easy question");
  const question = qs.length ? qs[qs.length - 1] : (ASK[stage] || ASK[1]);
  const greet = /^(hey|hi|hello|yo)\b/i, filler = /\b(let me know|tell me everything|feel free|no worries|hope you('| a)re (well|good)|just checking)\b/i;
  let lead = s.filter((x) => !x.includes("?"));
  if (lead.length && greet.test(lead[0]) && lead[0].replace(/\{first_name\}/g, "").replace(/[^\p{L}]/gu, "").length <= 12) lead.shift();
  if (lead.some((x) => filler.test(x))) principles.push("no filler like \u201clet me know\u201d");
  const keep = lead.find((x) => x.length <= 120 && !filler.test(x));
  if (lead.length > (keep ? 1 : 0)) principles.push("cut to two sentences");
  const body = [];
  if (!(keep && /\{first_name\}/.test(keep)) && !/\{first_name\}/.test(question)) { body.push("Hey {first_name}!"); if (!/\{first_name\}/.test(champ)) principles.push("say their name"); }
  if (keep) body.push(/\{first_name\}/.test(keep) ? keep : keep.replace(greet, "").replace(/^[,!\s]+/, "").replace(/^\p{Ll}/u, (c) => c.toUpperCase()));
  const ob = (m.objections || []).find((o) => o.stage === stage && o.leads >= 2) || (stage >= 3 ? (m.objections || [])[0] : null);
  const pre = ob && (ob.objection === "price" && stage >= 4 ? "No pressure: you can start with the free roadmap." : PRE[ob.objection]);
  if (pre && !norm(champ).includes(norm(pre))) { body.push(pre); principles.push("answer \u201c" + ob.objection + "\u201d before they raise it"); ev.push(ob); }
  body.push(question.replace(greet, "").replace(/^[,!\s]+/, "").replace(/^\p{Ll}/u, (c) => c.toUpperCase()));
  let text = body.filter(Boolean).join(" ").replace(/\s+([,.!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
  if (text.length > 240) { text = body.filter((x, i) => i === 0 || i === body.length - 1).join(" "); principles.push("under 240 characters"); }
  const ln = (m.length || []).filter((b) => b.n >= 5).sort((a, b) => b.reply - a.reply)[0];
  if (ln) ev.push({ length: ln });
  if (norm(text) === norm(champ)) { text = "Hey {first_name}! " + (ASK[stage] || ASK[1]); if (norm(text) === norm(champ)) text = "Quick one, {first_name}: " + (ASK[stage] || ASK[1]).charAt(0).toLowerCase() + (ASK[stage] || ASK[1]).slice(1); principles.push("a different question"); }
  return { text: text.trim(), proposed_by: "rules", hypothesis: { bottleneck: tg.reason, why: "The champion " + (principles.length ? "breaks a rule that makes DMs easy to answer: " + principles.join(", ") + "." : "is long; a short, personal message with one question is easier to answer."),
    principle: principles.join("; ") || "short, personal, one question", expected: (tg.metric === "progress" ? "More leads move past step " + stage : "More replies") + " than the champion's " + (tg.baseline == null ? "current rate" : tg.baseline + "%") + ".", metric: tg.metric, evidence: ev } };
}

/* ONE AI call: the target step's numbers, the strongest patterns, a few scrubbed examples; JSON back */
export function aiPrompt(m, ins, tg, champion, stages) {
  const st = (stages || []).find((s) => s.n === (tg.target === "opener" ? 1 : tg.stage)) || {};
  const pick = (a, n) => (a || []).slice(0, n).map((x) => Object.assign({}, x, { text: x.text ? scrub(x.text).slice(0, 220) : undefined, sig: undefined }));
  const facts = {
    target: { what: tg.target === "opener" ? "the opener (first DM)" : "the script of step " + tg.stage + " (" + (st.name || "") + ")", why_this_one: tg.reason, metric: tg.metric === "progress" ? "leads moving to the next step" : "reply rate", baseline_pct: tg.baseline },
    champion: scrub(champion).slice(0, 600),
    totals: m.totals, funnel: (m.funnel || []).map((f) => ({ stage: f.stage, name: f.name, reached: f.reached, drop_pct: f.drop, reply_pct: f.reply, dead_ends: pick(f.dead_ends, 2), objections: f.objections })),
    best_openers: pick(m.openers, 4), best_questions: pick(m.questions, 4), best_ctas: pick(m.ctas, 3), transitions_at_target: pick((m.transitions || []).filter((x) => x.stage === tg.stage), 4),
    stall_phrases: (m.stall_phrases || []).slice(0, 6), reply_phrases: (m.reply_phrases || []).slice(0, 6), objections: (m.objections || []).slice(0, 4),
    response_time: m.response_time, length: m.length, question: m.question, personal: m.personal, findings: (ins || []).slice(0, 6).map((i) => i.text),
  };
  const system = "You are a DM sales copywriter and analyst for a chess coach (Kyenzo, Lanckriet Chess: 2105 peak rating, coaches 0-2000 players). " +
    "Use ONLY the numbers given. Write the challenger in plain, warm English, max 3 short sentences, one clear question, no hype, no emojis spam, never promise a rating. " +
    "Allowed placeholders: " + PLACEHOLDERS.join(" ") + " (keep the champion's links as placeholders, no raw URLs). Answer with JSON only.";
  const user = "Data (aggregated from every stored DM; examples are anonymised):\n" + JSON.stringify(facts) +
    "\n\nReturn exactly this JSON: {\"text\": \"the challenger message\", \"hypothesis\": {\"why\": \"why it should beat the champion, citing the numbers\", \"principle\": \"the sales / copywriting principle\", \"expected\": \"the change you expect in the metric\", \"risk\": \"what could make it lose\"}, \"insights\": [\"up to 5 short findings about what works, what fails and why, with numbers\"]}";
  return { system, user };
}
export function parseAi(text, champion) {
  const s = String(text || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  let o; try { o = JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
  const t = String((o && o.text) || "").trim();
  if (t.length < 10 || t.length > 600 || norm(t) === norm(champion)) return null;
  const ph = t.match(/\{[a-z_]+\}/g) || [];
  if (ph.some((p) => PLACEHOLDERS.indexOf(p) < 0)) return null;
  if (/https?:\/\//i.test(t) && !/https?:\/\//i.test(String(champion))) return null;
  const h = o.hypothesis && typeof o.hypothesis === "object" ? o.hypothesis : {};
  const clip = (x, n) => String(x == null ? "" : x).slice(0, n || 400);
  return { text: t, proposed_by: "ai", hypothesis: { why: clip(h.why), principle: clip(h.principle, 200), expected: clip(h.expected, 200), risk: clip(h.risk, 200) },
    insights: (Array.isArray(o.insights) ? o.insights : []).slice(0, 5).map((x) => clip(x, 300)).filter(Boolean) };
}
