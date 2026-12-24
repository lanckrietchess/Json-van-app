import json
# coach956 (9.56.0): the honest coach. LC83.diagnose reads the board, Stockfish's better move and refutation, and the opponent's last move,
# and names the CAUSE of the mistake (a blocker that left its line, a mate allowed, a double attack allowed, a threat ignored ...).
# The same diagnosis feeds Game-to-Script (LC79 makeCase), the Trim coach card (LC61.tail), Content Trim (LC64.caseOf) and the course Runner.
# Case 1 is Kyenzo's own game: 22...Ng4?? (better Rh8) lets Rxf7+ because the knight on f6 was blocking the f-file.
APP = 'http://127.0.0.1:8765/app.html'
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
NG4 = '2r2r2/1bq1bpk1/p4n2/1p3R2/3P4/P1NQ4/1PB3PP/R5K1 b - - 0 22'
BACK = '4r1k1/5ppp/8/8/8/2N5/5PPP/6K1 w - - 0 1'
STOCK = 'pawn structure'
with sync_playwright() as p:
    br = p.chromium.launch()
    c = mkctx(br, 1280, 900); pg = c.new_page(); watch(pg, 'coach956')
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate(OWNER)
    pg.goto(APP + '#home'); pg.wait_for_timeout(4500); pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())")
    # 9.125.0: the inputs are what the app really hands over: both Stockfish lines and the numbers before and after
    X = json.loads('{"ng4": {"fen": "2r2r2/1bq1bpk1/p4n2/1p3R2/3P4/P1NQ4/1PB3PP/R5K1 b - - 0 22", "color": "b", "playedUci": "f6g4", "bestUci": "f8h8", "replyUci": "f5f7", "bestPv": ["f8h8", "h2h3", "c8g8", "a1e1", "g7f8", "f5f2", "g8g3", "e1e7", "f8e7", "d3f5", "g3g2", "f2g2", "b7g2", "g1g2", "c7d6", "f5c5", "d6c5", "d4c5", "h8h5", "b2b4", "h5h6", "c3e4", "f6e4", "c2e4"], "replyPv": ["f5f7", "f8f7", "d3h7", "g7f8", "h7h8"], "replyMate": 3, "evBefore": 286, "evAfter": -9997}, "back": {"fen": "4r1k1/5ppp/8/8/8/2N5/5PPP/6K1 w - - 0 1", "color": "w", "playedUci": "c3b5", "bestUci": "f2f3", "replyUci": "e8e1", "bestPv": ["f2f3", "e8c8", "c3e2", "c8a8", "h2h4", "a8a2", "e2f4", "a2a4", "g2g3", "g7g6", "g1g2", "a4a2", "g2g1", "g8g7", "f4h3", "g7f6", "g1f1"], "replyPv": ["e8e1"], "replyMate": -1, "evBefore": -335, "evAfter": -9999}, "shilling0": {"fen": "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", "color": "w", "playedUci": "f3e5", "bestUci": "f3d4", "replyUci": "d8g5", "bestPv": ["f3d4", "e5d4", "e1g1", "d7d6", "c2c3", "d6d5", "c4d5", "g8f6", "f1e1", "f8d6", "c3d4", "e8g8", "b1c3", "f6d5"], "replyPv": ["d8g5", "c4f7", "e8d8", "e1g1", "g5e5", "c2c3", "d4e6", "d2d3", "g8e7", "f2f4", "e5f6", "f7h5", "g7g6", "h5e2", "h7h5", "d3d4", "d7d5", "e4d5", "e7d5", "b1d2"], "replyMate": null, "prevFen": "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3", "oppUci": "c6d4", "evBefore": 120, "evAfter": -37}, "elephant": {"fen": "r1bqkb1r/pppn1ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - 0 6", "color": "w", "playedUci": "c3d5", "bestUci": "e2e3", "replyUci": "f6d5", "bestPv": ["e2e3", "c7c6", "f1d3", "f8e7", "h2h3", "f6e4", "g5f4", "d7f6", "g1f3", "e7d6", "e1g1", "d6f4", "e3f4", "e8g8", "f3e5", "e4d6", "f1e1", "g7g6"], "replyPv": ["f6d5", "g5d8", "f8b4", "d1d2", "b4d2", "e1d2", "e8d8", "e2e4", "d5e7", "f2f3", "f7f5", "f1d3", "d7f6", "g1e2", "c8d7", "a1f1", "h8f8", "h2h4", "h7h6"], "replyMate": null, "prevFen": "r1bqkb1r/pppn1ppp/4pn2/3P2B1/3P4/2N5/PP2PPPP/R2QKBNR b KQkq - 0 5", "oppUci": "e6d5", "evBefore": 46, "evAfter": -340}}')
    D = 'LC83.diagnose(' + json.dumps(X['ng4']) + ')'
    out('coach956 Ng4 [cause, letter, tag]', pg.evaluate("(() => { const d = %s; return [d.id, d.k, d.tag]; })()" % D))
    out('coach956 Ng4 what [the knight on f6 blocked the rook on f5, the forced mate move by move]', pg.evaluate("(() => { const e = %s.what; return [/knight on f6 blocked the line of their rook on f5/.test(e), /Ng4 opens it and allows a forced mate in 3: 23\\.Rxf7\\+ Rxf7 24\\.Qh7\\+ Kf8 25\\.Qh8#/.test(e)]; })()" % D))
    out('coach956 Ng4 action [names their check and the better move]', pg.evaluate("(() => { const a = %s.action; return [/Rxf7\\+/.test(a), /Rh8/.test(a)]; })()" % D))
    out('coach956 Shilling Nxe5 [cause, letter, both targets of Qg5]', pg.evaluate("(() => { const d = LC83.diagnose(%s); return [d.id, d.k, /Qg5 attacks your knight on e5 and your pawn on g2 at the same time/.test(d.what)]; })()" % json.dumps(X['shilling0'])))
    out('coach956 back rank [cause, letter: it was already threatened, the three pawns named]', pg.evaluate("(() => { const d = LC83.diagnose(%s); return [d.id, d.k, /already threatened/.test(d.what), /pawns on f2, g2 and h2/.test(d.what), d.level]; })()" % json.dumps(X['back'])))
    out('coach956 different causes give different texts [3 distinct errors, 3 distinct action steps]', pg.evaluate("(() => { const a = %s.map(x => LC83.diagnose(x)); return [new Set(a.map(d => d.error)).size, new Set(a.map(d => d.action)).size]; })()" % json.dumps([X['ng4'], X['shilling0'], X['back']])))
    out('coach956 same name twice [6.Nxd5 and their answer Nxd5 are told apart]', pg.evaluate("(() => { const d = LC83.diagnose(Object.assign({}, %s, {replyPv: ['f6d5'], replyUci: 'f6d5'})); return [/6\\.\\.\\.Nxd5/.test(d.what + d.ask + d.better), d.reply]; })()" % json.dumps(X['elephant'])))
    # the Trim coach card
    out('coach956 coach card [what went wrong, their last move, alarm label, working point, the question, no stock pawn-structure line]', pg.evaluate("(() => { const d = %s; const h = LC61.tail({fen: '%s', color: 'b', diag: d}); const t = h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, \"'\"); return [/What went wrong/.test(t), /Their last move/.test(t), t.includes(d.alarm.label), t.includes(d.wp.text), t.includes(d.ask), !t.toLowerCase().includes('%s')]; })()" % (D, NG4, STOCK)))
    IT = "Object.assign({i: 0, color: 'b', san: 'Ng4', num: 22, from: 'f6', to: 'g4', best: 'f8h8', bestSan: 'Rh8', reply: 'f5f7', replySan: 'Rxf7+', cls: 'blunder', loss: 45, before: -286, after: 9997, replyMate: 3}, {bestPv: %s, replyPv: %s})" % (json.dumps(X['ng4']['bestPv']), json.dumps(X['ng4']['replyPv']))
    # Game-to-Script (Creator Studio)
    out('coach956 game-to-script [letter, motif, error names the blocker, socratic asks about Rh8, no stock line]', pg.evaluate("(() => { const g = {fens: ['%s', 'x'], moves: [{from: 'f6', to: 'g4', san: 'Ng4', color: 'b'}], headers: {White: 'A', Black: 'Kyenzo'}, color: 'b'}; const it = %s; let c; try { c = LC79.makeCase(g, it); } catch (e) { return 'err ' + e.message; } const all = JSON.stringify([c.wp, c.action, c.alarm, c.qs]).toLowerCase(); return [c.letter, c.motif.label, /knight on f6 blocked/.test(c.error), c.qs.some(q => /Rh8/.test(q.join(' '))), !all.includes('%s')]; })()" % (NG4, IT, STOCK)))
    # Content Trim
    out('coach956 content trim caseOf [letter, error names the blocker, alarm]', pg.evaluate("(() => { const g = {fens: ['%s', 'x'], moves: [{from: 'f6', to: 'g4', san: 'Ng4', color: 'b'}]}; const it = %s; try { const c = LC64.caseOf(g, it, 0); return [c.letter, /knight on f6 blocked/.test(c.error || ''), c.alarm.label]; } catch (e) { return 'err ' + e.message; } })()" % (NG4, IT)))
    # Trim key moment (lcCategorize) and the coach chat answer
    out('coach956 trim key moment [letter, text is the diagnosis, alarm kept]', pg.evaluate("(() => { if (typeof lcCategorize !== 'function') return 'no lcCategorize'; const g = new Chess('%s'); g.move({from: 'f6', to: 'g4'}); const Z = {fens: ['%s', g.fen()], moves: [{from: 'f6', to: 'g4', san: 'Ng4', color: 'b'}]}; const it = %s; lcCategorize(it, Z); return [it.k, /knight on f6 blocked/.test(it.text), it.diag && it.diag.alarm.label]; })()" % (NG4, NG4, IT)))
    # ---- the Coach Brain on real games with the real engine: five different mistakes, five different causes ----
    REAL = pg.evaluate("""async () => {
      await Engine.load();
      const games = {legal: ['1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1', 'Bxd1'], elephant: ['1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5', 'Nxd5'],
        noah: ['1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 d6 5. d4 b5 6. Bb3 Nxd4 7. Nxd4 exd4 8. Qxd4', 'Qxd4'], fried: ['1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3', 'a3'],
        shilling: ['1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7', 'Nxf7']};
      const out = {};
      for (const k of Object.keys(games)) { const g = new Chess(); g.load_pgn(games[k][0]); const h = g.history({verbose: true}); const m = h[h.length - 1]; g.undo(); const before = g.fen(); const prev = h.length > 1 ? (() => { const t = new Chess(before); t.undo(); return t.fen(); })() : null;
        const t = new Chess(before); t.move(m); const b = await Engine.analyse(before, {depth: 14}), a = await Engine.analyse(t.fen(), {depth: 14});
        const d = LC83.diagnose({fen: before, color: m.color, played: {from: m.from, to: m.to, promotion: m.promotion || 'q', san: m.san}, bestUci: b.best, replyUci: a.best, bestPv: b.lines[0].pv, replyPv: a.lines[0].pv, replyMate: a.lines[0].mate, prevFen: prev, oppUci: h.length > 1 ? h[h.length-2].from + h[h.length-2].to : null, evBefore: Engine.toCp(b.lines[0]) * (m.color === 'w' ? 1 : -1), evAfter: Engine.toCp(a.lines[0]) * (m.color === 'w' ? 1 : -1)});
        out[k] = d ? {pv: a.lines[0].pv.join(' '), id: d.id, error: d.error, alarm: d.alarm.label, action: d.action, blind: d.blind && d.blind.id, train: d.train && d.train.theme, line: d.line && d.line.ref} : null; }
      return out; }""")
    out('coach956 real legal 5...Bxd1 [mate allowed, the line ends Nd5#, trains mate in 2, blind spot: the recapture never came]', [REAL['legal']['id'], 'Nd5#' in REAL['legal']['error'], REAL['legal']['train'], REAL['legal']['blind']])
    out('coach956 real elephant 6.Nxd5 [a knight for a pawn, blind spot: the pin on f6 was not a real pin]', [REAL['elephant']['id'] in ('counter', 'badTrade'), 'costs you a knight for a pawn' in REAL['elephant']['error'], REAL['elephant']['blind']])
    out('coach956 real noah 8.Qxd4 [trapped piece, the bishop on b3, trains trapped pieces]', [REAL['noah']['id'], 'bishop on b3' in REAL['noah']['error'], REAL['noah']['train']])
    out('coach956 real fried liver 9.a3 [names the fork on c2, no guess about what you were thinking]', ['forks your king on e1 and your rook on a1' in REAL['fried']['error'], REAL['fried']['blind']])
    out('coach956 real shilling 5.Nxf7 [their threat or what it attacks is the cause, names Qxg2]', [REAL['shilling']['id'] in ('ignoredThreat', 'twoThreats', 'fork'), 'Qxg2' in REAL['shilling']['error']])
    out('coach956 real games [5 different errors, 5 different action steps, no stock pawn-structure line]', [len(set(v['error'] for v in REAL.values())), len(set(v['action'] for v in REAL.values())), not any(STOCK in (v['error'] + v['action']).lower() for v in REAL.values())])
    # ---- LC92: the AI coach on the player's own key (providers mocked; the key never goes anywhere else) ----
    calls = []
    GOOD = '{"headline":"The knight was the wall","why_it_felt_right":"Ng4 looks active.","what_happened":"Rxf7+ comes through the f-file once the knight on f6 leaves.","alarm_signal":"A blocker on a line.","working_point":"Before a piece leaves, check what it shields.","action_step":"Look along the f-file before Ng4.","how_to_find_the_better_move":"Rh8 moves the rook off the f-file first.","drill":"Ten x-ray puzzles."}'
    BAD = '{"headline":"Attack!","what_happened":"Qh5 wins at once on h7.","action_step":"Play Qh5."}'
    mode = {'g': [GOOD]}
    def gem(route):
        calls.append(('gemini', route.request.url, route.request.headers.get('x-goog-api-key'), route.request.post_data or ''))
        if '/models?' in route.request.url or route.request.url.endswith('/models'):
            return route.fulfill(status=200, content_type='application/json', body='{"models":[{"name":"models/gemini-flash-latest","supportedGenerationMethods":["generateContent"]}]}')
        txt = mode['g'].pop(0) if len(mode['g']) > 1 else mode['g'][0]
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'text': txt}]}}]}))
    def groq(route):
        calls.append(('groq', route.request.url, route.request.headers.get('authorization'), route.request.post_data or ''))
        if route.request.url.endswith('/models'): return route.fulfill(status=200, content_type='application/json', body='{"data":[{"id":"llama-3.1-8b-instant"},{"id":"openai/gpt-oss-120b"}]}')
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'choices': [{'message': {'content': GOOD}}]}))
    def anth(route):
        calls.append(('anthropic', route.request.url, route.request.headers.get('anthropic-dangerous-direct-browser-access'), route.request.post_data or ''))
        if '/v1/models' in route.request.url: return route.fulfill(status=200, content_type='application/json', body='{"data":[{"id":"claude-haiku-5-5"}]}')
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'content': [{'type': 'text', 'text': GOOD}]}))
    pg.route('https://generativelanguage.googleapis.com/**', gem); pg.route('https://api.groq.com/**', groq); pg.route('https://api.anthropic.com/**', anth)
    sent = []
    pg.on('request', lambda r: sent.append(r.url) if ('SECRET-KEY-123' in (r.post_data or '') or 'SECRET-KEY-123' in r.url or any('SECRET-KEY-123' in v for v in r.headers.values())) else None)
    pg.evaluate("location.hash = '#ai-coach'"); pg.wait_for_timeout(600)
    out('coach956 ai sheet [opens from #ai-coach, 6 providers, free ones first, key field is a password field]', pg.evaluate("(() => { const w = document.querySelector('.lc92-wrap'); if (!w) return 'no sheet'; const o = [...w.querySelectorAll('[data-lc92-f=prov] option')].map(x => x.value); return [o.length, o.slice(0, 3).join(','), w.querySelector('[data-lc92-f=key]').type]; })()"))
    pg.fill('.lc92-wrap [data-lc92-f=key]', 'SECRET-KEY-123'); pg.click('.lc92-wrap [data-lc92=save]'); pg.wait_for_timeout(1500)
    out('coach956 ai test and save [works, model picked from the list, saved on this device]', pg.evaluate("(() => [/Works/.test(document.querySelector('[data-lc92-st]').textContent), LC92._cfg().model, LC92.on()])()"))
    pg.evaluate("LC92.close()")
    pg.evaluate("(() => { const d = %s; const h = LC61.tail({fen: '%s', color: 'b', diag: d}); const box = document.createElement('div'); box.id = 't956'; box.className = 'lc61-tail'; box.innerHTML = h; document.body.appendChild(box); })()" % (D, NG4))
    out('coach956 coach card [stockfish line, train button, AI button]', pg.evaluate("(() => { const b = document.getElementById('t956'); return [/Stockfish\\./.test(b.textContent), !!b.querySelector('[data-lc61=train]'), !!b.querySelector('[data-lc92=explain]')]; })()"))
    pg.click('#t956 [data-lc92=explain]'); pg.wait_for_timeout(1500)
    out('coach956 ai explain [answer shown, checked against the board, sent the fact sheet with the diagnosis]', pg.evaluate("(() => { const o = document.querySelector('#t956 [data-lc92-out]'); return [/The knight was the wall/.test(o.textContent), /checked against the board/.test(o.textContent)]; })()") + [any('coach_brain_diagnosis' in c[3] and 'blocked the line of their rook on f5' in c[3] for c in calls if c[0] == 'gemini')])
    # an answer with an invented move is retried once, then dropped
    pg.evaluate("localStorage.removeItem('lc92-cache')"); n0 = len([c for c in calls if ':generateContent' in c[1]]); mode['g'] = [BAD]
    pg.evaluate("document.getElementById('t956').remove()"); pg.evaluate("(() => { const d = %s; const box = document.createElement('div'); box.id = 't956'; box.innerHTML = LC92.block(d, {fen: '%s', color: 'b', san: 'Ng4', num: 22}); document.body.appendChild(box); })()" % (D, NG4))
    pg.click('#t956 [data-lc92=explain]'); pg.wait_for_timeout(1500)
    out('coach956 ai invented move [2 tries, not shown, says why, names Qh5]', [len([c for c in calls if ':generateContent' in c[1]]) - n0] + pg.evaluate("(() => { const o = document.querySelector('#t956 [data-lc92-out]').textContent; return [!/Attack!/.test(o), /does not match the board/.test(o), /Qh5/.test(o)]; })()"))
    mode['g'] = [BAD, GOOD]; pg.evaluate("localStorage.removeItem('lc92-cache')"); pg.click('#t956 [data-lc92=explain]'); pg.wait_for_timeout(1500)
    out('coach956 ai retry [a bad first answer, a good second answer is shown]', pg.evaluate("/The knight was the wall/.test(document.querySelector('#t956 [data-lc92-out]').textContent)"))
    # other providers: request shapes
    pg.evaluate("localStorage.setItem('lc92-ai', JSON.stringify({prov: 'groq', key: 'SECRET-KEY-123', model: ''})); localStorage.removeItem('lc92-cache')")
    out('coach956 groq [test picks gpt-oss-120b, bearer key, chat completions]', pg.evaluate("LC92.test({prov: 'groq', key: 'SECRET-KEY-123', model: ''}).then(r => r.model)") and [pg.evaluate("LC92.test({prov: 'groq', key: 'SECRET-KEY-123', model: ''}).then(r => r.model)"), any(c[0] == 'groq' and c[2] == 'Bearer SECRET-KEY-123' for c in calls), any(c[0] == 'groq' and c[1].endswith('/chat/completions') for c in calls)])
    out('coach956 anthropic [browser header set, model from the list]', [pg.evaluate("LC92.test({prov: 'anthropic', key: 'SECRET-KEY-123', model: ''}).then(r => r.model)"), any(c[0] == 'anthropic' and c[2] == 'true' for c in calls)])
    out('coach956 chrome built-in [works without a key through LanguageModel]', pg.evaluate("""(async () => { window.LanguageModel = {availability: async () => 'available', create: async () => ({prompt: async () => '{"ok":true}', destroy() {}})}; const r = await LC92.test({prov: 'chrome'}); localStorage.setItem('lc92-ai', JSON.stringify({prov: 'chrome', key: '', model: r.model})); return [r.model, LC92.on()]; })()"""))
    out('coach956 coach chat on the own key [answers, rejects an invented square]', pg.evaluate("""(async () => { const fen = '%s'; window.LanguageModel.create = async () => ({prompt: async () => 'Your knight on f6 shields f7. Keep it there and play Rh8.', destroy() {}}); const a = await LC92.chat('why is Ng4 bad?', {fen: fen, moves: [], user: 'b'});
      window.LanguageModel.create = async () => ({prompt: async () => 'Play Qh5 and mate on h9 with your bishop on a1.', destroy() {}}); const b = await LC92.chat('why?', {fen: fen, moves: [], user: 'b'}); return [!!(a && /Rh8/.test(a.text)), b === null]; })()""" % NG4))
    out('coach956 the key only went to the provider hosts', sorted(set(u.split('/')[2] for u in sent)))
    pg.evaluate("localStorage.removeItem('lc92-ai'); localStorage.removeItem('lc92-cache')")
    c.close(); br.close()
bad = [e for e in errs if ('PAGEERROR' in e or 'console' in e) and 'Failed to load' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(bad)); [print(' ', e[:300]) for e in bad][:8]
