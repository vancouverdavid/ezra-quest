/* Cold Boot - screens */
const App = { mi: 0, si: 0, term: null, termFor: null, used: 0, run: 0 };
const app = $('#app'), dlg = $('#dlg');
const sid = (m, s) => m.id + '.' + s.id, isDone = (m, s) => !!S.done[sid(m, s)], mDone = m => m.steps.every(s => isDone(m, s));
const open = i => S.open || i === 0 || mDone(M[i > CORE ? CORE - 1 : i - 1]);
const nextUp = () => { const i = M.findIndex(m => !mDone(m)); return i < 0 ? null : [i, M[i].steps.findIndex(s => !isDone(M[i], s))]; };
const rank = () => { let r = 'Recruit'; for (const m of M.slice(0, CORE)) if (mDone(m)) r = m.rank; else break; const b = M.slice(CORE).filter(mDone).length; return r === 'White Hat' && b ? ['', 'Senior White Hat', 'Chief White Hat', 'Legendary White Hat'][b] : r; };

function face(mood = 'idle') {
  const e = { idle: '<path d="M30 42h14M60 42h14"/>', ok: '<path d="M30 46q7-10 14 0M60 46q7-10 14 0"/>', bad: '<path d="M30 38l14 6M74 38l-14 6"/>' }[mood], m = { idle: '<path d="M42 60h20"/>', ok: '<path d="M40 58q12 10 24 0"/>', bad: '<path d="M42 63q10-8 20 0"/>' }[mood];
  return `<svg class="face" viewBox="0 0 104 112" aria-hidden="true"><rect x="8" y="8" width="88" height="76" rx="10" fill="#b9ad8a"/><path d="M8 72h88v2a10 10 0 0 1-10 10H18A10 10 0 0 1 8 74z" fill="#958a6a"/><rect x="18" y="18" width="68" height="52" rx="8" fill="#0f1f1c"/><g fill="none" stroke="${mood === 'bad' ? '#ff6a3d' : '#d9f2dd'}" stroke-width="5" stroke-linecap="round">${e}${m}</g><rect x="34" y="84" width="36" height="8" fill="#7d7356"/><rect x="16" y="92" width="72" height="14" rx="4" fill="#b9ad8a"/><rect x="22" y="97" width="34" height="4" fill="#20261c"/><circle cx="78" cy="99" r="3" fill="#ff6a3d"/><path d="M70 8l12-6 2 6z" fill="#ff6a3d"/></svg>`;
}
const talk = (html, mood) => `<div class="talk">${face(mood)}<div class="bubble" aria-live="polite">${html}</div></div>`;

