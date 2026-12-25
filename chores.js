// chores.js: extra short minigames plus the optional between-match chores.
// Classic script, loaded after the main inline script. It wraps the existing task framework
// (taskDown, taskMove, taskUp, taskUpdate, drawPanel, drawHUD, repairTask, showTask, interact)
// and only acts on tasks that carry chore:true. The original kinds are untouched.
(function () {
  // ---------- small helpers (panel coordinates: 0..212 across, 0..118 down; play area starts at y 20) ----------
  const warned = {};
  const warn = (k, e) => { if (!warned[k]) { warned[k] = 1; console.warn('[chores] ' + k, e); } };
  const r = (x, y, w, h, c) => R(PX + x, PY + y, w, h, c);
  const circ = (x, y, rad, c) => { b.fillStyle = c; b.beginPath(); b.arc(PX + x, PY + y, Math.max(.1, rad), 0, 7); b.fill(); };
  const line = (x1, y1, x2, y2, c, w = 1) => { b.strokeStyle = c; b.lineWidth = w; b.beginPath(); b.moveTo(PX + x1, PY + y1); b.lineTo(PX + x2, PY + y2); b.stroke(); b.lineWidth = 1; };
  const T = (s, x, y, c = '#fff', al = 'left', sz = 8) => txt(String(s), (PX + x) * SC, (PY + y) * SC, c, sz, al);
  // text that shrinks to fit the panel
  const TF = (s, x, y, c, big) => { let f = big || 15; const max = PW * SC - 24; ctx.font = `${f}px ${FONT}`; const w = ctx.measureText(s).width; if (w > max) f = Math.max(9, Math.floor(f * max / w)); ctx.font = `${f}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.fillText(s, (PX + x) * SC + 2, (PY + y) * SC + 2); ctx.fillStyle = c; ctx.fillText(s, (PX + x) * SC, (PY + y) * SC); ctx.textAlign = 'left'; };
  const mx = () => mouse.bx - PX, my = () => mouse.by - PY, now = () => performance.now() / 1000;
  const near = (x, y, q, d) => Math.hypot(x - q.x, y - q.y) < d;
  const good = () => { beep(900, .05, 'triangle', .05); setTimeout(() => beep(1300, .06, 'triangle', .05), 55); };
  const bad = () => beep(150, .12, 'sawtooth', .04);
  const mix = (a, c, k) => { k = clamp(k, 0, 1); const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), C = p(c); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  function finish(t, win, perfect, msg) { if (t.over) return; t.over = { win: !!win, perfect: !!(win && perfect), msg: msg || (win ? 'Done!' : 'Time!'), life: win ? 1.15 : 1.6, max: win ? 1.15 : 1.6, conf: Array.from({ length: win && perfect ? 34 : 0 }, () => ({ x: rnd(6, 206), y: rnd(-40, 20), v: rnd(40, 90), c: pick(['#ffd25a', '#ff5a7a', '#5ab0ff', '#7fe0a0', '#c27aff']) })) }; if (win && perfect) jingle(3); else if (win) jingle(1); else { bad(); setTimeout(() => beep(110, .25, 'sawtooth', .04), 140); } }
  // Simba's head, used by a few games
  const dogHead = (x, y, look = 0) => { r(x, y, 20, 14, '#c98f4e'); r(x + 1, y - 6, 5, 8, '#8a5a2e'); r(x + 14, y - 6, 5, 8, '#8a5a2e'); r(x + 5 + look, y + 4, 2, 3, '#1a1410'); r(x + 13 + look, y + 4, 2, 3, '#1a1410'); r(x + 8 + look, y + 8, 5, 3, '#2a1a10'); };

  const G = {};

  // ---------- 1. dishes: rub clean, drag to the rack, keep the tower straight ----------
  G.dishes = { n: 'Doing the dishes', time: 14, hint: t => t.p.clean ? 'DRAG the clean plate onto the rack' : 'RUB the plate clean',
    init(t) { t.need = 4; t.done = 0; t.lean = 0; t.stack = []; t.broke = 0; t.p = G.dishes.plate(); },
    plate: () => ({ x: 82, y: 66, clean: false, spots: Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i * 1.05) * rnd(6, 18), y: Math.sin(i * 1.05) * rnd(6, 18), hp: 1, c: pick(['#8a5a2e', '#b0481a', '#6a7a2a']) })) }),
    down(t, x, y) { if (t.p.clean && near(x, y, t.p, 30)) t.drag = { dx: x - t.p.x, dy: y - t.p.y }; else t.rub = true; },
    move(t, x, y, d) { if (t.drag) { t.p.x = clamp(x - t.drag.dx, 26, 192); t.p.y = clamp(y - t.drag.dy, 40, 96); return; }
      if (t.rub && mouse.down && !t.p.clean) { for (const s of t.p.spots) if (Math.hypot(x - t.p.x - s.x, y - t.p.y - s.y) < 11) s.hp -= Math.min(d, 16) * .055; t.p.spots = t.p.spots.filter(s => s.hp > 0); if (!t.p.spots.length) { t.p.clean = true; good(); } } },
    up(t) { t.rub = false; if (!t.drag) return; t.drag = null; if (t.p.x < 146) { t.p.x = 82; t.p.y = 66; return; }
      const off = clamp(t.p.x - 180, -18, 18); t.lean += off * .6; t.stack.push(off); t.done++; beep(1500, .04, 'triangle', .05); beep(2100, .05, 'triangle', .03);
      if (Math.abs(t.lean) > 12) { t.broke++; t.done = Math.max(0, t.done - 2); t.stack = t.stack.slice(0, t.done); t.lean = 0; t.crash = 1; t.time -= 1; bad(); toast('🍽 CRASH. Simba has left the kitchen.', '#ffb27a'); }
      if (t.done >= t.need) return finish(t, true, !t.broke && t.time > 2, t.broke ? 'Clean! Two fewer plates, though' : 'Spotless. You can see your face in them'); t.p = G.dishes.plate(); },
    tick(t, dt) { if (t.crash > 0) t.crash -= dt; },
    timeup: t => t.done >= 3 ? { win: true, msg: 'Close enough. The last one can soak' } : { win: false, msg: 'They are "soaking" until Tuesday' },
    draw(t) { r(6, 20, 142, 94, '#5a6470'); r(10, 24, 134, 86, '#8fb8d0'); for (let i = 0; i < 9; i++) circ(18 + (i * 37) % 120, 34 + (i * 23) % 70 + Math.sin(now() * 2 + i) * 2, 3 + i % 3, 'rgba(255,255,255,.35)');
      r(152, 106, 56, 5, '#8a6a4a'); r(154, 111, 4, 4, '#6a4a2a'); r(202, 111, 4, 4, '#6a4a2a');
      t.stack.forEach((o, i) => { r(160 + o + t.lean * i * .35, 101 - i * 6, 40, 4, '#f4f1e8'); r(164 + o + t.lean * i * .35, 105 - i * 6, 32, 1, '#c8c4b8'); });
      if (t.crash > 0) for (let i = 0; i < 12; i++) r(180 + Math.cos(i) * (1 - t.crash) * 40, 100 - Math.sin(i * 1.7) * (1 - t.crash) * 30, 4, 3, '#f4f1e8');
      for (let i = 0; i < t.need - t.done - 1; i++) r(12, 100 - i * 5, 26, 3, '#d8ccb0');
      const p = t.p; circ(p.x, p.y, 27, '#c8c4b8'); circ(p.x, p.y, 25, p.clean ? '#ffffff' : '#ece6d6'); circ(p.x, p.y, 17, p.clean ? '#f0f8ff' : '#e0d8c4');
      p.spots.forEach(s => circ(p.x + s.x, p.y + s.y, 2 + 4 * s.hp, s.c));
      if (p.clean && Math.floor(now() * 6) % 2) { r(p.x - 16, p.y - 14, 2, 6, '#fff'); r(p.x - 18, p.y - 12, 6, 2, '#fff'); }
      if (!t.drag && !p.clean) { r(mx() - 7, my() - 4, 14, 9, '#ffd25a'); r(mx() - 7, my() + 2, 14, 3, '#46a05a'); } },
    hud(t) { T(`${t.done}/${t.need}`, 204, 28, '#7fe8ff', 'right'); if (Math.abs(t.lean) > 7) T('WOBBLY', 180, 40, '#ff8b8b', 'center'); } };

  // ---------- 2. laundry: drag to the right basket, catch the rogue sock ----------
  const CLOTH = [{ k: 0, d: 'shirt', c: '#ffffff' }, { k: 0, d: 'towel', c: '#f4f1e8' }, { k: 0, d: 'shirt', c: '#eef4ff' }, { k: 1, d: 'shirt', c: '#e23b3b' }, { k: 1, d: 'jeans', c: '#3a6aa0' }, { k: 1, d: 'shirt', c: '#46c46e' }, { k: 2, d: 'lamb', c: '#f4f1e8' }, { k: 2, d: 'ball', c: '#c8e03a' }, { k: 2, d: 'bone', c: '#f4e8c8' }];
  const BASK = [{ x: 38, n: 'WHITES', c: '#e8e8f0' }, { x: 106, n: 'COLORS', c: '#c0508a' }, { x: 174, n: "SIMBA'S", c: '#c98f4e' }];
  function cloth(d, c, x, y) {
    if (d === 'shirt') { r(x - 9, y - 9, 18, 20, c); r(x - 15, y - 9, 7, 8, c); r(x + 8, y - 9, 7, 8, c); r(x - 3, y - 9, 6, 3, '#00000033'); r(x - 9, y + 9, 18, 2, '#00000022'); }
    else if (d === 'towel') { r(x - 11, y - 11, 22, 24, c); r(x - 11, y - 6, 22, 2, '#9ad4f5'); r(x - 11, y + 7, 22, 2, '#9ad4f5'); }
    else if (d === 'jeans') { r(x - 9, y - 12, 18, 9, c); r(x - 9, y - 4, 8, 18, c); r(x + 1, y - 4, 8, 18, c); r(x - 9, y - 12, 18, 2, '#24486a'); }
    else if (d === 'lamb') { r(x - 9, y - 6, 18, 12, c); r(x + 7, y - 10, 8, 8, c); r(x + 12, y - 8, 2, 2, '#222'); r(x - 6, y + 6, 3, 4, '#d8d0c0'); r(x + 3, y + 6, 3, 4, '#d8d0c0'); }
    else if (d === 'ball') { circ(x, y, 9, c); line(x - 8, y - 3, x + 8, y - 3, '#fff', 1.5); }
    else { r(x - 10, y - 2, 20, 5, c); for (const [a, s] of [[-12, -5], [-12, 2], [8, -5], [8, 2]]) r(x + a, y + s, 5, 5, c); } }
  G.laundry = { n: 'Sorting the laundry', time: 14, hint: () => 'DRAG each thing to its basket. Tap the sock!',
    init(t) { t.q = shuffle(CLOTH).slice(0, 8); t.i = 0; t.ok = 0; t.wrong = 0; t.pos = { x: 106, y: 44 }; t.sock = { x: -12, y: 66, wait: rnd(2, 4), got: false }; t.pink = 0; },
    down(t, x, y) { const s = t.sock; if (!s.got && s.wait <= 0 && near(x, y, s, 15)) { s.got = true; good(); toast('🧦 Got the rogue sock. It had a head start.', '#7fe0a0'); return; } if (near(x, y, t.pos, 22)) t.drag = { dx: x - t.pos.x, dy: y - t.pos.y }; },
    move(t, x, y) { if (t.drag) { t.pos.x = clamp(x - t.drag.dx, 12, 200); t.pos.y = clamp(y - t.drag.dy, 28, 104); } },
    up(t) { if (!t.drag) return; t.drag = null; const it = t.q[t.i]; if (t.pos.y < 66) return; const bi = BASK.findIndex(q => Math.abs(q.x - t.pos.x) < 33); if (bi < 0) { t.pos = { x: 106, y: 44 }; return; }
      if (bi === it.k) { t.ok++; good(); } else { t.wrong++; bad(); if (bi === 0 && it.k === 1) { t.pink = 1; toast('👚 The whites are pink now. It is a look.', '#ff9ac0'); } else if (it.k === 2) toast('🐑 The lamb went through the wash. It has seen things.', '#ffb27a'); }
      t.i++; t.pos = { x: 106, y: 44 }; if (t.i >= t.q.length) finish(t, t.ok >= 6, t.ok >= 8 && t.sock.got, t.ok >= 8 ? (t.sock.got ? 'Every sock has a partner. Unheard of' : 'Sorted! One sock remains at large') : t.ok >= 6 ? 'Mostly sorted' : 'Everything is pink'); },
    tick(t, dt) { const s = t.sock; if (s.got) return; if (s.wait > 0) { s.wait -= dt; return; } s.x += 46 * dt; if (s.x > 224) { s.x = -12; s.wait = rnd(1.5, 3); } },
    timeup: t => t.ok >= 6 ? { win: true, msg: 'Good enough to close the lid on' } : { win: false, msg: 'It is now "the chair" of clothes' },
    draw(t) { r(6, 20, 200, 94, '#cfe0e8'); for (let i = 0; i < 10; i++) r(6 + i * 20, 20, 1, 94, '#bcd0d8'); r(6, 78, 200, 36, '#a8bcc4');
      BASK.forEach((q, i) => { r(q.x - 28, 84, 56, 28, '#8a6a4a'); r(q.x - 26, 86, 52, 24, i === 0 && t.pink ? '#ffb8d0' : q.c); for (let k = 0; k < 6; k++) r(q.x - 26 + k * 9, 96, 5, 2, '#00000022'); });
      const s = t.sock; if (!s.got && s.wait <= 0) { const y = s.y + Math.abs(Math.sin(now() * 14)) * -4; r(s.x - 4, y - 10, 8, 12, '#ff7ae0'); r(s.x - 4, y, 13, 6, '#ff7ae0'); r(s.x - 4, y - 10, 8, 3, '#fff'); r(s.x - 2, y - 5, 2, 2, '#111'); r(s.x + 2, y - 5, 2, 2, '#111'); const l = Math.floor(now() * 12) % 2; r(s.x - 2 + l * 3, y + 6, 2, 4, '#111'); r(s.x + 5 - l * 3, y + 6, 2, 4, '#111'); }
      const it = t.q[t.i]; if (it) cloth(it.d, it.c, t.pos.x, t.pos.y); const nx = t.q[t.i + 1]; if (nx) { b.save(); b.globalAlpha = .45; cloth(nx.d, nx.c, 188, 36); b.restore(); } },
    hud(t) { BASK.forEach(q => T(q.n, q.x, 104, '#1a1a22' === q.c ? '#fff' : '#fff', 'center')); T(`${t.i}/${t.q.length}`, 12, 32, '#7fe8ff'); } };

  // ---------- 3. lawn: steer the mower, spare the gnomes ----------
  const LC = 20, LR = 8, LW = 10, LH = 11, LX = 6, LY = 22;
  G.lawn = { n: 'Mowing the lawn', time: 14, hint: () => 'STEER with the pointer. Mind the gnomes',
    init(t) { t.g = new Uint8Array(LC * LR); t.m = { x: 18, y: 100, stall: 0, a: 0 }; t.bonk = 0; t.cut = 0; t.gn = [[70, 46], [128, 80], [176, 44]].map(([x, y]) => ({ x: x + rnd(-12, 12), y: y + rnd(-10, 10), hit: false, fx: 0, fy: 0, vx: 0, vy: 0 })); t.moved = false; t.tx = 106; t.ty = 60; t.on = false; },
    down(t, x, y) { t.on = true; t.tx = x; t.ty = y; }, move(t, x, y) { t.on = true; t.tx = x; t.ty = y; },
    tick(t, dt) { const m = t.m; if (m.stall > 0) m.stall -= dt; else if (t.on) { const dx = clamp(t.tx, LX, LX + LC * LW) - m.x, dy = clamp(t.ty, LY, LY + LR * LH) - m.y, d = Math.hypot(dx, dy); if (d > 1.5) { const sp = Math.min(d, 120 * dt); m.x += dx / d * sp; m.y += dy / d * sp; m.a = Math.atan2(dy, dx); } }
      for (let i = 0; i < LC * LR; i++) if (!t.g[i]) { const cx = LX + (i % LC + .5) * LW, cy = LY + (Math.floor(i / LC) + .5) * LH; if (Math.abs(cx - m.x) < 12 && Math.abs(cy - m.y) < 12) { t.g[i] = 1; t.cut++; } }
      for (const g of t.gn) { if (g.hit) { g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 160 * dt; continue; } if (Math.hypot(g.x - m.x, g.y - m.y) < 11) { g.hit = true; g.vx = Math.cos(m.a) * 70 + rnd(-20, 20); g.vy = -90; t.bonk++; m.stall = .8; t.time -= .5; bad(); toast(pick(['🧙 The gnome did nothing wrong.', '🧙 That gnome was older than the house.', '🧙 Gnome down. The others saw.']), '#ffb27a'); } }
      if (!t.moved && t.age > 5) { const g = t.gn.find(q => !q.hit && Math.hypot(q.x - m.x, q.y - m.y) > 60); if (g) { t.moved = true; g.x = clamp(g.x + pick([-22, 22]), 20, 192); toast('👀 Did that gnome just move?', '#cfe9ff'); } }
      if (t.cut / t.g.length >= .9) finish(t, true, !t.bonk, t.bonk ? 'Lawn done. Say sorry to the gnomes' : 'Golf course quality'); },
    timeup: t => { const p = t.cut / t.g.length; return p >= .6 ? { win: true, msg: 'Good lawn. Do not look at the edges' } : { win: false, msg: 'It is a "wildflower meadow" now' }; },
    draw(t) { for (let i = 0; i < LC * LR; i++) { const c = i % LC, q = Math.floor(i / LC), x = LX + c * LW, y = LY + q * LH; if (t.g[i]) r(x, y, LW, LH, c % 4 < 2 ? '#8fd060' : '#7fc454'); else { r(x, y, LW, LH, '#3f9a3a'); r(x + 2, y + 2, 1, 4, '#5ab848'); r(x + 6, y + 5, 1, 4, '#5ab848'); r(x + 4, y + 7, 1, 3, '#2f7a2c'); } }
      for (const g of t.gn) { if (g.y > 130) continue; r(g.x - 4, g.y - 2, 8, 8, '#3a6aa0'); r(g.x - 3, g.y - 6, 6, 5, '#e8b890'); r(g.x - 3, g.y - 2, 6, 4, '#ffffff'); r(g.x - 4, g.y - 9, 8, 3, '#e23b3b'); r(g.x - 2, g.y - 12, 4, 3, '#e23b3b'); r(g.x - 1, g.y - 14, 2, 2, '#e23b3b'); }
      const m = t.m, j = m.stall > 0 ? Math.round(Math.sin(now() * 60)) : 0; r(m.x - 9 + j, m.y - 6, 18, 13, '#c8202a'); r(m.x - 6 + j, m.y - 4, 12, 6, '#3a3a44'); r(m.x - 10, m.y - 7, 4, 4, '#111'); r(m.x + 6, m.y - 7, 4, 4, '#111'); r(m.x - 10, m.y + 4, 4, 4, '#111'); r(m.x + 6, m.y + 4, 4, 4, '#111'); line(m.x, m.y, m.x - Math.cos(m.a) * 17, m.y - Math.sin(m.a) * 17, '#9aa0a6', 2); if (m.stall <= 0) for (let i = 0; i < 3; i++) r(m.x - Math.cos(m.a) * 12 + rnd(-6, 6), m.y - Math.sin(m.a) * 12 + rnd(-6, 6), 2, 2, '#b8f080'); },
    hud(t) { T(Math.min(100, Math.round(t.cut / t.g.length / .9 * 100)) + '%', 202, 32, '#fff', 'right'); } };

  // ---------- 4. oil change: plug, filter, pour, in that order ----------
  const OILP = [{ x: 34, y: 82, w: 26, h: 18 }, { x: 92, y: 78, w: 26, h: 26 }, { x: 140, y: 50, w: 44, h: 56 }];
  G.oil = { n: 'Oil change', time: 14, hint: t => t.busy > 0 ? (t.step === 0 ? 'Draining the old oil...' : 'Swapping the filter...') : ['TAP the drain plug', 'TAP the old filter', 'HOLD the jug, let go in the green'][t.step],
    init(t) { t.step = 0; t.err = 0; t.level = 0; t.busy = 0; t.pour = false; t.spill = 0; },
    down(t, x, y) { if (t.busy > 0) return; const i = OILP.findIndex(p => x > p.x - 5 && x < p.x + p.w + 5 && y > p.y - 5 && y < p.y + p.h + 5); if (i < 0) return;
      if (i === t.step) { if (i === 2) t.pour = true; else { t.busy = i === 0 ? 1.1 : .7; good(); } }
      else if (i > t.step) { t.err++; t.time -= 1; t.spill = 1; bad(); toast(i === 2 ? '🛢 New oil on top of old oil. A classic blend.' : '🛢 Old oil, down the sleeve.', '#ffb27a'); } },
    up(t) { if (!t.pour) return; t.pour = false; if (t.level >= 66 && t.level <= 88) finish(t, true, !t.err && Math.abs(t.level - 77) <= 6, !t.err && Math.abs(t.level - 77) <= 6 ? 'Dead on the line' : 'Purrs like a kitten'); else if (t.level > 88) { t.err++; t.level = 34; t.time -= 1.2; bad(); toast('🛢 Too much. You drained some with a turkey baster.', '#ffb27a'); } },
    tick(t, dt) { if (t.spill > 0) t.spill -= dt; if (t.busy > 0) { t.busy -= dt; if (t.busy <= 0) { t.step++; good(); } } if (t.pour) { t.level += (30 + t.level * .22) * dt; if (t.level > 104) { t.pour = false; t.level = 0; t.err++; t.time -= 1.5; t.spill = 1.2; bad(); toast('🛢 Oil everywhere. The driveway is shiny now.', '#ff7070'); } } },
    timeup: () => ({ win: false, msg: 'The car left without you' }),
    draw(t) { r(6, 20, 200, 94, '#4a4f58'); r(6, 108, 200, 6, '#33363e'); r(12, 24, 120, 26, '#c8202a'); r(12, 24, 120, 4, '#e85a5a'); r(20, 50, 104, 24, '#7a808a'); r(26, 54, 92, 16, '#5a606a'); for (let i = 0; i < 6; i++) r(30 + i * 15, 58, 6, 6, '#8a909a');
      const p = OILP; r(p[0].x + 6, p[0].y - 8, 14, 10, '#6a707a'); r(p[0].x + 8, p[0].y + 2, 10, 8, t.step > 0 ? '#c0c4cc' : '#d8a03a'); if (t.step === 0 && t.busy > 0) r(p[0].x + 11, p[0].y + 10, 4, 18, '#1a140c'); r(p[0].x - 6, 102, 40, 8, '#2a2c32'); if (t.step > 0 || t.busy > 0) r(p[0].x - 4, 103, 36, 3, '#1a140c');
      r(p[1].x, p[1].y, 24, 24, t.step > 1 ? '#ff8a2a' : '#5a4a2a'); for (let i = 0; i < 4; i++) r(p[1].x + 3 + i * 6, p[1].y + 3, 2, 18, '#00000033'); if (t.step === 1 && t.busy > 0) r(p[1].x - 4, p[1].y + 8, 32, 4, '#d8dce0');
      r(p[2].x, p[2].y + 12, 40, 44, '#f0b43c'); r(p[2].x + 6, p[2].y + 24, 28, 18, '#fff'); r(p[2].x + 9, p[2].y + 28, 22, 3, '#c8202a'); r(p[2].x + 4, p[2].y, 12, 12, '#f0b43c'); r(p[2].x + 3, p[2].y - 3, 14, 5, '#333'); if (t.pour) r(p[2].x - 8, p[2].y + 4, 12, 3, '#e0a020');
      r(190, 26, 14, 78, '#000'); r(191, 27, 12, 76, '#222'); r(191, 27 + 76 * (1 - .88), 12, 76 * .22, '#2f8f50'); r(191, 27 + 76 * (1 - .8), 12, 76 * .06, '#7fe0a0'); r(191, 103 - 76 * Math.min(1, t.level / 100), 12, 76 * Math.min(1, t.level / 100), '#e0a020cc');
      if (!(t.busy > 0) && Math.floor(now() * 4) % 2) { const q = p[t.step]; b.strokeStyle = '#7fe8ff'; b.lineWidth = 2; b.strokeRect(PX + q.x - 4, PY + q.y - 4, q.w + 8, q.h + 8); b.lineWidth = 1; }
      if (t.spill > 0) for (let i = 0; i < 9; i++) circ(20 + i * 20, 106 + Math.sin(i) * 3, 4 + (1.2 - t.spill) * 5, '#1a140c'); },
    hud(t) { ['1', '2', '3'].forEach((s, i) => T(i < t.step ? '✔' : s, OILP[i].x + OILP[i].w / 2, OILP[i].y - (i === 2 ? 8 : 12), i === t.step ? '#fff' : '#9aa0b0', 'center')); } };

  // ---------- 5. tire: tap when the wrench crosses the red lug ----------
  const lug = i => i / 5 * Math.PI * 2 - Math.PI / 2;
  G.tire = { n: 'Changing a tire', time: 13, hint: () => 'TAP when the wrench is on the red lug',
    init(t) { t.o = [0, 2, 4, 1, 3]; t.k = 0; t.a = rnd(0, 6); t.dir = 1; t.miss = 0; t.fl = 0; t.bad = 0; },
    down(t) { let d = t.a - lug(t.o[t.k]); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d < .34) { t.k++; t.fl = .25; t.dir *= -1; beep(700 + t.k * 110, .05, 'square', .04); if (t.k >= 5) finish(t, true, !t.miss, t.miss ? 'Tight enough' : 'Pit crew material'); } else { t.miss++; t.time -= .8; t.bad = .25; bad(); if (t.miss === 3) toast('🔧 You have loosened the hubcap, the bolt and the mood.', '#ffb27a'); } },
    tick(t, dt) { t.a += t.dir * (2.5 + t.k * .42) * dt; if (t.fl > 0) t.fl -= dt; if (t.bad > 0) t.bad -= dt; },
    timeup: () => ({ win: false, msg: 'The wheel rolled off. It waved' }),
    draw(t) { r(6, 20, 200, 94, '#5a606a'); r(6, 106, 200, 8, '#3a3e46'); r(130, 30, 76, 34, '#2d5fa8'); r(120, 52, 86, 22, '#2d5fa8'); r(150, 36, 40, 16, '#9ad4f5'); r(118, 60, 8, 6, '#ffe8a0'); r(160, 84, 24, 6, '#c8202a'); r(168, 74, 8, 30, '#8a909a'); r(156, 104, 34, 5, '#c8202a');
      const cx = 70, cy = 67; circ(cx, cy, 43, '#15161a'); circ(cx, cy, 38, '#26282e'); circ(cx, cy, 30, '#b8bcc4'); circ(cx, cy, 27, '#8a909a'); circ(cx, cy, 9, '#d8dce0');
      for (let i = 0; i < 5; i++) { const x = cx + Math.cos(lug(i)) * 20, y = cy + Math.sin(lug(i)) * 20, done = t.o.slice(0, t.k).includes(i), tg = t.o[t.k] === i; circ(x, y, tg ? 7 : 5, tg ? '#ff3a3a' : done ? '#46c46e' : '#555a64'); if (tg) circ(x, y, 3, '#fff'); }
      line(cx, cy, cx + Math.cos(t.a) * 36, cy + Math.sin(t.a) * 36, t.bad > 0 ? '#ff5a5a' : t.fl > 0 ? '#7fe0a0' : '#ffd25a', 4); circ(cx + Math.cos(t.a) * 36, cy + Math.sin(t.a) * 36, 4, '#ffd25a'); },
    hud(t) { T(`${t.k}/5`, 124, 100, '#7fe8ff'); } };

  // ---------- 6. car wash: spray, wipe, shine ----------
  const carSpots = n => Array.from({ length: n }, (_, i) => ({ x: 34 + (i % 4) * 44 + rnd(-8, 8), y: i < 4 ? rnd(50, 60) : rnd(72, 86), hp: 1 }));
  G.carwash = { n: 'Washing a car', time: 15, hint: t => ['SPRAY: hold and sweep the mud off', 'WIPE: rub the foam away', 'SHINE: tap the sparkles'][t.ph],
    init(t) { t.ph = 0; t.s = carSpots(8); t.col = t.col || pick(['#c8202a', '#2d5fa8', '#a6c93a', '#e8a02a']); t.sp = null; t.sh = 0; t.miss = 0; },
    next(t) { t.ph++; good(); if (t.ph === 1) t.s = carSpots(8); if (t.ph === 2) t.sp = G.carwash.spark(); },
    spark: () => ({ x: rnd(34, 180), y: rnd(46, 86), life: 1.5 }),
    down(t, x, y) { if (t.ph === 2 && t.sp) { if (near(x, y, t.sp, 14)) { t.sh++; beep(1200 + t.sh * 150, .05, 'triangle', .05); t.sp = G.carwash.spark(); if (t.sh >= 5) finish(t, true, !t.miss && t.time > 1.5, t.miss ? 'Clean and shiny' : 'You could shave in that hood'); } else { t.miss++; bad(); } } },
    move(t, x, y, d) { if (t.ph === 1 && mouse.down) { for (const s of t.s) if (near(x, y, s, 14)) s.hp -= Math.min(d, 14) * .035; t.s = t.s.filter(s => s.hp > 0); if (!t.s.length) G.carwash.next(t); } },
    tick(t, dt) { if (t.ph === 0 && mouse.down) { const x = mx(), y = my(); for (const s of t.s) if (near(x, y, s, 17)) { s.hp -= dt * 3.2; s.y += dt * 4; } t.s = t.s.filter(s => s.hp > 0); if (Math.random() < .3) beep(rnd(1800, 2400), .02, 'sine', .008); if (!t.s.length) G.carwash.next(t); }
      if (t.ph === 2 && t.sp) { t.sp.life -= dt; if (t.sp.life <= 0) { t.sp = G.carwash.spark(); t.miss++; } } },
    timeup: t => t.ph === 2 ? { win: true, msg: 'Clean. Shine sold separately' } : { win: false, msg: 'A bird has already been by' },
    draw(t) { r(6, 20, 200, 94, '#9ad4f5'); r(6, 98, 200, 16, '#8a8f98'); r(6, 98, 200, 2, '#6a6f78'); const c = t.col; r(22, 64, 168, 28, c); r(56, 42, 92, 24, c); r(64, 46, 36, 18, '#cfefff'); r(106, 46, 34, 18, '#cfefff'); r(22, 64, 168, 3, '#ffffff44'); r(20, 74, 8, 8, '#ffe8a0'); r(184, 74, 8, 8, '#ff6a6a'); for (const x of [56, 154]) { circ(x, 94, 13, '#1a1c22'); circ(x, 94, 6, '#c0c4cc'); }
      for (const s of t.s) if (t.ph === 0) { circ(s.x, s.y, 4 + 8 * s.hp, '#6a4a2a'); circ(s.x - 3, s.y - 2, 2 + 3 * s.hp, '#7f5c36'); } else if (t.ph === 1) { circ(s.x, s.y, 5 + 7 * s.hp, '#ffffffdd'); circ(s.x + 5, s.y - 4, 3 + 3 * s.hp, '#e8f8ffdd'); }
      if (t.ph === 0 && mouse.down) for (let i = 0; i < 9; i++) r(mx() + rnd(-13, 13), my() + rnd(-13, 13), 2, 3, pick(['#5ab0ff', '#ffffff', '#bfe8ff'])); if (t.ph === 0) { r(mx() - 3, my() + 6, 6, 12, '#333'); r(mx() - 5, my() + 2, 10, 5, '#ffd25a'); } if (t.ph === 1) { r(mx() - 9, my() - 6, 18, 12, '#ffe08a'); r(mx() - 9, my() + 3, 18, 3, '#e0b040'); }
      if (t.ph === 2 && t.sp) { const k = 4 + Math.sin(now() * 14) * 2; r(t.sp.x - 1, t.sp.y - k - 3, 3, k * 2 + 6, '#fff'); r(t.sp.x - k - 3, t.sp.y - 1, k * 2 + 6, 3, '#fff'); circ(t.sp.x, t.sp.y, 3, '#fff36a'); } },
    hud(t) { T(['SPRAY', 'WIPE', 'SHINE'][t.ph], 12, 32, '#1a3a5a'); T(t.ph === 2 ? `${t.sh}/5` : `${8 - t.s.length}/8`, 202, 32, '#fff', 'right'); } };

  // ---------- 7. haggling: three rounds, stop the needle in the green ----------
  const BUYL = [['"Best I can do is less."', '"My cousin sells cars, you know."', '"What is this smell worth?"'], ['"Hmm. Hmmmm."', '"I am walking away. Slowly."', '"Throw in the mats?"'], ['"Final offer. Again."', '"My wife will kill me."', '"Do you take gift cards?"']];
  G.haggle = { n: 'Haggling', time: 14, hint: () => 'TAP to stop the needle in the green',
    init(t) { t.rd = 0; t.good = 0; t.z = rnd(.3, .7); t.ph = rnd(0, 6); t.hold = 0; t.res = 0; t.base = t.base || 700; t.offer = Math.round(t.base * .7); t.mult = .7; t.say = BUYL[0][ri(0, 2)]; },
    pos: t => .5 + .5 * Math.sin((t.age + t.ph) * (2.7 + t.rd * .75)),
    down(t) { if (t.hold > 0) return; t.at = G.haggle.pos(t); const w = [.24, .19, .15][t.rd], ok = Math.abs(t.at - t.z) < w / 2; t.res = ok ? 1 : -1; t.hold = .7; if (ok) { t.good++; t.offer = Math.round(t.base * (.7 + t.good * .2)); good(); t.say = pick(['"...fine."', '"You drive a hard bargain."', '"Deal is a strong word."']); } else { bad(); t.say = pick(['"Ha! No."', '"In this economy?"', '"I felt that hesitation."']); } },
    tick(t, dt) { if (t.hold > 0) { t.hold -= dt; if (t.hold <= 0) { t.rd++; if (t.rd >= 3) { t.mult = .7 + t.good * .2 + (t.good === 3 ? .15 : 0); return finish(t, t.good >= 2, t.good === 3, t.good === 3 ? 'He thanked YOU' : t.good === 2 ? 'A fair price, somehow' : 'He bought a bicycle instead'); } t.z = rnd(.2, .8); t.res = 0; t.say = BUYL[t.rd][ri(0, 2)]; } } },
    timeup: () => ({ win: false, msg: 'He got bored and bought a bicycle' }),
    draw(t) { r(6, 20, 200, 94, '#33406a'); r(6, 80, 200, 34, '#26304e'); const h = t.res > 0 ? 1 : t.res < 0 ? -1 : 0, bobY = Math.round(Math.sin(now() * 3)); r(20, 58 + bobY, 36, 24, '#7a4ab0'); r(24, 34 + bobY, 28, 26, '#e0a878'); r(22, 28 + bobY, 32, 9, '#3a2a1a'); r(31, 44 + bobY, 3, 4, '#111'); r(43, 44 + bobY, 3, 4, '#111'); r(29, 40 + bobY - h, 7, 2, '#3a2a1a'); r(41, 40 + bobY - h, 7, 2, '#3a2a1a'); if (h > 0) { r(32, 53 + bobY, 13, 2, '#7a3a2a'); r(30, 51 + bobY, 2, 2, '#7a3a2a'); r(45, 51 + bobY, 2, 2, '#7a3a2a'); } else r(33, 53 + bobY, 11, h < 0 ? 4 : 2, '#7a3a2a');
      r(16, 90, 180, 14, '#000'); r(18, 92, 176, 10, '#8a2a2a'); const w = [.24, .19, .15][Math.min(2, t.rd)]; r(18 + 176 * (t.z - w), 92, 176 * w * 2, 10, '#c0902a'); r(18 + 176 * (t.z - w / 2), 92, 176 * w, 10, '#46c46e'); const p = t.hold > 0 ? t.at : G.haggle.pos(t); r(18 + 176 * p - 2, 86, 4, 22, '#fff'); r(18 + 176 * p - 4, 84, 8, 4, '#fff');
      for (let i = 0; i < 3; i++) circ(176 + i * 11, 74, 4, i < t.good ? '#46c46e' : i < t.rd ? '#c04040' : '#4a5682'); },
    hud(t) { TF(t.say, 132, 42, '#fff', 13); T('$' + t.offer, 132, 64, '#ffd25a', 'center', 11); } };

  // ---------- 8. pancakes: flip when golden ----------
  G.pancakes = { n: 'Making pancakes', time: 15, hint: t => t.side ? 'TAP again when it is golden to serve' : 'TAP to flip when it turns golden',
    init(t) { t.need = 3; t.made = 0; t.side = 0; t.cook = 0; t.air = 0; t.bad = 0; t.ceil = []; t.smoke = 0; t.drop = 0; },
    down(t) { if (t.air > 0) return; const c = t.cook;
      if (c < .58) { t.bad++; t.ceil.push(rnd(30, 130)); t.cook = 0; t.side = 0; bad(); toast(pick(['🥞 It is on the ceiling. It lives there now.', '🥞 Raw side up. And up. And stuck.']), '#ffb27a'); return; }
      if (c > .92) { t.bad++; bad(); } else good();
      if (!t.side) { t.side = 1; t.air = 1; t.cook = 0; } else { t.made++; t.side = 0; t.cook = 0; t.air = 0; t.pop = .3; if (t.made >= t.need) finish(t, true, !t.bad, t.bad ? 'Breakfast! At this hour' : 'Diner quality. Golden on both sides'); } },
    tick(t, dt) { if (t.pop > 0) t.pop -= dt; if (t.smoke > 0) t.smoke -= dt; if (t.air > 0) { t.air = Math.max(0, t.air - dt * 2.4); return; } t.cook += dt * (.55 + t.made * .09); if (t.cook > 1.2) { t.bad++; t.cook = 0; t.side = 0; t.smoke = 1.6; bad(); toast('🥞 The smoke alarm would like one too.', '#ff7070'); } },
    timeup: t => t.made >= 2 ? { win: true, msg: 'Two will do. Cook eats standing up' } : { win: false, msg: 'Cereal it is' },
    draw(t) { r(6, 20, 200, 94, '#f0e6c8'); r(6, 20, 200, 6, '#d8ccae'); r(6, 92, 200, 22, '#a07a5a'); r(6, 88, 200, 5, '#8a6a4a'); t.ceil.slice(-4).forEach((x, i) => { r(x, 26, 26, 4, '#f0d890'); r(x + 6, 30, 3, 3 + (now() * 3 + i) % 5, '#f0d890'); });
      const cx = 80, cy = 76; r(cx - 16, cy + 12, 32, 6, '#ff6a2a'); r(cx - 10, cy + 10, 20, 4, '#ffd25a'); r(cx + 28, cy - 3, 38, 6, '#333'); b.fillStyle = '#1c1e24'; b.beginPath(); b.ellipse(PX + cx, PY + cy, 34, 15, 0, 0, 7); b.fill(); b.fillStyle = '#33363e'; b.beginPath(); b.ellipse(PX + cx, PY + cy - 2, 30, 12, 0, 0, 7); b.fill();
      const col = t.cook < .75 ? mix('#fbeec0', '#dfa040', t.cook / .75) : mix('#dfa040', '#3a2010', (t.cook - .75) / .4), h = Math.sin(t.air * Math.PI) * 40, sq = t.air > 0 ? Math.abs(Math.cos(t.air * Math.PI * 2)) : 1; b.fillStyle = mix(col, '#000000', .25); b.beginPath(); b.ellipse(PX + cx, PY + cy - 1 - h, 22, Math.max(1.5, 8 * sq), 0, 0, 7); b.fill(); b.fillStyle = col; b.beginPath(); b.ellipse(PX + cx, PY + cy - 3 - h, 22, Math.max(1.5, 8 * sq), 0, 0, 7); b.fill(); if (t.air <= 0 && t.cook > .25) for (let i = 0; i < 5; i++) r(cx - 14 + i * 7, cy - 5 + (i % 2) * 4, 2, 1, mix(col, '#ffffff', .4));
      if (t.smoke > 0 || t.cook > .95) for (let i = 0; i < 6; i++) circ(cx - 16 + i * 7 + Math.sin(now() * 3 + i) * 3, 50 - ((now() * 26 + i * 9) % 26), 5, 'rgba(90,90,90,.45)');
      r(146, 100, 44, 4, '#fff'); for (let i = 0; i < t.made; i++) { r(150, 95 - i * 6, 36, 5, '#dfa040'); r(150, 95 - i * 6, 36, 1, '#f0c070'); } if (t.made) r(164, 91 - (t.made - 1) * 6, 8, 4, '#fff36a');
      r(130, 28, 10, 48, '#000'); r(131, 29, 8, 46, '#fbeec0'); r(131, 29 + 46 * (1 - .92 / 1.2), 8, 46 * (.34 / 1.2), '#46c46e'); r(131, 29, 8, 46 * (1 - .92 / 1.2), '#5a3018'); r(128, 74 - 46 * Math.min(1, t.cook / 1.2), 14, 3, '#fff'); dogHead(182, 66, Math.round(Math.sin(now()) * 1)); if (Math.floor(now() * 2) % 3 === 0) r(191, 78, 3, 4, '#ff8aa0'); },
    hud(t) { T(`${t.made}/${t.need}`, 12, 38, '#7a4a1a'); } };

  // ---------- 9. dog bath: hold on and scrub ----------
  G.dogbath = { n: 'Giving Simba a bath', time: 15, hint: () => 'HOLD on to Simba and rub to scrub',
    init(t) { t.x = 92; t.v = 0; t.dir = 1; t.lt = 1; t.clean = 0; t.esc = 0; t.shake = 0; t.bub = []; },
    held: t => mouse.down && Math.abs(mx() - t.x) < 30 && my() > 28 && my() < 112,
    down() { }, move(t, x, y, d) { if (t.shake > 0) return; if (G.dogbath.held(t)) { t.clean = Math.min(1, t.clean + Math.min(d, 14) * .0019); if (Math.random() < d * .04) t.bub.push({ x: t.x + rnd(-18, 18), y: rnd(56, 78), r: rnd(2, 6) }); if (t.bub.length > 26) t.bub.shift(); if (Math.random() < .08) beep(rnd(700, 1000), .03, 'sine', .02); if (t.clean >= 1) finish(t, true, !t.esc, t.esc ? 'Clean dog. Wet house' : 'Clean dog, dry floor. A miracle'); } },
    tick(t, dt) { if (t.shake > 0) { t.shake -= dt; return; } t.lt -= dt; if (t.lt <= 0) { t.lt = rnd(1, 1.9); t.dir = t.x > 92 ? pick([1, 1, -1]) : pick([-1, -1, 1]); t.v += t.dir * rnd(34, 58); } if (G.dogbath.held(t)) { t.v *= Math.pow(.02, dt); t.x += (mx() - t.x) * Math.min(1, dt * 5); } else t.v += t.dir * 16 * dt; t.x += t.v * dt; t.bub.forEach(q => q.x += t.v * dt);
      if (t.x < 34 || t.x > 150) { t.esc++; t.time -= 1; t.shake = 1; t.x = 92; t.v = 0; t.clean = Math.max(0, t.clean - .12); t.bub = t.bub.slice(0, 8); bad(); toast(pick(['🐕 Simba shook. Everything is wet now. Everything.', '🐕 Simba did a lap of the house. A soapy lap.']), '#ffb27a'); } },
    timeup: t => t.clean >= .7 ? { win: true, msg: 'Mostly clean. Smells like wet dog' } : { win: false, msg: 'You are wetter than she is' },
    draw(t) { r(6, 20, 200, 94, '#cfe4ec'); for (let x = 6; x < 206; x += 12) for (let y = 20; y < 76; y += 12) r(x, y, 11, 11, (x + y) % 24 ? '#c0d8e2' : '#cce2ea'); r(6, 104, 200, 10, '#9ab4c0');
      const x = t.x, w = Math.round(Math.sin(now() * 9) * 1); r(x - 22, 58 + w, 40, 30, mix('#8a5a2e', '#d8a060', t.clean)); r(x - 26, 52 + w, 5, 14, '#8a5a2e'); dogHead(x + 6, 42 + w, t.dir > 0 ? 1 : -1); if (t.clean < .8) for (let i = 0; i < 5; i++) r(x - 18 + i * 7, 62 + (i * 5) % 14 + w, 4, 3, '#5a3a1a');
      t.bub.forEach(q => { circ(q.x, q.y + w, q.r, '#ffffffcc'); circ(q.x - 1, q.y - 1 + w, q.r * .4, '#ffffff'); }); r(24, 78, 138, 28, '#f8f8fa'); r(20, 74, 146, 7, '#ffffff'); r(20, 80, 146, 2, '#c8d4dc'); r(30, 106, 10, 6, '#c0a040'); r(146, 106, 10, 6, '#c0a040'); r(28, 70, 130, 5, '#8fd0f0'); r(150, 50, 6, 24, '#c0c4cc'); r(144, 48, 12, 5, '#c0c4cc');
      circ(176, 98, 7, '#ffd25a'); circ(182, 90, 5, '#ffd25a'); r(186, 90, 4, 2, '#ff8a2a'); r(183, 88, 1, 2, '#111');
      if (t.shake > 0) for (let i = 0; i < 26; i++) r(92 + Math.cos(i * 2.4) * (1 - t.shake) * 110, 60 + Math.sin(i * 1.9) * (1 - t.shake) * 60, 3, 3, i % 3 ? '#8fd0f0' : '#fff'); if (t.x < 52 || t.x > 132) r(t.x < 52 ? 10 : 192, 40, 8, 20, Math.floor(now() * 8) % 2 ? '#ff5a5a' : '#ffd25a'); },
    hud(t) { T(Math.round(t.clean * 100) + '%', 202, 32, '#1a4a6a', 'right'); if (t.x < 52 || t.x > 132) T('SHE IS ESCAPING', 92, 36, '#ff5a5a', 'center'); } };

  // ---------- 10. arcade cabinet: match the wires ----------
  const WIRE = ['#e23b3b', '#ffd25a', '#46c46e', '#5ab0ff', '#c27aff'], WL = ['A', 'B', 'C', 'D', 'E'];
  const wy = i => 32 + i * 18;
  G.wires = { n: 'Rewiring the arcade cabinet', time: 14, hint: () => 'DRAG each wire to its matching letter',
    init(t) { t.o = shuffle([0, 1, 2, 3, 4]); t.done = [0, 0, 0, 0, 0]; t.err = 0; t.zap = 0; },
    down(t, x, y) { for (let i = 0; i < 5; i++) if (!t.done[i] && Math.hypot(x - 24, y - wy(i)) < 13) { t.drag = { i, x, y }; beep(500, .03); return; } },
    move(t, x, y) { if (t.drag) { t.drag.x = x; t.drag.y = y; } },
    up(t) { const d = t.drag; if (!d) return; t.drag = null; for (let j = 0; j < 5; j++) if (Math.hypot(d.x - 146, d.y - wy(j)) < 14) { if (t.o[j] === d.i) { t.done[d.i] = 1; good(); if (t.done.every(Boolean)) finish(t, true, !t.err, t.err ? 'It works! Smells a bit toasty' : 'INSERT COIN. It is alive'); } else { t.err++; t.time -= 1.2; t.zap = .5; t.zy = wy(j); beep(2400, .05, 'sawtooth', .04); bad(); toast(pick(['⚡ Zap. Your hair has volume now.', '⚡ That one goes to the toaster, apparently.']), '#fff36a'); } return; } },
    tick(t, dt) { if (t.zap > 0) t.zap -= dt; },
    timeup: () => ({ win: false, msg: 'It now only plays the sad sound' }),
    draw(t) { r(6, 20, 200, 94, '#1c2030'); for (let i = 0; i < 9; i++) r(40 + i * 11, 24, 1, 86, '#262c40'); r(160, 24, 44, 88, '#5a2a9a'); r(160, 24, 44, 8, '#ff5ae0'); r(165, 36, 34, 28, '#000'); const n = t.done.filter(Boolean).length; if (n >= 5) { r(167, 38, 30, 24, '#0a2a4a'); r(172 + Math.floor(now() * 8) % 18, 56, 5, 4, '#7fe0a0'); for (let i = 0; i < 4; i++) r(169 + i * 7, 42, 4, 4, '#ff5a7a'); } else for (let i = 0; i < 18; i++) if (Math.random() < .3 + n * .1) r(167 + rnd(0, 26), 38 + rnd(0, 20), 4, 2, pick(['#555', '#888', '#333'])); circ(174, 76, 4, '#e23b3b'); circ(186, 76, 3, '#ffd25a'); circ(195, 76, 3, '#46c46e'); r(176, 88, 12, 18, '#33184e'); r(180, 92, 4, 6, '#ffd25a');
      const wire = (x1, y1, x2, y2, c) => { b.strokeStyle = '#000'; b.lineWidth = 6; b.beginPath(); b.moveTo(PX + x1, PY + y1); b.bezierCurveTo(PX + x1 + 40, PY + y1, PX + x2 - 40, PY + y2, PX + x2, PY + y2); b.stroke(); b.strokeStyle = c; b.lineWidth = 4; b.stroke(); b.lineWidth = 1; };
      for (let i = 0; i < 5; i++) if (t.done[i]) wire(24, wy(i), 146, wy(t.o.indexOf(i)), WIRE[i]); if (t.drag) wire(24, wy(t.drag.i), t.drag.x, t.drag.y, WIRE[t.drag.i]);
      for (let i = 0; i < 5; i++) { r(15, wy(i) - 7, 16, 14, '#000'); r(17, wy(i) - 5, 12, 10, WIRE[i]); r(139, wy(i) - 7, 16, 14, '#000'); r(141, wy(i) - 5, 12, 10, WIRE[t.o[i]]); }
      if (t.zap > 0) for (let i = 0; i < 10; i++) r(146 + rnd(-16, 16), t.zy + rnd(-12, 12), 3, 3, pick(['#fff36a', '#fff'])); },
    hud(t) { for (let i = 0; i < 5; i++) { T(WL[i], 38, wy(i) + 3, '#fff', 'center'); T(WL[t.o[i]], 131, wy(i) + 3, '#fff', 'center'); } } };

  // ---------- running a game ----------
  function start(kind, o = {}) {
    const g = G[kind]; if (!g || !run) return false; view = view && view.type === 'thread' ? view : null; boardOpen = false;
    const t = Object.assign({ kind, chore: true, label: g.n, time: g.time, age: 0 }, o); const win = o.win, fail = o.fail;
    t.win = () => { if (t.over && t.over.perfect) { big('PERFECT!', '#ffd25a', 1.6); addFun(3); } win && win(t, !!(t.over && t.over.perfect)); };
    t.fail = () => { toast(`${t.over ? t.over.msg : 'Ran out of time'}.`, '#ff9a7a'); fail && fail(t); };
    g.init(t); startTask(t); return true; }
  const cur = () => run && run.task && run.task.chore ? run.task : null;

  const o = { down: taskDown, move: taskMove, up: taskUp, upd: taskUpdate, panel: drawPanel, hud: drawHUD, repair: repairTask, show: showTask, interact };
  window.taskDown = function (x, y) { const t = cur(); if (!t) return o.down(x, y); if (x < PX || x > PX + PW || y < PY || y > PY + PH) return false; try { if (!t.over && G[t.kind].down) G[t.kind].down(t, x - PX, y - PY); } catch (e) { warn('down ' + t.kind, e); } return true; };
  window.taskMove = function (x, y, d) { const t = cur(); if (!t) return o.move(x, y, d); try { if (!t.over && G[t.kind].move) G[t.kind].move(t, x - PX, y - PY, d); } catch (e) { warn('move ' + t.kind, e); } };
  window.taskUp = function () { const t = cur(); if (!t) return o.up(); try { if (!t.over && G[t.kind].up) G[t.kind].up(t); } catch (e) { warn('up ' + t.kind, e); } };
  window.taskUpdate = function (dt) {
    try { houseTick(dt); } catch (e) { warn('house', e); }
    const t = cur(); if (!t) return o.upd(dt);
    try { if (t.over) { t.over.life -= dt; t.over.conf.forEach(q => q.y += q.v * dt); if (t.over.life <= 0) endTask(t.over.win); return; }
      t.time -= dt; t.age += dt; const g = G[t.kind]; if (g.tick) g.tick(t, dt); if (run.task !== t || t.over) return; if (t.time <= 0) { t.time = 0; const q = g.timeup ? g.timeup(t) : { win: false }; finish(t, q.win, false, q.msg); } }
    catch (e) { warn('tick ' + t.kind, e); if (run.task === t) { run.task = null; phoneDirty = true; } } };
  window.drawPanel = function () { o.panel(); const t = cur(); if (!t) return; try { b.save(); b.beginPath(); b.rect(PX, PY + 10, PW, PH - 13); b.clip(); G[t.kind].draw(t); if (t.over && t.over.conf.length) t.over.conf.forEach(q => r(q.x, q.y, 3, 4, q.c)); } catch (e) { warn('draw ' + t.kind, e); } finally { b.restore(); } };
  window.drawHUD = function () { o.hud(); try { const t = cur(); if (t) hudTask(t); else hudChores(); } catch (e) { warn('hud', e); } };

  function hudTask(t) { const BK = B.width / VW; ctx.imageSmoothingEnabled = false; ctx.drawImage(B, (PX - 2) * BK, (PY - 2) * BK, (PW + 4) * BK, (PH + 4) * BK, (PX - 2) * SC, (PY - 2) * SC, (PW + 4) * SC, (PH + 4) * SC);
    hits = hits.filter(h => h.x + h.w < PX * SC || h.x > (PX + PW) * SC || h.y + h.h < PY * SC || h.y > (PY + PH) * SC);
    ctx.fillStyle = 'rgba(12,14,24,.86)'; ctx.fillRect(PX * SC, (PY + 10) * SC, PW * SC, 9 * SC); T(t.label.slice(0, 44), 3, 7.5, '#fff'); T(t.over ? '' : G[t.kind].hint(t), 3, 16.5, '#ffd25a'); if (G[t.kind].hud && !t.over) G[t.kind].hud(t);
    if (t.over) { const q = t.over; ctx.fillStyle = 'rgba(8,10,18,.86)'; ctx.fillRect(PX * SC, (PY + 44) * SC, PW * SC, 36 * SC); ctx.fillStyle = q.perfect ? '#ffd25a' : q.win ? '#46c46e' : '#e23b3b'; ctx.fillRect(PX * SC, (PY + 44) * SC, PW * SC, 4); ctx.fillRect(PX * SC, (PY + 80) * SC - 4, PW * SC, 4); TF(q.perfect ? 'PERFECT!' : q.win ? 'NICE!' : 'OOPS', 106, 60, q.perfect ? '#ffd25a' : q.win ? '#7fe0a0' : '#ff8b8b', 32); TF(q.msg, 106, 73, '#fff', 15); } }

  // ---------- jobs on the lift use the new games in turn with the old ones ----------
  const JOBG = { fluids: ['oil'], brakes: ['tire'], bumper: ['tire'], door: ['wires'], detail: ['carwash'], arcade: ['wires'], neon: ['wires'] }, ONLY = { arcade: 1, neon: 1 }, rot = {};
  window.repairTask = function (job) { try { const L = JOBG[job.kind], n = rot[job.kind] = (rot[job.kind] || 0) + 1; if (L && (ONLY[job.kind] || n % 2)) { const k = L[(n >> 1) % L.length];
      if (start(k, { label: job.kind === 'door' ? 'Door wiring: ' + job.car : job.label, win: (t, pf) => { finishJob(job); if (pf) addCash(Math.max(15, Math.round(job.pay * .3 / 5) * 5), 'PERFECT work, customer tipped'); } })) return; } } catch (e) { warn('repair', e); } return o.repair(job); };
  let shows = 0;
  window.showTask = function (car, who) { if (++shows % 2) return o.show(car, who);
    try { if (isWeekend()) { addMood(-4, "It's the weekend!"); addFun(-3); toast('Working on a Saturday... your wife noticed.', '#ffb27a'); } const base = ri(5, 9) * 100;
      if (!start('haggle', { label: `Haggling with ${who} over the ${car}`, base, win: (t) => { const p = Math.round(base * t.mult / 10) * 10; addCash(p, 'Sold the ' + car); qp('sell'); addLot(6); run.sales++; king(3); jingle(3); deed(pick(['just sold a car', 'closed a sale', 'out-haggled a guy'])); big('SOLD! +$' + p, '#7fe0a0'); }, fail: () => addLot(1, `${who} will "think about it"`) })) return o.show(car, who);
      if (run.gate) { clearUrgent(run.gate.it); run.gate = null; } } catch (e) { warn('haggle', e); } };

  // ---------- optional chores between matches ----------
  const CH = {
    dishes: { n: 'DISHES', i: '🍽', x: 176, y: 166, room: 'kitchen', mood: 9, fun: 2, say: 'Dishes are done' },
    pancakes: { n: 'PANCAKES', i: '🥞', x: 188, y: 166, room: 'kitchen', mood: 6, fun: 7, buff: 1, say: 'Pancakes for everyone' },
    laundry: { n: 'LAUNDRY', i: '🧺', x: 243, y: 164, room: 'bath', mood: 9, cash: 10, say: 'Laundry sorted' },
    dogbath: { n: 'DOG BATH', i: '🛁', x: 243, y: 164, room: 'bath', mood: 4, fun: 5, dog: 12, say: 'Simba smells like flowers' },
    lawn: { n: 'MOW LAWN', i: '🌿', x: 498, y: 178, room: 'yard', mood: 5, lot: 6, cash: 20, say: 'The lawn looks great' },
    carwash: { n: 'WASH CAR', i: '🧽', x: 560, y: 178, room: 'lot', cash: 45, lot: 6, say: 'Washed a car for the lot' },
    wires: { n: 'FIX ARCADE', i: '🕹', x: 330, y: 160, room: 'kid', fun: 6, kid: 5, sp: 1, say: 'The arcade cabinet works again' } };
  const DAILY = 4;
  function plan() { let c = run.choreS; if (!c || c.day !== run.day) { const ks = shuffle(Object.keys(CH)); c = run.choreS = { day: run.day, list: ks.slice(0, DAILY).map(k => ({ k, done: false })), shown: [], ph: c ? c.ph : run.phase, bonus: false }; } return c; }
  function show(c) { const out = [], rooms = new Set(); for (const q of shuffle(c.list.filter(z => !z.done))) { const d = CH[q.k]; if (rooms.has(d.room) || (q.k === 'dogbath' && run.simba.st === 'outside')) continue; rooms.add(d.room); out.push(q.k); if (out.length >= (Math.random() < .55 ? 2 : 1)) break; } c.shown = out; if (out.length && !c.told) { c.told = 1; toast('🧹 Optional chores in the house: click a yellow tag, or walk over and press E', '#ffe8a0'); } }
  const visible = () => { const c = run && run.choreS; return c && run.phase === 'lobby' && run.power && !run.bath && mode === 'play' && on('girl') ? c.shown.filter(k => { const q = c.list.find(z => z.k === k); return q && !q.done; }) : []; };
  function houseTick() { if (!run || !on('girl')) return; const c = plan(); if (run.phase !== c.ph) { c.ph = run.phase; if (run.phase === 'lobby') show(c); else c.shown = []; } else if (run.phase === 'lobby' && !c.shown.length && !c.first) { c.first = 1; show(c); } }
  function begin(k) { if (!run || run.task || inMatch()) return; const d = CH[k]; boardOpen = false; walkTo(d.x, () => { if (!inMatch() && !run.task) start(k, { win: (t, pf) => reward(k, pf), fail: () => { } }); }); }
  function reward(k, pf) { const d = CH[k], c = plan(), q = c.list.find(z => z.k === k), m = pf ? 1.5 : 1; if (q) q.done = true; const n = v => Math.round(v * m);
    if (d.mood) addMood(n(d.mood), d.say); if (d.fun) addFun(n(d.fun)); if (d.lot) addLot(n(d.lot)); if (d.cash) addCash(n(d.cash), k === 'laundry' ? 'found in the pockets' : d.say); if (d.kid) rel('Kid', d.kid); if (d.dog) { rel('Simba', 4); if (run.dog) run.dog.happy = Math.min(100, (run.dog.happy || 50) + d.dog); } if (d.buff) run.buffs.push({ k: 'snack', name: 'Pancakes', t: 40 }); const sp = (d.sp || 0) + (pf ? 1 : 0); if (sp) { prog().sp += sp; toast(`+${sp} SKILL POINT${sp > 1 ? 'S' : ''}`, '#7fe0a0'); }
    const left = c.list.filter(z => !z.done).length; if (!left && !c.bonus) { c.bonus = true; addCash(120, 'All of today\'s chores'); addMood(10); prog().sp++; jingle(3); big('ALL CHORES DONE!', '#ffd25a', 2); toast('🏅 Every chore done today. The house is suspicious of you.', '#ffd25a'); } else if (left) toast(`🧹 ${c.list.length - left}/${c.list.length} chores done today`, '#cfe9ff');
    setTimeout(() => { try { if (run && !run.task && run.phase === 'lobby' && !visible().length && run.steve.target == null && run.steve.x !== SPOT.couch) { run.steve.target = SPOT.couch; run.steve.onArrive = () => { run.afk = false; }; } } catch (e) { } }, 900); }
  window.interact = function () { try { const k = visible().find(q => Math.abs(run.steve.x - CH[q].x) < 24); if (k) return begin(k); } catch (e) { warn('interact', e); } return o.interact(); };
  function hudChores() { for (const k of visible()) { const d = CH[k], close = Math.abs(run.steve.x - d.x) < 24, s = `${d.i} ${d.n}${close ? ' [E]' : ''}`, f = Math.round(8 * TXK); ctx.font = `${f}px ${FONT}`; const w = ctx.measureText(s).width + 18, h = f + 14, X = clamp(HX(d.x) - w / 2, 4, cv.width - w - 4), Y = HY2(d.x, d.y) + Math.sin(now() * 3 + d.x) * 3; ctx.fillStyle = '#000'; ctx.fillRect(X - 3, Y - 3, w + 6, h + 6); ctx.fillStyle = close ? '#7fe0a0' : '#ffd25a'; ctx.fillRect(X, Y, w, h); ctx.fillStyle = '#1a1a22'; ctx.textAlign = 'left'; ctx.fillText(s, X + 9, Y + h - 8); hits.push({ x: X - 3, y: Y - 3, w: w + 6, h: h + 6, fn: () => begin(k) }); } }

  window.CHORES = { list: Object.keys(G), current: cur, start: (k, opts) => start(k, Object.assign({ win: (t, pf) => { if (CH[k]) reward(k, pf); } }, opts || {})), games: G, visible, begin, refresh: () => { const c = plan(); show(c); return c.shown; } };
})();
