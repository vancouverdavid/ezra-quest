/* Cold Boot - the command line. Folders are objects, files are strings. */
const LEGACY = { dir: 'ls', type: 'cat', copy: 'cp', cls: 'clear', del: 'rm', move: 'mv', md: 'mkdir', ren: 'mv', ver: 'ver' };
class Term {
  constructor(host, { fs, cmds = {}, onCmd, helpExtra = [] }) {
    Object.assign(this, { host, fs, cmds, onCmd, helpExtra, cwd: [], hist: [], hi: 0 });
    host.innerHTML = `<div class="crt term"><div id="tout" aria-live="polite"></div><form><label for="tin" id="tp"></label><input id="tin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type a command"></form></div>`;
    this.o = $('#tout', host); this.i = $('#tin', host); this.prompt();
    $('form', host).onsubmit = e => { e.preventDefault(); const v = this.i.value; this.i.value = ''; this.run(v); };
    $('.term', host).onclick = () => { if (!String(getSelection())) this.i.focus(); };
    this.i.onkeydown = e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.hi = Math.max(0, Math.min(this.hist.length, this.hi + (e.key === 'ArrowUp' ? -1 : 1))); this.i.value = this.hist[this.hi] || ''; }
      else if (e.key === 'Tab' && this.i.value.trim()) { e.preventDefault(); this.complete(); }
      else if (e.key.length === 1) sfx.key();
    };
  }
  prompt() { $('#tp', this.host).textContent = `${this.path()} $`; }
  path(p = this.cwd) { return '/' + p.join('/'); }
  print(t, cls = '') { const d = document.createElement('pre'); d.className = cls; d.textContent = t; this.o.append(d); const s = $('.term', this.host); s.scrollTop = s.scrollHeight; }
  /* rows of cells in real columns; long text wraps inside its own column */
  table(rows) {
    const d = document.createElement('div'); d.className = 'cols'; d.style.gridTemplateColumns = `repeat(${rows[0].length - 1}, auto) minmax(0, 1fr)`;
    for (const r of rows) for (const c of r) { const s = document.createElement('span'); s.textContent = c; d.append(s, ' '); }
    this.o.append(d); const s = $('.term', this.host); s.scrollTop = s.scrollHeight;
  }
  resolve(s = '') {
    const p = s.startsWith('/') || s.startsWith('~') ? [] : [...this.cwd];
    for (const k of s.replace(/^~/, '').split('/')) { if (!k || k === '.') continue; if (k === '..') p.pop(); else p.push(k); }
    return p;
  }
  get(p) { let n = this.fs; for (const k of p) { if (n === null || typeof n !== 'object' || !Object.hasOwn(n, k)) return undefined; n = n[k]; } return n; }
  /* "not here" messages that say where you are and what probably went wrong */
  lost(w, name) {
    const here = this.get(this.cwd), base = name.split('/').pop(), bareName = base.replace(/^\.+/, '');
    let tip = ` You are in ${this.path()}.`;
    if (!name.includes('/') && Object.hasOwn(here, '.' + base)) tip += ` There is a .${base} though, and the dot is part of the name.`;
    else { const f = this.find(base) || this.find('.' + base) || (bareName && this.find(bareName)); if (f && this.path(f.slice(0, -1)) !== this.path()) tip += /^\./.test(f[f.length - 1]) ? ' Is that the right folder for it?' : ` Try ${this.way(f)} instead.`; }
    return this.err(`${w}: there is no ${name} here.${tip}`);
  }
  find(name, n = this.fs, p = []) { if (!name) return null; if (Object.hasOwn(n, name)) return [...p, name]; for (const k in n) if (typeof n[k] === 'object') { const r = this.find(name, n[k], [...p, k]); if (r) return r; } return null; }
  way(p) { return p.length === 1 && this.cwd.length === 1 ? '../' + p[0] : p.length === 1 && !this.cwd.length ? p[0] : this.path(p); }
  complete() {
    const w = this.i.value.split(' '), last = w.pop();
    let pool;
    if (!w.length) pool = ['ls', 'cat', 'cd', 'cp', 'mv', 'rm', 'mkdir', 'pwd', 'echo', 'clear', 'help', ...Object.keys(this.cmds)];
    else { const cut = last.lastIndexOf('/') + 1, dir = this.get(this.resolve(last.slice(0, cut))); pool = dir && typeof dir === 'object' ? Object.keys(dir).map(k => last.slice(0, cut) + k + (typeof dir[k] === 'object' ? '/' : '')) : []; if (!last.slice(cut).startsWith('.')) pool = pool.filter(k => !k.slice(cut).startsWith('.')); }
    const m = pool.filter(k => k.startsWith(last)); if (!m.length) return;
    let pre = m[0]; for (const k of m) while (!k.startsWith(pre)) pre = pre.slice(0, -1);
    this.i.value = [...w, pre].join(' ') + (m.length === 1 && !pre.endsWith('/') ? ' ' : ''); if (m.length > 1 && pre === last) this.print(m.join('   '), 'dim');
  }
  run(line) {
    line = line.trim(); this.print(`${this.path()} $ ${line}`, 'echo'); if (!line) return;
    this.hist.push(line); this.hi = this.hist.length;
    let [c, ...a] = line.replace(/\\/g, '/').split(/\s+/); c = c.toLowerCase();
    a = a.map(x => x.replace(/^["']|["']$/g, ''));
    if (Object.hasOwn(LEGACY, c)) this.legacy(c);
    const real = Object.hasOwn(LEGACY, c) ? LEGACY[c] : c, n0 = this.o.childElementCount;
    const f = Object.hasOwn(this.cmds, real) ? this.cmds[real] : Object.hasOwn(Term.base, real) ? Term.base[real] : null;
    let ok = false;
    if (!f) { this.print(`${c}: command not found. Type help to see what works.`, 'err'); sfx.bad(); }
    else ok = f.call(this, a, line) !== false;
    this.prompt();
    const out = real === 'clear' ? '' : [...this.o.children].slice(n0).map(x => x.textContent).join('\n');
    this.onCmd({ cmd: real, args: a, ok, line, out, cwd: this.path(), term: this });
  }
  legacy(c) {
    if (S.legacy.includes(c)) return; S.legacy.push(c); save();
    this.print(S.legacy.length === 5 ? 'LEGACY CODE ACCEPTED. That is five. Old Guard medal awarded.' : `LEGACY CODE ACCEPTED: ${c}. People typed that in the 1980s. (${S.legacy.length} found)`, 'gold'); sfx.win();
  }
  err(t) { this.print(t, 'err'); sfx.bad(); return false; }
}
const readOnly = p => p[0] === 'rom';
Term.base = {
  help() {
    const cut = l => [l.slice(0, 16).trim(), l.slice(16).trim()];
    this.table([['ls', 'list what is in this folder'], ['ls -a', 'list everything, hidden files too'], ['cat FILE', 'read a file'], ['cd FOLDER', 'go into a folder'], ['cd ..', 'go back up'], ['cp FILE PLACE', 'copy a file'], ['mv FILE PLACE', 'move or rename'], ['rm FILE', 'delete a file'], ['mkdir NAME', 'make a folder'], ['pwd', 'where am I?'], ['clear', 'wipe the screen'], ...this.helpExtra.map(cut)]);
    this.print('\nTab finishes a word for you. The up arrow brings back old commands.');
  },
  ls(a) {
    const all = a.some(x => /^-\w*a/.test(x) || x === '/a'), t = a.find(x => !/^-/.test(x) && x !== '/a'), n = this.get(this.resolve(t));
    if (n === undefined) return this.err(`ls: there is no ${t} here`);
    if (typeof n === 'string') return this.print(t);
    const k = Object.keys(n).filter(x => all || !x.startsWith('.')).sort();
    this.print(k.length ? k.map(x => typeof n[x] === 'object' ? x + '/' : x).join('\n') : '(empty)');
  },
  cat(a) {
    if (!a[0]) return this.err('cat: which file? Try: cat orders.txt'); const n = this.get(this.resolve(a[0]));
    if (n === undefined) return this.lost('cat', a[0]);
    if (typeof n === 'object') return this.err(`cat: ${a[0]} is a folder. Use cd to go inside.`); this.print(P(n));
  },
  cd(a) {
    if (!a[0]) { this.cwd = []; return; } const p = this.resolve(a[0]), n = this.get(p);
    if (n === undefined) return this.lost('cd', a[0]); if (typeof n === 'string') return this.err(`cd: ${a[0]} is a file, not a folder. Use cat to read it.`); this.cwd = p;
  },
  pwd() { this.print(this.path()); },
  cp(a, _, mv) {
    const w = mv ? 'mv' : 'cp'; if (a.length < 2) return this.err(`${w}: needs two things: what, then where. Like: ${w} note.txt ../boot`);
    const s = this.resolve(a[0]), n = this.get(s); if (n === undefined) return this.lost(w, a[0]);
    if (typeof n === 'object') return this.err(`${w}: that is a whole folder. One file at a time, please.`);
    let d = this.resolve(a[1]); const t = this.get(d); if (t !== undefined && typeof t === 'object') d = [...d, s[s.length - 1]];
    if (t === undefined && !/\/\w/.test(a[1])) { const nm = a[1].replace(/^[./]+/, ''), f = this.find(nm); if (f && typeof this.get(f) === 'object') return this.err(`${w}: almost. The ${nm} folder isn't inside ${this.path()}. From here it is ${this.way(f)}${this.cwd.length ? ' (two dots, a slash, then the name)' : ''}.`); }
    if (readOnly(d) || (mv && readOnly(s))) return this.err(`${w}: that is Read-Only Memory. Read. Only.`);
    if (this.path(d) === this.path(s)) return this.err(`${w}: that is the same place`);
    const par = this.get(d.slice(0, -1)); if (!par || typeof par !== 'object' || !d.length) return this.err(`${w}: there is no folder ${a[1]}`);
    par[d[d.length - 1]] = n; if (mv) delete this.get(s.slice(0, -1))[s[s.length - 1]]; this.print(`${mv ? 'moved' : 'copied'} ${a[0]} to ${this.path(d)}`);
  },
  mv(a) { return Term.base.cp.call(this, a, '', true); },
  rm(a) {
    const t = a.find(x => !/^-/.test(x)); if (!t) return this.err('rm: remove what?'); const p = this.resolve(t), n = this.get(p);
    if (!p.length) return this.err('rm: you want to delete the entire base. No.'); if (n === undefined) return this.lost('rm', t);
    if (readOnly(p)) { this.err('rm: DENIED. This is ROM: Read-Only Memory. You can read it. That is all you can do.'); return false; }
    if (typeof n === 'object') return this.err(`rm: ${t} is a folder. Leave the furniture alone.`);
    if (/keycard|orders|diary/.test(p[p.length - 1])) return this.err('rm: you still need that one. (On a real computer, nobody would stop you.)');
    delete this.get(p.slice(0, -1))[p[p.length - 1]]; this.print(`deleted ${t}`);
  },
  mkdir(a) { if (!a[0]) return this.err('mkdir: needs a name'); const p = this.resolve(a[0]), par = this.get(p.slice(0, -1)); if (!par || typeof par !== 'object' || readOnly(p)) return this.err('mkdir: not there'); if (this.get(p) !== undefined) return this.err('mkdir: that already exists'); par[p[p.length - 1]] = {}; this.print('made ' + a[0]); },
  echo(a) { this.print(a.join(' ')); },
  clear() { this.o.innerHTML = ''; },
  whoami() { this.print(P('{agent}, {agency}. White hat. Allegedly.')); },
  ver() { this.print(P('{handler} OS version 3.3, 1987. Do not laugh.')); },
  date() { this.print(new Date().toString()); },
  sudo() { this.print('Nice try. sudo means "do this as the boss", and you are not the boss.'); return false; },
  python() { this.print('Python is loaded on a different screen. You will get there.'); },
  history() { this.print(this.hist.map((h, i) => `${i + 1}  ${h}`).join('\n')); },
  exit() { this.print('There is no exit. There is only the mission.'); },
  win() { this.print('This is not Windows.'); }, hack() { this.print('Films have lied to you. It is mostly reading.'); }
};
