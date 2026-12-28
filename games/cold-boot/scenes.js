/* Cold Boot - scenes: canvases that play back what a program did */
const C = { bg: '#0f1f1c', grid: '#1c3530', line: '#3f6a5f', phos: '#d9f2dd', dim: '#86ab9c', hot: '#ff6a3d', paper: '#ecdcb4', steel: '#8fa3a0', snow: '#eef5f1', wall: '#5b5140', wallTop: '#7d7058', gold: '#f4c95d' };
function board(host, w, h) {
  const cv = document.createElement('canvas'), r = Math.min(2, devicePixelRatio || 1);
  cv.width = w * r; cv.height = h * r; cv.style.aspectRatio = w + '/' + h; cv.setAttribute('role', 'img');
  host.append(cv);
  const g = cv.getContext('2d'); g.scale(r, r);
  g.W = w; g.H = h; g.cv = cv;
  return g;
}
const scene = { skip: false };
/* run draw(p) with p going 0..1 */
function tween(ms, draw) {
  if (scene.skip || calm()) { draw(1); return Promise.resolve(); }
  return new Promise(done => {
    const t0 = performance.now();
    const f = t => { const p = scene.skip ? 1 : Math.min(1, Math.max(0, (t - t0) / ms)); draw(p); p < 1 ? requestAnimationFrame(f) : done(); };
    requestAnimationFrame(f);
  });
}
const text = (g, s, x, y, size = 14, col = C.phos, al = 'center', w = 500) => { g.fillStyle = col; g.font = `${w} ${size}px "IBM Plex Mono",ui-monospace,Menlo,monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const rr = (g, x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

/* ---------- robot in a maze ---------- */
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function botWorld(rows, log, cap = 300) {
  const w = { rows, x: 1, y: 1, d: 0, n: 0, home: false };
  rows.forEach((r, y) => { const i = r.indexOf('S'); if (i >= 0) { w.x = i; w.y = y; } });
  const wall = d => (rows[w.y + DY[d]] || '')[w.x + DX[d]] === '#' || !(rows[w.y + DY[d]] || '')[w.x + DX[d]];
  const tick = () => { if (++w.n > cap) throw new GameStop('The robot ran its battery flat going in circles. Check when your loop stops.'); };
  const note = t => log.push({ t, x: w.x, y: w.y, d: w.d });
  w.tools = {
    move(n) {
      n = n === undefined ? 1 : n;
      for (let i = 0; i < n; i++) {
        tick();
        if (wall(w.d)) { note('bump'); throw new GameStop('Clang. The robot drove into a wall and stopped.'); }
        w.x += DX[w.d]; w.y += DY[w.d]; note('move');
      }
    },
    left() { tick(); w.d = (w.d + 3) % 4; note('turn'); },
    right() { tick(); w.d = (w.d + 1) % 4; note('turn'); },
    wall_ahead() { tick(); return wall(w.d); },
    wall_right() { return wall((w.d + 1) % 4); },
    wall_left() { return wall((w.d + 3) % 4); },
    at_bomb() { tick(); return w.at(); }
  };
  w.at = () => rows[w.y][w.x] === 'B';
  return w;
}
function botDraw(g, rows, p, mood, goal) {
  const cols = rows[0].length, z = Math.min(g.W / cols, g.H / rows.length), ox = (g.W - cols * z) / 2, oy = (g.H - rows.length * z) / 2;
  g.fillStyle = C.bg; g.fillRect(0, 0, g.W, g.H);
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    const X = ox + x * z, Y = oy + y * z;
    if (c === '#') { g.fillStyle = C.wall; g.fillRect(X, Y, z + .5, z + .5); g.fillStyle = C.wallTop; g.fillRect(X, Y, z + .5, z * .62); }
    else { g.fillStyle = goal && goal.clean && goal.clean.has(x + ',' + y) ? ((x + y) % 2 ? '#4c7a6b' : '#548474') : (x + y) % 2 ? '#14302a' : '#183630'; g.fillRect(X, Y, z + .5, z + .5); }
    if (c === 'B') {
      const cx = X + z / 2, cy = Y + z / 2;
      if (goal === 'server') { rr(g, X + z * .2, Y + z * .1, z * .6, z * .8, 3, C.steel); for (let i = 0; i < 3; i++) { rr(g, X + z * .27, Y + z * (.2 + i * .22), z * .46, z * .13, 1, C.bg); rr(g, X + z * .3, Y + z * (.23 + i * .22), z * .08, z * .07, 0, C.hot); } }
      else {
        g.fillStyle = '#23282b'; g.beginPath(); g.arc(cx, cy + z * .06, z * .3, 0, 7); g.fill();
        g.fillStyle = '#5f6b70'; g.beginPath(); g.arc(cx - z * .1, cy - z * .04, z * .08, 0, 7); g.fill();
        g.strokeStyle = C.paper; g.lineWidth = z * .06; g.beginPath(); g.moveTo(cx + z * .16, cy - z * .2); g.quadraticCurveTo(cx + z * .3, cy - z * .42, cx + z * .36, cy - z * .22); g.stroke();
        g.fillStyle = C.hot; g.beginPath(); g.arc(cx + z * .36, cy - z * .2, z * .07, 0, 7); g.fill();
      }
    }
  }));
  if (!p) return;
  g.save(); g.translate(ox + (p.x + .5) * z, oy + (p.y + .5) * z); g.rotate(p.d * Math.PI / 2);
  g.fillStyle = '#0008'; g.beginPath(); g.ellipse(0, z * .06, z * .4, z * .36, 0, 0, 7); g.fill();
  rr(g, -z * .36, -z * .38, z * .72, z * .17, 3, '#20261c'); rr(g, -z * .36, z * .21, z * .72, z * .17, 3, '#20261c');
  rr(g, -z * .3, -z * .27, z * .6, z * .54, z * .1, mood === 'bad' ? C.hot : '#9aa66f');
  rr(g, z * .04, -z * .2, z * .2, z * .4, z * .05, C.bg);
  rr(g, z * .1, -z * .14, z * .08, z * .09, 2, C.phos); rr(g, z * .1, z * .05, z * .08, z * .09, 2, C.phos);
  g.strokeStyle = C.steel; g.lineWidth = z * .07; g.beginPath(); g.moveTo(z * .28, 0); g.lineTo(z * .44, 0); g.stroke();
  g.restore();
}
async function botPlay(g, rows, log, goal) {
  let p = null;
  rows.forEach((r, y) => { const i = r.indexOf('S'); if (i >= 0) p = { x: i, y, d: 0 }; });
  botDraw(g, rows, p, '', goal);
  const steps = log.filter(e => 'xyd'.length && e.d !== undefined), ms = Math.max(28, Math.min(230, 6500 / Math.max(1, steps.length)));
  for (const e of steps) {
    const a = { ...p }; let dd = e.d - (a.d % 4); if (dd > 2) dd -= 4; if (dd < -2) dd += 4;
    if (e.t === 'bump') { sfx.bad(); botDraw(g, rows, p, 'bad', goal); await wait(scene.skip ? 0 : 300); break; }
    if (!scene.skip) tone(e.t === 'move' ? 210 : 330, 0.03, 'triangle', 0.03);
    await tween(ms, q => botDraw(g, rows, { x: a.x + (e.x - a.x) * q, y: a.y + (e.y - a.y) * q, d: a.d + dd * q }, '', goal));
    p = { x: e.x, y: e.y, d: (a.d + dd + 8) % 4 }; if (goal && goal.clean) { goal.clean.add(p.x + ',' + p.y); botDraw(g, rows, p, '', goal); }
  }
}
/* mazes with exactly one route, so keeping a hand on the wall always works */
function dig(W, H, seed) {
  const m = [...Array(H)].map(() => Array(W).fill('#')); let s = seed;
  const rnd = n => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) % n; };
  const st = [[1, 1]]; m[1][1] = '.';
  while (st.length) {
    const [x, y] = st[st.length - 1], o = [0, 1, 2, 3].filter(d => { const a = x + DX[d] * 2, b = y + DY[d] * 2; return a > 0 && b > 0 && a < W - 1 && b < H - 1 && m[b][a] === '#'; });
    if (!o.length) { st.pop(); continue; }
    const d = o[rnd(o.length)]; m[y + DY[d]][x + DX[d]] = '.'; m[y + DY[d] * 2][x + DX[d] * 2] = '.'; st.push([x + DX[d] * 2, y + DY[d] * 2]);
  }
  m[1][1] = 'S'; m[H - 2][W - 2] = 'B';
  return m.map(r => r.join(''));
}

/* ---------- foam-dart turret ---------- */
function rangeDraw(g, o) {
  const s = g.createLinearGradient(0, 0, 0, g.H); s.addColorStop(0, '#2b4d57'); s.addColorStop(1, '#a9c3b4'); g.fillStyle = s; g.fillRect(0, 0, g.W, g.H);
  g.fillStyle = '#7f9c93'; g.beginPath(); g.moveTo(0, g.H * .62); [[.12, .46], [.24, .58], [.4, .4], [.55, .56], [.72, .42], [.88, .57], [1, .5]].forEach(([a, b]) => g.lineTo(a * g.W, b * g.H)); g.lineTo(g.W, g.H); g.lineTo(0, g.H); g.fill();
  g.fillStyle = '#5c6b45'; g.fillRect(0, g.H * .8, g.W, g.H); g.fillStyle = '#4a5738'; g.fillRect(0, g.H * .9, g.W, g.H);
  const bx = g.W / 2, by = g.H - 34;
  if (o.t) target(g, o.t.x, o.t.y, o.t.type, o.popped);
  if (o.ghost !== undefined) { g.setLineDash([5, 5]); g.strokeStyle = C.snow; g.lineWidth = 2; g.beginPath(); g.moveTo(o.ghost, (o.t?.y || 90) - 34); g.lineTo(o.ghost, (o.t?.y || 90) + 34); g.stroke(); g.setLineDash([]); }
  if (o.dart) { g.save(); g.translate(o.dart.x, o.dart.y); g.rotate(o.a * Math.PI / 180); rr(g, -4, -14, 8, 24, 4, C.hot); rr(g, -4, -14, 8, 8, 3, C.paper); g.restore(); }
  rr(g, bx - 40, by + 6, 80, 28, 6, '#39412f');
  g.save(); g.translate(bx, by); g.rotate((o.a || 0) * Math.PI / 180);
  rr(g, -9, -58, 18, 58, 5, C.gold); rr(g, -12, -64, 24, 12, 4, C.hot); rr(g, -24, -20, 48, 36, 10, '#e9b93f'); rr(g, -14, -10, 28, 16, 5, C.bg);
  g.fillStyle = C.phos; g.beginPath(); g.arc(0, -2, 5, 0, 7); g.fill(); g.restore();
  if (o.msg) text(g, o.msg, g.W / 2, 22, 15, C.snow);
}
function target(g, x, y, type, popped) {
  if (popped) { g.strokeStyle = C.hot; g.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28); g.stroke(); } return; }
  if (type === 'pigeon') {
    g.fillStyle = '#6d7680'; g.beginPath(); g.ellipse(x, y, 24, 14, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x - 40, y - 8); g.lineTo(x - 36, y + 8); g.fill();
    g.fillStyle = '#4f7f73'; g.beginPath(); g.arc(x + 20, y - 11, 10, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.moveTo(x + 28, y - 13); g.lineTo(x + 39, y - 9); g.lineTo(x + 28, y - 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 23, y - 13, 3, 0, 7); g.fill(); g.fillStyle = '#929ca6'; g.beginPath(); g.moveTo(x - 8, y - 2); g.lineTo(x - 2, y - 32); g.lineTo(x + 10, y - 2); g.fill(); return;
  }
  g.strokeStyle = '#39412f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x, y + 42); g.stroke();
  g.fillStyle = '#c8402a'; g.beginPath(); g.ellipse(x, y, 23, 27, 0, 0, 7); g.fill(); g.fillStyle = '#f08a70'; g.beginPath(); g.ellipse(x - 8, y - 10, 5, 8, .5, 0, 7); g.fill();
  g.fillStyle = C.bg; g.fillRect(x - 11, y - 4, 7, 7); g.fillRect(x + 4, y - 4, 7, 7); g.fillRect(x - 8, y + 9, 16, 3);
  rr(g, x - 9, y + 40, 18, 12, 2, '#39412f');
}
const angleTo = (g, x, y) => Math.atan2(x - g.W / 2, (g.H - 34) - y) * 180 / Math.PI;
/* shots: {t:{x,y,type,speed}, skip, aim, a, hit, secs} */
async function rangePlay(g, shots) {
  for (const s of shots) {
    const t = s.t;
    if (s.skip) { const y = t.y; await tween(700, p => rangeDraw(g, { t: { ...t, y: y - p * 30, x: t.x + p * 60 }, a: 0, msg: 'Held fire' })); continue; }
    const v = t.speed || 0, secs = s.secs || 0, aimX = s.aim ?? t.x, A = s.a ?? angleTo(g, aimX, t.y);
    await tween(260, p => rangeDraw(g, { t, a: A * p, ghost: v ? aimX : undefined }));
    if (!scene.skip) sfx.shot();
    const bx = g.W / 2, by = g.H - 34, len = by - t.y;
    const ex = s.a !== undefined ? bx + Math.tan(Math.max(-80, Math.min(80, A)) * Math.PI / 180) * len : aimX;
    await tween(secs ? Math.min(1300, 450 + secs * 260) : 420, p => rangeDraw(g, { t: { ...t, x: t.x + v * secs * p }, a: A, dart: { x: bx + (ex - bx) * p, y: by - len * p }, ghost: v ? aimX : undefined }));
    if (!scene.skip) s.hit ? sfx.pop() : sfx.bad();
    rangeDraw(g, { t: { ...t, x: t.x + v * secs }, popped: s.hit && t.type !== 'pigeon', a: A, msg: s.hit ? (t.type === 'pigeon' ? 'That was a pigeon.' : 'Hit!') : 'Missed' });
    await wait(scene.skip ? 0 : 420);
  }
}

/* ---------- visitors at the server gate ---------- */
function gateDraw(g, list, i, p, load) {
  g.fillStyle = C.bg; g.fillRect(0, 0, g.W, g.H);
  g.strokeStyle = C.grid; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 130); g.lineTo(g.W, 130); g.stroke();
  const gx = g.W * .56;
  rr(g, g.W - 118, 44, 88, 172, 6, C.steel);
  for (let k = 0; k < 5; k++) { rr(g, g.W - 108, 56 + k * 31, 68, 22, 3, C.bg); rr(g, g.W - 102, 63 + k * 31, 8, 8, 1, load > k * 20 ? C.hot : C.phos); }
  text(g, 'Load ' + Math.min(100, Math.round(load)) + '%', g.W - 74, 234, 14, load > 80 ? C.hot : C.phos);
  const v = list[i];
  if (v) {
    let x = p < .5 ? 30 + (gx - 60) * p * 2 : v.act === 'allow' ? gx - 30 + (g.W - 130 - gx) * (p - .5) * 2 : gx - 30 - 130 * (p - .5) * 2;
    let y = p > .5 && v.act !== 'allow' ? 130 + 70 * (p - .5) * 2 : 130;
    /* colour says who they are, not how fast: junk red, people green, our backup machine blue, the ghost purple */
    const col = v.badge === 'backup' ? '#4b8fd0' : v.badge === 'ghost' ? '#9a7bc4' : v.badge === 'fake' || v.speed > 100 ? '#b5472c' : '#7c9a6a';
    rr(g, x - 26, y - 20, 52, 40, 8, col); rr(g, x - 17, y - 9, 11, 11, 2, C.snow); rr(g, x + 6, y - 9, 11, 11, 2, C.snow);
    text(g, v.speed + ' per second', x, y - 34, 13); if (v.badge && v.badge !== 'none') text(g, v.badge === 'backup' ? 'badge: backup (ours)' : 'badge: ' + v.badge, x, y - 51, 13, C.gold);
    if (p > .55) text(g, v.act === 'allow' ? 'Allowed' : v.act === 'trace' ? 'Tracing' : 'Blocked', gx, 34, 16, v.act === 'allow' ? C.phos : C.hot);
  }
  const up = v && v.act === 'allow' && p > .4;
  rr(g, gx - 6, 70, 12, 120, 3, C.wallTop); g.save(); g.translate(gx, 130); rr(g, -4, up ? -92 : -38, 8, 76, 3, C.hot); g.restore();
  text(g, 'Firewall', gx, 210, 13, C.dim);
}
async function gatePlay(g, list) {
  let load = 10;
  for (let i = 0; i < list.length; i++) {
    const a = load, b = list[i].act === 'allow' && list[i].bad ? load + 45 : Math.max(8, load - 5);
    await tween(620, p => gateDraw(g, list, i, p, a + (b - a) * Math.max(0, p - .5) * 2));
    load = b; if (!scene.skip) list[i].act === 'allow' ? sfx.ok() : tone(200, .06);
    if (list[i].wrong) { sfx.bad(); await wait(scene.skip ? 0 : 500); break; }
  }
}

/* ---------- wires ---------- */
const WIRE = { red: '#d8452b', blue: '#4b8fd0', yellow: '#f0c64a', white: '#eef5f1', black: '#23282b', green: '#6fa65a' };
function wiresDraw(g, wires, cut, note) {
  g.fillStyle = '#6b6148'; g.fillRect(0, 0, g.W, g.H); rr(g, 24, 16, g.W - 48, g.H - 32, 12, '#857a5c');
  rr(g, 60, 40, 34, g.H - 80, 5, '#39412f'); rr(g, g.W - 94, 40, 34, g.H - 80, 5, '#39412f');
  wires.forEach((w, i) => {
    const y = 66 + i * (g.H - 132) / Math.max(1, wires.length - 1), mid = g.W / 2;
    g.strokeStyle = WIRE[w]; g.lineWidth = 11; g.lineCap = 'round';
    const c = cut === i;
    g.beginPath(); g.moveTo(80, y); g.quadraticCurveTo(mid * .65, y + 10, c ? mid - 26 : mid, c ? y + 16 : y); g.stroke();
    g.beginPath(); g.moveTo(g.W - 80, y); g.quadraticCurveTo(g.W - mid * .65, y - 10, c ? mid + 26 : mid, c ? y - 16 : y); g.stroke();
    rr(g, 150, y - 11, 92, 22, 4, C.bg); text(g, i + ' ' + w, 196, y, 13);
  });
  if (note) { rr(g, g.W / 2 - 110, g.H - 38, 220, 28, 5, C.bg); text(g, note, g.W / 2, g.H - 24, 14, note === 'Defused' ? C.phos : C.hot); }
}

/* ---------- shrinking search ---------- */
function searchDraw(g, tries, max) {
  g.fillStyle = C.bg; g.fillRect(0, 0, g.W, g.H);
  let lo = 1, hi = max; const X = n => 40 + (n - 1) / (max - 1) * (g.W - 80), row = (g.H - 50) / 10;
  text(g, '1', 40, 20, 13, C.dim); text(g, String(max), g.W - 40, 20, 13, C.dim);
  tries.forEach((t, i) => {
    const y = 40 + i * row; g.fillStyle = C.grid; g.fillRect(40, y - 6, g.W - 80, 12);
    g.fillStyle = C.line; g.fillRect(X(lo), y - 6, Math.max(2, X(hi) - X(lo)), 12);
    const c = t.r === 'correct'; g.fillStyle = c ? C.phos : C.hot; g.fillRect(X(Math.min(max, Math.max(1, t.n))) - 2, y - 10, 5, 20);
    text(g, t.n + ' ' + t.r, X(Math.min(max, Math.max(1, t.n))) + (t.n > max * .6 ? -10 : 10), y, 13, c ? C.phos : C.snow, t.n > max * .6 ? 'right' : 'left');
    if (t.r === 'higher') lo = Math.max(lo, t.n + 1); if (t.r === 'lower') hi = Math.min(hi, t.n - 1);
  });
}
