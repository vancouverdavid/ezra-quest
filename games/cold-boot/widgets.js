/* Cold Boot - widgets: the hands-on puzzles. Each gets (host, api);
   api.win(text) finishes the step, api.say(text, mood) makes the handler talk. */
const W = {};
const node = (host, html) => { host.innerHTML = html; return host; };
const later = (host, f, ms) => setTimeout(() => { if (host.isConnected) f(); }, ms);

/* pull the breaker, watch the ROM do its job */
W.breaker = (host, api) => {
  node(host, `<div class="center"><div class="lever"><button id="pull" aria-label="Pull the main breaker"><i></i></button><p>Main breaker</p></div><pre class="crt boot" id="bootlog" aria-live="polite">No power.</pre></div>`);
  $('#pull', host).onclick = async e => {
    const b = e.currentTarget; if (b.classList.contains('on')) return; b.classList.add('on'); sfx.win();
    const log = $('#bootlog', host); log.textContent = '';
    for (const l of ['ROM: hello. I am 512 KB of read-only memory.', 'ROM: the CPU just woke up and knows nothing.', 'ROM: reading it the startup instructions...', '  1. count the memory ........ ok', '  2. find the keyboard ....... ok', '  3. find the drive .......... ok', '  4. load the system ......... PARTLY', '', P('System: this is {handler}. Who turned the lights on?')]) {
      if (!host.isConnected) return; log.textContent += l + '\n'; sfx.key(); await wait(calm() ? 60 : 420);
    }
    if (host.isConnected) api.win(T('A CPU can only follow instructions, so something has to give it the first ones. That something is the ROM: memory that keeps its contents with the power off.'));
  };
};

/* be the CPU */
W.cpu = (host, api) => {
  const deck = [
    { t: 0, list: [['LOAD 7', 'Put 7 in A'], ['ADD 5', 'Add 5 to A'], ['ADD 10', 'Add 10 to A'], ['SUB 2', 'Take 2 from A'], ['STORE 0', 'Copy A into memory box 0'], ['LOAD 3', 'Put 3 in A'], ['ADDM 0', 'Add what is in box 0 to A']] },
    { t: 9, list: [['LOAD 6', ''], ['ADD 6', ''], ['STORE 1', ''], ['ADDM 1', ''], ['SUB 4', ''], ['STORE 2', ''], ['LOAD 1', ''], ['ADDM 2', '']] },
    { t: 5, list: [['LOAD 9', ''], ['ADD 2', ''], ['STORE 3', ''], ['ADDM 3', ''], ['SUB 12', ''], ['ADD 5', ''], ['STORE 0', ''], ['ADDM 0', '']] }
  ];
  let r = 0, i = 0, A = 0, M = [0, 0, 0, 0], tm = null, left = 0, began = 0;
  node(host, `<div class="cpu"><ol id="tape"></ol><div><div class="regs"><b>A<span id="ra"></span></b><div id="ram"></div></div><form id="cf"><label for="ca" id="cq"></label><input id="ca" inputmode="numeric" autocomplete="off"><button>Execute</button></form><div class="meter"><i id="cm"></i></div><p id="cs" aria-live="polite"></p></div></div>`);
  const val = () => { const [op, x] = deck[r].list[i][0].split(' '), n = +x; return op === 'LOAD' ? n : op === 'ADD' ? A + n : op === 'SUB' ? A - n : op === 'ADDM' ? A + M[n] : A; };
  const draw = () => {
    $('#tape', host).innerHTML = deck[r].list.map((l, k) => `<li class="${k < i ? 'past' : k === i ? 'now' : ''}"><code>${l[0]}</code> ${l[1]}</li>`).join('');
    $('#ra', host).textContent = A; $('#ram', host).innerHTML = M.map((m, k) => `<b>Box ${k}<span>${m}</span></b>`).join('');
    const s = deck[r].list[i][0].startsWith('STORE'); $('#cq', host).textContent = s ? `What number goes into box ${deck[r].list[i][0].slice(6)}?` : 'What is in A now?';
    $('#ca', host).value = ''; $('#ca', host).focus();
  };
  const go = () => {
    clearInterval(tm); i = 0; A = 0; M = [0, 0, 0, 0]; draw(); left = deck[r].t; began = Date.now();
    $('#cs', host).textContent = ['Round 1 of 3. No clock. Get a feel for it.', 'Round 2 of 3. The clock is running: 9 seconds each.', 'Round 3 of 3. Overclocked: 5 seconds each.'][r];
    $('#cm', host).style.width = '100%';
    if (deck[r].t) tm = setInterval(() => {
      if (!host.isConnected) return clearInterval(tm);
      left -= .1; $('#cm', host).style.width = Math.max(0, left / deck[r].t * 100) + '%';
      if (left <= 0) { sfx.bad(); api.say('Too slow. The clock ticked and you were still thinking. Same round, from the top.', 'bad'); go(); }
    }, 100);
  };
  $('#cf', host).onsubmit = e => {
    e.preventDefault(); const v = $('#ca', host).value.trim(); if (!v) return;
    if (+v !== val()) {
      sfx.bad(); $('#ca', host).select();
      $('#cs', host).textContent = 'Not quite. Read the lit-up instruction again: it only changes one thing.'; return;
    }
    sfx.ok(); const [op, x] = deck[r].list[i][0].split(' '); if (op === 'STORE') M[+x] = A; else A = val();
    if (++i < deck[r].list.length) { left = deck[r].t; draw(); return; }
    clearInterval(tm);
    if (++r < deck.length) { api.say(['', 'Good. Now with a clock. A real CPU does one step on every tick.', 'Faster. This is what your laptop calls "warming up".'][r], 'ok'); go(); return; }
    const per = ((Date.now() - began) / deck[2].list.length / 1000).toFixed(1);
    api.win(`You averaged ${per} seconds an instruction. A modern laptop chip ticks about 4 billion times a second. It isn't clever. It does tiny, dumb steps absurdly fast.`);
  };
  go();
};