/* ---------- home ---------- */
const ART = [
  '<rect x="70" y="46" width="80" height="54" rx="6" fill="#b9ad8a"/><rect x="78" y="53" width="64" height="36" rx="4" fill="#0f1f1c"/><path d="M86 62h22M86 70h36M86 78h14" stroke="#d9f2dd" stroke-width="3"/><rect x="58" y="100" width="104" height="8" fill="#6b5a3e"/><rect x="186" y="42" width="22" height="42" rx="4" fill="#7f8a86"/><rect x="190" y="48" width="14" height="10" fill="#ff6a3d"/>',
  '<rect x="78" y="44" width="84" height="62" rx="5" fill="#20302c"/><path d="M66 54h12M66 66h12M66 78h12M66 90h12M162 54h12M162 66h12M162 78h12M162 90h12" stroke="#f4c95d" stroke-width="4"/><rect x="98" y="58" width="44" height="34" rx="3" fill="#8fa3a0"/><path d="M104 66h20M104 74h30" stroke="#20302c" stroke-width="3"/>',
  '<path d="M52 108l24-50 24 50" fill="none" stroke="#8fa3a0" stroke-width="5"/><path d="M50 34a34 34 0 0 0 48 34z" fill="#ecdcb4"/><path d="M74 52l16-18" stroke="#ff6a3d" stroke-width="4"/><rect x="128" y="54" width="86" height="44" rx="5" fill="#0f1f1c"/><path d="M134 76h8v-12h10v24h10V64h10v24h10V70h10v6h12" fill="none" stroke="#d9f2dd" stroke-width="3"/>',
  '<rect x="96" y="38" width="52" height="70" rx="5" fill="#a8452b"/><rect x="104" y="46" width="36" height="14" rx="2" fill="#0f1f1c"/><circle cx="112" cy="53" r="3" fill="#ff6a3d"/><circle cx="130" cy="53" r="3" fill="#ff6a3d"/><rect x="108" y="70" width="28" height="26" fill="#3b1b12"/><path d="M115 84h13v11h-13z" fill="#eef5f1"/><path d="M96 100H40V70M148 100h54V70" fill="none" stroke="#f4c95d" stroke-width="3"/><rect x="28" y="50" width="24" height="20" rx="3" fill="#8fa3a0"/><rect x="190" y="50" width="24" height="20" rx="3" fill="#8fa3a0"/>',
  '<rect x="44" y="30" width="152" height="72" rx="4" fill="#2b5a5c"/><path d="M60 62q14-20 34-10l8 14-14 18q-20 0-28-22zM122 48q26-12 54 6l-8 18-30-4zM132 78l18 2-4 14z" fill="#ecdcb4"/><path d="M76 62Q120 26 164 62" fill="none" stroke="#ff6a3d" stroke-width="4" stroke-dasharray="7 5"/>',
  '<rect x="48" y="30" width="40" height="78" rx="3" fill="#59655f"/><rect x="100" y="30" width="40" height="78" rx="3" fill="#59655f"/><rect x="152" y="30" width="40" height="78" rx="3" fill="#59655f"/><path d="M54 42h28M54 56h28M54 70h28M54 84h28M106 42h28M106 56h28M106 70h28M106 84h28M158 42h28M158 56h28M158 70h28M158 84h28" stroke="#0f1f1c" stroke-width="8"/><path d="M57 42h4M57 70h4M109 56h4M109 84h4M161 42h4M161 84h4" stroke="#ff6a3d" stroke-width="4"/>',
  '<path d="M24 108V66a50 50 0 0 1 192 0v42" fill="#2c241c"/><rect x="84" y="62" width="56" height="30" rx="7" fill="#9aa66f"/><rect x="118" y="67" width="16" height="13" rx="3" fill="#0f1f1c"/><circle cx="127" cy="73" r="3" fill="#d9f2dd"/><rect x="78" y="90" width="68" height="16" rx="8" fill="#20261c"/><path d="M140 72h20" stroke="#8fa3a0" stroke-width="5"/><circle cx="182" cy="92" r="14" fill="#111615"/><path d="M190 80q8-10 12-2" stroke="#ecdcb4" stroke-width="3" fill="none"/><circle cx="203" cy="79" r="4" fill="#ff6a3d"/>',
  '<rect x="30" y="20" width="180" height="88" fill="#6f9a99"/><ellipse cx="174" cy="50" rx="15" ry="18" fill="#c8402a"/><path d="M174 68v10" stroke="#20261c" stroke-width="2"/><g transform="rotate(38 100 92)"><rect x="93" y="40" width="14" height="50" rx="4" fill="#f4c95d"/><rect x="90" y="36" width="20" height="10" rx="3" fill="#ff6a3d"/></g><rect x="76" y="78" width="48" height="30" rx="9" fill="#e9b93f"/><rect x="66" y="98" width="68" height="10" rx="3" fill="#39412f"/>',
  '<rect x="80" y="26" width="80" height="82" rx="5" fill="#4a4436"/><rect x="90" y="36" width="60" height="36" rx="4" fill="#0b0f0d"/><path d="M100 50l14 6M140 50l-14 6" stroke="#ff6a3d" stroke-width="5" stroke-linecap="round"/><path d="M92 84h56M92 94h40" stroke="#2a261d" stroke-width="4"/><path d="M30 20q30 20 50 14M210 20q-26 24-50 16" stroke="#8b8068" stroke-width="2" fill="none"/>',
  '<rect x="150" y="24" width="50" height="44" rx="25" fill="#16323c"/><path d="M182 32a14 14 0 1 0 4 24 17 17 0 0 1-4-24z" fill="#ecdcb4"/><rect x="40" y="62" width="86" height="46" fill="#8b6f3f"/><path d="M40 77h86M40 92h86" stroke="#4f412b" stroke-width="3"/><path d="M76 70h14M76 85h14M76 100h14" stroke="#f4c95d" stroke-width="4"/><path d="M58 62V40h24" stroke="#20261c" stroke-width="5" fill="none"/><path d="M72 40h24l8 14H64z" fill="#ff6a3d"/>',
  '<rect x="72" y="28" width="96" height="80" rx="6" fill="#7f8a86"/><circle cx="120" cy="68" r="26" fill="#39412f"/><circle cx="120" cy="68" r="17" fill="#ecdcb4"/><path d="M120 68l9-11" stroke="#c8402a" stroke-width="5" stroke-linecap="round"/><path d="M80 44v12M80 80v12" stroke="#39412f" stroke-width="7"/><rect x="188" y="50" width="30" height="22" rx="2" fill="#ecdcb4"/><path d="M188 50l15 13 15-13" fill="none" stroke="#a8452b" stroke-width="3"/>',
  '<rect x="24" y="22" width="192" height="86" fill="#24464f"/><path d="M84 50h72" stroke="#8fa3a0" stroke-width="6"/><rect x="104" y="42" width="32" height="20" rx="7" fill="#39412f"/><circle cx="128" cy="52" r="4" fill="#d9f2dd"/><ellipse cx="86" cy="42" rx="22" ry="4" fill="#ecdcb4"/><ellipse cx="154" cy="42" rx="22" ry="4" fill="#ecdcb4"/><path d="M30 86q26-34 40-8t30-2 28 2 28-1 54 0" fill="none" stroke="#f4c95d" stroke-width="4"/>'
];
const room = (i, art) => `<svg viewBox="0 0 240 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="240" height="122" fill="#6c6a4e"/><rect width="240" height="22" fill="#57563f"/><path d="M112 0h16l46 122H66z" fill="#f4e3a2" opacity=".17"/><path d="M106 0h28l-5 9h-18z" fill="#20261c"/>${art}<rect y="108" width="240" height="14" fill="#3c3a2b"/></svg>`;
function home() {
  App.run++; document.title = 'Cold Boot'; S.at = null; save();
  const core = M.slice(0, CORE), n = core.filter(mDone).length, nx = nextUp(), all = n === CORE, lab = S.open || mDone(M[1]);
  app.innerHTML = `<header class="sky"><svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#eef5f1"><circle cx="620" cy="50" r="2"/><circle cx="700" cy="110" r="1.6"/><circle cx="820" cy="40" r="2.2"/><circle cx="960" cy="90" r="1.6"/><circle cx="1090" cy="50" r="2"/><circle cx="480" cy="30" r="1.6"/><circle cx="300" cy="24" r="1.6"/></g><path d="M0 330L150 262l100 44 140-70 170 60 120-66 130 90L980 130l220 190v80H0z" fill="#5d8a8a"/><path d="M980 130l-62 56 34-8 24 20 26-18 40 12z" fill="#eef5f1"/><path d="M0 400v-60q200-50 420-14t420-20 360 24v70z" fill="#2f4a41"/><path d="M0 400v-34q300-34 640-10t560-10v54z" fill="#1f332b"/><g fill="#172820"><path d="M60 366l22-66 22 66zM120 372l18-54 18 54zM1080 362l24-74 24 74zM1140 366l20-60 20 60zM560 366l16-48 16 48z"/></g><g transform="translate(850 238)"><path d="M-8 118L0 30l26 0 8 88z" fill="#8fa3a0"/><path d="M-62-34a72 72 0 0 0 112 78z" fill="#ecdcb4"/><path d="M-62-34a72 72 0 0 0 112 78q-66 4-112-78z" fill="#c9b78c"/><path d="M-6 4l44-52" stroke="#39412f" stroke-width="6"/><circle cx="40" cy="-50" r="8" fill="#ff6a3d"/></g><path d="M690 400v-44a34 34 0 0 1 68 0v44z" fill="#8b8068"/><path d="M700 400v-40a24 24 0 0 1 48 0v40z" fill="#f4c95d"/></svg>
  <div class="hero"><h1>Cold Boot</h1><p>${all ? T(`{agency} is fully operational. ${nx ? 'The lower levels are open' : 'Every last room is lit. Take a bow'}, ${rank()} {agent}.`) : T(`${n} of 9 rooms online at {agency}. ${n ? 'Keep going' : 'Welcome'}, ${rank()} {agent}.`)}</p><button id="go">${all && !S.shown ? 'Watch your debrief' : all && nx ? 'New mission: ' + M[nx[0]].name : all ? 'See your commission' : S.done['m1.power'] ? 'Continue: ' + M[nx[0]].name : 'Report for duty'}</button></div>
  <div class="tools"><button class="quiet" data-x="manual">Field manual</button><button class="quiet" data-x="settings">Settings</button></div></header>
  <main class="earth"><div class="bunker">${M.map((m, i) => { const d = mDone(m), o = open(i), k = m.steps.filter(s => isDone(m, s)).length, c = m.steps.filter(s => S.clean[sid(m, s)]).length; return `<button class="room ${d ? 'lit' : o ? 'now' : 'lock'}" data-m="${i}" ${o ? '' : 'aria-disabled="true"'}>${room(i, ART[i])}${d ? `<em>${c === m.steps.length ? 'No hints used' : 'Online'}</em>` : o && k ? `<em>${k} of ${m.steps.length}</em>` : ''}<span><b>${m.name}</b><small>${o ? m.about : m.bonus ? 'Opens after Final op' : 'No power yet'}</small></span></button>`; }).join('')}
  <button class="room wide ${all || S.open ? S.shown ? 'lit' : 'now' : 'lock'}" data-x="show">${room(0, '<rect x="62" y="22" width="116" height="66" fill="#eef5f1"/><path d="M74 76l24-30 18 18 14-12 34 24z" fill="#5d8a8a"/><circle cx="152" cy="38" r="7" fill="#ff6a3d"/><path d="M120 108l-16-18h32z" fill="#20261c"/><path d="M30 108V92h20v16M190 108V92h20v16" fill="#a8452b"/>')}<span><b>The debrief</b><small>${all || S.open ? 'A short show about what you learned and what it is for' : 'Opens after Final op'}</small></span></button>
  <button class="room wide ${lab ? 'lit' : 'lock'}" data-x="lab">${room(0, '<rect x="24" y="78" width="192" height="10" fill="#6b5a3e"/><path d="M36 88v20M204 88v20" stroke="#4f412b" stroke-width="8"/><rect x="46" y="50" width="46" height="28" rx="3" fill="#0f1f1c"/><path d="M52 58h18M52 66h28" stroke="#d9f2dd" stroke-width="3"/><path d="M120 78l10-34h10l-4 34zM156 78V52h34v26z" fill="#9aa66f"/><circle cx="173" cy="64" r="7" fill="#ff6a3d"/>')}<span><b>The workshop</b><small>${lab ? 'Your own programs. No orders, no marks, no pigeons.' : 'Opens after Inside the chip'}</small></span></button></div></main>`;
  $('#go').onclick = () => !all ? go(...nx) : !S.shown ? debriefShow() : nx ? go(...nx) : commission();
  app.onclick = e => {
    const b = e.target.closest('[data-m],[data-x]'); if (!b) return;
    if (b.classList.contains('lock')) { sfx.bad(); return; }
    if (b.dataset.m) { const i = +b.dataset.m, f = M[i].steps.findIndex(s => !isDone(M[i], s)); go(i, Math.max(0, f)); }
    else ({ manual, settings, lab: workshop, show: () => debriefShow(), cert: commission })[b.dataset.x]();
  };
  scrollTo(0, 0);
}

