/* Cold Boot - engine: saving, names, sound, Python runner, friendly errors */
const KEY = 'coldboot.v1';
const FRESH = () => ({ names: null, done: {}, clean: {}, code: {}, signed: {}, at: null, legacy: [], sound: true, open: false, lab: null, ending: null });
let S = FRESH();
try { S = Object.assign(FRESH(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}
const $ = (q, r = document) => r.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEFAULTS = { agent: 'Recruit', agency: 'The Agency', handler: 'Sergeant Static', villain: 'Dr. Glitch' };
const nm = k => (S.names && S.names[k]) || DEFAULTS[k];
/* T: story text for HTML, with the player's names escaped. P: the same for plain text */
const P = t => t.replace(/\{(agent|agency|handler|villain)\}/g, (_, k) => nm(k));
const T = t => t.replace(/\{(agent|agency|handler|villain)\}/g, (_, k) => esc(nm(k)));
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

/* ---------- sound ---------- */
let AC;
function tone(f, t = 0.08, type = 'square', v = 0.035, at = 0) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + at;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t);
    o.connect(g).connect(AC.destination); o.start(n); o.stop(n + t);
  } catch (e) {}
}
const sfx = {
  key: () => tone(880, 0.02, 'square', 0.012), ok: () => tone(660, 0.07),
  bad: () => { tone(170, 0.16, 'sawtooth'); tone(120, 0.22, 'sawtooth', 0.035, 0.1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'square', 0.035, i * 0.09)),
  shot: () => tone(320, 0.06, 'triangle', 0.08), pop: () => { tone(900, 0.05, 'square', 0.04); tone(500, 0.08, 'square', 0.03, 0.04); },
  off: () => { tone(400, 0.3, 'sawtooth', 0.04); tone(90, 0.6, 'sawtooth', 0.05, 0.15); }
};

/* ---------- Python ---------- */
class GameStop extends Error {}
/* Runs Python. `tools` become commands the code can call. Nothing waits while the code
   runs: tools note down what happened in a log, and the scene plays the log back after. */
async function runPy(src, { tools = {}, data = {}, after = '', log = [], input = null, live = null } = {}) {
  src = src.replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\t/g, '    ').replace(/\u00a0/g, ' ');
  const lines = src.split('\n').length;
  let out = '', stop = null;
  const added = [];
  const put = (k, v) => { added.push([k, Object.prototype.hasOwnProperty.call(Sk.builtins, k) ? Sk.builtins[k] : undefined]); Sk.builtins[k] = v; };
  Sk.configure({
    output: t => {
      out += t; if (live) live(t); log.push({ t: 'print', v: t });
      if (!live && out.length > 6000) { stop = 'Your program printed so much that I pulled the plug. Is there a loop that never ends?'; throw new Sk.builtin.RuntimeError('stop'); }
    },
    read: f => { if (Sk.builtinFiles === undefined || Sk.builtinFiles.files[f] === undefined) throw 'File not found: ' + f; return Sk.builtinFiles.files[f]; },
    __future__: Sk.python3, execLimit: 2500, yieldLimit: 100, killableWhile: true, killableFor: true,
    inputfunTakesPrompt: true,
    inputfun: p => {
      if (!input) return Promise.resolve('');
      return input(p).then(v => { Sk.execStart = new Date(); return v; });
    }
  });
  for (const k in tools) put(k, new Sk.builtin.func((...a) => {
    let r;
    try { r = tools[k](...a.map(x => Sk.ffi.remapToJs(x))); }
    catch (e) { if (e instanceof GameStop) { stop = e.message; throw new Sk.builtin.RuntimeError('stop'); } throw e; }
    return r === undefined ? Sk.builtin.none.none$ : Sk.ffi.remapToPy(r);
  }));
  for (const k in data) put(k, Sk.ffi.remapToPy(data[k]));
  const res = { out: '', err: null, line: null, vars: [], log };
  Sk.execStart = new Date();
  try {
    const m = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, src + '\n' + after, true));
    for (const k in m.$d) {
      if (/^__/.test(k)) continue;
      const o = m.$d[k];
      if (o instanceof Sk.builtin.func || !o || o.tp$name === 'module') continue;
      try { res.vars.push([k.replace(/_\$rw\$$|\$rw\$$/, ''), new Sk.builtin.repr(o).v]); } catch (e) {}
    }
  } catch (e) {
    const f = explain(e, src, lines, Object.keys(tools).concat(Object.keys(data)));
    res.err = stop || f.msg; res.line = stop ? null : f.line; res.stopped = !!stop;
  }
  for (const [k, v] of added) { if (v === undefined) delete Sk.builtins[k]; else Sk.builtins[k] = v; }
  res.out = out;
  return res;
}