/* RAM against the drive, with blackouts */
W.blackout = (host, api) => {
  const F = ['radar.map', 'staff.list', 'door.codes', 'cafe.menu'].map(n => ({ n, where: 'drive', fixed: false, saved: false }));
  let busy = false, cuts = 0, timer = null, won = false;
  node(host, `<div class="mem"><section><h3>Drive</h3><p>Huge, slow, keeps everything</p><div id="dr"></div></section><section><h3>RAM</h3><p>Small, fast, forgets when the power goes</p><div id="rm"></div></section></div><p id="ms" aria-live="polite">Load a file into RAM to work on it.</p>`);
  const say = t => { $('#ms', host).textContent = t; };
  const draw = () => {
    $('#dr', host).innerHTML = F.map((f, i) => `<div class="file ${f.saved ? 'good' : ''}"><b>${f.n}</b><span>${f.saved ? 'repaired' : 'corrupted'}</span>${f.saved || f.where === 'ram' ? '' : `<button data-l="${i}">Load</button>`}</div>`).join('');
    const r = F.filter(f => f.where === 'ram');
    $('#rm', host).innerHTML = [0, 1].map(k => { const f = r[k]; if (!f) return `<div class="file empty">empty slot</div>`; const i = F.indexOf(f); return `<div class="file ${f.fixed ? 'warm' : ''}"><b>${f.n}</b><span>${f.fixed ? 'repaired, not saved' : 'corrupted'}</span>${f.fixed ? `<button data-s="${i}">Save</button>` : `<button data-f="${i}">Repair</button>`}</div>`; }).join('');
  };
  const slow = async (label, ms) => { busy = true; for (let p = 0; p <= 10; p++) { say(`${label} ${'='.repeat(p)}${'.'.repeat(10 - p)}`); await wait(ms / 10); } busy = false; };
  const cut = () => {
    if (won || !host.isConnected) return; cuts++; sfx.off(); clearTimeout(timer);
    const lost = F.filter(f => f.where === 'ram' && f.fixed).length;
    F.forEach(f => { if (!f.saved) { f.where = 'drive'; f.fixed = false; } });
    host.classList.add('dark'); draw(); setTimeout(() => host.classList.remove('dark'), 900);
    say(lost ? 'Blackout. Everything in RAM is gone. Files you saved to the drive are fine.' : 'Blackout. RAM is empty, but you had nothing unsaved in it. Nice.');
    api.say(lost ? (cuts === 1 ? "There goes your work. RAM only remembers while it has power. That's why old soldiers hit Save." : 'Again? Repair, then save. Right away.') : 'Nothing lost. You learn faster than the last recruit. He was a toaster.', lost ? 'bad' : 'ok');
  };
  host.onclick = async e => {
    const b = e.target.closest('button'); if (!b || busy || won) return; const d = b.dataset;
    if (d.l) {
      if (F.filter(f => f.where === 'ram').length >= 2) return say('RAM is full: two slots, both taken. Finish something first.');
      await slow('Loading from the drive', 900); const f = F[d.l]; if (!host.isConnected) return; f.where = 'ram'; sfx.ok(); say(`${f.n} is in RAM. Now you can work on it.`); draw();
    } else if (d.f) {
      F[d.f].fixed = true; sfx.ok(); say('Repaired instantly. RAM is fast. But the fixed copy only exists in RAM.'); draw();
      const waiting = F.filter(f => f.where === 'ram' && f.fixed).length;
      if (!cuts) timer = setTimeout(cut, waiting > 1 ? 500 : 1500); else if (waiting > 1 || Math.random() < .5) { clearTimeout(timer); timer = setTimeout(cut, 4200); }
    } else if (d.s) {
      const f = F[d.s]; busy = true; say('Saving to the drive...'); const first = !cuts; await wait(first ? 1700 : 700); busy = false; if (!host.isConnected || f.where !== 'ram' || !f.fixed) return;
      f.saved = true; f.where = 'drive'; sfx.ok(); say(`${f.n} is safe on the drive.`); draw();
      if (F.every(x => x.saved)) { won = true; clearTimeout(timer); api.win('RAM is the desk you work on. The drive is the filing cabinet. Work happens on the desk, but the cleaners throw out anything left there overnight.'); }
    }
  };
  draw();
};

