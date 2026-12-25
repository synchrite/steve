// lobby.js: the prep-phase island. Detailed Steve and party, eight locals with opinions, quests and toys.
// Classic script, loaded after the main script. It draws inside drawTV() at the point where the party used to be drawn.
(() => {
  'use strict';
  let warned = false; const warn = e => { if (!warned) { warned = true; console.warn('[lobby]', e); } };
  const IY = TY + 92, HX = TX + 182, G0 = TY + 108, FONT5 = '5px "Press Start 2P",monospace';
  const px = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x * 3) / 3, Math.round(y * 3) / 3, w, h); };
  const beat = () => { try { return window.MUSIC && MUSIC.frac ? Math.abs(Math.sin(Math.PI * MUSIC.frac())) : Math.abs(Math.sin(performance.now() / 150)); } catch (e) { return 0; } };

  // ---------- pixel people: one letter per pixel, legs are drawn by code ----------
  const K = '#1a1a22', SK = '#e8b890';
  const bake = (rows, pal) => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.' && pal[q]) { g.fillStyle = pal[q]; g.fillRect(x, y, 1, 1); } })); return c; };
  const DEF = {
    steep: { n: 'Professor Steep', leg: '#5a4020', pal: { w: '#e8f0ff', r: '#d04a5a', k: K, t: '#8a6a3a', g: '#5a4020', s: SK },
      rows: ['......rr......', '....wwwwww....', 'w..wwwwwwww.w.', 'ww.wkwwwkwww.w', '.wwwkwwwkwww.w', '..wwwwwwwwwww.', '...wwwrrwww...', '....tttttt....', '...ttgttgtt...', '..tttgttgttt..', '..t.tttttt.t..', '..s.tttttt.s..'],
      say: ['Technically, this is a peninsula.', 'I have a doctorate in waiting.', 'Four minutes. Not five.', 'Do not pick me up by the handle.'] },
    lamp: { n: 'Lamp Larry', leg: '#2a3260', pal: { y: '#ffe08a', k: K, b: '#b08a3a', p: '#3a4a8a', s: SK },
      rows: ['....yyyyyy....', '...yyyyyyyy...', '..yyyyyyyyyy..', '..yykyyyykyy..', '.yyykyyyykyyy.', '.yyyyykkyyyyy.', '......bb......', '..s...bb...s..', '..pppppppppp..', '.....pppp.....', '.....pppp.....', '.....pppp.....'],
      say: ['I came with the apartment.', 'Somebody clap. I dare you.', 'Bright idea: nobody shoot me.', 'I am on a dimmer today.'] },
    cone: { n: 'Cone Rodney', leg: '#3a4a6a', pal: { o: '#ff7a2a', w: '#ffffff', k: K, h: '#c8e83a', y: '#e8e8e8', s: SK },
      rows: ['......oo......', '.....oooo.....', '.....wwww.....', '....oooooo....', '....okooko....', '...wwwwwwww...', '...oooooooo...', '..oooooooooo..', '...hhyhhyhh...', '..shhyhhyhhs..', '..s.hyhhyh.s..', '....hhhhhh....'],
      say: ['Sir, this is a work zone.', 'Fines double when I am present.', 'I direct traffic. Emotionally.', 'Merge LEFT. Thank you.'] },
    mail: { n: 'Mailbox Marge', leg: '#2a4a9a', quest: 'lb_marge', pal: { b: '#3a6ad8', w: '#ffffff', k: K, f: '#ff4a4a', s: SK },
      rows: ['...bbbbbbbb...', '..bbbbbbbbbb..', '..bwkbbbwkbbf.', '..bbbbbbbbbbf.', '..bkkkkkkkkbff', '..bwwwwwwwwb..', '..bbbbbbbbbb..', '..bbbbbbbbbb..', '.s.bbbbbbbb.s.', '.s..bbbbbb..s.', '....bbbbbb....'],
      say: ['I read everything. Everything.', 'You have a coupon expiring.', 'The dog knows what she did.', 'Neither rain nor snow. Storm? Maybe.'] },
    laundry: { n: 'Captain Laundry', leg: '#3a3aa0', quest: 'lb_laundry', pal: { t: '#d8a860', n: '#9a7238', s: '#c08a5a', r: '#ff5aa0', k: K, c: '#5ad0c0', w: '#f0f0f0', l: '#ff5aa0', b: '#5a5ad0' },
      rows: ['..tttttttttt..', '..tntntntntt..', '...tttttttt...', '...ssssssss...', '...rrkrrkrr...', '...ssssssss...', '..cwwwwwwwwc..', '.ccwwwllwwwcc.', '.ccwwwllwwwcc.', 'cccwwwwwwwwccc', 'cc.bbbbbbbb.cc', 'cc..bbbbbb..cc'],
      say: ['Crime is a stain!', 'This cape is 100% bath towel.', 'My nemesis: The Dryer.', 'Separate your colors, citizen.'] },
    nana: { n: 'Nana Halfpipe', leg: '#3a4a6a', board: true, fast: 1.9, quest: 'lb_nana', pal: { p: '#ff5a7a', w: '#ffffff', g: '#d8d8e0', s: '#e8c0a0', k: K, v: '#9a5ad0', y: '#ffd25a', j: '#3a4a6a', r: '#c03a5a' },
      rows: ['....pppppp....', '...pppwpppp...', '...pppppppp...', '..gggggggggg..', '..gsksssksgg..', '...ssssssss...', '....srrrrs....', '...vvvvvvvv...', '..vvvvvvvvvv..', '..yvvvvvvvvy..', '..s.vvvvvv.s..', '....jjjjjj....'],
      say: ['New hip, who dis?', 'I land every trick by 7 p.m.', 'Helmet. Always helmet.', 'Hold my hard candy.'] },
    vac: { n: 'Vacuum Vic', leg: '#2a2a30', pal: { r: '#d03a3a', g: '#9ad0e8', k: '#2a2a30', w: '#ffffff' },
      rows: ['..........kk..', '.........kk...', '........kk....', '...rrrrrrr....', '..rrwkrwkrr...', '..rrrrrrrrr...', '..rgggggggr...', '..rgggggggr...', '..rgggggggr...', '..rrrrrrrrr...', '.rrrrrrrrrrr..', 'kkkkkkkkkkkkk.'],
      say: ['This job sucks. I love it.', 'Who brought SAND to an island?', 'VRRRRRRR. Sorry. VRRRR.', 'I ate a sock once. No regrets.'] },
    pillow: { n: 'Pillow Phil', leg: '#7a8ad8', pal: { w: '#f4e8f0', b: '#7a8ad8', k: K, y: '#ffe08a', g: '#e88ab0' },
      rows: ['.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', '.bbbbbbbbbbbb.', 'bbbkkkkkkkkbbb', 'bbkkykkkkykkbb', 'bbkkykkkkykkbb', 'bbkkkkkkkkkkbb', '.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', '.gggggggggggg.', '.gggggggggggg.'],
      say: ['Password?', 'No shoes in the fort.', 'I am load-bearing.', 'We have snacks. YOU do not.'] }
  };
  const PERSON = ['...hhhh...', '..hhhhhh..', '..hsssss..', '..skssks..', '..ssssss..', '...srrs...', '..cccccc..', '.cccaaccc.', '.sccaaccs.', '.s.cccc.s.', '...jjjj...'];
  const FOLK = { Mom: ['#c9a26a', '#a05ad0', '#ffd25a'], Dan: ['#3a2a1a', '#2ab070', '#e8ffe8'], Dad: ['#9a9aa0', '#4a6a9a', '#e8e8e8'], Brother: ['#6a4a2a', '#d8623a', '#2a2a30'], Sister: ['#2a1a1a', '#e05a8a', '#fff0a0'], Taco: ['#e07a2a', '#f4c04a', '#4aa83a'], Dano: ['#3a7bd5', '#2d5fa8', '#ffffff'] };
  const IMG = {}; for (const k in DEF) IMG[k] = bake(DEF[k].rows, DEF[k].pal);
  for (const k in FOLK) IMG['p_' + k] = bake(PERSON, { h: FOLK[k][0], c: FOLK[k][1], a: FOLK[k][2], s: SK, k: K, r: '#b05a5a', j: '#3a4560' });

  // ---------- quests ----------
  try {
    NPCQ.lb_marge = { who: 'Mailbox Marge', line: '"The dog keeps eating the mail. Keep her busy for me, hon."', q: { k: 'feedDog', n: 2, t: 'Mailbox Marge: take care of Simba 2 times mid-match', r: 280, sp: 1 } };
    NPCQ.lb_laundry = { who: 'Captain Laundry', line: '"My other sock is in that lake. A hero cannot fight crime with one sock."', q: { k: 'fish', n: 3, t: 'Captain Laundry: go fishing 3 times for the sock', r: 280, sp: 1 } };
    NPCQ.lb_nana = { who: 'Nana Halfpipe', line: '"Boring guns are for boring people. Show me 5 elims with something SPECIAL."', q: { k: 'wpnElim', n: 5, t: 'Nana Halfpipe: 5 elims with special weapons', r: 340, sp: 1 } };
  } catch (e) { warn(e); }
  const asked = k => { try { return quests().some(q => q.npc === k && !q.done); } catch (e) { return true; } };

  // ---------- state for one visit to the lobby ----------
  let S = null, owner = null, last = 0;
  const HIDDEN = ['a golden sock', "Dan's missing mic cable", 'one (1) doubloon', 'a tiny trophy for "Participation"', 'a burrito, still warm', 'the remote. THE remote.'];
  const WALKX = () => Math.random() < .5 ? TX + rnd(38, 100) : TX + rnd(200, 258);
  function fresh() {
    const ids = Object.keys(DEF), day = (run && run.day) || 1, h = hash(day * 7.3 + 3);
    S = { chars: ids.map((id, i) => ({ id, d: DEF[id], x: i % 2 ? TX + 204 + i * 7 : TX + 40 + i * 8, fy: G0 - 3 + (i * 5) % 11, tx: WALKX(), f: 1, act: 'idle', t: rnd(1, 5), hop: 0, follow: 0, say: '', st: 0, hit: 0 })),
      sx: TX + 72, stx: TX + 72, sf: 1, st: rnd(3, 6), hop: 0, dance: 0, party: {}, shots: [], bits: [], conga: null, congaT: rnd(26, 50), chat: rnd(2, 4),
      ball: { x: TX + 112, y: G0 + 4, vx: 0, vy: 0, n: 0, a: 0 }, mal: null, radio: 0, rstep: -1, flash: 0, photo: null, find: { x: h < .5 ? TX + 44 + h * 90 : TX + 200 + (h - .5) * 110, y: TY + 118 }, say2: null };
    owner = M;
  }
  const say = (o, t, s = 3.2) => { if (S.chars.filter(c => c.st > 0 && c !== o).length >= 2) { const q = S.chars.find(c => c.st > 0 && c !== o); if (q) q.st = 0; } o.say = t; o.st = s; };
  const puff = (x, y, c, n = 8, v = 26) => { for (let i = 0; i < n; i++) S.bits.push({ x, y, vx: rnd(-v, v), vy: rnd(-v * 1.4, -4), c, t: rnd(.4, .9) }); };
  const here = () => run && run.steve.x === SPOT.couch && !run.task;
  function startConga() { S.conga = { t: 11, x: S.sx, dir: S.sx > TX + 150 ? -1 : 1 }; const l = S.chars.find(c => c.id === 'nana'); say(l, 'CONGA LINE! Hips optional!', 2.6); try { jingle(1); } catch (e) { } }

  // ---------- drawing helpers ----------
  const still = n => (typeof CAST !== 'undefined' && CAST[n]) || null;
  const clip = (n, fps) => { const a = typeof ANIM !== 'undefined' && ANIM[n]; return a && a.length && a.every(Boolean) ? a[Math.floor(performance.now() / 1000 * fps) % a.length] : null; };
  function sprite(im, x, fy, flip) { if (!im) return false; const w = im.naturalWidth / 3, h = im.naturalHeight / 3; b.save(); b.translate(Math.round(x * 3) / 3, Math.round((fy - h) * 3) / 3); if (flip) b.scale(-1, 1); b.drawImage(im, -w / 2, 0, w, h); b.restore(); return true; }
  const shade = (x, fy, w) => { b.fillStyle = 'rgba(0,0,0,.22)'; b.beginPath(); b.ellipse(x, fy, w, 1.6, 0, 0, 7); b.fill(); };
  function doll(img, x, fy, flip, o) { // o: moving, hop, leg, tilt
    const w = img.width, h = img.height, y = fy - 3 - h - (o.hop || 0), st = o.moving ? Math.floor(performance.now() / 110) % 2 : 0, bob = !o.moving && Math.floor(performance.now() / 420 + x) % 2 ? .67 : 0;
    shade(x, fy, w * .42); if (o.board) { px(x - 8, fy - 2 - (o.hop || 0), 16, 1.67, '#e8a23a'); px(x - 6, fy - .6 - (o.hop || 0), 2, 1.33, '#22262e'); px(x + 4, fy - .6 - (o.hop || 0), 2, 1.33, '#22262e'); }
    const up = o.board ? 1.67 : 0; px(x - 3, fy - 3 - (o.hop || 0) - up, 2, 3 - st, o.leg); px(x + 1, fy - 3 - (o.hop || 0) - up, 2, 2 + st, o.leg);
    b.save(); b.translate(Math.round(x * 3) / 3, Math.round((y + bob - up) * 3) / 3 + h); if (o.tilt) b.rotate(o.tilt); if (flip) b.scale(-1, 1); b.drawImage(img, -w / 2, -h); b.restore(); return y - up; }
  function label(t, x, y, c = '#fff') { b.font = FONT5; b.textAlign = 'center'; b.fillStyle = '#000'; b.fillText(t, x + .67, y + .67); b.fillStyle = c; b.fillText(t, x, y); b.textAlign = 'left'; }
  function speech(t, x, y) { b.font = FONT5; const L = []; let c = ''; for (const w of t.split(' ')) { if (b.measureText(c + ' ' + w).width > 74 && c) { L.push(c); c = w; } else c = c ? c + ' ' + w : w; } L.push(c);
    const w = Math.max(...L.map(l => b.measureText(l).width)) + 6, h = L.length * 7 + 4, bx = clamp(x - w / 2, TX + 3, TX + TW - w - 3), by = Math.max(TY + 47, y - h - 4); px(bx - 1, by - 1, w + 2, h + 2, '#000'); px(bx, by, w, h, '#fff'); px(clamp(x, bx + 3, bx + w - 5), by + h, 2, 2, '#fff'); b.fillStyle = '#14161c'; L.forEach((l, i) => b.fillText(l, bx + 3, by + 7.4 + i * 7)); }

  // ---------- one frame ----------
  function scene(party) {
    if (owner !== M || !S) fresh(); const now = performance.now() / 1000, dt = Math.min(.05, Math.max(0, now - last)); last = now; const on1 = here(), bt = beat();
    // the hut again, in front of the old block figure, with a porch
    px(HX + 2, IY - 1, 46, 8, '#6a4a2a'); for (let i = 0; i < 6; i++) px(HX + 3 + i * 7.6, IY, 6.6, 6, i % 2 ? '#a5783f' : '#9a6a3a');
    px(HX, IY - 30, 50, 30, '#9a6a3a'); for (let i = 0; i < 5; i++) px(HX, IY - 30 + i * 6, 50, 1, '#7a4a24'); px(HX - 4, IY - 40, 58, 11, '#5a3a20'); for (let i = 0; i < 10; i++) px(HX - 4 + i * 5.8, IY - 40 + (i % 2), 5, 9, i % 2 ? '#8a5a30' : '#7a4c28'); px(HX + 20, IY - 18, 10, 18, '#4a2a14'); px(HX + 27, IY - 9, 1.3, 1.3, '#ffd25a');
    for (const wx of [6, 36]) { px(HX + wx, IY - 22, 9, 7, '#3a2a1a'); px(HX + wx + 1, IY - 21, 7, 5, Math.floor(now * 1.3 + wx) % 9 ? '#ffd25a' : '#ffb03a'); px(HX + wx + 4, IY - 21, 1, 5, '#3a2a1a'); }
    // movement
    S.st -= dt; if (S.dance > 0) S.dance -= dt; if (S.hop > 0) S.hop = Math.max(0, S.hop - dt * 2.2); if (on1 && !S.conga && S.st <= 0) { S.st = rnd(4, 9); if (Math.random() < .5) S.stx = TX + rnd(52, 92); else S.dance = 2.4; }
    let sm = false; if (S.conga) { const C = S.conga; C.t -= dt; C.x += C.dir * 24 * dt; if (C.x > TX + 252) C.dir = -1; if (C.x < TX + 48) C.dir = 1; S.sx += clamp(C.x - S.sx, -40 * dt, 40 * dt); S.sf = C.dir; sm = true; if (C.t <= 0 || !on1) { S.conga = null; S.stx = TX + 72; S.congaT = rnd(45, 85); } }
    else { const d = S.stx - S.sx; if (Math.abs(d) > .6) { S.sx += clamp(d, -22 * dt, 22 * dt); S.sf = d > 0 ? 1 : -1; sm = true; } S.congaT -= dt; if (S.congaT <= 0 && on1) startConga(); }
    S.chat -= dt; if (S.chat <= 0) { S.chat = rnd(4.5, 8); const o = pick(S.chars); say(o, on1 ? pick(o.d.say) : pick(['Is he frozen?', 'He is AFK. Get him!', 'Steve? Hello? STEVE?'])); }
    S.chars.forEach((o, i) => { o.st -= dt; o.t -= dt; if (o.hop > 0) o.hop = Math.max(0, o.hop - dt * 2.4); if (o.hit > 0) o.hit -= dt; if (o.follow > 0) o.follow -= dt; let tx = o.tx, v = 13 * (o.d.fast || 1);
      if (S.conga) { tx = S.conga.x - S.conga.dir * 14 * (i + 1); v = 44; } else if (o.follow > 0) { tx = S.sx + (i % 2 ? 1 : -1) * (18 + (i % 4) * 9); v = 34; } else if (!on1) { tx = S.sx + (i - 3.5) * 14; v = 24; }
      else if (o.t <= 0) { o.t = rnd(3, 8); o.act = pick(['walk', 'walk', 'idle', 'dance', 'idle']); if (o.act === 'walk') o.tx = WALKX(); }
      tx = clamp(tx, TX + 34, TX + 266); const d = tx - o.x; o.mv = Math.abs(d) > 1 && (o.act === 'walk' || S.conga || o.follow > 0 || !on1); if (o.mv) { o.x += clamp(d, -v * dt, v * dt); o.f = d > 0 ? 1 : -1; }
      const B = S.ball; if (Math.abs(B.x - o.x) < 7 && B.y > G0 - 2 && Math.abs(B.vx) < 4 && Math.random() < dt * .6) { B.vx = o.f * rnd(20, 44); B.vy = -rnd(34, 62); o.hop = .5; } });
    const B = S.ball; B.vy += 118 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.a += B.vx * dt * .2; if (B.y > G0 + 5) { B.y = G0 + 5; if (B.vy > 16) { B.vy *= -.66; } else B.vy = 0; B.vx *= .82; if (B.n > 2) { try { addBux(B.n * 2, 'keepy-uppy'); } catch (e) { } S.say2 = { t: 2, s: `${B.n} IN A ROW! +${B.n * 2} 💎` }; } B.n = 0; } if (B.x < TX + 32 || B.x > TX + 268) { B.vx *= -.8; B.x = clamp(B.x, TX + 32, TX + 268); }
    // everyone, back to front
    const L = [];
    L.push([G0 - 5, () => { const x = TX + 262, y = G0 - 25; px(x - 8, y, 16, 20, '#22262e'); px(x - 7, y + 1, 14, 18, '#c03a6a'); px(x - 5, y + 6, 10, 12, '#4a1a3a'); for (let i = 0; i < 4; i++) px(x - 5 + i * 2.67, y + 6, 1.67, 11, i % 2 ? '#e8508a' : '#ff7ab0'); px(x - 6, y + 2, 12, 3, '#fff6a0'); px(x - 1.3, y - 3, 2.6, 3, Math.floor(now * 2) % 2 ? '#ff5a5a' : '#7a2a2a'); }]);
    L.push([G0 - 2, () => { const x = TX + 104, y = G0 - 10, k = S.radio ? bt : 0; shade(x, G0 - 2, 8); px(x - 8, y - k, 16, 8, '#2a2e3a'); px(x - 7, y + 1 - k, 14, 1.3, '#7fe8ff'); px(x - 6.6 - k * .5, y + 3 - k * 1.5, 4 + k, 4 + k, '#111'); px(x + 2.6 - k * .5, y + 3 - k * 1.5, 4 + k, 4 + k, '#111'); px(x - 5.3, y + 4.3 - k, 1.4, 1.4, '#ff8ae0'); px(x + 3.9, y + 4.3 - k, 1.4, 1.4, '#ff8ae0'); px(x - 4, y - 2 - k, 8, 1, '#5a6070'); if (S.radio && Math.floor(now * 3) % 2) label('♪', x + 10, y - 3, '#ff8ae0'); }]);
    L.push([G0 + 1, () => { const x = TX + 234, y = G0 + 1; b.fillStyle = `rgba(255,160,60,${.12 + Math.sin(now * 11) * .03})`; b.beginPath(); b.arc(x, y - 5, 15, 0, 7); b.fill(); px(x - 7, y - 2, 14, 2.6, '#5a3a20'); px(x - 5, y - 3.6, 10, 2, '#7a4c28'); for (let i = 0; i < 4; i++) { const h = 5 + Math.sin(now * 13 + i * 2) * 2 + (i % 2) * 2; px(x - 5 + i * 2.67, y - 3 - h, 2.33, h, i % 2 ? '#ffb03a' : '#ff6a2a'); } px(x - 1.6, y - 6, 3, 3, '#fff0a0');
      if (S.mal) { S.mal.t += dt; const m = S.mal.t, c = m < 2.2 ? '#ffffff' : m < 3.7 ? '#f0c070' : m < 5.2 ? '#8a5a2a' : '#1a1210'; b.strokeStyle = '#8a6a3a'; b.beginPath(); b.moveTo(x - 17, y - 3); b.lineTo(x - 4, y - 12); b.stroke(); px(x - 6, y - 15, 4.3, 4, c); if (m > 5.2) px(x - 5.3, y - 18, 3, 3, '#ff8a3a'); if (m > 7.5) { S.mal = null; S.say2 = { t: 2.4, s: 'It is charcoal now.' }; } } }]);
    L.push([B.y > G0 ? G0 + 5 : G0 + 5, () => { const x = B.x, y = B.y - 4.5; shade(B.x, G0 + 5, 4 - Math.min(2, (G0 + 5 - B.y) * .05)); b.save(); b.translate(x, y); b.rotate(B.a); for (let i = 0; i < 6; i++) { b.fillStyle = ['#ff5a5a', '#fff', '#5ab0ff', '#fff', '#ffd25a', '#fff'][i]; b.beginPath(); b.moveTo(0, 0); b.arc(0, 0, 4.6, i * 1.047, (i + 1) * 1.047); b.fill(); } b.restore(); if (B.n > 1) label(String(B.n), x, y - 7, '#ffd25a'); }]);
    if (!run.lobFound || run.lobFound !== run.day) L.push([S.find.y, () => { px(S.find.x - 1, S.find.y - 1, 2, 1.3, '#d8b050'); const q = (now * .7 + 1) % 3; if (q < .5) { px(S.find.x - .3, S.find.y - 4, .67, 4, '#fff'); px(S.find.x - 2, S.find.y - 2.3, 4, .67, '#fff'); } }]);
    S.chars.forEach((o, i) => L.push([o.fy, () => { const hop = S.conga ? bt * 3.4 : o.follow > 0 && !o.mv ? Math.abs(Math.sin(now * 7 + i)) * 5 : o.act === 'dance' && !o.mv ? bt * 2.4 : Math.sin(Math.min(1, o.hop) * Math.PI) * 8;
      const top = doll(IMG[o.id], o.x, o.fy, o.f < 0, { moving: o.mv && !o.d.board, hop, leg: o.d.leg, board: o.d.board, tilt: o.act === 'dance' && !o.mv ? Math.sin(now * 7 + i) * .12 : o.hit > 0 ? -.25 * o.f : 0 });
      if (o.id === 'lamp') { b.fillStyle = `rgba(255,230,140,${S.conga || o.act === 'dance' ? .10 + bt * .16 : .10})`; b.beginPath(); b.arc(o.x, top + 4, 14, 0, 7); b.fill(); } if (o.id === 'steep') { const k = (now * 1.2) % 1; px(o.x + 5 * o.f + Math.sin(now * 4), top - 1 - k * 7, 1.33, 1.33, `rgba(255,255,255,${.7 - k * .7})`); }
      if (o.follow > 0 && !o.mv && i % 2) { const a = Math.sin(now * 12) * 1.1; b.strokeStyle = '#8a5a30'; b.lineWidth = 1.3; const hx = o.x + 6 * o.f, hy = top + 8; b.beginPath(); b.moveTo(hx, hy); b.lineTo(hx + Math.cos(a - .8) * 8 * o.f, hy + Math.sin(a - .8) * 8); b.stroke(); b.lineWidth = 1; px(hx + Math.cos(a - .8) * 8 * o.f - 3, hy + Math.sin(a - .8) * 8 - 1, 6, 1.6, '#c0c4ca'); }
      if (o.d.quest && on('texts') && !asked(o.d.quest)) label('!', o.x, top - 3 - Math.abs(Math.sin(now * 4)) * 2, '#ffd25a'); if (o.hit > 0) label('?!', o.x, top - 3, '#ff5a5a'); if (o.st > 0) S.tops.push([o, top]); }]));
    S.tops = [];
    // Steve and whoever joined
    const names = []; party.forEach(n => n === 'Randoms' ? names.push('Taco', 'Dano') : names.push(n)); if (!names.includes('Simba') && run.simba && ['sit', 'gamer'].includes(run.simba.st)) names.push('Simba');
    L.push([G0 + .5, () => { const hop = S.conga ? bt * 4 : S.dance > 0 ? bt * 4 : Math.sin(Math.min(1, S.hop) * Math.PI) * 11, im = sm ? clip('steve_walk', 9) || still('steve_walk') : still('steve_walk'), fl = S.dance > 0 && !sm ? Math.floor(now * 3.4) % 2 === 1 : S.sf < 0; shade(S.sx, G0 + .5, 6); if (!sprite(im, S.sx, G0 + .5 - hop, fl)) doll(IMG.p_Dan, S.sx, G0, fl, { hop, leg: '#ddd', moving: sm }); if (!on1 && Math.floor(now * 2) % 2) label('AFK', S.sx, G0 - 26, '#ff6a5a'); }]);
    names.forEach((n, i) => { const P = S.party[n] || (S.party[n] = { x: S.sx - 20, hop: .9, f: 1 }), side = i % 2 ? -1 : 1, tx = clamp(S.conga ? S.conga.x - S.conga.dir * 14 * (S.chars.length + i + 1) : S.sx + side * (15 + Math.floor(i / 2) * 14), TX + 34, TX + 266), d = tx - P.x, mv = Math.abs(d) > 1; if (mv) { P.x += clamp(d, -30 * dt, 30 * dt); P.f = d > 0 ? 1 : -1; } if (P.hop > 0) P.hop = Math.max(0, P.hop - dt * 2);
      const fy = G0 + 3 + (i % 3); P.fy = fy; L.push([fy, () => { const hop = S.conga ? bt * 3.4 : Math.sin(Math.min(1, P.hop) * Math.PI) * 9; let im = null; if (n === 'Wife') im = clip(mv ? 'wife_walk' : 'wife_idle', mv ? 8 : .8) || still('wife'); else if (n === 'Kid') im = clip(mv ? 'kid_walk' : 'kid_idle', mv ? 10 : .9) || still('kid'); else if (n === 'Simba') im = mv ? clip('simba_walk', 9) || still('simba_stand') : clip('simba_sit', 4) || still('simba_sit');
        if (im) { shade(P.x, fy, 6); sprite(im, P.x, fy - hop, P.f < 0); } else doll(IMG['p_' + n] || IMG.p_Dan, P.x, fy, P.f < 0, { hop, leg: '#2a2a30', moving: mv }); if (!S.conga) { let nm = n; try { nm = n === 'Wife' ? PN() : n; } catch (e) { } label(nm, P.x, fy + 6.6, '#cfe9ff'); } }]); });
    L.sort((a, c) => a[0] - c[0]).forEach(q => q[1]());
    // shots, sparks, speech, photo
    S.shots = S.shots.filter(q => (q.t -= dt) > 0); for (const q of S.shots) { b.strokeStyle = IT(LOCK.wrap).c; b.beginPath(); b.moveTo(q.x, q.y); b.lineTo(q.x2, q.y2); b.stroke(); px(q.x2 - 1, q.y2 - 1, 2, 2, '#fff'); }
    S.bits = S.bits.filter(q => (q.t -= dt) > 0); for (const q of S.bits) { q.vy += 90 * dt; q.x += q.vx * dt; q.y += q.vy * dt; px(q.x, q.y, 1.33, 1.33, q.c); }
    S.tops.slice(0, 2).forEach(([o, top]) => speech(o.say, o.x, top)); if (S.say2) { S.say2.t -= dt; label(S.say2.s, TX + TW / 2, TY + 74, '#ffd25a'); if (S.say2.t <= 0) S.say2 = null; }
    if (S.photo) { const P = S.photo; P.t -= dt; const x = TX + 8, y = TY + 46 - Math.max(0, P.t - 4) * 40; px(x - 1, y - 1, 78, 50, '#000'); px(x, y, 76, 48, '#f4f0e6'); px(x + 3, y + 3, 70, 30, '#5ab0e8'); px(x + 3, y + 25, 70, 8, '#e8d08a'); b.save(); b.beginPath(); b.rect(x + 3, y + 3, 70, 30); b.clip(); sprite(still('steve_walk'), x + 38, y + 34, P.flip); b.drawImage(IMG[P.a], x + 10, y + 19); b.drawImage(IMG[P.c], x + 52, y + 19); b.restore(); b.font = '4px "Press Start 2P",monospace'; b.fillStyle = '#22262e'; P.cap.forEach((l, i) => b.fillText(l, x + 4, y + 39.5 + i * 5.4)); if (P.t <= 0) S.photo = null; }
    if (S.flash > 0) { S.flash -= dt * 2.4; b.fillStyle = `rgba(255,255,255,${clamp(S.flash, 0, 1)})`; b.fillRect(TX, TY, TW, TH); }
    // boombox: a riff on top of the lobby song, in key and on the beat
    if (S.radio && window.MUSIC && MUSIC.step8 && MUSIC.scale) { const n = MUSIC.step8(); if (n !== S.rstep) { S.rstep = n; const pat = ['', 'x.xx.xx.', 'x...x.x.', 'xxxxx.x.'][S.radio], sc = MUSIC.scale(); if (pat[((n % 8) + 8) % 8] === 'x' && sc.length) { const f = sc[(n * [0, 3, 2, 1][S.radio] + (n >> 3)) % sc.length] / (S.radio === 2 ? 2 : 1); if (MUSIC.pew) MUSIC.pew(f, .014, undefined, .25); else beep(f, .06, 'square', .01); } } }
  }

  // ---------- clicks ----------
  const PHOTO = [['"NOBODY BLINKED"', '(EVERYBODY BLINKED)'], ['EMPLOYEES OF', 'THE MINUTE'], ['ALBUM COVER,', 'DEBUT, FLOPPED'], ['EVIDENCE.', 'KEEP FOR COURT.'], ['FAMILY PORTRAIT', '(NOT RELATED)'], ['STEVE AND SOME', 'APPLIANCES']];
  function click(x, y) {
    const B = S.ball, near = (ax, ay, r) => Math.hypot(ax - x, ay - y) < r;
    if (near(B.x, B.y - 4.5, 8)) { B.n = B.y < G0 + 2 ? B.n + 1 : 1; B.vy = -rnd(62, 82); B.vx = clamp((B.x - x) * 7 + rnd(-8, 8), -46, 46); beep(420 + B.n * 40, .05, 'triangle', .04); return; }
    if ((!run.lobFound || run.lobFound !== run.day) && near(S.find.x, S.find.y - 1, 7)) { run.lobFound = run.day; addBux(75, 'buried treasure'); toast(`🏝 Steve dug up ${HIDDEN[Math.abs(run.day || 0) % HIDDEN.length]}. +75 💎`, '#ffd25a'); jingle(2); puff(S.find.x, S.find.y, '#ffd25a', 16, 34); return; }
    if (near(TX + 234, G0 - 6, 12)) { if (!S.mal) { S.mal = { t: 0 }; S.say2 = { t: 2, s: 'Click again when it is golden' }; beep(500, .04); } else { const m = S.mal.t; S.mal = null; const g = m >= 2.2 && m < 3.7; S.say2 = { t: 2.4, s: g ? 'PERFECT MARSHMALLOW! +8 💎' : m < 2.2 ? 'Still cold. Bold choice.' : m < 5.2 ? 'Crispy. Some people like that.' : 'ON FIRE! Blow! BLOW!' }; if (g) { addBux(8, 'marshmallow'); addFun(1); jingle(1); } else beep(180, .12, 'sawtooth', .03); puff(TX + 230, G0 - 12, g ? '#ffd25a' : '#8a8a8a'); } return; }
    if (near(TX + 104, G0 - 7, 10)) { S.radio = (S.radio + 1) % 4; S.say2 = { t: 2, s: ['BOOMBOX: OFF', 'BOOMBOX: FUNK FM', 'BOOMBOX: SLOW JAMS', 'BOOMBOX: POLKA ZONE'][S.radio] }; beep(700, .04); S.chars.forEach(o => { if (S.radio && Math.random() < .6) { o.act = 'dance'; o.t = 5; } }); return; }
    if (near(TX + 262, G0 - 15, 13)) { const p = shuffle(Object.keys(DEF)); S.flash = 1; S.photo = { t: 4.3, cap: pick(PHOTO), a: p[0], c: p[1], flip: Math.random() < .5 }; beep(1500, .05, 'square', .03); return; }
    if (Math.abs(S.sx - x) < 7 && y > G0 - 24 && y < G0 + 3) { S.hop = 1; S.dance = 1.6; feed('Steve: *' + IT(LOCK.emote).n.toLowerCase() + '*', '#9fe07f'); beep(660, .05); if (Math.random() < .25 && !S.conga) startConga(); return; }
    for (const n in S.party) { const P = S.party[n]; if (P.fy && Math.abs(P.x - x) < 7 && y > P.fy - 21 && y < P.fy + 6) { P.hop = 1; beep(600, .05, 'triangle', .04); S.say2 = { t: 2, s: { Mom: 'Mom: "Is this the lobby?"', Dan: 'Dan: "one more, right?"', Kid: 'Kid: "watch THIS"', Simba: 'Simba: woof', Wife: '"Which one is me again?"', Taco: 'Taco: "yo"', Dano: 'Dano: "sup"' }[n] || n + ': "Ready when you are!"' }; return; } }
    // anything else is a shot: people jump, follow and start trouble (nobody can get hurt here)
    S.sf = x > S.sx ? 1 : -1; S.shots.push({ x: S.sx + 6 * S.sf, y: G0 - 11, x2: x, y2: y, t: .12 }); beep(520, .03, 'square', .02);
    const o = S.chars.filter(c => Math.abs(c.x - x) < 9 && y > c.fy - 18 && y < c.fy + 3).sort((a, c) => c.fy - a.fy)[0];
    if (o) { if (o.d.quest && on('texts') && !asked(o.d.quest)) { npcQuest(o.d.quest); o.hop = 1; say(o, 'Deal? Deal.', 2.4); return; } o.hit = .5; o.hop = 1; o.follow = 18; say(o, pick(["Oh, it's ON.", 'You missed. On purpose?', 'I am telling Mom.', 'Right in the fashion!', 'En garde!']), 2.4); puff(o.x, o.fy - 10, '#fff36a'); beep(880, .05); }
    else { puff(x, y, '#e8d08a', 5, 16); S.chars.forEach(c => { if (Math.abs(c.x - x) < 26) c.hop = 1; }); }
  }

  // ---------- hooks ----------
  const oDraw = drawTV, oClick = lobbyClick;
  const live = () => run && M && M.phase === 'lobby' && run.power !== false;
  drawTV = function () {
    if (!live() || window.LOBBY.off) return oDraw(); const real = run.party; let done = false;
    try { M.lob = []; M.sx = HX + 17; M.smode = 'idle'; M.st2 = 9; run.party = { forEach() { if (done) return; done = true; b.save(); try { scene(real); } catch (e) { warn(e); } b.restore(); b.globalAlpha = 1; b.lineWidth = 1; b.textAlign = 'left'; } }; return oDraw(); }
    finally { run.party = real; }
  };
  lobbyClick = function (bx, by, btn) {
    if (!live() || btn === 2 || M.l3view || window.LOBBY.off) return oClick(bx, by, btn);
    try { if (owner !== M || !S) fresh(); if (btn === 1) { S.dance = 4; toast("Steve: *busts out an emote*", '#9fe07f'); jingle(1); S.chars.forEach(o => { if (Math.random() < .7) { o.act = 'dance'; o.t = 4.5; } }); if (Math.random() < .5 && !S.conga) startConga(); return true; } click(bx, by); } catch (e) { warn(e); }
    return true;
  };
  window.LOBBY = { off: false, chars: Object.keys(DEF).map(k => ({ id: k, name: DEF[k].n, quest: DEF[k].quest || null })), toys: ['ball', 'campfire', 'boombox', 'photo booth', 'buried treasure'], state: () => S, conga: () => { if (S) startConga(); } };
})();
