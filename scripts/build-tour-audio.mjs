#!/usr/bin/env node
/* Coach Lanckriet's voice for the app tour and the Pro Tour (LC132).
   Reads every step text of the two tours straight from lc132.js and makes ONE mp3 per step with ElevenLabs, with the same voice
   and model as the ? help clips. assets/audio/tour/index.json keeps, per step, the FNV-1a of the text the clip was made from
   (the same function as LC132._t.fnv), so the app only plays a clip while the step still says exactly that; an edited step
   falls back to the device voice until the next run.

   Usage (repo root):
     node scripts/build-tour-audio.mjs --dry       what would be made and how many characters it costs
     node scripts/build-tour-audio.mjs             make every clip that is missing or whose text changed
     node scripts/build-tour-audio.mjs --budget 9000
     node scripts/build-tour-audio.mjs --self-test
   Needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID (or VOICE_ID) in the environment or a .env at the repo root (never printed). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'assets', 'audio', 'tour');
const INDEX = path.join(OUT_DIR, 'index.json');
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim(); if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('='); if (i < 1) continue;
    const k = line.slice(0, i).trim(); let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1).trim();
    if (!(k in process.env)) process.env[k] = v;
  }
}
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : ''; };

/* FNV-1a, exactly LC132._t.fnv */
export function fnv(s) { let h = 2166136261; s = String(s || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

/* every step of `const APP=[...]` and `const PRO=[...]` with an id and a text; the "mode" step is never spoken */
export function stepsOf(src) {
  const out = [];
  for (const [kind, name] of [['app', 'APP'], ['pro', 'PRO']]) {
    const start = src.indexOf('const ' + name + '=[');
    if (start < 0) continue;
    const end = src.indexOf('];', start);
    const block = src.slice(start, end);
    /* 9.111.0: a step's say (the words as spoken: "twenty-one-oh-five" for 2105) wins over its text; the hash is over the spoken words */
    const re = /\{id:"([a-z0-9-]+)"[^{}]*\}/g;
    let m;
    while ((m = re.exec(block))) {
      const id = m[1]; if (id === 'mode') continue;
      const field = (name) => { const f = new RegExp(name + ':"((?:[^"\\\\]|\\\\.)*)"').exec(m[0]); return f ? JSON.parse('"' + f[1] + '"') : ''; };
      const text = field('say') || field('text');
      if (text) out.push({ key: kind + '-' + id, text });
    }
  }
  return out;
}

function selfTest() {
  const src = fs.readFileSync(path.join(ROOT, 'lc132.js'), 'utf8');
  const s = stepsOf(src);
  const bad = [];
  if (fnv('') !== '811c9dc5') bad.push('fnv of the empty text');
  if (fnv('a') !== 'e40c292c') bad.push('fnv of "a"');
  if (!s.some((x) => x.key === 'app-think') || !s.some((x) => x.key === 'pro-p-end')) bad.push('steps of both tours');
  if (s.some((x) => x.key.endsWith('-mode'))) bad.push('the mode step is not spoken');
  if (s.some((x) => !x.text || x.text.length < 20)) bad.push('every step has a real text');
  if (s.some((x) => /\d{3,}/.test(x.text))) bad.push('numbers are spoken as words (a say field), never read digit by digit');
  if (new Set(s.map((x) => x.key)).size !== s.length) bad.push('unique keys');
  console.log(bad.length ? 'FAIL: ' + bad.join(', ') : `ok: ${s.length} steps (${s.reduce((n, x) => n + x.text.length, 0)} characters)`);
  process.exit(bad.length ? 1 : 0);
}

async function main() {
  if (flag('self-test')) return selfTest();
  loadEnv(path.join(ROOT, '.env'));
  const DRY = flag('dry'), FORCE = flag('force');
  const BUDGET = Number(opt('budget') || 0) || Infinity;
  const KEY = process.env.ELEVENLABS_API_KEY || '';
  const VOICE = process.env.ELEVENLABS_VOICE_ID || process.env.VOICE_ID || '';
  const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
  const API = process.env.ELEVENLABS_API_BASE || 'https://api.elevenlabs.io';
  const steps = stepsOf(fs.readFileSync(path.join(ROOT, 'lc132.js'), 'utf8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const index = fs.existsSync(INDEX) ? JSON.parse(fs.readFileSync(INDEX, 'utf8')) : { clips: {} };
  index.clips = index.clips || {};
  const todo = steps.filter((s) => FORCE || !index.clips[s.key] || index.clips[s.key].h !== fnv(s.text) || !fs.existsSync(path.join(OUT_DIR, index.clips[s.key].file)));
  const chars = todo.reduce((n, t) => n + t.text.length, 0);
  console.log(`${steps.length} tour step(s), ${todo.length} clip(s) to make, ${chars} characters, voice ${VOICE || '(not set)'}, model ${MODEL}.`);
  if (DRY) { todo.forEach((t) => console.log('  ' + t.key.padEnd(20) + String(t.text.length).padStart(5) + ' chars')); return; }
  if (!KEY || !VOICE) { console.error('Missing ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID. Run with --dry to preview.'); process.exit(1); }
  const save = () => {
    const live = new Set(steps.map((s) => s.key));
    Object.keys(index.clips).forEach((k) => { if (!live.has(k)) delete index.clips[k]; });
    index.voice = VOICE; index.model = MODEL;
    fs.writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n');
  };
  let used = 0;
  for (const t of todo) {
    if (used + t.text.length > BUDGET) { console.log('Budget reached: run again later for the rest.'); break; }
    const res = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(VOICE)}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: t.text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }) });
    if (!res.ok) { console.error(`${t.key}: ElevenLabs answered HTTP ${res.status}. Stopping.`); break; }
    const file = t.key + '.mp3';
    fs.writeFileSync(path.join(OUT_DIR, file), Buffer.from(await res.arrayBuffer()));
    index.clips[t.key] = { h: fnv(t.text), file }; used += t.text.length;
    save();
    console.log('  made ' + file);
  }
  save();
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message || e); process.exit(1); });