/* ---------- sign-up ---------- */
const GEN = {
  agent: [['Silent', 'Arctic', 'Iron', 'Midnight', 'Rogue', 'Turbo', 'Phantom', 'Static', 'Copper', 'Lucky'], ['Otter', 'Falcon', 'Moose', 'Viper', 'Waffle', 'Kestrel', 'Badger', 'Comet', 'Orca', 'Raven']],
  agency: [['Northern', 'Maple', 'Granite', 'Hidden', 'Polar', 'Cedar'], ['Shield', 'Signal Corps', 'Watch', 'Cipher Unit', 'Bureau', 'Lantern']],
  handler: [['Sergeant', 'Major', 'Colonel', 'Captain', 'Auntie'], ['Static', 'Kilobyte', 'Floppy', 'Beep', 'Rust', 'Toaster']],
  villain: [['Dr.', 'Baron', 'Count', 'Madame', 'Lord'], ['Glitch', 'Malware', 'Popup', 'Nullbyte', 'Lagspike', 'Spam']]
};
function enlist(edit) {
  const q = [['agent', 'Your call sign', 'What we will call you.'], ['agency', 'Your agency', 'The good guys. You work here now.'], ['handler', 'Your handler', 'A military computer from 1987, with opinions.'], ['villain', 'Your enemy', 'Nobody has ever seen them.']];
  app.innerHTML = `<main class="sheet"><form class="paper" id="ef"><h2>${edit ? 'Change the names' : 'Top secret'}</h2><p>${edit ? 'Your progress stays as it is.' : 'You have been selected for white hat training. White hats break into computers for the good guys, with permission. Fill in this form, then eat it.'}</p>${q.map(([k, l, d]) => `<label class="f" for="n-${k}">${l}<span>${d}</span><div class="pick"><input id="n-${k}" maxlength="22" required autocomplete="off" value="${esc((S.names && S.names[k]) || (k === 'agent' ? '' : DEFAULTS[k]))}"><button type="button" class="quiet" data-g="${k}" aria-label="Random ${l.toLowerCase()}">Random</button></div></label>`).join('')}<div class="acts"><button>${edit ? 'Save' : 'Join up'}</button></div></form></main>`;
  app.onclick = e => { const g = e.target.closest('[data-g]'); if (g) { const r = a => a[Math.floor(Math.random() * a.length)], [a, b] = GEN[g.dataset.g]; $('#n-' + g.dataset.g).value = r(a) + ' ' + r(b); sfx.key(); } };
  $('#ef').onsubmit = e => { e.preventDefault(); S.names = {}; for (const [k] of q) S.names[k] = $('#n-' + k).value.trim() || DEFAULTS[k]; save(); sfx.win(); home(); };
  scrollTo(0, 0);
}