/* what's in his own laptop */
W.specs = (host, api) => {
  node(host, `<div class="center narrow"><h3>Inspect your own machine</h3><p>On a Mac, click the Apple menu in the top left corner and choose <b>About This Mac</b>. On Windows, open Settings, then System, then About. Find the memory, which Windows calls RAM.</p><form id="sf" class="row"><label for="sg">Memory, in GB</label><input id="sg" inputmode="numeric" autocomplete="off"><button>Report</button></form><p id="sm" aria-live="polite"></p></div>`);
  $('#sf', host).onsubmit = e => {
    e.preventDefault(); const n = parseInt($('#sg', host).value, 10);
    if (!(n >= 1 && n <= 1024)) { sfx.bad(); $('#sm', host).textContent = "That doesn't look right. It's a plain number, and most laptops have between 8 and 64."; return; }
    api.win(`${n} GB of RAM is about ${n} billion letters of working space. My whole brain is 0.00064 GB, and I've been running this base since 1987. It's what you do with it.`);
  };
};

/* eight switches */
W.bits = (host, api) => {
  const goals = [[5, 'Make 5'], [42, 'Make 42'], [200, 'Make 200'], [255, 'Make the biggest number you can']];
  let k = 0, b = Array(8).fill(0);
  node(host, `<div class="center"><h3 id="bg"></h3><div class="bits" id="bb"></div><p class="big" id="bt"></p><p id="bm" aria-live="polite"></p></div>`);
  const draw = () => {
    $('#bg', host).textContent = goals[k][1];
    $('#bb', host).innerHTML = b.map((v, i) => `<button data-i="${i}" aria-pressed="${!!v}" class="${v ? 'on' : ''}"><small>${128 >> i}</small><i></i><b>${v}</b></button>`).join('');
    const on = b.map((v, i) => v * (128 >> i)).filter(Boolean), s = on.reduce((x, y) => x + y, 0);
    $('#bt', host).textContent = (on.length > 1 ? on.join(' + ') + ' = ' : '') + s; return s;
  };
  let hold = false;
  $('#bb', host).onclick = e => {
    const t = e.target.closest('button'); if (!t || hold) return; const f = +t.dataset.i; b[f] ^= 1; sfx.key(); const s = draw(); $(`[data-i="${f}"]`, host).focus();
    if (s !== goals[k][0]) return; sfx.ok(); hold = true;
    if (k === 3) return api.win('Eight switches is one byte, and it can count from 0 to 255. Every photo, song and game on your laptop is just a very long row of these.');
    $('#bm', host).textContent = `Yes: ${s} is ${b.join('')} in binary.`; later(host, () => { k++; b = Array(8).fill(0); hold = false; draw(); }, 1100);
  };
  draw();
};

