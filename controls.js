// Controls: gamepad everywhere, better take-control (mouse, keyboard, pad, touch) and a crisp HUD for it.
// Classic script, loaded after the main inline script. It patches a few of the page's functions; if anything here
// fails, the original versions keep working.
(() => {
  if (window.CTRL) return;
  const warned = {};
  const safe = (k, fn) => function (...a) { try { return fn.apply(this, a); } catch (e) { if (!warned[k]) { warned[k] = 1; console.warn('[controls] ' + k, e); } } };
  const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const el = id => document.getElementById(id);
  const coarse = () => matchMedia('(pointer:coarse)').matches;
  const C = {
    l: [0, 0], r: [0, 0], prev: [], padOn: false, padSeen: false, padT: -99, padFire: false, padAim: false,      // gamepad
    slot: 0, lastWpn: null, zoom: 0, aimMouse: false, aimTouch: false, spread: 0, shake: 0, sens: +store.get('steveSens', 1) || 1,
    cx: .5, inside: false, wheelT: 0, hurt: [], shooter: null, air: [], nadeT: 0, hudBad: false,
    joy: [0, 0], joyId: null, held: 0, tapT: 0, lastTap: 0, gap: 0, rhythm: 0, navT: 0, cur: null, kills: 0, hinted: {}, act: 0
  };
  const FR = { shotgun: .72, rocket: 1.05, laser: .2, bubble: .5, mini: .09, snow: .42, sniper: 1.15 };
  const live = () => mode === 'play' && !!run && !!M;
  const fps = () => live() && !!M.fps && !M.ended;
  const threeD = () => useX() && window.X3D && X3D.project;
  const aiming = () => C.aimMouse || C.padAim || C.aimTouch || ((keys.ShiftLeft || keys.ShiftRight) && fps() && !moving());
  const moving = () => keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || Math.hypot(tch.mx, tch.my) > .2;
  const zoomK = () => 1 + C.zoom * (C.slot === 1 && M && M.wpn && M.wpn.id === 'sniper' ? 1.5 : .5);

  // ---------- rumble ----------
  function rumble(ms, strong, weak) { try { const p = C.pad; if (!p || performance.now() / 1000 - C.padT > 20) return; const v = p.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => { }); } catch (e) { } }

  // ---------- who is under the crosshair (screen space, so it always matches what you see) ----------
  function under(range, assist) {
    const w = el('fpsWrap'), asp = w.clientWidth / Math.max(1, w.clientHeight), me = M.squad[0]; let best = null, bs = 1e9;
    for (const e of M.enemies) {
      if (e.hidden) continue; const d = dist(e, me); if (d > range) continue;
      const a = X3D.project(e.x, e.y, (e.jz || 0) * 1.5), b = X3D.project(e.x, e.y, 8.4 + (e.jz || 0) * 1.5); if (!a || !b) continue;
      const hgt = Math.max(.004, a.y - b.y), dx = Math.max(0, Math.abs(a.x - .5) * asp - hgt * .24), dy = b.y > .5 ? b.y - .5 : a.y < .5 ? .5 - a.y : 0, miss = Math.hypot(dx, dy);
      if (miss > assist) continue; if (!losOK(me, e)) continue;
      const s = miss * 5 + d / 800; if (s < bs) { bs = s; best = { e, d, miss, sx: a.x - .5, asp, head: dy === 0 && b.y + hgt * .27 > .5 }; }
    }
    return best;
  }
  const soft = () => performance.now() / 1000 - C.padT < 3 || !!tch.look || !!tch.stick;
  const assist = () => (soft() ? .03 : .011) * (aiming() ? .85 : 1);
  const ahead = (me, r) => { const a = M.ang || 0; return { x: me.x + Math.cos(a) * r - Math.sin(a) * 4.5, y: me.y + Math.sin(a) * r + Math.cos(a) * 4.5 }; };
  function hitIt(e, d, head) {
    hitEnemy(e, d, M.squad[0]); e.alert = 6; e.flinch = .35; M.hitT = .15; M.headT = head ? .2 : 0;
    (M.dn || (M.dn = [])).push({ x: e.x, y: e.y, v: Math.round(d), head, t: .9 }); beep(head ? 1100 : 760, .03); rumble(40, .1, .35);
  }
  const buffK = () => 1 + (run.buffs.some(b => b.k === 'conf') ? .2 : 0) + run.king / 300;

  // ---------- shooting ----------
  const oShoot = fpsShoot;
  fpsShoot = function (me) {
    if (!threeD()) return oShoot(me);
    try {
      C.act = performance.now(); for (const e of M.enemies) if (dist(e, me) < 170) e.alert = 4;
      if (C.slot === 1 && M.wpn) return fireSpecial(me);
      M.fireCD = [.34, .24, .2, .11, .26][M.gun]; M.kick = 7; M.flashT = .05; C.spread = Math.min(1, C.spread + .28); beep(360 + M.gun * 40, .03, 'square', .03);
      const t = under(240, assist()), end = t ? t.e : ahead(me, 110);
      M.fx.push({ t: 'shot', x1: me.x, y1: me.y, x2: end.x, y2: end.y, life: .05, c: IT(LOCK.wrap).c });
      if (t) hitIt(t.e, GUNS[M.gun].d * (t.head ? 1.6 : 1) * buffK(), t.head);
    } catch (e) { if (!warned.shoot) { warned.shoot = 1; console.warn('[controls] shoot', e); } oShoot(me); }
  };
  function fireSpecial(me) {
    const w = M.wpn, wide = w.id === 'shotgun' ? .05 : w.id === 'rocket' ? .035 : w.id === 'bubble' ? .025 : 0, rng = w.rng * 1.25;
    M.fireCD = FR[w.id] || .4; M.kick = 12; M.flashT = .06; C.spread = Math.min(1, C.spread + .5); C.shake = Math.max(C.shake, w.id === 'mini' ? 2 : 6);
    rumble(w.id === 'mini' ? 40 : 140, w.id === 'rocket' || w.id === 'sniper' ? .8 : .4, .5);
    const t = under(rng, assist() + wide), col = w.id === 'mini' ? IT(LOCK.wrap).c : w.c, m0 = M;
    for (let i = 0; i < w.shots; i++) setTimeout(safe('special', () => {
      if (M !== m0 || M.ended) return; const alive = t && M.enemies.includes(t.e), miss = ahead(me, rng * .8), end = alive ? t.e : t ? { x: t.e.x, y: t.e.y } : miss;
      M.fx.push({ t: w.id === 'rocket' ? 'rocket' : w.id === 'laser' ? 'laser' : w.id === 'bubble' ? 'bub' : 'shot', x1: me.x, y1: me.y, x2: end.x + rnd(-2, 2), y2: end.y + rnd(-2, 2), life: w.id === 'rocket' ? .3 : .09, c: col });
      beep({ shotgun: 140, rocket: 90, laser: 1400, bubble: 900, mini: 300, snow: 500, sniper: 200 }[w.id] || 400, .06, w.id === 'laser' ? 'sine' : 'square', .03);
      if (alive) { const fall = w.id === 'shotgun' ? (t.d < 25 ? 1.35 : t.d < 45 ? 1 : .5) : 1; hitIt(t.e, w.d * fall * (t.head ? 1.5 : 1) * buffK(), t.head); if (w.frz) t.e.flinch = 1.2; if (w.id === 'bubble') t.e.flinch = .8; }
      if (w.aoe) boom(end.x, end.y, w.aoe, w.d * .6, alive ? t.e : null);
    }), i * 65);
    w.ammo--; if (w.ammo <= 0) { feed(`Steve: out of ${w.n} ammo`, '#9aa0b0'); M.wpn = null; C.slot = 0; C.lastWpn = null; }
  }
  function boom(x, y, r, d, skip) {
    const me = M.squad[0]; M.fx.push({ t: 'boom', x1: x, y1: y, life: .5 }, { t: 'ring', x1: x, y1: y, life: .6 }); beep(75, .28, 'sawtooth', .05);
    for (const e of M.enemies) { const q = Math.hypot(e.x - x, e.y - y); if (e !== skip && q < r) { e.hidden = false; hitIt(e, d * (1 - q / r * .5), false); e.flinch = .7; } }
    const k = Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 70); C.shake = Math.max(C.shake, 14 * k); if (k > .1) rumble(220, k, k * .6);
  }

  // ---------- grenades ----------
  function throwNade() {
    if (!live() || !inMatch() || M.phase !== 'play') return; const me = M.squad[0], now = performance.now(); if (me.down || now < C.nadeT) return;
    if (!(M.nades > 0)) { big('NO GRENADES', '#ff7070', .9); beep(140, .06, 'square', .03); C.nadeT = now + 400; return; }
    let to; if (M.fps) { const t = threeD() ? under(95, .05) : null; to = t ? { x: t.e.x, y: t.e.y } : ahead(me, clamp(48 + (M.pitch || 0) * .9, 14, 88)); }
    else { const t = target(); if (!t || dist(t, me) > 95) { toast('Nobody close enough for a grenade', '#9aa0b0'); return; } to = { x: t.x, y: t.y }; if (typeof M.pep === 'number') M.pep = Math.min(8, M.pep + 1.6); }
    M.nades--; C.nadeT = now + 650; C.act = now; const T = .45 + Math.hypot(to.x - me.x, to.y - me.y) / 130;
    C.air.push({ m: M, x0: me.x, y0: me.y, x1: to.x, y1: to.y, t: 0, T, x: me.x, y: me.y, h: 5 }); beep(420, .08, 'triangle', .04);
  }
  function airTick(dt) {
    for (const g of [...C.air]) {
      if (g.m !== M) { C.air.splice(C.air.indexOf(g), 1); continue; } g.t += dt; const k = Math.min(1, g.t / g.T);
      g.x = g.x0 + (g.x1 - g.x0) * k; g.y = g.y0 + (g.y1 - g.y0) * k; g.h = 5 * (1 - k) + Math.sin(k * Math.PI) * 14;
      if (!M.fps && Math.random() < dt * 30) M.fx.push({ t: 'tap', x1: g.x, y1: g.y, life: .12 });
      if (k >= 1) { C.air.splice(C.air.indexOf(g), 1); if (!M.ended) boom(g.x1, g.y1, 25, 62); }
    }
  }
  // in take-control the player throws the grenades, so the automatic throw is off
  const oKit = kitTick;
  kitTick = function (dt, me) { if (!M.fps) return oKit(dt, me); const n = M.nades || 0; M.nades = 0; try { return oKit(dt, me); } finally { M.nades = n + (M.nades || 0); } };
  // a calmer stream of opponents while you are aiming by hand
  if (typeof director === 'function') { const oDir = director; director = function (dt, me) { if (M.fps) M.lull = (M.lull || 0) - dt * .55; return oDir(dt, me); }; }

  // ---------- being hit: where from ----------
  const oWB = wallBlock; wallBlock = function (from, to, d) { const r = oWB(from, to, d); C.shooter = !r && to && to.me ? from : null; if (r && to && to.me) rumble(60, .2, .1); return r; };
  const oDmg = dmg; dmg = function (a, d) {
    if (a && a.me && C.shooter && M.fps) { const s = C.shooter; C.hurt.push({ a: Math.atan2(s.y - a.y, s.x - a.x), t: 1.1 }); if (C.hurt.length > 6) C.hurt.shift(); C.shake = Math.max(C.shake, 5); rumble(110, .55, .3); }
    C.shooter = null; return oDmg(a, d);
  };

  // ---------- take-control update ----------
  const oUpd = fpsUpdate;
  fpsUpdate = function (dt, me) {
    try {
      if (!tch.stick) { tch.mx = C.l[0]; tch.my = C.l[1]; }
      if (performance.now() - C.act < 5000 || moving()) M.pep = Math.max(M.pep || 0, 3.7);           // playing by hand counts as fully engaged
      if (M.wpn !== C.lastWpn) { if (M.wpn && !C.lastWpn) { C.slot = 1; big(M.wpn.n.toUpperCase() + ' READY', M.wpn.c, 1); } C.lastWpn = M.wpn; if (!M.wpn) C.slot = 0; }
      if (C.slot === 1 && !M.wpn) C.slot = 0;
    } catch (e) { }
    const x0 = me.x, y0 = me.y; oUpd(dt, me);
    if (aiming()) { me.x = x0 + (me.x - x0) * .6; me.y = y0 + (me.y - y0) * .6; }
    C.spread = Math.max(0, C.spread - dt * 2.6); C.hurt.forEach(h => h.t -= dt); C.hurt = C.hurt.filter(h => h.t > 0);
  };
  function swap(n) { if (!fps()) return; const s = n == null ? (C.slot ? 0 : 1) : n; if (s === 1 && !M.wpn) { big('NO SPECIAL WEAPON YET', '#9aa0b0', .9); return; } if (s !== C.slot) { C.slot = s; M.fireCD = Math.max(M.fireCD || 0, .18); beep(520 + s * 180, .04, 'triangle', .03); } }

  // ---------- entering and leaving control ----------
  const TIP = '🎮 You have control: WASD move · mouse aims · click shoots · right-click zooms · G grenade · F wall · 1/2 weapons · ESC autoplay';
  const oEnter = enterFPS;
  enterFPS = function () {
    if (!el('fpsWrap')) setupFPS();                       // the cinematic views may have made a loose canvas already
    const t0 = toast; toast = () => { }; try { oEnter(); } finally { toast = t0; }
    safe('enter', () => {
      build(); C.act = performance.now(); C.slot = M.wpn ? 1 : 0; C.lastWpn = M.wpn; C.kills = M.kills;
      if (!M.ctl1) { M.ctl1 = 1; M.nades = Math.max(M.nades || 0, 2); M.landT = M.t; }                      // two grenades and a short grace period on the first take-over
      toast(performance.now() / 1000 - C.padT < 8 ? '🎮 You have control: sticks move and aim · RT shoot · LT zoom · A jump · X wall · B grenade · Y swap' : coarse() ? '🎮 You have control: left side moves, right side aims' : TIP, '#7fe0a0');
      if (store.get('steveCtlSeen', '') !== '1') { store.set('steveCtlSeen', '1'); help(); }
    })();
  };
  const oExit = exitFPS; exitFPS = function () { C.aimMouse = C.aimTouch = false; C.zoom = 0; const x = window.x3dCanvas; if (x) x.style.transform = ''; const c = el('ctlCard'); if (c) c.style.display = 'none'; return oExit(); };

  // ---------- DOM: overlay canvas, touch buttons, controls card ----------
  const css = document.createElement('style'); css.textContent = `
#fpsWrap{overflow:hidden}#fpsWrap #fps{cursor:none}
#ctlHud{background:transparent!important;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
#fpsWrap #fpsExit{z-index:6;font-size:11px;min-height:34px}
#tStick,#tFire,#tJump,#tRun{display:none!important}
#ctlTouch,#ctlJoy{display:none}
#ctlTouch{position:absolute;inset:0;z-index:4;pointer-events:none}
#ctlTouch button{position:absolute;pointer-events:auto;touch-action:none;font:inherit;font-size:10px;color:#fff;border:4px solid #000;border-radius:14px;width:66px;height:66px;background:rgba(42,47,62,.82);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25);user-select:none;-webkit-user-select:none}
#ctlTouch button.dn{filter:brightness(1.5)}
#ctlTouch .fire{right:18px;bottom:22px;width:98px;height:98px;border-radius:50%;background:rgba(210,48,48,.85);font-size:13px}
#ctlTouch .jump{right:128px;bottom:18px}#ctlTouch .aim{right:128px;bottom:94px}#ctlTouch .nade{right:20px;bottom:132px}#ctlTouch .wall{right:96px;bottom:170px}#ctlTouch .swap{right:20px;bottom:208px}
#ctlTouch .base,#ctlJoy{border:4px solid rgba(255,255,255,.45);background:rgba(0,0,0,.25);border-radius:50%}
#ctlTouch .base{position:absolute;width:120px;height:120px;left:22px;bottom:22px}
#ctlTouch .base i,#ctlJoy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.65);border:3px solid #000}
#ctlJoy{position:absolute;z-index:7;width:92px;height:92px;touch-action:none;opacity:.8}#ctlJoy i{width:38px;height:38px;margin:-19px 0 0 -19px}
@media (pointer:coarse){#ctlTouch{display:block}#ctlJoy.on{display:block}}
#ctlCard{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;background:#14161cf2;color:#fff;border:4px solid #000;box-shadow:0 0 0 3px #ffd25a,8px 8px 0 #000;padding:16px 20px;font-size:12px;line-height:2.1;display:none;max-width:92%;cursor:pointer}
#ctlCard h4{margin:0 0 8px;color:#ffd25a;font-size:14px}#ctlCard .g{display:grid;grid-template-columns:auto auto;gap:2px 18px}
#ctlCard kbd{font:inherit;font-size:11px;background:#f4f1e8;color:#111;border:2px solid #000;box-shadow:0 3px 0 #8a8a8a;padding:3px 6px;margin-right:4px}#ctlCard small{display:block;margin-top:8px;color:#9aa0b0;font-size:10px}
.ctlFocus{outline:5px solid #fff36a!important;outline-offset:2px}`;
  document.head.appendChild(css);
  let hud = null, hg = null;
  function build() {
    const w = el('fpsWrap'); if (!w || el('ctlHud')) return;
    hud = document.createElement('canvas'); hud.id = 'ctlHud'; w.appendChild(hud); hg = hud.getContext('2d');
    const t = document.createElement('div'); t.id = 'ctlTouch'; t.innerHTML = '<div class="base"><i></i></div><button class="swap">SWAP</button><button class="wall">WALL</button><button class="nade">NADE</button><button class="aim">AIM</button><button class="jump">JUMP</button><button class="fire">FIRE</button>'; w.appendChild(t);
    const b = (c, on, off) => { const q = t.querySelector('.' + c); q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); q.classList.add('dn'); safe('touch', on)(e); }); const up = e => { e.stopPropagation(); q.classList.remove('dn'); off && safe('touch', off)(e); }; q.addEventListener('pointerup', up); q.addEventListener('pointercancel', up); };
    b('fire', e => { M.firing = true; tch.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, e => { M.firing = false; if (tch.look && tch.look.id === e.pointerId) tch.look = null; });
    b('jump', () => fpsJump()); b('wall', () => buildWall()); b('nade', () => throwNade()); b('swap', () => swap()); b('aim', e => { C.aimTouch = !C.aimTouch; });
    const c = document.createElement('div'); c.id = 'ctlCard'; w.appendChild(c); c.addEventListener('pointerdown', e => { e.stopPropagation(); c.style.display = 'none'; });
    // the view follows the mouse without locking it: move to look, push against an edge to keep turning
    fpsC.addEventListener('pointerdown', safe('pd', e => { if (e.pointerType === 'touch' || !M || !M.fps) return; C.act = performance.now(); M.dragLook = null; if (e.button === 2) C.aimMouse = true; }));
    fpsC.addEventListener('pointermove', safe('pm', e => {
      if (e.pointerType === 'touch' || !M || !M.fps) return; const r = fpsC.getBoundingClientRect(); C.inside = true; C.cx = (e.clientX - r.left) / Math.max(1, r.width); C.act = performance.now(); M.dragLook = null;
      const k = C.sens / zoomK(); M.ang += clamp(e.movementX || 0, -120, 120) * .0036 * k; M.pitch = clamp((M.pitch || 0) - clamp(e.movementY || 0, -120, 120) * .17 * k, -45, 45);
    }));
    fpsC.addEventListener('pointerleave', () => { C.inside = false; });
    window.addEventListener('pointerup', safe('pu', e => { if (e.pointerType === 'touch') return; if (e.button === 2) C.aimMouse = false; if (M && M.fps && (e.buttons & 1)) M.firing = true; }));
    w.addEventListener('wheel', safe('wheel', e => { if (!fps()) return; e.preventDefault(); const n = performance.now(); if (n - C.wheelT < 170) return; C.wheelT = n; swap(); }), { passive: false });
  }
  function help() {
    build(); const c = el('ctlCard'); if (!c) return; const pad = performance.now() / 1000 - C.padT < 20; const k = (a, t) => `<div>${a.split('+').map(x => `<kbd>${x}</kbd>`).join('')}</div><div>${t}</div>`;
    c.innerHTML = `<h4>YOU ARE PLAYING NOW</h4><div class="g">${pad ? k('L STICK', 'move') + k('R STICK', 'aim') + k('RT', 'shoot') + k('LT', 'zoom') + k('A', 'jump') + k('X', 'cardboard wall') + k('B', 'grenade') + k('Y', 'swap weapon') + k('START', 'menu')
      : coarse() ? k('LEFT SIDE', 'move') + k('RIGHT SIDE', 'aim') + k('FIRE', 'hold and drag to track') + k('SWAP', 'special weapon')
        : k('W+A+S+D', 'move') + k('MOUSE', 'aim (no lock)') + k('CLICK', 'shoot') + k('RIGHT CLICK', 'zoom') + k('G', 'grenade') + k('F', 'cardboard wall') + k('1+2', 'swap weapon') + k('SPACE', 'jump') + k('SHIFT', 'sprint') + k('ESC', 'back to autoplay')}</div><small>Walk over loot to grab it. Click to close.</small>`;
    c.style.display = 'block'; clearTimeout(help.t); help.t = setTimeout(() => { c.style.display = 'none'; }, 9000);
  }
  // overhead joystick for touchscreens
  const joy = document.createElement('div'); joy.id = 'ctlJoy'; joy.innerHTML = '<i></i>';
  safe('joy', () => {
    joy.style.left = `calc(${TX / VW * 100}% + 8px)`; joy.style.top = `calc(${(TY + TH) / BH * 100}% - 104px)`; el('stage').appendChild(joy);
    const mv = e => { const r = joy.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .42), y = (e.clientY - r.top - r.height / 2) / (r.height * .42), m = Math.max(1, Math.hypot(x, y)); C.joy = [x / m, y / m]; joy.firstChild.style.transform = `translate(${C.joy[0] * 26}px,${C.joy[1] * 26}px)`; };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); C.joyId = e.pointerId; joy.setPointerCapture(e.pointerId); mv(e); });
    joy.addEventListener('pointermove', e => { if (C.joyId === e.pointerId) mv(e); });
    const up = e => { if (C.joyId !== e.pointerId) return; C.joyId = null; C.joy = [0, 0]; joy.firstChild.style.transform = ''; }; joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
  })();
  const oMap = mapKeys;
  mapKeys = function () { const k = oMap(); if (k) return k; if (!run || run.steve.x !== SPOT.couch || run.afk) return null; const v = C.joyId != null ? C.joy : C.l; return Math.hypot(v[0], v[1]) < .2 ? null : { x: v[0], y: v[1] }; };

  // ---------- overhead helpers shared by pad and keyboard ----------
  const seen = () => M.enemies.filter(e => !e.hidden), byD = (a, b) => dist(a, M.squad[0]) - dist(b, M.squad[0]);
  const target = () => M.focus && M.enemies.includes(M.focus) && !M.focus.hidden ? M.focus : seen().sort(byD)[0];
  function tap() {
    if (!inMatch() || M.phase !== 'play') return; const now = performance.now();
    if (M.mini) { const m = M.mini, x0 = TX + TW / 2 - 70, y0 = TY + TH / 2 - 30; const q = m.tg && m.tg[0]; if (typeof M.pep === 'number') M.pep = Math.min(8, M.pep + 1.6); return miniClick(q ? x0 + q.x * 140 : x0 + 70, q ? y0 + q.y * 60 : y0 + 30); }
    const e = target(); let p = { x: TX + TW / 2, y: TY + TH / 2 }; if (e) { const q = M.view3d && threeD() ? X3D.project(e.x, e.y, 4) : null; p = q ? { x: TX + q.x * TW, y: TY + q.y * TH } : W2S(e.x, e.y); }
    tvClick(p.x, p.y);
    const gap = now - C.lastTap; C.rhythm = C.gap && Math.abs(gap - C.gap) < C.gap * .18 && gap < 900 && gap > 110 ? C.rhythm + 1 : 0; C.gap = gap; C.lastTap = now;   // steady tapping pays
    if (C.rhythm && C.rhythm % 8 === 0) { addBux(6, 'rhythm'); big('IN THE POCKET!', '#7fe8ff', .9); }
  }
  function loot() {
    if (!inMatch() || M.phase !== 'play' || M.squad[0].down) return; const me = M.squad[0], ok = q => dist(q, me) < 260 && !inStorm(q);
    const l = [...(M.drops || []), ...M.chests.filter(c => !c.open), ...M.rares.filter(r => !r.taken), ...(M.kits || []), ...(M.glambs || []).filter(g => !g.taken), ...(M.vends || []).filter(v => !v.used)].filter(ok).sort(byD)[0];
    if (!l) return toast('No loot nearby', '#9aa0b0'); M.way = { x: l.x, y: l.y, rare: M.rares.includes(l) ? l : null }; M.focus = null; M.fx.push({ t: 'ping', x1: l.x, y1: l.y, life: .6 }); if (typeof M.pep === 'number') M.pep = Math.min(8, M.pep + 1); beep(700, .05, 'triangle', .03);
  }
  function cycle(dir) {
    if (!inMatch() || M.phase !== 'play') return; const me = M.squad[0], l = seen().filter(e => dist(e, me) < 170).sort((a, b) => Math.atan2(a.y - me.y, a.x - me.x) - Math.atan2(b.y - me.y, b.x - me.x)); if (!l.length) return;
    const i = l.indexOf(M.focus), n = l[(i < 0 ? 0 : i + dir + l.length) % l.length]; M.focus = n; M.way = null; M.fx.push({ t: 'ping', x1: n.x, y1: n.y, life: .6 }); beep(620, .04, 'triangle', .03);
  }
  const canTake = () => inMatch() && M.phase === 'play' && !M.spect && !M.fps && !M.squad[0].down && hands() >= .3;
  const phone = () => phoneUp(!document.body.classList.contains('phoneUp'));

  // ---------- menus with a gamepad ----------
  const vis = e => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  function root() {
    const m = el('menu'); if (m && m.classList.contains('on')) return m; const tp = el('tipsPage'); if (tp && !tp.hidden && vis(tp)) return tp;
    for (const id of ['unlock', 'ishop', 'deck', 'themes']) { const e = el(id); if (e && e.children.length && vis(e)) return e; }
    const o = el('ov'); if (o && !o.classList.contains('hide') && vis(o)) return o; return document.body.classList.contains('phoneUp') ? el('rcol') : null;
  }
  function setCur(e) { if (C.cur && C.cur !== e) C.cur.classList.remove('ctlFocus'); C.cur = e; if (e) { e.classList.add('ctlFocus'); e.scrollIntoView && e.scrollIntoView({ block: 'nearest' }); } }
  function nav(r, hit) {
    const all = [...r.querySelectorAll('button,.item,.nt,input[type=range],[onclick]')].filter(vis); if (!all.length) return setCur(null);
    const mid = e => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; };
    if (!C.cur || !all.includes(C.cur)) { const at = C.at; setCur(at ? all.slice().sort((a, b) => { const p = mid(a), q = mid(b); return Math.hypot(p[0] - at[0], p[1] - at[1]) - Math.hypot(q[0] - at[0], q[1] - at[1]); })[0] : all.find(b => /big|go/.test(b.className)) || all[0]); }
    C.at = mid(C.cur); let x = (hit.now(15) ? 1 : 0) - (hit.now(14) ? 1 : 0) + (Math.abs(C.raw[0]) > .55 ? Math.sign(C.raw[0]) : 0), y = (hit.now(13) ? 1 : 0) - (hit.now(12) ? 1 : 0) + (Math.abs(C.raw[1]) > .55 ? Math.sign(C.raw[1]) : 0); const n = performance.now();
    if (!x && !y) C.navT = 0; else if (n > C.navT) {
      C.navT = n + (C.navT ? 150 : 330); if (C.cur.type === 'range' && x) { C.cur.value = +C.cur.value + x * (+C.cur.step || .05); C.cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
      const best = all.filter(b => b !== C.cur).map(b => { const p = mid(b), dx = p[0] - C.at[0], dy = p[1] - C.at[1], al = dx * x + dy * y; return { b, s: al > 4 ? al + 2.2 * Math.abs(dx * y - dy * x) : 1e9 }; }).sort((a, b) => a.s - b.s)[0];
      if (best && best.s < 1e9) { setCur(best.b); beep(500, .02, 'square', .015); }
    }
    if (hit(0)) { const c = C.cur; c.click(); }
    if (hit(1) || (hit(9) && r.id === 'menu')) {
      if (r.id === 'menu') closeMenu(); else if (r.id === 'tipsPage') closeTips(); else if (r.id === 'rcol') { if (view && window.closeView) closeView(); else phoneUp(false); }
      else { const c = [...r.querySelectorAll('button')].find(b => /close|✕|×|back|got it|play/i.test(b.className + ' ' + b.textContent)); if (c && r.id !== 'ov') c.click(); }
      setCur(null);
    }
  }

  // ---------- gamepad ----------
  const dz = (x, y, d) => { const m = Math.hypot(x, y); if (m < d) return [0, 0]; const n = Math.min(1, (m - d) / (.96 - d)) / m; return [x * n, y * n]; };
  const curve = v => Math.sign(v) * Math.pow(Math.abs(v), 1.75);
  function hintOnce(k, t) { if (C.hinted[k]) return; C.hinted[k] = 1; toast(t, '#7fe0a0'); }
  function padTick(dt) {
    let p = null; const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const q of l) if (q && q.connected && q.buttons.length >= 10 && q.axes.length >= 2) { p = q; break; }
    if (!p) { if (C.padOn) { C.padOn = false; C.pad = null; C.l = [0, 0]; C.r = [0, 0]; C.padAim = false; if (C.padFire && M) M.firing = false; C.padFire = false; setCur(null); } return; }
    C.pad = p; if (!C.padOn) { C.padOn = true; if (!C.padSeen && run) { C.padSeen = true; toast('🎮 Controller connected. A is READY, START opens the menu.', '#7fe0a0'); } }
    const down = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .35)), hit = i => down(i) && !C.prev[i]; hit.now = down;
    C.raw = [p.axes[0] || 0, p.axes[1] || 0]; const L = dz(C.raw[0], C.raw[1], .2), R = dz(p.axes[2] || 0, p.axes[3] || 0, .14);
    if (L[0] || L[1] || R[0] || R[1] || p.buttons.some(b => b.pressed)) { C.padT = performance.now() / 1000; C.act = performance.now(); }
    try {
      const r = root(); if (r) { C.l = [0, 0]; C.r = [0, 0]; if (C.padFire && M) { M.firing = false; C.padFire = false; } if (C.padT > performance.now() / 1000 - 15) nav(r, hit); return; }
      if (C.cur) setCur(null); C.at = null; if (!live()) { C.l = [0, 0]; return; } C.l = L; C.r = R;
      if (hit(9)) { openMenu(); return; }
      if (M.fps && inMatch()) {
        const z = zoomK(), sl = threeD() && under(150, .06) ? .6 : 1; M.ang += curve(R[0]) * 3.3 * dt * sl / z; M.pitch = clamp((M.pitch || 0) - curve(R[1]) * 78 * dt * sl / z, -45, 45);
        const f = down(7); if (f) M.firing = true; else if (C.padFire) M.firing = false; C.padFire = f; C.padAim = down(6);
        if (hit(0)) fpsJump(); if (hit(2)) buildWall(); if (hit(1)) throwNade(); if (hit(3)) swap(); if (hit(10)) { tch.run = !tch.run; } if (!L[0] && !L[1]) tch.run = false; if (hit(11) || hit(8)) exitFPS(); if (hit(12)) swap(0); if (hit(13)) swap(1); return;
      }
      C.padAim = false; if (hit(2)) { phone(); return; }
      if (inMatch() && M.phase === 'bus') { if (hit(0)) manualJump(); hintOnce('bus', '🎮 A jumps from the bus. Left stick steers the glide.'); return; }
      if (playingMap()) {
        hintOnce('map', '🎮 A shoot (hold it) · B loot · LB/RB target · Y view · press the right stick to take control');
        if (hit(0)) { tap(); C.tapT = .26; } else if (down(0)) { C.tapT -= dt; if (C.tapT <= 0) { C.tapT = .26; tap(); } }
        if (hit(1)) loot(); if (hit(3)) cycleView(); if (hit(4)) cycle(-1); if (hit(5)) cycle(1); if (hit(7)) throwNade(); if (hit(11) && canTake()) enterFPS(); if (hit(8)) openDeck(); return;
      }
      // the house: walk with the stick, A uses what Steve is standing at
      if (!run.task && !run.bath) {
        const dir = Math.abs(L[0]) > .3 ? Math.sign(L[0]) : down(14) ? -1 : down(15) ? 1 : 0;
        if (dir && !(inMatch() && run.steve.x === SPOT.couch && !run.afk)) { run.steve.onArrive = null; run.steve.target = clamp(run.steve.x + dir * 22, SPOT.door, SPOT.gate); if (inMatch()) run.afk = true; }
        if (hit(0)) { if (run.phase === 'lobby' && run.power && Math.abs(run.steve.x - SPOT.couch) < 3) endLobby(); else interact(); }
        if (hit(3)) cycleView(); if (hit(1) && run.phase === 'lobby') lobbyClick(TX + TW / 2, TY + TH / 2, 1); if (hit(8)) openDeck();
      }
    } finally { C.prev = p.buttons.map((b, i) => down(i)); }
  }

  // ---------- keyboard ----------
  window.addEventListener('keydown', safe('key', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return; if (!live()) return; const c = e.code;
    if (c === 'KeyP' && !e.repeat && !el('menu').classList.contains('on')) { M.firing = false; phone(); return; }
    if (root()) return; C.act = performance.now();
    if ((c === 'Space' || c === 'Enter') && document.activeElement && document.activeElement.tagName === 'BUTTON') { document.activeElement.blur(); e.preventDefault(); }
    if (M.fps && inMatch()) {
      if (e.repeat) return; if (c === 'KeyG') throwNade(); else if (c === 'Digit1') swap(0); else if (c === 'Digit2') swap(1); else if (c === 'KeyH') help();
      else if (c === 'BracketLeft' || c === 'BracketRight') { C.sens = clamp(Math.round((C.sens + (c === 'BracketRight' ? .1 : -.1)) * 10) / 10, .3, 3); store.set('steveSens', C.sens); toast('🖱 Aim speed ' + C.sens.toFixed(1), '#7fe0a0'); } return;
    }
    if (e.repeat) { if (c === 'Space' && playingMap()) e.preventDefault(); return; }
    if (c === 'KeyV') cycleView(); else if (c === 'Enter' && run.phase === 'lobby' && run.power && !run.task && !boardOpen) endLobby();
    else if (playingMap()) { if (c === 'Space' || c === 'KeyE') { e.preventDefault(); C.held = 1; C.tapT = .28; tap(); } else if (c === 'KeyF') loot(); else if (c === 'KeyG') throwNade(); else if (c === 'KeyQ') cycle(1); else if (c === 'KeyT' && canTake()) enterFPS(); }
  }));
  window.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'KeyE') C.held = 0; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; C.held = 0; C.aimMouse = false; if (M) M.firing = false; });

  // ---------- the take-control HUD ----------
  const oHud = xHud; xHud = function () { if (hud && !C.hudBad) return; return oHud(); };
  const oDraw = fpsDraw; fpsDraw = function () { oDraw(); if (!hud || C.hudBad) return; try { drawHud(); } catch (e) { C.hudBad = true; console.warn('[controls] hud', e); } };
  const NAMES = { med: 'MED KIT', shield: 'SHIELD CAN', nade: 'GRENADES', heli: 'HELI-PACK', chute: 'LAUNCH PAD' };
  function gunIcon(g, px, c, x, y, s) { px.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const q = r[i]; if (q === '.') continue; g.fillStyle = q === 'c' ? c : '#d8dce4'; g.fillRect(x + i * s, y + j * s, s, s); } }); }
  const MAIN = ['.......', '#######', 'cccc##.', '.##.#..', '.#.....'];
  function drawHud() {
    const w = el('fpsWrap'), g = hg, dpr = Math.min(2, window.devicePixelRatio || 1), W = w.clientWidth, H = w.clientHeight; if (!W || !H) return;
    if (hud.width !== Math.round(W * dpr) || hud.height !== Math.round(H * dpr)) { hud.width = Math.round(W * dpr); hud.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!threeD()) return;
    const me = M.squad[0], u = clamp(Math.min(W / 760, H / 560), .72, 1.7), cx = W / 2, cy = H / 2, t = performance.now() / 1000, a = M.ang || 0, touch = coarse();
    const T = (s, x, y, c = '#fff', z = 11, al = 'left') => { const f = Math.max(9, Math.round(z * u)), o = Math.max(1, Math.round(f / 8)); g.font = `${f}px "Press Start 2P",monospace`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(0,0,0,.9)'; g.fillText(s, x + o, y + o); g.fillText(s, x - o, y); g.fillText(s, x, y - o); g.fillStyle = c; g.fillText(s, x, y); };
    const box = (x, y, ww, hh, c = 'rgba(8,10,16,.62)') => { g.fillStyle = c; g.fillRect(x, y, ww, hh); }, norm = v => Math.atan2(Math.sin(v), Math.cos(v));
    // name tags, health bars, loot names
    for (const e of M.enemies) {
      if (e.hidden) continue; const d = dist(e, me); if (d > 135 || !losOK(me, e)) continue; const p = X3D.project(e.x, e.y, 10.6 + (e.jz || 0) * 1.5); if (!p || p.x < -.1 || p.x > 1.1 || p.y < 0 || p.y > 1) continue;
      const x = p.x * W, y = p.y * H, bw = clamp(2300 / d, 26, 84) * u, bh = Math.max(4, 6 * u); box(x - bw / 2 - 2, y - 2, bw + 4, bh + 4, '#000'); g.fillStyle = '#5a1a1a'; g.fillRect(x - bw / 2, y, bw, bh); g.fillStyle = e.flash > 0 ? '#fff' : '#ff5a4a'; g.fillRect(x - bw / 2, y, bw * clamp(e.hp / 100, 0, 1), bh);
      if (e.sh > 0) { g.fillStyle = '#5ab0ff'; g.fillRect(x - bw / 2, y - 3 * u, bw * clamp(e.sh / 50, 0, 1), 3 * u); } if (d < 75) T(e.name.slice(0, 14), x, y - 8 * u, e.noob ? '#ffe08a' : '#fff', d < 40 ? 10 : 9, 'center');
    }
    for (const a2 of M.squad) { if (a2.me || a2.out) continue; const p = X3D.project(a2.x, a2.y, a2.dog ? 6 : 10); if (p) T((a2.down ? '✚ ' : '') + a2.name, p.x * W, p.y * H, a2.down ? '#ff7070' : '#7fd0ff', 9, 'center'); }
    const near = (l, f, n, c, r = 26) => (l || []).forEach(q => { if (f && !f(q)) return; const d = dist(q, me); if (d > r) return; const p = X3D.project(q.x, q.y, 5.5); if (p && p.y > .05 && p.y < .95) T(typeof n === 'function' ? n(q) : n, p.x * W, p.y * H, typeof c === 'function' ? c(q) : c, 10, 'center'); });
    near(M.chests, q => !q.open, 'CHEST', '#ffd25a', 34); near(M.drops, null, q => q.w.n.toUpperCase(), q => q.w.c, 60); near(M.rares, q => !q.taken, q => GUNS[q.tier].n.toUpperCase(), q => GUNS[q.tier].c, 45); near(M.kits, null, q => NAMES[q.k] || 'LOOT', q => (KITS[q.k] || {}).c || '#fff'); near(M.glambs, q => !q.taken, 'GOLDEN LAMB', '#ffd25a', 40); near(M.vends, q => !q.used, 'VENDING MACHINE', '#ff8a8a');
    // grenades in flight, damage numbers
    for (const n of C.air) { const p = X3D.project(n.x, n.y, n.h); if (p) { g.fillStyle = '#000'; g.beginPath(); g.arc(p.x * W, p.y * H, 8 * u, 0, 7); g.fill(); g.fillStyle = Math.floor(t * 12) % 2 ? '#ffd25a' : '#8ac040'; g.beginPath(); g.arc(p.x * W, p.y * H, 6 * u, 0, 7); g.fill(); } }
    for (const q of M.dn || []) { const p = X3D.project(q.x, q.y, 9 + (.9 - q.t) * 7); if (p) T(String(q.v), p.x * W + 14 * u, p.y * H, q.head ? '#ffd25a' : '#fff', q.head ? 17 : 13, 'center'); }
    // crosshair, hitmarker
    const hot = under(240, assist()), sp = (6 + C.spread * 12) * u * (aiming() ? .55 : 1), ln = 8 * u, th = Math.max(2, 2.4 * u); g.fillStyle = '#000'; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(cx + dx * sp + (dx < 0 ? -ln : dx ? 0 : -th / 2) - 1, cy + dy * sp + (dy < 0 ? -ln : dy ? 0 : -th / 2) - 1, (dx ? ln : th) + 2, (dy ? ln : th) + 2);
    g.fillStyle = hot ? '#ff5a5a' : '#fff'; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(cx + dx * sp + (dx < 0 ? -ln : dx ? 0 : -th / 2), cy + dy * sp + (dy < 0 ? -ln : dy ? 0 : -th / 2), dx ? ln : th, dy ? ln : th);
    if (M.hitT > 0) { g.strokeStyle = M.headT > 0 ? '#ffd25a' : '#fff'; g.lineWidth = 3 * u; g.beginPath(); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.moveTo(cx + p * 7 * u, cy + q * 7 * u); g.lineTo(cx + p * 16 * u, cy + q * 16 * u); } g.stroke(); }
    // where the shots come from
    for (const h of C.hurt) { const d = norm(h.a - a), R = Math.min(W, H) * .2; g.save(); g.translate(cx, cy); g.rotate(d); g.globalAlpha = Math.min(1, h.t); g.fillStyle = '#ff3a3a'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(-22 * u, -R); g.lineTo(0, -R - 20 * u); g.lineTo(22 * u, -R); g.lineTo(0, -R - 7 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    if (M.hurtT > 0 || me.hp < 30) { const k = Math.max(M.hurtT > 0 ? M.hurtT * 1.3 : 0, me.hp < 30 ? .22 + Math.sin(t * 5) * .08 : 0), gr = g.createRadialGradient(cx, cy, Math.min(W, H) * .32, cx, cy, Math.max(W, H) * .68); gr.addColorStop(0, 'rgba(255,0,0,0)'); gr.addColorStop(1, `rgba(255,0,0,${Math.min(.7, k)})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (inStorm(me)) { g.fillStyle = 'rgba(140,60,220,.2)'; g.fillRect(0, 0, W, H); }
    // compass
    const cw = Math.min(W * .46, 420 * u), cyy = 8, ch = 26 * u; box(cx - cw / 2, cyy, cw, ch); g.save(); g.beginPath(); g.rect(cx - cw / 2, cyy, cw, ch); g.clip(); const span = 1.9, X = v => cx + norm(v - a) / span * cw;
    for (let i = 0; i < 24; i++) { const v = i * Math.PI / 12, x = X(v); if (Math.abs(norm(v - a)) > span / 2 + .1) continue; const n = { 0: 'E', 3: 'SE', 6: 'S', 9: 'SW', 12: 'W', 15: 'NW', 18: 'N', 21: 'NE' }[i]; if (n) T(n, x, cyy + 18 * u, n.length < 2 ? '#fff' : '#aeb6c6', n.length < 2 ? 12 : 9, 'center'); else { g.fillStyle = '#8a92a4'; g.fillRect(x - 1, cyy + 9 * u, 2, 7 * u); } }
    const mark = (q, c) => { const x = clamp(X(Math.atan2(q.y - me.y, q.x - me.x)), cx - cw / 2 + 5, cx + cw / 2 - 5); g.fillStyle = c; g.beginPath(); g.moveTo(x, cyy + ch - 8 * u); g.lineTo(x + 5 * u, cyy + ch); g.lineTo(x - 5 * u, cyy + ch); g.fill(); }; M.squad.forEach(q => { if (!q.me && !q.out) mark(q, '#7fd0ff'); }); mark({ x: M.storm.cx, y: M.storm.cy }, '#c27aff'); g.restore(); g.fillStyle = '#ffd25a'; g.fillRect(cx - 1.5, cyy, 3, ch);
    const st = M.storm, left = Math.max(0, Math.ceil(((([0, .35, .62, .86].find(x => x > M.t / M.T) ?? 1) * M.T) - M.t) / TVSPD)); T(`👤${M.players}  ☠${M.kills}  🌀${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, cx, cyy + ch + 19 * u, '#fff', 11, 'center'); if (inStorm(me)) T('IN THE STORM! FOLLOW THE PURPLE MARK', cx, cyy + ch + 40 * u, '#e0b0ff', 11, 'center');
    // minimap
    const mm = 118 * u, mx = W - mm - 10, my = 54, ox = M.cx0 - 180, oy = M.cy0 - 180, sc = mm / 360; box(mx - 4, my - 4, mm + 8, mm + 8, '#000'); g.imageSmoothingEnabled = false; if (mapC) g.drawImage(mapC, ox * mapC.width / MW, oy * mapC.height / MH, 360 * mapC.width / MW, 360 * mapC.height / MH, mx, my, mm, mm);
    g.save(); g.beginPath(); g.rect(mx, my, mm, mm); g.clip(); const P = q => [mx + (q.x - ox) * sc, my + (q.y - oy) * sc]; g.strokeStyle = '#d79aff'; g.lineWidth = 2; g.beginPath(); g.arc(mx + (st.cx - ox) * sc, my + (st.cy - oy) * sc, Math.max(1, st.r * sc), 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; g.beginPath(); g.arc(mx + (st.cx - ox) * sc, my + (st.cy - oy) * sc, Math.max(1, st.to * sc), 0, 7); g.stroke();
    for (const q of M.enemies) if (!q.hidden && (q.state === 'fight' || q.alert > 0) && dist(q, me) < 130) { const p = P(q); g.fillStyle = '#ff4a3a'; g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); } for (const q of M.squad) if (!q.me && !q.out) { const p = P(q); g.fillStyle = '#7fd0ff'; g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); }
    { const [x, y] = P(me); g.fillStyle = '#ffd25a'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.lineTo(x + Math.cos(a + 2.5) * 7, y + Math.sin(a + 2.5) * 7); g.lineTo(x + Math.cos(a - 2.5) * 7, y + Math.sin(a - 2.5) * 7); g.closePath(); g.stroke(); g.fill(); } g.restore();
    // feed, big messages, elim banner
    M.feed.slice(-4).forEach((f, i) => T(f.t.slice(0, 34), 12, 24 * u + i * 19 * u, f.c, 10)); M.msgs.forEach((m, i) => T(m.t, cx, cy - 78 * u - i * 30 * u, m.c, 19, 'center'));
    if (M.elimBan) T('☠ ELIMINATED ' + M.elimBan.n.toUpperCase(), cx, cy + 74 * u, '#ffd25a', 14, 'center'); if (me.down) T(me.out ? 'ELIMINATED' : 'KNOCKED · HANG ON FOR A REVIVE', cx, cy + 108 * u, '#ff7070', 15, 'center');
    // shield, health, kits
    const bw = 190 * u, bx = 12, by = touch ? H - 200 : H - 62 * u; box(bx - 4, by - 6 * u, bw + 62 * u, 58 * u); g.fillStyle = '#1c3a58'; g.fillRect(bx, by, bw, 18 * u); g.fillStyle = '#5ab0ff'; g.fillRect(bx, by, bw * clamp(me.sh / 50, 0, 1), 18 * u); g.fillStyle = '#1e4024'; g.fillRect(bx, by + 24 * u, bw, 22 * u); g.fillStyle = me.hp < 35 ? '#ff5a5a' : '#46c46e'; g.fillRect(bx, by + 24 * u, bw * clamp(me.hp / 100, 0, 1), 22 * u); T(String(Math.ceil(me.sh)), bx + bw + 8 * u, by + 15 * u, '#9fd4ff', 12); T(String(Math.ceil(me.hp)), bx + bw + 8 * u, by + 42 * u, '#c6f6c6', 13);
    [['✚', M.med, '#ff6a6a'], ['◆', M.shd, '#6ab8ff']].filter(q => q[1]).forEach((q, i) => T(q[0] + q[1], bx + i * 54 * u, by - 14 * u, q[2], 12));
    // weapons, mats, grenades
    if (!touch) {
      const sw = 104 * u, sh = 58 * u, sy = H - sh - 12, slots = [[GUNS[M.gun].n, GUNS[M.gun].c, MAIN, '∞'], M.wpn ? [M.wpn.n, M.wpn.c, (SPEC.find(s => s.id === M.wpn.id) || {}).px || MAIN, String(M.wpn.ammo)] : null];
      slots.forEach((s, i) => { const x = W - (2 - i) * (sw + 8) - 4, on = C.slot === i; box(x, sy, sw, sh, on ? 'rgba(40,46,66,.9)' : 'rgba(8,10,16,.6)'); g.strokeStyle = on ? '#ffd25a' : '#000'; g.lineWidth = on ? 4 : 2; g.strokeRect(x, sy, sw, sh); T(String(i + 1), x + 6 * u, sy + 16 * u, on ? '#ffd25a' : '#9aa0b0', 10); if (s) { gunIcon(g, s[2], s[1], x + 24 * u, sy + 12 * u, 6.4 * u); T(s[3], x + sw - 6 * u, sy + sh - 7 * u, '#fff', 13, 'right'); } else T('EMPTY', x + sw / 2, sy + 36 * u, '#7a8090', 9, 'center'); });
      const s = slots[C.slot] || slots[0]; T(s[0], W - 10, sy - 32 * u, s[1], 12, 'right'); T(`🧱${M.mats || 0} F   ●${M.nades || 0} G`, W - 10, sy - 11 * u, '#e8cf98', 11, 'right');
    } else { T(M.wpn && C.slot ? `${M.wpn.n} ${M.wpn.ammo}` : GUNS[M.gun].n, 12, by - 34 * u, M.wpn && C.slot ? M.wpn.c : GUNS[M.gun].c, 11); T(`🧱${M.mats || 0}  ●${M.nades || 0}`, 12, by - 54 * u, '#e8cf98', 11); }
  }

  // ---------- one loop for everything that is not part of the game's own update ----------
  let last = performance.now(), joyShown = null;
  const step = safe('loop', dt => {
    padTick(dt); if (window.X3D && X3D.project && !X3D._ctl) { const op = X3D.project; X3D._ctl = 1; X3D.project = function (x, z, up) { const p = op(x, z, up); if (p && M && M.fps && C.zoom > .01) { const k = zoomK(); p.x = .5 + (p.x - .5) * k; p.y = .5 + (p.y - .5) * k; } return p; }; }
    const j = coarse() && live() && playingMap() && !M.fps; if (j !== joyShown) { joyShown = j; joy.classList.toggle('on', j); }
    if (!live()) return; airTick(dt * TVSPD); if (C.held && playingMap()) { C.tapT -= dt; if (C.tapT <= 0) { C.tapT = .28; tap(); } }
    const w = el('fpsWrap'); if (w && !M.fps && w.style.display === 'block') w.style.display = 'none'; if (M.fps && M.spect) return exitFPS(); if (!M.fps) return;
    if (M.kills > C.kills) { rumble(260, .7, .7); C.kills = M.kills; } C.zoom += ((aiming() ? 1 : 0) - C.zoom) * Math.min(1, dt * 11); if (C.zoom < .004) C.zoom = 0; C.shake = Math.max(0, C.shake - dt * 34);
    if (C.inside && !root()) { const e = C.cx < .07 ? -(1 - C.cx / .07) : C.cx > .93 ? (C.cx - .93) / .07 : 0; M.ang += e * 2.1 * dt; }                                   // cursor pressed against an edge keeps turning
    if (soft() && threeD() && (M.firing || C.r[0] || C.r[1] || tch.look)) { const t = under(140, .07); if (t && t.miss > .002) M.ang += t.sx * 1.35 / zoomK() * Math.min(1, dt * 2.6); }    // gentle pull for sticks and thumbs
    const x = window.x3dCanvas; if (x && useX()) { const k = zoomK() * (C.shake > .3 ? 1.02 : 1); x.style.transform = k > 1.002 || C.shake > .3 ? `translate(${rnd(-1, 1) * C.shake}px,${rnd(-1, 1) * C.shake}px) scale(${k})` : ''; }
    if (coarse()) { const b = document.querySelector('#ctlTouch .base'); if (b) { const s = tch.stick, r = w.getBoundingClientRect(); if (s) { b.style.left = (s.x - r.left - 60) + 'px'; b.style.top = (s.y - r.top - 60) + 'px'; b.style.bottom = 'auto'; } else { b.style.left = '22px'; b.style.top = 'auto'; b.style.bottom = '22px'; } b.firstChild.style.transform = `translate(${tch.mx * 36}px,${tch.my * 36}px)`; if (s) tch.run = Math.max(Math.abs(tch.mx), Math.abs(tch.my)) >= .99; } const am = document.querySelector('#ctlTouch .aim'); if (am) am.classList.toggle('dn', C.aimTouch); }
  });
  (function loop2(now) { const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n; step(dt); requestAnimationFrame(loop2); })();
  window.addEventListener('gamepadconnected', safe('conn', () => { if (run && !C.padSeen) { C.padSeen = true; toast('🎮 Controller connected. A is READY, START opens the menu.', '#7fe0a0'); } }));
  window.CTRL = { pad: () => C.pad, help, state: C, throwNade, swap, tap, loot };
})();