/* ---------- missions ---------- */
function go(i, j) {
  App.run++; App.mi = i; App.si = j; scene.skip = false; const m = M[i]; document.title = m.name + ' - Cold Boot';
  if (!S.signed[m.id]) return warrant(m);
  S.at = [i, j]; save(); step();
}
function warrant(m) {
  app.innerHTML = `<main class="sheet"><div>${talk(T(m.brief))}<div class="paper"><h2>${m.name}</h2><p>${m === M[0] ? 'White hat hackers use the same tricks as criminals. One thing makes them different: somebody who owns the computer gave them permission, in writing. You sign one of these before every mission, and you stay inside it.' : T('Authorization for {agent}, issued by {agency}.')}</p><div class="scope"><div><h3>You may touch</h3><ul>${m.scope.map(x => `<li>${T(x)}</li>`).join('')}</ul></div><div><h3>Off limits</h3><ul>${m.out.map(x => `<li>${T(x)}</li>`).join('')}</ul></div></div><div class="acts"><button id="sign">${T('Sign as {agent}')}</button><button class="quiet" id="bk">Back to base</button></div></div></div></main>`;
  app.onclick = null; $('#bk').onclick = home; $('#sign').focus({ preventScroll: true });
  $('#sign').onclick = () => { S.signed[m.id] = 1; save(); sfx.win(); go(App.mi, App.si); };
  scrollTo(0, 0);
}
App.outOfBounds = what => {
  dlg.className = 'alarm'; dlg.innerHTML = `<h2>Out of bounds</h2><p>${T(`${esc(what)} doesn't belong to {agency}, and nobody who owns it said yes. Being able to see it doesn't make it yours to poke.`)}</p><p>In real life, this is the moment a white hat stops being one. Canada's Criminal Code has a section for it.</p><p>Mission suspended. Read your authorization again.</p><button id="ob">Fine. Show me the paperwork</button>`;
  sfx.off(); dlg.showModal(); $('#ob').onclick = () => dlg.close(); dlg.onclose = () => { dlg.onclose = null; dlg.className = ''; delete S.signed[M[App.mi].id]; App.termFor = null; save(); go(App.mi, App.si); };
};
function step() {
  const m = M[App.mi], s = m.steps[App.si], tok = ++App.run; App.used = 0; let won = false;
  app.innerHTML = `<div class="play"><header class="bar"><button class="quiet" id="bk">Base</button><h2>${m.name}</h2><div class="pips" role="group" aria-label="Steps">${m.steps.map((x, k) => `<button data-s="${k}" class="${k === App.si ? 'c' : isDone(m, x) ? 'd' : ''}" ${isDone(m, x) || k === App.si || S.open || (k && isDone(m, m.steps[k - 1])) ? '' : 'disabled'} aria-label="Step ${k + 1}: ${x.title}">${k + 1}</button>`).join('')}</div><button class="quiet" id="mn">Field manual</button></header>
  <aside class="side"><div id="tk">${talk(T(s.say))}</div><section class="paper" id="job"></section>${s.tools ? `<dl class="cmds">${s.tools.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}</aside><main class="stage ${s.kind === 'term' ? 'flush' : ''}" id="stage"></main></div>`;
  const stage = $('#stage'), job = $('#job');
  const paint = () => {
    job.className = 'paper';
    job.innerHTML = `<h3>${s.title}</h3><p>${T(s.task)}</p>${s.know ? `<div class="know">${T(s.know)}</div>` : ''}${s.hints.slice(0, App.used).map(h => `<p class="hint">${esc(typeof h === 'function' ? h(App.term) : h)}</p>`).join('')}<div class="acts">${App.used < s.hints.length ? `<button class="quiet" id="hn">${App.used ? 'Another hint' : 'Hint'} (${s.hints.length - App.used} left)</button>` : ''}</div>`;
    const h = $('#hn'); if (h) h.onclick = () => { App.used++; paint(); ($('#hn') || job).focus?.(); };
  };
  paint();
  const api = { hints: paint,
    say: (t, mood) => { if (tok === App.run) $('#tk').innerHTML = talk(t, mood); },
    win: html => {
      if (won || tok !== App.run) return; won = true;
      const k = sid(m, s), last = App.si === m.steps.length - 1; if (!S.done[k] && !App.used) S.clean[k] = 1; S.done[k] = 1; save(); sfx.win();
      api.say(html, 'ok'); $(`.pips [data-s="${App.si}"]`).classList.add('d'); const nb = $(`.pips [data-s="${App.si + 1}"]`); if (nb) nb.disabled = false;
      job.className = 'paper won'; job.innerHTML = `<h3>${last ? 'Mission complete' : 'Done'}</h3><p>${App.used ? 'Got there with a little help. That counts.' : 'Solved without a single hint.'}</p><div class="acts"><button id="nx">${last ? (App.mi === CORE - 1 ? 'Finish' : 'Restore the room') : 'Next: ' + m.steps[App.si + 1].title}</button></div>`;
      $('#nx').onclick = () => last ? debrief(m) : go(App.mi, App.si + 1);
      later(job, () => { $('#nx')?.focus({ preventScroll: innerWidth > 820 }); }, 700);
    }
  };
  $('#bk').onclick = home; $('#mn').onclick = manual;
  app.onclick = e => { const b = e.target.closest('.pips button'); if (b) go(App.mi, +b.dataset.s); };
  if (s.kind === 'widget') W[s.w](stage, api);
  else if (s.kind === 'term') terminal(m, s, stage, api, tok);
  else coder(m, s, stage, api, tok);
  scrollTo(0, 0);
}
function terminal(m, s, stage, api, tok) {
  let fresh = App.termFor !== m.id;
  if (fresh) { App.fs = m.term.fs(); App.cwd = []; App.termFor = m.id; m.term.prep?.(App.fs, App.si); }
  const t = App.term = new Term(stage, { fs: App.fs, cmds: m.term.cmds, helpExtra: m.term.extra, onCmd: ev => { App.cwd = t.cwd; if (tok !== App.run) return; if (s.done(ev)) api.win(T(s.win)); else if (App.used) api.hints(); } });
  t.cwd = App.cwd; t.prompt(); t.print(P(`{handler} OS. Type help for a list of commands.`), 'dim'); if (innerWidth > 820) t.i.focus();
}

/* ---------- code editor ---------- */
const KW = /\b(and|break|continue|def|elif|else|False|for|from|if|import|in|None|not|or|return|True|while)\b/;
const paintCode = s => s.split(/("[^"\n]*"?|'[^'\n]*'?|#[^\n]*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/).map((t, i) => i % 2 ? `<span class="${t[0] === '#' ? 'm' : /["']/.test(t[0]) ? 's' : /\d/.test(t[0]) ? 'n' : KW.test(t) ? 'k' : ''}">${esc(t)}</span>` : esc(t)).join('');
function editor(host, val, onChange, onRun) {
  const d = el(`<div class="ed"><div class="no" aria-hidden="true"></div><div class="in"><pre aria-hidden="true"></pre><textarea id="code" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off" aria-label="Python code. Press Escape, then Tab, to leave the editor."></textarea></div></div>`); host.append(d);
  const a = $('textarea', d), p = $('pre', d), no = $('.no', d); let bad = null, esc1 = false; a.value = val;
  const draw = () => { p.innerHTML = paintCode(a.value) + '\n'; const n = a.value.split('\n').length; no.innerHTML = Array.from({ length: n }, (_, i) => i + 1 === bad ? `<b>${i + 1}</b>` : i + 1).join('\n'); d.style.height = Math.max(280, Math.min(560, n * 25.6 + 60)) + 'px'; sync(); };
  const sync = () => { p.scrollTop = a.scrollTop; p.scrollLeft = a.scrollLeft; no.scrollTop = a.scrollTop; };
  const ins = t => { if (!document.execCommand('insertText', false, t)) { a.setRangeText(t, a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); } };
  a.oninput = () => { bad = null; draw(); onChange(a.value); }; a.onscroll = sync;
  a.onkeydown = e => {
    if (e.key === 'Escape') { esc1 = true; return; }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); return onRun(); }
    const st = a.selectionStart, ls = a.value.lastIndexOf('\n', st - 1) + 1, line = a.value.slice(ls, st);
    if (e.key === 'Tab' && !esc1) {
      e.preventDefault(); const en = a.selectionEnd;
      if (e.shiftKey || a.value.slice(st, en).includes('\n')) { const le = a.value.indexOf('\n', en) < 0 ? a.value.length : a.value.indexOf('\n', en), blk = a.value.slice(ls, le), nw = blk.split('\n').map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : l ? '    ' + l : l).join('\n'); a.setSelectionRange(ls, le); ins(nw); a.setSelectionRange(nw.includes('\n') ? ls : Math.max(ls, st - (blk.length - nw.length)), nw.includes('\n') ? ls + nw.length : Math.max(ls, st - (blk.length - nw.length))); }
      else ins(' '.repeat(4 - line.length % 4));
    } else if (e.key === 'Enter') { e.preventDefault(); ins('\n' + line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '')); a.scrollLeft = 0; }
    else if (e.key === 'Backspace' && st === a.selectionEnd && line && /^ +$/.test(line)) { e.preventDefault(); a.setSelectionRange(st - ((line.length - 1) % 4 + 1), st); document.execCommand('delete') || ins(''); }
    esc1 = false;
  };
  draw();
  return { get: () => a.value, set: v => { a.value = v; bad = null; draw(); onChange(v); }, mark: n => { bad = n; draw(); }, focus: () => a.focus({ preventScroll: true }) };
}
const varBoxes = v => v.length ? v.slice(0, 10).map(([k, x]) => `<div><small>${esc(k)}</small>${esc(x.length > 60 ? x.slice(0, 57) + '...' : x)}</div>`).join('') : '';