/* ---------- errors, in English ---------- */
const bare = l => l.replace(/"[^"]*"|'[^']*'/g, m => '_'.repeat(m.length)).replace(/#.*$/, '').replace(/\s+$/, '');
function near(a, list) {
  const d = (x, y) => {
    const r = [...Array(y.length + 1).keys()];
    for (let i = 1; i <= x.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= y.length; j++) { const q = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (x[i - 1] !== y[j - 1])); p = q; } }
    return r[y.length];
  };
  return list.filter(w => w !== a).map(w => [d(a.toLowerCase(), w.toLowerCase()), w]).filter(x => x[0] <= 2 && x[0] < a.length).sort((p, q) => p[0] - q[0]).map(x => x[1])[0];
}
function lint(src) {
  const L = src.split('\n'), ind = s => s.match(/^ */)[0].length;
  let depth = 0, open = 0, prev = null;
  for (let i = 0; i < L.length; i++) {
    const b = bare(L[i]), n = i + 1;
    if (!b.trim()) continue;
    if (/["']/.test(b)) return [n, `Line ${n} has a quote mark without a partner. Text needs one at each end, like "hello".`];
    const start = depth;
    for (const c of b) { if ('([{'.includes(c)) { if (!depth) open = n; depth++; } if (')]}'.includes(c)) depth--; }
    if (depth < 0) return [n, `Line ${n} has a closing bracket with nothing to close.`];
    if (start) { continue; }
    if (prev) {
      if (prev.colon && ind(b) <= prev.ind) return [n, `Line ${n} needs to be pushed in by 4 spaces (press Tab). It belongs inside line ${prev.n}.`];
      if (!prev.colon && ind(b) > prev.ind) return [n, `Line ${n} is pushed in too far. Only the lines after a colon get indented.`];
    }
    const head = b.trim().match(/^(if|elif|else|for|while|def)\b/);
    if (head && !depth && !/:/.test(b.replace(/\[[^\]]*\]/g, ''))) return [n, `Line ${n} starts with ${head[1]}, so it needs a colon : at the end.`];
    if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(b)) return [n, `Line ${n} uses one = sign. One = means "store this". To ask "are these the same?" use two: ==`];
    if (/^\s*else\b\s*[^:\s]/.test(b)) return [n, `On line ${n}, else never gets a question after it. Use elif if you want to ask another one.`];
    prev = { n, ind: ind(b), colon: /:$/.test(b) };
  }
  if (depth > 0) return [open, `Line ${open} opens a bracket ( that never gets closed.`];
  if (prev && prev.colon) return [prev.n, `Line ${prev.n} ends with a colon, so it needs at least one indented line under it.`];
  return null;
}
function explain(e, src, lines, extra) {
  const raw = e && e.toString ? e.toString() : String(e);
  let line = null;
  if (e && e.traceback) { const t = e.traceback.find(t => t.lineno <= lines); if (t) line = t.lineno; }
  const at = line ? `Line ${line}: ` : '';
  const k = raw.match(/^(\w+)/)?.[1] || '';
  const msg = raw.replace(/^\w+:\s*/, '').replace(/ on line \d+.*$/, '');
  if (k === 'SyntaxError' || k === 'IndentationError' || k === 'TokenError') {
    const f = lint(src);
    if (f) return { line: f[0], msg: f[1] };
    return { line, msg: `${at}Python can't read this line. Look for a missing symbol here or on the line just above.` };
  }
  if (k === 'NameError' || k === 'UnboundLocalError') {
    const w = raw.match(/['"](.+?)['"]/)?.[1] || '';
    if (!line) return { line: null, missing: w, msg: `I went looking for something called ${w} and it isn't there. Did you rename or delete it?` };
    const mine = [...src.matchAll(/\b([A-Za-z_]\w*)\b/g)].map(m => m[1]).filter(x => new RegExp(`(^|\\n)\\s*(${x}\\s*=[^=]|def ${x}\\b|for ${x}\\b)`).test(src));
    const g = near(w, [...new Set(mine.concat(extra, ['print', 'range', 'len', 'chr', 'ord', 'int', 'str', 'input', 'sorted', 'True', 'False', 'while', 'return']))]);
    return { line, msg: `${at}Python has never heard of ${w}.` + (g ? ` Did you mean ${g}? Spelling and capitals have to match exactly.` : ` If it's text, put quotes around it. If it's a box, fill it before you use it.`) };
  }
  if (k === 'TimeLimitError') return { line, msg: `Your program ran and ran and never finished. That's an infinite loop: something in the while never becomes False.` };
  if (k === 'TypeError') {
    if (/concatenate|unsupported operand/.test(raw)) return { line, msg: `${at}You're mixing text and numbers. Turn a number into text with str(...), or text into a number with int(...).` };
    if (/argument/.test(raw)) return { line, msg: `${at}That command got the wrong number of things in its brackets.` };
    if (/not callable/.test(raw)) return { line, msg: `${at}You put brackets ( ) after something that isn't a command.` };
  }
  if (k === 'ValueError' && /int/.test(raw)) return { line, msg: `${at}int(...) can only read digits, and it was given something else.` };
  if (k === 'IndexError') return { line, msg: `${at}You asked for an item past the end of the list. Lists count from 0, so the last of 5 items is number 4.` };
  if (k === 'ZeroDivisionError') return { line, msg: `${at}You divided by zero. Even I won't do that.` };
  return { line, msg: `${at}${k}: ${msg}` };
}
const codeLines = s => s.split('\n').map(bare).filter(l => l.trim());
const squash = s => s.replace(/\s+/g, '');