/* patterns to letters */
W.letters = (host, api) => {
  const word = 'MOLE'; let k = 0, b = Array(8).fill(0), got = '', hold = false;
  node(host, `<div class="center"><p>Intercepted signal</p><div class="sig" id="ls"></div><div class="bits" id="bb"></div><p class="big" id="bt"></p><p class="word" id="lw"></p></div>`);
  const code = i => word.charCodeAt(i).toString(2).padStart(8, '0');
  const draw = () => {
    $('#ls', host).innerHTML = [...word].map((_, i) => `<code class="${i === k ? 'now' : i < k ? 'past' : ''}">${code(i)}</code>`).join(' ');
    $('#bb', host).innerHTML = b.map((v, i) => `<button data-i="${i}" aria-pressed="${!!v}" class="${v ? 'on' : ''}"><small>${128 >> i}</small><i></i><b>${v}</b></button>`).join('');
    const s = parseInt(b.join(''), 2); $('#bt', host).textContent = s + (s >= 65 && s <= 90 ? ' is the letter ' + String.fromCharCode(s) : ''); $('#lw', host).textContent = got.padEnd(4, '_'); return s;
  };
  $('#bb', host).onclick = e => {
    const t = e.target.closest('button'); if (!t || hold) return; const f = +t.dataset.i; b[f] ^= 1; sfx.key(); const s = draw(); $(`[data-i="${f}"]`, host).focus();
    if (s !== word.charCodeAt(k)) return; got += word[k]; sfx.ok(); hold = true;
    later(host, () => { k++; if (k === 4) { $('#lw', host).textContent = got; return api.win('MOLE. Someone, or something, inside this base is working for the other side. Every letter has an agreed number: A is 65, B is 66, and so on. That list is called ASCII.'); } b = Array(8).fill(0); hold = false; draw(); }, 900);
  };
  draw();
};