function coder(m, s, stage, api, tok) {
  const key = sid(m, s);
  stage.innerHTML = `<div class="code"><div id="cl"></div><div id="cr"><div id="vw"></div><div class="out" aria-label="Output"><pre id="ot">Output shows up here.</pre></div><div class="vars" id="vs"></div><div id="mg" aria-live="polite"></div></div></div>`;
  const ed = editor($('#cl'), S.code[key] ?? s.start, v => { S.code[key] = v; save(); }, () => run());
  $('#cl').append(el(`<div class="runbar"><button id="rn">Run</button><button id="sk" class="quiet" hidden>Skip to the end</button><button id="rs" class="quiet">Reset code</button><small>${/Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl'} + Enter also runs</small></div>`));
  const g = s.view ? board($('#vw'), ...s.view) : null; if (g) { g.cv.setAttribute('aria-label', 'Playback of what your program does'); s.cases[0]().draw(g); }
  let busy = false;
  const tell = (t, ok) => { $('#mg').innerHTML = `<div class="msg ${ok ? 'ok' : ''}">${esc(t)}</div>`; };
  const run = async () => {
    if (busy) return; busy = true; scene.skip = false; const src = ed.get(), live = () => tok === App.run;
    $('#rn').disabled = true; $('#sk').hidden = !g; $('#mg').innerHTML = ''; $('#vs').innerHTML = ''; ed.mark(null);
    const end = () => { if (live()) { busy = false; $('#rn').disabled = false; $('#sk').hidden = true; } };
    if (!codeLines(src).length) { tell('There is no program here yet, only peace and quiet.'); return end(); }
    for (let i = 0; i < s.cases.length; i++) {
      const c = s.cases[i](), r = await runPy(src, c.opts); if (!live()) return; r.src = src;
      $('#ot').textContent = r.out || '(your program printed nothing)'; $('#vs').innerHTML = varBoxes(r.vars);
      if (g && (!r.err || r.stopped)) { if (s.cases.length > 1) tell(`Test ${i + 1} of ${s.cases.length}`, true); if (c.play) await c.play(g); if (!live()) return; }
      let bad = r.err || c.check(r);
      if (!bad && s.max && codeLines(src).length > s.max) bad = `It works! But that took ${codeLines(src).length} lines, and the limit is ${s.max}. Let the loop do the typing.`;
      if (bad) { sfx.bad(); ed.mark(r.line); tell(bad); api.say(QUIPS[Math.floor(Math.random() * QUIPS.length)], 'bad'); return end(); }
    }
    tell(s.cases.length > 1 ? `Passed all ${s.cases.length} tests.` : 'It works.', true); end(); api.win(T(s.win));
  };
  $('#rn').onclick = run; $('#sk').onclick = () => { scene.skip = true; };
  $('#rs').onclick = () => { ed.set(s.start); ed.focus(); };
  if (innerWidth > 820) ed.focus();
}
const QUIPS = ['Not yet. Read the message under your output. It is on your side.', 'Everyone who ever wrote code has seen that screen. Most of them today.', 'Change one thing, run it again. That is the entire job.', 'Good. Now you know one way that does not work.', 'Try being the computer: read your code one line at a time, out loud.', 'I have seen worse. I have shipped worse.', 'Programmers spend half their time here. The other half is snacks.'];

