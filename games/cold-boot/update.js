/* a tab left open keeps running the old game, so say when there is a newer one */
(() => {
  const mine = document.querySelector('meta[name=build]').content; let last = 0;
  const check = async () => {
    if (document.getElementById('upd') || Date.now() - last < 20000) return; last = Date.now();
    try {
      const m = (await (await fetch('./?now=' + Date.now(), { cache: 'no-store' })).text()).match(/name="build" content="([0-9a-f]+)"/);
      if (!m || m[1] === mine || document.getElementById('upd')) return;
      const b = document.createElement('button'); b.id = 'upd'; b.textContent = 'New version ready. Click to update (your progress is safe)';
      b.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9;background:#f4c95d;color:#2a2418;box-shadow:0 4px 18px #000a;max-width:calc(100% - 28px)';
      b.onclick = () => location.reload(); document.body.append(b);
    } catch (e) {}
  };
  addEventListener('focus', check); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); setInterval(check, 300000); check();
})();