/* numbers to a picture */
W.pixels = (host, api) => {
  const rows = [60, 126, 219, 255, 231, 126, 36, 60], given = [0, 1, 2, 7]; const g = rows.map((r, y) => [...Array(8)].map((_, x) => given.includes(y) ? (r >> (7 - x)) & 1 : 0));
  node(host, `<div class="center"><p>Paint each row so its lit squares add up to the number on the right.</p><div class="pix" id="px"></div></div>`);
  const sum = y => g[y].reduce((a, v, x) => a + v * (128 >> x), 0);
  const draw = () => { $('#px', host).innerHTML = `<div class="r h">${[...Array(8)].map((_, x) => `<small>${128 >> x}</small>`).join('')}<small></small></div>` + g.map((r, y) => `<div class="r">${r.map((v, x) => `<button data-p="${y},${x}" class="${v ? 'on' : ''}" aria-pressed="${!!v}" aria-label="Row ${y + 1}, ${128 >> x}"></button>`).join('')}<b class="${sum(y) === rows[y] ? 'good' : ''}">${sum(y)} of ${rows[y]}</b></div>`).join(''); };
  let won = false;
  $('#px', host).onclick = e => {
    const t = e.target.closest('button'); if (!t || won) return; const [y, x] = t.dataset.p.split(',').map(Number); g[y][x] ^= 1; sfx.key(); draw(); $(`[data-p="${y},${x}"]`, host).focus();
    if (rows.every((r, i) => sum(i) === r)) { won = true; api.win(T('A skull. Subtle. That is the calling card of {villain}. Pictures are numbers too: a photo is this same grid with millions of squares, and three numbers in each one for red, green and blue.')); }
  };
  draw();
};