/* ---------- after a mission ---------- */
function debrief(m) {
  const i = App.mi; App.termFor = null; if (i === CORE - 1) return commission(); if (m.bonus) return bonusDone(m);
  App.run++; app.innerHTML = `<main class="sheet"><div>${talk(T(['The base computer is back. That is me. You are welcome.', 'The chip has regrown. I will never ask you to be a computer again. Unless I get bored.', 'We can read their messages now. They do not know. Say nothing near the coffee machine.', 'The network is clean. We are on instant coffee until this is over, so please hurry.', 'We know where it went and how. Next, they come to us.', 'The server held. I did not doubt you, and I have deleted the logs that say otherwise.', 'Tunnels cleared. The robot has asked to be called Dave. I said no.', 'The sky is clear and the pigeons send their regards.'][i]), 'ok')}<div class="paper"><h2>${m.name}: room online</h2><p class="stamp">${m.rank}</p><p>${T(`Promoted. {agency} now lists you as <b>${m.rank} {agent}</b>.`)}</p><p>${i === 1 ? 'The workshop has opened too: a place to write programs nobody asked for.' : ''}</p><div class="acts"><button id="nm">Next mission: ${M[i + 1].name}</button><button class="quiet" id="bk">Back to base</button></div></div></div></main>`;
  app.onclick = null; $('#nm').onclick = () => go(i + 1, Math.max(0, M[i + 1].steps.findIndex(s => !isDone(M[i + 1], s)))); $('#bk').onclick = home; $('#nm').focus({ preventScroll: true }); scrollTo(0, 0);
}
function bonusDone(m) {
  const left = M.findIndex(x => x.bonus && !mDone(x)); App.run++;
  app.innerHTML = `<main class="sheet"><div>${talk(T({ m10: 'Nothing broke all night. That has never happened. I am suspicious and proud.', m11: 'The base has new passwords. All of them are four silly words, and none of them is "password".', m12: 'The floor is clean, the drone is steady and Relic is sulking. A perfect day.' }[m.id]), 'ok')}<div class="paper"><h2>${m.name}: done</h2><p class="stamp">${rank()}</p><p>${left < 0 ? T('That is every room in the building. There is nothing left down here to teach you, {agent}. Go and build something that is yours.') : T('{agency} has more work for you whenever you want it.')}</p><div class="acts">${left < 0 ? '<button id="lb">Open the workshop</button>' : `<button id="nm">Next: ${M[left].name}</button>`}<button class="quiet" id="bk">Back to base</button></div></div></div></main>`;
  app.onclick = null; $('#bk').onclick = home; if (left < 0) $('#lb').onclick = workshop; else $('#nm').onclick = () => go(left, Math.max(0, M[left].steps.findIndex(s => !isDone(M[left], s)))); scrollTo(0, 0);
}
function commission() {
  App.run++; const total = Object.keys(S.done).length, clean = Object.keys(S.clean).length;
  app.innerHTML = `<main class="sheet"><div class="paper"><h2>Commission</h2><p>${T('{agency} certifies that')}</p><p style="font:400 clamp(34px,6vw,54px)/1.1 var(--stencil);margin:8px 0">${T('{agent}')}</p><p>is a <b>${rank()}</b>, trusted with the keys because they know when not to use them.</p><p class="stamp" style="margin:20px 0">${rank()}</p><p>${total} tasks done, ${clean} without a hint.${S.legacy.length >= 5 ? ' Old Guard medal, for speaking fluent 1980s.' : ` ${S.legacy.length} of 5 legacy codes found. Somebody who used DOS might know the rest.`}</p><p>${T(S.ending === 'hire' ? 'Witnessed by {handler}, and by {villain}, who made the coffee.' : 'Witnessed by {handler}, who is not crying. It is condensation.')}</p>
  <h3 style="margin-top:28px">Now do it for real</h3><ol><li>Get <a href="https://thonny.org">Thonny</a>, a free Python editor made for beginners, and install it with a parent.</li><li>Open the workshop here, press Copy on a program, and paste it into Thonny. It runs. It is yours now.</li><li>On a Mac, open Terminal and try <code>ls</code>, <code>cd</code> and <code>ping</code>. They work. So does <code>rm</code>, and that one has no undo, so leave it alone.</li><li>A Raspberry Pi Pico is a tiny board that runs Python. Add a small motor and your code moves something in the real world. Start with a pointer. Work up to the turret.</li></ol><div class="acts"><button id="db">Watch your debrief</button><button class="quiet" id="lb">Open the workshop</button><button class="quiet" id="bk">Back to base</button></div></div></main>`;
  app.onclick = null; $('#bk').onclick = home; $('#db').onclick = () => debriefShow(); $('#lb').onclick = workshop; scrollTo(0, 0);
}

