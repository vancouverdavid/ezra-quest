/* EQPad: USB gamepad / joystick support shared by the Ezra.Quest games.
   Works with standard pads (Xbox, PlayStation, Switch Pro) and cheap generic USB pads
   (SNES-style, "USB Gamepad" DragonRise, arcade-stick encoders).
   Each game calls EQPad.init({...}) from inside its own script. */
(function () {
  if (window.EQPad) return;
  const DZ = 0.22;
  const CAL = {};
  const KEYV = { Space: ' ', Escape: 'Escape', Enter: 'Enter', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ShiftLeft: 'Shift', ShiftRight: 'Shift', Tab: 'Tab', Backspace: 'Backspace' };
  const BTNS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right'];
  const WORD = { a: 'Bottom button', b: 'Right button', x: 'Left button', y: 'Top button', lb: 'Left shoulder', rb: 'Right shoulder', lt: 'Left trigger', rt: 'Right trigger', select: 'Select', start: 'Start', ls: 'Left stick', rs: 'Right stick', dpad: 'D-pad' };
  const S = { mx: 0, my: 0, lx: 0, ly: 0, rx: 0, ry: 0, lmag: 0, rmag: 0, btn: {}, n: 0, hasRight: false, active: false, std: true };
  let cfg = { playing: () => false }, prev = {}, held = new Map(), last = 0, focusEl = null, navT = 0, navDir = '', shown = false, comboT = 0, helpEl = null, helpT = 0;
  let cur = null, helpAt = 0, autoT = 0;
  const helpShownFor = () => (performance.now() - helpAt) / 1000; // virtual cursor {x,y,el,down,downEl,moved}

  function css() {
    if (document.getElementById('eqpad-css')) return;
    const st = document.createElement('style'); st.id = 'eqpad-css';
    st.textContent = '.eqpad-focus{outline:3px solid #ffd84a!important;outline-offset:3px!important;box-shadow:0 0 0 7px rgba(255,216,74,.35)!important}' +
      '#eqpad-cur{position:fixed;left:0;top:0;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:3px solid #ffd84a;box-shadow:0 0 0 2px #000,0 0 14px #ffd84a;pointer-events:none;z-index:2147483646;display:none}' +
      '#eqpad-cur::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ffd84a}' +
      '#eqpad-cur.down{transform:scale(.75);background:rgba(255,216,74,.35)}' +
      '#eqpad-help{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;background:rgba(8,10,18,.92);color:#fff;border:1px solid #ffd84a88;border-radius:14px;padding:10px 16px;font:600 14px/1.35 system-ui,sans-serif;pointer-events:none;max-width:min(560px,94vw);transition:opacity .4s}' +
      '#eqpad-help b{color:#ffd84a}#eqpad-help .g{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;margin-top:6px}#eqpad-help .g span:nth-child(odd){color:#ffd84a;white-space:nowrap}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- reading the pads ---------- */
  function read() {
    let gps = [];
    try { gps = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { gps = []; }
    const out = { lx: 0, ly: 0, rx: 0, ry: 0, btn: {}, n: 0, std: true };
    const big = (a, v) => Math.abs(v) > Math.abs(a) ? v : a;
    for (const gp of gps) {
      if (!gp || !gp.connected) continue;
      out.n++;
      let c = CAL[gp.index];
      if (!c || c.id !== gp.id) c = CAL[gp.index] = { id: gp.id, rest: gp.axes.map(v => v), seenR: false, hat: -1 };
      const std = gp.mapping === 'standard';
      if (!std) out.std = false;
      const ax = i => { const v = gp.axes[i]; if (v === undefined || Math.abs(c.rest[i]) > 0.5) return 0; return Math.abs(v) < DZ ? 0 : v; };
      const b = i => { const x = gp.buttons[i]; return !!x && (x.pressed || x.value > 0.5); };
      const B = {};
      let lx = ax(0), ly = ax(1), rx = 0, ry = 0;
      if (std) {
        rx = ax(2); ry = ax(3);
        ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right'].forEach((n, i) => { B[n] = b(i); });
      } else {
        // generic USB pads: the bottom face button is usually button 3 ("3"), right is 2, left is 4, top is 1
        B.y = b(0); B.b = b(1); B.a = b(2); B.x = b(3);
        B.lb = b(4); B.rb = b(5); B.lt = b(6); B.rt = b(7); B.select = b(8); B.start = b(9); B.l3 = b(10); B.r3 = b(11);
        B.up = b(12); B.down = b(13); B.left = b(14); B.right = b(15);
        if (gp.axes.length >= 4) { const r = gp.axes.length >= 6 && Math.abs(c.rest[5] || 0) < 0.5 ? [2, 5] : [2, 3]; rx = ax(r[0]); ry = ax(r[1]); }
        if (c.hat < 0) for (let i = 2; i < gp.axes.length; i++) if (Math.abs(c.rest[i]) > 1.05) c.hat = i;
        if (c.hat >= 0) {
          const v = gp.axes[c.hat];
          if (v >= -1.05 && v <= 1.05) {
            const k = ((Math.round((v + 1) / (2 / 7)) % 8) + 8) % 8;
            const d = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k];
            if (d[0] < 0) B.left = true; if (d[0] > 0) B.right = true; if (d[1] < 0) B.up = true; if (d[1] > 0) B.down = true;
          }
        }
      }
      if (Math.hypot(rx, ry) > 0.4) c.seenR = true;
      if (c.seenR) out.seenR = true;
      out.lx = big(out.lx, lx); out.ly = big(out.ly, ly); out.rx = big(out.rx, rx); out.ry = big(out.ry, ry);
      for (const n of BTNS) if (B[n]) out.btn[n] = true;
    }
    return out;
  }

  /* ---------- keys ---------- */
  function sendKey(type, code) {
    const key = KEYV[code] || (code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : code);
    const t = document.body || document.documentElement;
    try { t.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true })); } catch (e) {}
  }
  function press(id, act) {           // act: key code, [codes], function, or {down,up}
    if (held.has(id)) return;
    held.set(id, act);
    if (typeof act === 'string') sendKey('keydown', act);
    else if (Array.isArray(act)) act.forEach(k => sendKey('keydown', k));
    else if (typeof act === 'function') act();
    else if (act && act.down) act.down();
  }
  function release(id) {
    const act = held.get(id); if (act === undefined) return;
    held.delete(id);
    if (typeof act === 'string') sendKey('keyup', act);
    else if (Array.isArray(act)) act.forEach(k => sendKey('keyup', k));
    else if (act && act.up) act.up();
  }
  function releaseAll() { for (const id of [...held.keys()]) release(id); }

  /* ---------- menu navigation ---------- */
  const SEL = 'button,a[href],[role="button"],input[type="range"],input[type="checkbox"],select,summary,[data-pad],[tabindex]:not([tabindex="-1"])';
  function visible(el) {
    if (el.disabled || el.closest('[hidden],[inert],.eqpad-skip')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || +cs.opacity === 0) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return true;   // off screen (scroll list): can't test what covers it
    const top = document.elementFromPoint(cx, cy);
    return !!top && (top === el || el.contains(top) || top.contains(el) && top.matches && !top.matches(SEL));
  }
  function cands() { const root = (cfg.navRoot && cfg.navRoot()) || document; return [...root.querySelectorAll(SEL)].filter(visible); }
  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function setFocus(el) {
    if (focusEl && focusEl !== el) focusEl.classList.remove('eqpad-focus');
    focusEl = el;
    if (!el) return;
    el.classList.add('eqpad-focus');
    try { el.focus({ preventScroll: true }); } catch (e) {}
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
  }
  function pickStart(list) {
    let best = list[0], bs = -1;
    for (const e of list) {
      const r = e.getBoundingClientRect(), t = (e.textContent || '').trim();
      let sc = Math.min(r.width * r.height, 9e5);
      if (e.autofocus || e.matches('[data-pad-default]')) sc += 9e7;
      if (/(deploy|launch|sail|fight|play(?!er)|^start|go$)/i.test(e.id) || /\b(primary|play|start|cta|go)\b/i.test(e.className)) sc += 4e6;
      if (/^(play|start|go\b|deploy|launch|set sail|fight|continue|resume|keep|next|ok\b|done)/i.test(t)) sc += 3e6;
      if (/\bbig\b/.test(e.className)) sc += 2e6;
      if (/^(back|quit|menu|title|restart|settings|garage)/i.test(t)) sc -= 5e6;
      if (sc > bs) { bs = sc; best = e; }
    }
    return best;
  }
  function navMove(dir) {
    const list = cands(); if (!list.length) return;
    if (!focusEl || !list.includes(focusEl)) { setFocus(pickStart(list)); return; }
    if (focusEl.matches('input[type="range"]') && (dir === 'left' || dir === 'right')) {
      dir === 'left' ? focusEl.stepDown() : focusEl.stepUp();
      focusEl.dispatchEvent(new Event('input', { bubbles: true })); focusEl.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    if (focusEl.tagName === 'SELECT' && (dir === 'left' || dir === 'right')) {
      const n = focusEl.options.length; focusEl.selectedIndex = (focusEl.selectedIndex + (dir === 'left' ? n - 1 : 1)) % n;
      focusEl.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const c0 = center(focusEl), r0 = focusEl.getBoundingClientRect();
    let best = null, bs = 1e9;
    for (const el of list) {
      if (el === focusEl) continue;
      const c = center(el), r = el.getBoundingClientRect();
      // distance between the edges along the move, and how far off to the side
      const along = d[0] ? (d[0] > 0 ? r.left - r0.right : r0.left - r.right) : (d[1] > 0 ? r.top - r0.bottom : r0.top - r.bottom);
      const cAlong = (c.x - c0.x) * d[0] + (c.y - c0.y) * d[1];
      if (cAlong <= 2 && along < -2) continue;
      if (cAlong <= 2) continue;
      const side = d[0] ? Math.max(0, Math.max(r.top, r0.top) - Math.min(r.bottom, r0.bottom)) : Math.max(0, Math.max(r.left, r0.left) - Math.min(r.right, r0.right));
      const sc = Math.max(0, along) + side * 2.5 + Math.abs(d[0] ? c.y - c0.y : c.x - c0.x) * 0.3;
      if (sc < bs) { bs = sc; best = el; }
    }
    if (best) setFocus(best);
  }
  function navActivate() {
    const list = cands();
    if (!focusEl || !list.includes(focusEl)) { const el = pickStart(list); if (el) { setFocus(el); } return; }
    focusEl.click();
  }
  function navBack() {
    if (cfg.back && cfg.back() !== false) return;
    const list = cands();
    const el = list.find(e => /^\s*(←|‹|×|✕|x\s*$|back\b|close\b|resume\b|done\b|cancel\b|menu\b)/i.test(e.textContent || e.getAttribute('aria-label') || ''));
    if (el) { el.click(); return; }
    sendKey('keydown', 'Escape'); sendKey('keyup', 'Escape');
  }

  /* ---------- virtual cursor (for drawing / pointer games) ---------- */
  function cursorEl() { let el = document.getElementById('eqpad-cur'); if (!el) { el = document.createElement('div'); el.id = 'eqpad-cur'; document.body.appendChild(el); } return el; }
  function ptr(type, x, y, target, buttons) {
    if (!target) return;
    const o = { clientX: x, clientY: y, screenX: x, screenY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, buttons, button: 0, view: window };
    try { target.dispatchEvent(new PointerEvent(type, o)); } catch (e) {}
    const m = { pointerdown: 'mousedown', pointermove: 'mousemove', pointerup: 'mouseup' }[type];
    if (m) try { target.dispatchEvent(new MouseEvent(m, o)); } catch (e) {}
  }
  function clickable(el) { return el && el.closest && el.closest(SEL); }
  function updateCursor(dt, B, E) {
    const el = cursorEl(); el.style.display = 'block';
    if (!cur) cur = { x: innerWidth / 2, y: innerHeight / 2, down: false };
    let mx = S.lx, my = S.ly;
    if (B.left) mx = -1; if (B.right) mx = 1; if (B.up) my = -1; if (B.down) my = 1;
    const m = Math.hypot(mx, my);
    if (m > 0) {
      cur.hold = (cur.hold || 0) + dt; const sp = (cfg.cursorSpeed || 420) * Math.pow(Math.min(1, m), 1.6) * (1 + Math.min(1.8, cur.hold * 1.3));
      cur.x = Math.max(0, Math.min(innerWidth - 1, cur.x + mx / Math.max(1, m) * sp * dt));
      cur.y = Math.max(0, Math.min(innerHeight - 1, cur.y + my / Math.max(1, m) * sp * dt));
    }
    if (m === 0) cur.hold = 0;
    el.style.transform = 'translate(' + cur.x + 'px,' + cur.y + 'px)';
    const t = document.elementFromPoint(cur.x, cur.y);
    if (m > 0 || cur.down) ptr('pointermove', cur.x, cur.y, cur.down ? cur.downEl : t, cur.down ? 1 : 0);
    if (E.a) {
      cur.down = true; cur.moved = 0; cur.downEl = t; cur.cl = clickable(t); el.classList.add('down');
      if (!cur.cl) ptr('pointerdown', cur.x, cur.y, t, 1);
    } else if (cur.down && !B.a) {
      cur.down = false; el.classList.remove('down');
      if (cur.cl) { if (clickable(t) === cur.cl) cur.cl.click(); }
      else { ptr('pointerup', cur.x, cur.y, cur.downEl, 0); }
    }
  }
  function hideCursor() { const el = document.getElementById('eqpad-cur'); if (el) el.style.display = 'none'; if (cur && cur.down) { ptr('pointerup', cur.x, cur.y, cur.downEl, 0); cur.down = false; } }

  /* ---------- help card ---------- */
  function showHelp(sec) {
    if (!cfg.help || !cfg.help.length || !document.body) return;
    if (!helpEl) { helpEl = document.createElement('div'); helpEl.id = 'eqpad-help'; document.body.appendChild(helpEl); }
    // generic USB pads (SNES-style colours: yellow B bottom, red A right, green Y left, blue X top) get their own names
    const W2 = S.std ? WORD : Object.assign({}, WORD, { a: 'Yellow B', b: 'Red A', x: 'Green Y', y: 'Blue X', lb: 'L (top left)', rb: 'R (top right)', ls: 'D-pad / stick' });
    let rows = cfg.help.map(([k, v]) => [k, v]);
    if (!S.std) { rows = rows.filter(([k]) => k !== 'rs' && k !== 'lt' && k !== 'rt').map(([k, v]) => [k, v.replace(/\s*\((or|also) [^)]*trigger\)/i, '').replace(/\s*\(or D-pad\)/i, '')]); if (cfg.helpNoRight) rows = rows.concat(cfg.helpNoRight); }
    helpEl.innerHTML = '<b>Controller ready</b> (both controllers work)<div class="g">' + rows.map(([k, v]) => '<span>' + (W2[k] || k) + '</span><span>' + v + '</span>').join('') + '</div>';
    helpEl.style.opacity = 1; helpT = sec || 7; helpAt = performance.now();
  }

  /* ---------- main loop ---------- */
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const r = read();
    S.n = r.n; S.std = r.std;
    if (!r.n) { if (S.active) { releaseAll(); hideCursor(); S.active = false; } S.mx = S.my = S.lx = S.ly = S.rx = S.ry = S.lmag = S.rmag = 0; S.btn = {}; prev = {}; return; }
    S.lx = r.lx; S.ly = r.ly; S.rx = r.rx; S.ry = r.ry; S.lmag = Math.min(1, Math.hypot(r.lx, r.ly)); S.rmag = Math.min(1, Math.hypot(r.rx, r.ry));
    S.hasRight = !!r.seenR; S.btn = r.btn;
    S.mx = S.lx; S.my = S.ly; if (r.btn.left) S.mx = -1; if (r.btn.right) S.mx = 1; if (r.btn.up) S.my = -1; if (r.btn.down) S.my = 1;
    const B = r.btn, E = {};
    for (const n of BTNS) E[n] = B[n] && !prev[n];
    const anyIn = S.lmag > 0 || S.rmag > 0 || BTNS.some(n => B[n]);
    let woke = false;
    if (anyIn && !S.active) { S.active = true; woke = true; if (!shown) { shown = true; showHelp(7); } }
    prev = Object.assign({}, B);
    if (helpT > 0) { helpT -= dt; if (helpEl && (helpT <= 0 || (helpShownFor() > 1.2 && BTNS.some(n => E[n])))) { helpEl.style.opacity = 0; helpT = 0; } }
    if (!S.active) return;
    // hold Select + Start for a second to go back to the games list
    if (B.select && B.start) { comboT += dt; if (comboT > 1 && window.top !== window) { comboT = -99; try { window.top.location.href = new URL('../../index.html', location.href).href; } catch (e) {} } } else comboT = 0;
    const playing = !!cfg.playing();
    const cursorMode = playing && cfg.cursor && cfg.cursor();
    if (playing) {
      if (focusEl) setFocus(null);
      const keys = cfg.keys || {};
      for (const n of BTNS) {
        if (cursorMode && n === 'a') continue;
        if ((n === 'up' || n === 'down' || n === 'left' || n === 'right') && (cfg.dpadIsStick !== false || cursorMode)) continue;
        if (keys[n] === undefined) continue;
        B[n] ? press(n, keys[n]) : release(n);
      }
      if (cfg.stickKeys && !cursorMode) {
        const sk = cfg.stickKeys, th = 0.5;
        const dirs = { up: S.ly < -th || (cfg.dpadIsStick !== false && B.up), down: S.ly > th || (cfg.dpadIsStick !== false && B.down), left: S.lx < -th || (cfg.dpadIsStick !== false && B.left), right: S.lx > th || (cfg.dpadIsStick !== false && B.right) };
        for (const d in dirs) if (sk[d]) dirs[d] ? press('s_' + d, sk[d]) : release('s_' + d);
      }
      if (cursorMode) updateCursor(dt, B, E); else hideCursor();
      if (E.select && cfg.help && keys.select === undefined && !B.start) showHelp(5);
      if (cfg.frame) try { cfg.frame(S, dt, E); } catch (e) { console.warn(e); }
    } else {
      releaseAll(); hideCursor();
      // menus: stick or d-pad moves the highlight, bottom button presses it, right button goes back
      const dir = (B.up || S.ly < -0.55) ? 'up' : (B.down || S.ly > 0.55) ? 'down' : (B.left || S.lx < -0.55) ? 'left' : (B.right || S.lx > 0.55) ? 'right' : '';
      if (dir) { if (dir !== navDir) { navMove(dir); navT = 0.38; } else { navT -= dt; if (navT <= 0) { navMove(dir); navT = 0.14; } } }
      navDir = dir;
      autoT -= dt;
      if (autoT <= 0) { autoT = 0.25; if (!focusEl || !document.contains(focusEl) || !visible(focusEl)) { const l = cands(); setFocus(l.length ? pickStart(l) : null); } }
      if ((E.a || E.start) && !woke) navActivate();
      if (E.b) navBack();
      if (E.select) showHelp(5);
      if (cfg.menuFrame) try { cfg.menuFrame(S, dt, E); } catch (e) {}
    }
  }

  window.EQPad = {
    S,
    init(c) { cfg = Object.assign({ playing: () => false }, c || {}); css(); },
    release: releaseAll,
    focus: setFocus,
    get active() { return S.active; }
  };
  css();
  addEventListener('gamepadconnected', () => { S.n = 1; });
  requestAnimationFrame(tick);
})();