/* wire a LAN */
W.lan = (host, api) => {
  const N = { net: [330, 34, 'Internet'], router: [330, 110, 'Router'], sw: [330, 200, 'Switch'], desk: [80, 300, 'Front desk'], radar: [205, 330, 'Radar'], door: [330, 340, 'Blast door'], coffee: [455, 330, 'Coffee machine'], srv: [580, 300, 'Server'] };
  const need = ['net-router', 'router-sw', 'desk-sw', 'radar-sw', 'door-sw', 'coffee-sw', 'srv-sw'], made = new Set(); let pick = null, won = false;
  node(host, `<svg class="net" viewBox="0 0 660 390" role="group" aria-label="Network diagram"></svg><p id="lm" aria-live="polite">Click one thing, then the thing it should plug into.</p>`);
  const id = (a, b) => [a + '-' + b, b + '-' + a].find(x => need.includes(x));
  const draw = () => {
    $('svg', host).innerHTML = [...made].map(k => { const [a, b] = k.split('-'); return `<path class="cable" d="M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}"/>`; }).join('') +
      Object.entries(N).map(([k, [x, y, n]]) => `<g data-n="${k}" tabindex="0" role="button" aria-label="${n}" class="${pick === k ? 'pick' : ''} ${need.filter(q => q.split('-').includes(k)).every(q => made.has(q)) ? 'up' : ''}"><rect x="${x - 58}" y="${y - 21}" width="116" height="42" rx="7"/><circle cx="${x + 46}" cy="${y - 11}" r="4"/><text x="${x}" y="${y + 5}">${n}</text></g>`).join('');
  };
  const hit = k => {
    if (won) return;
    if (!pick || pick === k) { pick = pick === k ? null : k; sfx.key(); return draw(); }
    const e = id(pick, k), pair = [pick, k]; pick = null;
    if (e) { made.add(e); sfx.ok(); $('#lm', host).textContent = made.size < need.length ? `Link up. ${need.length - made.size} cables to go.` : ''; }
    else { sfx.bad(); $('#lm', host).textContent = pair.includes('net') ? 'Nothing plugs straight into the internet except the router. It guards the door between your network and everyone else\'s.' : pair.includes('router') ? 'It could work, but this router has one free port. Run the devices through the switch, which has plenty.' : 'Those two could chat with each other and nobody else. Connect devices to the switch in the middle.'; }
    draw(); if (made.size === need.length) { won = true; api.win('That is a LAN, a Local Area Network: machines in one building, joined by a switch. The router is the only way out to the WAN, the Wide Area Network, which is everything else.'); }
  };
  $('svg', host).onclick = e => { const n = e.target.closest('[data-n]'); if (n) hit(n.dataset.n); };
  $('svg', host).onkeydown = e => { const n = e.target.closest('[data-n]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const k = n.dataset.n; hit(k); $(`[data-n="${k}"]`, host)?.focus(); } };
  draw();
};

/* route across the WAN */
const NODES = { Vancouver: [70, 120], Toronto: [175, 95], 'New York': [205, 160], London: [320, 70], Lisbon: [300, 150], Nairobi: [395, 265], Mumbai: [455, 165], Singapore: [530, 245], Tokyo: [600, 110], Sydney: [590, 340] };
const EDGES = [['Vancouver', 'Toronto', 45], ['Vancouver', 'Tokyo', 100], ['Toronto', 'New York', 12], ['New York', 'London', 70], ['New York', 'Lisbon', 80], ['London', 'Mumbai', 110], ['Lisbon', 'Nairobi', 120], ['Nairobi', 'Mumbai', 60], ['Mumbai', 'Singapore', 60], ['Tokyo', 'Singapore', 70], ['Vancouver', 'Sydney', 140], ['Sydney', 'Singapore', 95]];
W.route = (host, api) => {
  const R = [{ cut: [], best: 170, t: 'Find the fastest route to Singapore.' }, { cut: ['Tokyo-Singapore'], best: 235, t: 'A ship just dragged its anchor through the Tokyo to Singapore cable. Find another way.' }, { cut: ['Tokyo-Singapore', 'Sydney-Singapore'], best: 297, t: 'A shark is chewing on the Sydney to Singapore cable. Yes, that has really happened to cables. Go the long way.' }];
  let r = 0, path = ['Vancouver'], hold = false;
  node(host, `<p id="rt" class="lead"></p><svg class="net wan" viewBox="0 0 660 390" role="group" aria-label="Map of network links"></svg><p id="rm" aria-live="polite"></p><button id="ru" class="quiet">Start over</button>`);
  const E = (a, b) => EDGES.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)), dead = e => R[r].cut.includes(e[0] + '-' + e[1]);
  const ms = () => path.slice(1).reduce((s, n, i) => s + E(path[i], n)[2], 0);
  const draw = () => {
    $('#rt', host).textContent = R[r].t;
    const used = path.slice(1).map((n, i) => E(path[i], n));
    $('svg', host).innerHTML = `<path class="lat" d="M20 190H640M60 60Q330 20 600 60M60 330Q330 370 600 330"/>` + EDGES.map(e => { const [a, b] = [NODES[e[0]], NODES[e[1]]], long = e[0] === 'Vancouver' && (e[1] === 'Tokyo' || e[1] === 'Sydney'), cx = (a[0] + b[0]) / 2, cy = e[1] === 'Tokyo' && long ? -30 : e[1] === 'Sydney' && long ? 400 : (a[1] + b[1]) / 2, lx = long ? cx : cx, ly = long ? (a[1] + b[1]) / 4 + cy / 2 : cy; return `<path class="wire ${used.includes(e) ? 'on' : ''} ${dead(e) ? 'dead' : ''}" d="M${a}Q${cx} ${cy} ${b}"/><g class="ms"><rect x="${lx - 23}" y="${ly - 10}" width="46" height="20" rx="4"/><text x="${lx}" y="${ly + 5}">${dead(e) ? 'cut' : e[2] + ' ms'}</text></g>`; }).join('') +
      Object.entries(NODES).map(([k, [x, y]]) => `<g data-n="${k}" tabindex="0" role="button" aria-label="${k}" class="city ${path.includes(k) ? 'up' : ''} ${k === 'Singapore' ? 'goal' : ''}"><circle cx="${x}" cy="${y}" r="20" class="tap"/><circle cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${k === 'Toronto' ? y - 16 : y + 27}">${k}</text></g>`).join('');
    $('#rm', host).textContent = `${path.join(' > ')}   ${ms()} ms`;
  };
  const hit = k => {
    if (hold) return; const here = path[path.length - 1], e = E(here, k);
    if (path.includes(k)) { path = path.slice(0, path.indexOf(k) + 1); sfx.key(); return draw(); }
    if (!e || dead(e)) { sfx.bad(); $('#rm', host).textContent = e ? 'That cable is cut. No packets are getting through.' : `There's no cable from ${here} to ${k}. Hop through somewhere in between.`; return; }
    path.push(k); sfx.ok(); draw(); if (k !== 'Singapore') return;
    if (ms() > R[r].best) { sfx.bad(); $('#rm', host).textContent = `You got there in ${ms()} ms, but there's a faster way. Add up the numbers and try again.`; path = ['Vancouver']; hold = true; later(host, () => { hold = false; draw(); }, 2200); return; }
    if (r === 2) return api.win('Nobody plans these detours. Routers all over the world pass notes about which links are working, and your data flows around the damage. The internet was built to survive losing pieces.');
    hold = true; $('#rm', host).textContent = `${ms()} ms. Fastest there is.`; later(host, () => { r++; path = ['Vancouver']; hold = false; draw(); }, 1500);
  };
  $('svg', host).onclick = e => { const n = e.target.closest('[data-n]'); if (n) hit(n.dataset.n); };
  $('svg', host).onkeydown = e => { const n = e.target.closest('[data-n]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const k = n.dataset.n; hit(k); $(`[data-n="${k}"]`, host)?.focus(); } };
  $('#ru', host).onclick = () => { if (!hold) { path = ['Vancouver']; draw(); } };
  draw();
};

/* packets */
W.packets = (host, api) => {
  const words = ['Meet', 'me', 'at', 'the', 'old', 'radar', 'dish', 'tonight']; let here = [6, 2, 8, 4, 1, 7, 3], next = 1, asked = false;
  node(host, `<div class="center"><p>The message was chopped into 8 packets. They took different routes, so they arrived in a mess. Click them in order.</p><div class="pk" id="pk"></div><p class="word small" id="pw"></p><button id="pr">Ask for a missing packet again</button><p id="pm" aria-live="polite"></p></div>`);
  const draw = () => { $('#pk', host).innerHTML = here.map(n => `<button data-k="${n}"><small>packet ${n} of 8</small>${words[n - 1]}</button>`).join(''); $('#pw', host).textContent = words.slice(0, next - 1).join(' ') || '...'; };
  host.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'pr') { if (next === 5 && !asked) { asked = true; here.push(5); sfx.ok(); $('#pm', host).textContent = 'Request sent. Packet 5 is back.'; draw(); } else if (!asked) $('#pm', host).textContent = 'Which one is missing? Keep going until you hit the gap.'; return; }
    const n = +b.dataset.k; if (!n) return;
    if (n !== next) { sfx.bad(); $('#pm', host).textContent = next === 5 && !asked ? 'Packet 5 never arrived. Good thing you can ask for it again.' : `Not yet. You need packet ${next}.`; return; }
    sfx.ok(); here = here.filter(x => x !== n); next++; draw(); $('#pm', host).textContent = '';
    if (next === 9) { $('#pr', host).remove(); api.win('Everything you do online gets chopped into numbered packets like these. If one goes missing, your computer quietly asks for it again. A video call skips that step, which is why people turn into frozen potatoes.'); }
  };
  draw();
};