/* ---------- workshop ---------- */
function workshop() {
  const tok = ++App.run; S.lab = S.lab || { k: 0, c: LAB.map(x => x.c) };
  app.innerHTML = `<div class="play" style="grid-template-columns:minmax(0,1fr)"><header class="bar"><button class="quiet" id="bk">Base</button><h2>The workshop</h2><button class="quiet" id="mn">Field manual</button></header><main class="stage" style="margin:14px"><div class="tabs">${LAB.map((x, i) => `<button data-t="${i}" class="${i === S.lab.k ? 'on' : ''}">${x.n}</button>`).join('')}</div><div class="code"><div id="cl"></div><div><div class="out" style="min-height:280px;max-height:560px"><pre id="ot">Press Run. If the program asks a question, answer it here.</pre><div id="ak"></div></div><div class="vars" id="vs"></div><div id="mg" aria-live="polite"></div></div></div></main></div>`;
  let busy = false, resolve = null, rid = 0; const ed = editor($('#cl'), S.lab.c[S.lab.k], v => { S.lab.c[S.lab.k] = v; save(); }, () => run());
  $('#cl').append(el('<div class="runbar"><button id="rn">Run</button><button id="cp" class="quiet">Copy</button><button id="rs" class="quiet">Start again from the original</button><small id="cs">Saved as you type</small></div>'));
  const run = async () => {
    if (resolve) { rid++; const r = resolve; resolve = null; r('0'); }
    if (busy) { await wait(60); if (busy && !resolve) return; }
    const my = ++rid, ot = $('#ot'); busy = true; ot.textContent = ''; $('#mg').innerHTML = ''; $('#vs').innerHTML = ''; $('#ak').innerHTML = ''; ed.mark(null); let n = 0;
    const alive = () => my === rid && tok === App.run;
    const r = await runPy(ed.get(), {
      live: t => { if (!alive()) throw new Sk.builtin.RuntimeError('stop'); n += t.length; if (n > 20000) throw new Sk.builtin.RuntimeError('That printed far too much. Is there a loop that never ends?'); ot.append(t); ot.parentNode.scrollTop = 1e9; },
      input: p => new Promise(res => {
        if (!alive()) return res('0'); ot.append(p); resolve = res;
        $('#ak').innerHTML = '<form class="ask"><input id="ai" autocomplete="off" aria-label="Answer"><button>Enter</button></form>'; $('#ai').focus();
        $('#ak form').onsubmit = e => { e.preventDefault(); const v = $('#ai').value; $('#ak').innerHTML = ''; ot.append(v + '\n'); resolve = null; res(v); };
      })
    });
    busy = false; if (!alive()) return; $('#vs').innerHTML = varBoxes(r.vars);
    if (r.err) { sfx.bad(); ed.mark(r.line); $('#mg').innerHTML = `<div class="msg">${esc(r.err)}</div>`; } else { sfx.ok(); $('#mg').innerHTML = '<div class="msg ok">Finished.</div>'; }
  };
  $('#rn').onclick = run; $('#rs').onclick = () => ed.set(LAB[S.lab.k].c);
  $('#cp').onclick = () => { const say = t => { const c = $('#cs'); if (c) c.textContent = t; }; try { navigator.clipboard.writeText(ed.get()).then(() => say('Copied. Paste it into Thonny.'), () => say('Copying was blocked. Select it all and press Cmd + C.')); } catch (e) { say('Copying was blocked. Select it all and press Cmd + C.'); } };
  $('#bk').onclick = home; $('#mn').onclick = manual;
  app.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { S.lab.k = +b.dataset.t; save(); if (resolve) { const r = resolve; resolve = null; rid++; r('0'); } workshop(); } };
  scrollTo(0, 0);
}

/* ---------- dialogs ---------- */
function manual() {
  dlg.className = ''; dlg.innerHTML = `<h2>Field manual</h2><div class="pick"><input id="q" placeholder="Search" aria-label="Search the manual"><button id="cl0">Close</button></div><h3>Python on one page</h3><div class="cheat">${CHEAT.map(([a, b]) => `<div data-q><b>${a}</b><pre>${esc(b)}</pre></div>`).join('')}</div><h3>What the words mean</h3><dl class="terms">${TERMS.map(([a, b]) => `<div data-q><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  dlg.showModal(); $('#cl0').onclick = () => dlg.close(); $('#q').oninput = e => { const v = e.target.value.toLowerCase(); dlg.querySelectorAll('[data-q]').forEach(d => { d.hidden = !d.textContent.toLowerCase().includes(v); }); };
}
function settings() {
  dlg.className = ''; dlg.innerHTML = `<h2>Settings</h2><div class="acts"><button class="quiet" id="s1">Sound: ${S.sound ? 'on' : 'off'}</button><button class="quiet" id="s2">Change names</button><button class="quiet" id="s3">Commander's override: ${S.open ? 'on' : 'off'}</button><button class="quiet" id="s4">Erase everything</button></div><p style="margin-top:14px" id="sn">The override unlocks every mission and step. It is meant for officers inspecting the troops.</p><div class="acts"><button id="cl0">Close</button></div>`;
  if (!dlg.open) dlg.showModal(); let sure = false;
  $('#s1').onclick = () => { S.sound = !S.sound; save(); settings(); sfx.ok(); }; $('#s2').onclick = () => { dlg.close(); enlist(true); };
  $('#s3').onclick = () => { S.open = !S.open; save(); home(); settings(); };
  $('#s4').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Really? All progress goes'; return; } S = FRESH(); App.termFor = null; save(); dlg.close(); enlist(); };
  $('#cl0').onclick = () => dlg.close();
}
dlg.onclick = e => { if (e.target === dlg && !dlg.classList.contains('alarm')) dlg.close(); };

/* ---------- start ---------- */
const boot = d => { if (d && d.S) S = Object.assign(FRESH(), d.S); if (!S.names) enlist(); else if (S.at && M[S.at[0]] && S.signed[M[S.at[0]].id]) go(...S.at); else home(); };
window.claude?.hot?.snapshot?.(() => ({ S }));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