/* one question at a time, pick the right answer */
const sorter = (bins, items, done, note = '') => (host, api) => {
  let q = items.map((_, i) => i), right = 0;
  node(host, `<div class="center"><div id="sx"></div><p class="card" id="sc"></p><div class="binz">${bins.map((b, i) => `<button data-b="${i}"><b>${b[0]}</b>${b[1]}</button>`).join('')}</div><p id="so" aria-live="polite">${note}</p></div>`);
  const draw = () => { $('#sx', host).textContent = `${right} of ${items.length} handled`; $('#sc', host).innerHTML = T(items[q[0]][0]); };
  host.onclick = e => {
    const b = e.target.closest('[data-b]'); if (!b || !q.length) return; const it = items[q[0]];
    const ok = +b.dataset.b === it[1]; ok ? sfx.ok() : sfx.bad();
    $('#so', host).innerHTML = (ok ? 'Right. ' : 'No. ') + T(it[2]);
    if (ok) { q.shift(); right++; } else q.push(q.shift());
    if (!q.length) { $('#sx', host).textContent = `${right} of ${items.length} handled`; return api.win(done); }
    draw();
  };
  draw();
};
W.server = sorter([['200', 'Here you go'], ['403', 'Not allowed'], ['404', 'No such file']], [
  ['A visitor asks for <code>/index.html</code>', 0, "That's the front page. It exists, and it's public."],
  ['A visitor asks for <code>/lunch.html</code>', 2, "You have no lunch page. 404 means \"I looked, it isn't here\"."],
  ['A visitor asks for <code>/map.png</code>', 0, 'It exists and anyone may see it. One web page often asks for dozens of files like this.'],
  ['A visitor asks for <code>/private/spies.txt</code>', 1, 'The file exists, but strangers may not have it. That is 403.'],
  ['{agent}, logged in as staff, asks for <code>/private/spies.txt</code>', 0, 'Same file, different person. The login changes the answer.'],
  ['A visitor asks for <code>/idnex.html</code>', 2, 'A typo. Computers do not guess what you meant.'],
  ['A visitor who says "trust me, I\'m staff" asks for <code>/private/spies.txt</code>', 1, "Saying you're staff isn't logging in. Tricking people this way is called social engineering, and it works far too often."]
], 'A server is just a computer whose job is to sit there answering requests. Your browser is the client: it asks. When someone opens your games site, this conversation happens for every single file.', 'Files you have: /index.html, /map.png, /private/spies.txt (staff only).');
W.langs = sorter([['Python', 'Easy to read, quick to write'], ['JavaScript', 'Runs inside web pages'], ['C++', 'Hard to write, extremely fast'], ['SQL', 'Asks questions of databases']], [
  ['A game that runs in a web browser', 1, 'JavaScript is the language browsers speak. This game is written in it.'],
  ['A quick script to rename 500 photos', 0, 'Ten lines of Python and you are done before lunch.'],
  ['The engine of a huge 3D console game', 2, 'Every millisecond counts, so big game engines are mostly C++.'],
  ['Find every agent hired before 1990 among 2 million records', 3, 'SQL was made for exactly this question.'],
  ['Teach a computer to recognize pigeons', 0, 'Most AI work is steered from Python, with faster languages doing the heavy lifting underneath.'],
  ['The flight controller inside a racing drone', 2, 'Tiny chip, thousands of corrections a second. Drone firmware is mostly C, the older sibling of C++.'],
  ['Make a button on a website change colour when you click it', 1, 'Clicks on web pages are JavaScript territory.'],
  ['Program a small robot on a hobby board', 0, 'A slimmed-down Python called MicroPython runs on boards that cost less than lunch.']
], 'No language is best. They are tools: you would not hammer a nail with a screwdriver. Learn one properly and the second takes a quarter of the time.');

/* the ending */
W.ending = (host, api) => {
  node(host, `<div class="center narrow"><h3>${T('{villain} is out of moves')}</h3><p>${T('One program, on one dusty drive, waiting. It has been doing the last job anyone gave it since 1987, because nobody told it the war was over. You have the keys now. It is your decision, {agent}.')}</p><div class="binz two"><button data-e="hire"><b>Patch it and hire it</b>Fix the bug, give it a job, keep an eye on it</button><button data-e="rest"><b>Shut it down with honours</b>Archive it safely, 21-beep salute</button></div></div>`);
  host.onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; S.ending = b.dataset.e; save(); sfx.win(); api.win(S.ending === 'hire' ? T('{villain} accepts. It will be running the coffee machine, honestly this time. A bug is not evil. It is a mistake nobody has fixed yet.') : T('{handler} beeps 21 times and will deny being emotional about it. Lesson for the file: when you stop using something, switch it off. Forgotten computers are how real break-ins happen.')); };
};
