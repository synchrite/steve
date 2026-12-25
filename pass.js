/* Couch Royale long-term progression: the Couch Pass, trophies and the rivals league.
   Classic script, loaded after the main inline script; it uses that script's top-level bindings.
   Everything is free. Saved in localStorage "stevePass" (not in dev mode). */
(() => {
'use strict';
const KEY = 'stevePass';
const $id = id => document.getElementById(id);
const safe = (fn, d) => { try { return fn(); } catch (e) { if (!safe.told) { safe.told = 1; console.warn('pass.js:', e); } return d; } };
const dev = () => safe(() => DEV(), false);
const R_ = () => safe(() => run, null);                    // the current run, or null on the start screen
const cap = (v, a, c) => Math.max(a, Math.min(c, v));
const one = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cyc = (list, ms) => list[Math.floor(performance.now() / ms) % list.length];

// ---------------------------------------------------------------- new cosmetics (pass only)
const DISCO = ['#ff5ad0', '#ffd25a', '#5affd8', '#5ab0ff', '#b06ae0', '#ff7a3a'];
const NEW = [
  { id: 's_robe', k: 'skin', n: 'Bathrobe Wizard', r: 1, suit: '#7a4ab0', visor: '#ffd25a', pack: '#e8e0d0' },
  { id: 's_grill', k: 'skin', n: 'Grill Captain', r: 1, suit: '#d84a2a', visor: '#f4f1e8', pack: '#3a3a40' },
  { id: 's_bee', k: 'skin', n: 'Bumble Steve', r: 2, suit: '#ffc81a', visor: '#1a1a1a', pack: '#ffffff' },
  { id: 's_couch', k: 'skin', n: 'Living Couch', r: 2, suit: '#c49a5a', visor: '#8a6a3a', pack: '#e0b878' },
  { id: 's_mech', k: 'skin', n: 'Mechanic Deluxe', r: 2, suit: '#2d5fa8', visor: '#c0c4ca', pack: '#e23b3b' },
  { id: 's_pickle', k: 'skin', n: 'Big Pickle', r: 3, suit: '#4a9a2a', visor: '#d8f0a0', pack: '#2a5a1a' },
  { id: 's_moon', k: 'skin', n: 'Moon Lander', r: 3, suit: '#cfd3dd', visor: '#ffb02a', pack: '#3a4052' },
  { id: 's_king', k: 'skin', n: 'Royal Cushion', r: 4, suit: '#7a1a3a', visor: '#ffc23a', pack: '#f4f1e8' },
  { id: 's_disco', k: 'skin', n: 'Disco Ball Steve', r: 4, get suit() { return cyc(DISCO, 420); }, visor: '#ffffff', pack: '#c0c4ca' },
  { id: 'g_pizza', k: 'glider', n: 'Pizza Box Wings', r: 1, c: '#e8b46a' },
  { id: 'g_sheet', k: 'glider', n: 'Bedsheet Cape', r: 1, c: '#f4f4ff' },
  { id: 'g_neon', k: 'glider', n: 'Neon Kite', r: 2, c: '#3affea' },
  { id: 'g_storm', k: 'glider', n: 'Thundercloud', r: 3, get c() { return cyc(['#5a5a70', '#6a6a84', '#5a5a70', '#fff36a'], 110); } },
  { id: 'w_mustard', k: 'wrap', n: 'Mustard Tracers', r: 1, c: '#e8c81a' },
  { id: 'w_grape', k: 'wrap', n: 'Grape Soda Tracers', r: 2, c: '#a04aff' },
  { id: 'w_party', k: 'wrap', n: 'Party Tracers', r: 3, get c() { return cyc(DISCO, 90); } },
  { id: 'e_lawn', k: 'emote', n: 'The Lawn Mower', r: 1 },
  { id: 'e_tea', k: 'emote', n: 'Tea Time', r: 1 },
  { id: 'e_air', k: 'emote', n: 'Air Guitar', r: 2 },
  { id: 'e_nap', k: 'emote', n: 'Power Nap', r: 2 },
  { id: 'e_zoom', k: 'emote', n: 'The Zoomies', r: 3 },
  { id: 'b_brolly', k: 'pick', n: 'Broken Umbrella', r: 1, c: '#5a7ac0' },
  { id: 'b_spat', k: 'pick', n: 'Golden Spatula', r: 2, c: '#ffd25a' },
  { id: 'b_fish', k: 'pick', n: 'Frozen Fish', r: 3, c: '#9ad8ff' }];

// ---------------------------------------------------------------- the 40 tiers
const TIERS = [null,
  { bux: 100 }, { id: 'e_lawn' }, { sp: 1 }, { id: 'w_mustard' }, { id: 's_robe' },
  { bux: 150 }, { id: 'b_brolly' }, { id: 'g_pizza' }, { sp: 1 }, { id: 's_grill' },
  { bux: 200 }, { id: 'e_tea' }, { id: 'w_grape' }, { sp: 1 }, { id: 's_bee' },
  { bux: 250 }, { id: 'g_sheet' }, { id: 'e_air' }, { id: 'b_spat' }, { id: 's_couch' },
  { sp: 2 }, { bux: 300 }, { id: 'e_nap' }, { id: 'g_neon' }, { id: 's_mech' },
  { bux: 350 }, { sp: 2 }, { id: 'e_zoom' }, { id: 'b_fish' }, { id: 's_pickle' },
  { bux: 400 }, { id: 'g_storm' }, { sp: 2 }, { id: 'w_party' }, { id: 's_moon' },
  { bux: 500 }, { sp: 3 }, { bux: 750 }, { id: 's_king' }, { id: 's_disco', bux: 1000 }];
const MAXT = TIERS.length - 1;
const need = l => l >= MAXT ? 1000 : 120 + l * 22;        // XP from tier l to l+1; bonus tiers after 40
safe(() => { TIERS.forEach((t, l) => { if (t && t.id) { const it = NEW.find(q => q.id === t.id); if (it) it.pass = l; } }); for (const it of NEW) { it.p = 0; if (!ITEMS.some(q => q.id === it.id)) ITEMS.push(it); } });

// ---------------------------------------------------------------- trophies: [id, icon, name, what to do, stat, goal, bux]
const TROPHIES = [
  ['win1', '👑', 'Couch Certified', 'Win a match', 'wins', 1, 100],
  ['win10', '🛋', 'Professional Sitter', 'Win 10 matches', 'wins', 10, 300],
  ['win50', '🗿', 'Living Room Statue', 'Win 50 matches', 'wins', 50, 1000],
  ['streak3', '🔥', 'Somebody Stop Him', 'Win 3 matches in a row', 'bestStreak', 3, 300],
  ['streak10', '☄', 'Nobody Stopped Him', 'Win 10 matches in a row', 'bestStreak', 10, 1200],
  ['kill100', '🎯', 'Thumb Day', 'Get 100 elims', 'kills', 100, 200],
  ['kill1000', '🦾', 'Thumbs of Steel', 'Get 1,000 elims', 'kills', 1000, 1000],
  ['multi5', '⚡', 'Group Discount', 'Chain 5 quick elims', 'multi', 5, 250],
  ['chair', '🪑', 'Fused to the Cushion', 'Win without getting up', 'chair', 1, 200],
  ['idle', '🥪', 'Skill Issue (Theirs)', 'Win without touching a thing', 'idle', 1, 300],
  ['phone', '📱', 'Multitasker of the Year', 'Win after 20 seconds on the phone', 'phone', 1, 250],
  ['clean', '✨', 'Not a Scratch', 'Win at full health', 'clean', 1, 200],
  ['hands', '🎮', 'Hands-On Manager', 'Win while you are in control', 'hands', 1, 300],
  ['night', '🌙', 'One More Game', 'Win a match after 10pm', 'night', 1, 150],
  ['fish10', '🎣', 'Gone Fishing (Mid-Battle)', 'Fish 10 times', 'fish', 10, 200],
  ['ride1', '🎢', 'Hands Up, Controller Down', 'Ride the roller coaster', 'coaster', 1, 100],
  ['ride10', '🎡', 'Season Ticket Holder', 'Ride the roller coaster 10 times', 'coaster', 10, 300],
  ['zip10', '🧗', 'Zip Code', 'Take 10 ziplines', 'zip', 10, 150],
  ['heli', '🚁', 'Whup Whup Whup', 'Find a heli-pack', 'heli', 1, 100],
  ['arcade', '🕹', 'A Game in a Game in a Game', 'Hit 10 targets in one arcade round', 'arcade', 10, 250],
  ['tree', '🌲', 'Tree Hugger', 'Fly into 5 trees', 'tree', 5, 150],
  ['snipe', '🔭', 'I Can See Your House From Here', 'Get 10 long-range elims', 'snipe', 10, 250],
  ['spot', '🌿', 'Bush Whisperer', 'Spot 25 bush campers', 'spots', 25, 200],
  ['combo', '👆', 'Carpal Diem', 'Reach a x50 tap combo', 'combo', 50, 250],
  ['lamb', '🐑', 'Golden Shepherd', 'Collect 30 golden lambs', 'lambs', 30, 250],
  ['quest', '📜', 'Side Quest Main Character', 'Finish 15 quests', 'quests', 15, 300],
  ['dog10', '🐕', 'Good Human', 'Take care of Simba 10 times', 'dog', 10, 150],
  ['dog100', '🦴', 'Employee of the Dog', 'Take care of Simba 100 times', 'dog', 100, 800],
  ['drool', '💦', 'Window Washer', 'Wipe drool off the TV 20 times', 'wipes', 20, 200],
  ['squad', '🐾', 'Paws on the Sticks', 'Win with Simba in the squad', 'dogwin', 1, 200],
  ['lap', '💤', 'Do Not Disturb the Dog', 'Win while she sleeps on your lap', 'lap', 1, 300],
  ['job10', '🔧', 'Paid in Skill Points', 'Finish 10 jobs', 'jobs', 10, 200],
  ['job50', '🧰', 'Owns Every Socket Size', 'Finish 50 jobs', 'jobs', 50, 800],
  ['sale10', '🚗', 'Undercoating Costs Extra', 'Sell 10 cars', 'sales', 10, 300],
  ['robber', '🦹', 'Not Today, Ski Masks', 'Stop 5 burglaries', 'stops', 5, 250],
  ['pizza', '🍕', 'Tips in Slices', 'Collect 5 pizzas', 'pizza', 5, 150],
  ['cookie', '🍪', 'Crumb Zone', 'Eat 25 cookies', 'cookies', 25, 200],
  ['pet', '💕', 'Pet Names', 'Call her "babe" in 5 texts', 'pet', 5, 150],
  ['boxes', '📦', '41 Throw Pillows Later', 'Unpack every moving box', 'boxes', 8, 250],
  ['ring', '💍', 'Put a Ring Pop on It', 'Get engaged', 'stage', 2, 300],
  ['wed', '💒', 'Player Two Has Joined', 'Get married', 'stage', 3, 800],
  ['outs', '🔌', 'It Was Already Off', 'Live through 3 power cuts', 'outs', 3, 150],
  ['king', '🤴', 'Long May He Sit', 'Become King of the Couch', 'king', 1, 1000],
  ['rich', '💎', 'Sitting on a Fortune', 'Hold 5,000 bux', 'bux', 5000, 500],
  ['closet', '🧥', 'Walk-In Closet', 'Own 20 cosmetics', 'own', 20, 400],
  ['league', '🏆', 'Top of the Coffee Table', 'Finish a season in first place', 'titles', 1, 1000],
  ['tier20', '🎟', 'Halfway Down the Couch', 'Reach pass tier 20', 'tier', 20, 500],
  ['tier40', '🎓', 'Couch Potato, PhD', 'Reach pass tier 40', 'tier', 40, 2000]];

// ---------------------------------------------------------------- rivals
const RIV = {
  'Mom': { i: '👵', c: '#c99ae8', s: 14, up: ['I passed you! I pressed all the buttons!', 'Look at me on the board, honey!'], dn: ['There goes my boy.', 'You passed me and I could not be prouder.'], mid: ['Are you eating enough between matches?', 'What does the purple gun do?', 'I put the standings on the fridge.'] },
  'Dan': { i: '🧔', c: '#7fe0a0', s: 18, up: ['my mic works AND im ahead of you', 'sorry man, had to'], dn: ['ok that was clean', 'teach me that wall thing'], mid: ['one more after this?', 'i was lagging the whole season btw'] },
  'TacoTuesday': { i: '🌮', c: '#ffb27a', s: 20, up: ['tacos beat couches. science.', 'extra guac on that L'], dn: ['bro my hands were greasy', 'fine. tacos are on me'], mid: ['i play with one hand. guess what is in the other', 'its tuesday somewhere'] },
  'xX_Dano_Xx': { i: '😎', c: '#7fb2ff', s: 21, up: ['ez', 'ur couch is mid', 'uninstall the couch'], dn: ['u got lucky', 'my little brother was playing', 'lag'], mid: ['clip that', 'im literally built different (from foam)'] },
  'Grandma Nade': { i: '💣', c: '#ff9ae0', s: 23, up: ['Sit down, dear. Oh, you already are.', 'I knitted you a scarf and a loss.'], dn: ['Well! Somebody ate their oatmeal.', 'I threw everything I had. Including the purse.'], mid: ['Back in my day the storm chased YOU uphill.', 'I have a grenade for every grandchild.'] },
  'Sir Lags-a-Lot': { i: '🐢', c: '#9aa0b0', s: 9, up: ['wait did i just', 'i finally loaded in!!'], dn: ['i am still on the bus', 'congrats! from last tuesday'], mid: ['is it 2019 for anyone else', 'my shots arrive by mail'] },
  'BeanBag Betty': { i: '🫘', c: '#e8c84a', s: 16, up: ['Couches are over. Bean bags are forever.', 'Lower center of gravity, higher score.'], dn: ['I would get up and stop you, but I can not get up.', 'Your lumbar support is showing.'], mid: ['I have been sinking since March.', 'Come over to the bean side.'] },
  'Juice Jug': { i: '🧃', c: '#ff6a5a', s: 19, up: ['REFRESHING! Your defeat, I mean!', 'You just got JUICED!'], dn: ['My pulp... it is everywhere...', 'You squeezed me fair and square!'], mid: ['STAY HYDRATED OR ELSE!', 'I burst through doors, not walls. I am polite.'] },
  'Coach Thumbs': { i: '👍', c: '#5ad0ff', s: 25, up: ['Thumbs up for me. Thumbs down for you.', 'Drop and give me twenty button presses.'], dn: ['THAT is what I am talking about, Steve!', 'I taught him everything. I had never met him.'], mid: ['Posture! No, worse! Perfect.', 'Champions stretch their thumbs.'] } };
const SEASON = 10, PRIZE = [null, [1500, 500], [800, 300], [500, 200]];

// ---------------------------------------------------------------- saved data
const D = (() => { const f = { v: 1, xp: 0, lv: 0, total: 0, s: {}, t: {}, owedSp: 0, lg: null, day: '', fresh: 0, best: null };
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (o && typeof o === 'object') Object.assign(f, o);
  f.s = f.s || {}; f.t = f.t || {}; f.lv = Math.max(0, f.lv | 0); f.xp = Math.max(0, +f.xp || 0); return f; })();
let dirty = false, snap = null;
function save() { dirty = true; }
function flush() { const dv = dev(); if (dv && snap == null) snap = JSON.stringify(D); if (!dv && snap != null) { const o = JSON.parse(snap); snap = null; for (const k in D) delete D[k]; Object.assign(D, o); dirty = true; paintBtn(); }
  if (!dirty) return; dirty = false; if (dv) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
const inc = (k, n = 1) => { D.s[k] = (D.s[k] || 0) + n; save(); };
const top_ = (k, v) => { if (v > (D.s[k] || 0)) { D.s[k] = v; save(); } };
const val = k => k === 'tier' ? D.lv : k === 'bux' ? safe(() => LOCK.bux, 0) : k === 'own' ? safe(() => LOCK.own.length, 0) : (D.s[k] || 0);
const say_ = (t, c) => safe(() => { if (R_()) toast(t, c); });
const pay = (n, why) => safe(() => addBux(n, why));
function giveSp(n) { const r = R_(); if (r) safe(() => { prog().sp += n; phoneDirty = true; }); else D.owedSp += n; }

// ---------------------------------------------------------------- XP and tiers
const rewardText = t => { const a = []; if (t.id) a.push(safe(() => IT(t.id).n, 'Something nice')); if (t.bux) a.push('💎 ' + t.bux); if (t.sp) a.push(`⭐ ${t.sp} skill point${t.sp > 1 ? 's' : ''}`); return a.join(' + '); };
let matchXp = 0;
function xp(n, why) { n = Math.round(+n || 0); if (n <= 0) return D.lv; D.xp += n; D.total += n; matchXp += n;
  let guard = 0; while (D.xp >= need(D.lv) && guard++ < 60) { D.xp -= need(D.lv); D.lv++; grant(D.lv); }
  save(); paintBtn(); if (isOpen() && tab === 'pass') paintHead(); return D.lv; }
function grant(l) { const t = l > MAXT ? { bux: 300 } : TIERS[l]; if (!t) return;
  if (t.bux) pay(t.bux, 'couch pass'); if (t.sp) giveSp(t.sp);
  if (t.id) safe(() => { if (!LOCK.own.includes(t.id)) { LOCK.own.push(t.id); saveLock(); } });
  D.fresh = (D.fresh || 0) + 1; party('🎟', `PASS TIER ${l}`, rewardText(t), t.id); say_(`🎟 PASS TIER ${l}! ${rewardText(t)}`, '#ffd25a'); safe(() => jingle(l % 5 ? 2 : 3)); if (isOpen()) paint(); }

// a banner at the bottom of the screen, one at a time
const Q = []; let busy = false;
function party(icon, head, sub, item) { Q.push([icon, head, sub, item]); if (Q.length > 5) Q.splice(1, Q.length - 5); if (!busy) nextParty(); }
function nextParty() { const q = Q.shift(); if (!q) { busy = false; return; } busy = true;
  safe(() => { css(); let el = $id('passPop'); if (!el) { el = document.createElement('div'); el.id = 'passPop'; document.body.appendChild(el); }
    el.innerHTML = `<span class="ic">${q[3] ? `<canvas width="24" height="24" data-it="${q[3]}"></canvas>` : q[0]}</span><span><b>${esc(q[1])}</b><br>${esc(q[2])}</span>` + Array.from({ length: 16 }, (_, i) => `<i style="left:${4 + i * 6}%;background:${DISCO[i % 6]};animation-delay:${(i % 5) * .07}s"></i>`).join('');
    icons(el); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); });
  setTimeout(nextParty, 2700); }

// ---------------------------------------------------------------- league
const NAMES = ['Steve', ...Object.keys(RIV)];
function league() { if (!D.lg || !D.lg.p || !D.lg.k) newSeason(1); return D.lg; }
function newSeason(n) { const k = {}; for (const r in RIV) k[r] = cap(Math.round(((D.lg && D.lg.k && D.lg.k[r]) || RIV[r].s) + (n > 1 ? Math.random() * 5 - 2 : 0)), 7, 28); D.lg = { season: n, n: 0, p: Object.fromEntries(NAMES.map(x => [x, 0])), last: {}, k, line: D.lg ? D.lg.line : null, prev: D.lg ? D.lg.prev : null }; save(); }
const table = () => { const L = league(); return NAMES.map(n => [n, L.p[n] || 0]).sort((a, b) => b[1] - a[1] || (a[0] === 'Steve' ? -1 : b[0] === 'Steve' ? 1 : 0)); };
const rankOf = (T, n) => T.findIndex(r => r[0] === n) + 1;
function leagueMatch(win, place, kills) { const L = league(), before = table(), r0 = rankOf(before, 'Steve');
  const mine = (win ? 25 : place <= 5 ? 16 : place <= 10 ? 12 : place <= 25 ? 7 : 3) + Math.min(15, Math.floor(kills / 3)); L.last = { Steve: mine }; L.p.Steve += mine;
  for (const n in RIV) { const g = Math.max(0, Math.round(L.k[n] + (Math.random() + Math.random() + Math.random() - 1.5) * 13)); L.last[n] = g; L.p[n] = (L.p[n] || 0) + g; }
  L.n++; const after = table(), r1 = rankOf(after, 'Steve');
  const over = Object.keys(RIV).filter(n => rankOf(before, n) < r0 && rankOf(after, n) > r1), lost = Object.keys(RIV).filter(n => rankOf(before, n) > r0 && rankOf(after, n) < r1);
  const near = after.filter(x => x[0] !== 'Steve' && Math.abs(rankOf(after, x[0]) - r1) <= 3).map(x => x[0]);
  const who = L.n > 1 && over.length ? one(over) : L.n > 1 && lost.length ? one(lost) : one(near.length ? near : Object.keys(RIV)), kind = over.includes(who) ? 'dn' : lost.includes(who) ? 'up' : 'mid';
  const line = one(RIV[who][kind]); L.line = [who, line]; save();
  const move = L.n > 1 && r1 < r0 ? `up to #${r1}` : L.n > 1 && r1 > r0 ? `down to #${r1}` : `#${r1}`;
  setTimeout(() => say_(`🏆 LEAGUE: you are ${move}. ${who}: "${line}"`, RIV[who].c), 5200);
  if (L.n >= SEASON) setTimeout(() => safe(() => endSeason(r1)), 7600); }
function endSeason(r) { const L = league(), pz = PRIZE[r] || [100, 60]; L.prev = { season: L.season, rank: r, champ: table()[0][0] }; if (r === 1) inc('titles');
  pay(pz[0], 'league'); xp(pz[1], 'league'); party(r === 1 ? '🏆' : '🎖', `SEASON ${L.season}: #${r}`, `💎 ${pz[0]} + ${pz[1]} XP`); say_(r === 1 ? `🏆 SEASON ${L.season} CHAMPION! +${pz[0]} 💎` : `🏆 Season ${L.season} is over. You finished #${r} (+${pz[0]} 💎). ${L.prev.champ} won it.`, '#ffd25a'); newSeason(L.season + 1); if (isOpen()) paint(); }

// ---------------------------------------------------------------- watching the game
const wrap = (n, fn) => { const o = window[n]; if (typeof o !== 'function') return false; window[n] = function (...a) { return fn((...b) => o.apply(this, b), a); }; return true; };
let r0 = null, last = {}, m0 = null, mm = {}, seenQ = new WeakSet(), box0 = null;
const PER = { kills: ['kills', 5], sales: ['sales', 25], stops: ['stops', 30], spots: ['spots', 5], repairs: ['jobs', 35], wins: ['wins', 0] };
function poll() { const r = R_(); if (!r) return;
  if (r !== r0) { r0 = r; last = {}; box0 = null; }
  if (D.owedSp) { const n = D.owedSp; D.owedSp = 0; giveSp(n); }
  for (const k in PER) { const v = r[k] || 0, d = v - (last[k] || 0); if (d > 0) { inc(PER[k][0], d); if (PER[k][1]) xp(d * PER[k][1], k); } last[k] = v; }
  for (const q of r.q || []) if (q.done && !seenQ.has(q)) { seenQ.add(q); inc('quests'); xp(60, 'quest'); }
  const L = r.life; if (L) { top_('stage', L.st | 0); if (L.st >= 1) top_('boxes', 8 - (L.boxes | 0)); if (box0 != null && L.boxes < box0) xp(10, 'unpacking'); box0 = L.boxes; }
  if (r.crowned) top_('king', 1);
  const m = safe(() => M, null); if (!m || !safe(() => inMatch(), false)) return;
  if (m !== m0) { m0 = m; mm = { fish: 0, lamb: 0, phone: 0 }; }
  if ((m.fished || 0) > mm.fish) { inc('fish', m.fished - mm.fish); xp(8, 'fishing'); mm.fish = m.fished; }
  const lam = (m.glambs || []).filter(g => g.taken).length; if (lam > mm.lamb) { inc('lambs', lam - mm.lamb); xp(8 * (lam - mm.lamb), 'golden lamb'); mm.lamb = lam; }
  const rk = m.ride ? m.ride.k : null; if (rk && rk !== mm.ride) { if (rk === 'coaster' || rk === 'zip') inc(rk); xp(8, 'ride'); } mm.ride = rk;
  const hl = m.heliT > 0; if (hl && !mm.heli) inc('heli'); mm.heli = hl;
  if (m.mini && m.mini.k === 'arcade') { mm.arc = m.mini.score || 0; top_('arcade', mm.arc); }
  top_('combo', m.combo || 0); top_('multi', m.mk || 0);
  if ((m.pep || 0) > 0 || m.fps || m.manualDrop) mm.touched = true;
  if (document.body.classList.contains('phoneUp')) mm.phone += .25;
  if (m.best) { if (m.best.tree && !mm.tree) { mm.tree = 1; inc('tree'); } if (m.best.snipe && m.best.snipe !== mm.snipe) { mm.snipe = m.best.snipe; inc('snipe'); } } }
function trophies() { if (!R_()) return; for (const t of TROPHIES) if (!D.t[t[0]] && val(t[4]) >= t[5]) { D.t[t[0]] = Date.now(); D.fresh = (D.fresh || 0) + 1; save(); pay(t[6], 'trophy'); say_(`🏅 TROPHY: ${t[2]} (+${t[6]} 💎)`, '#ffd25a'); party(t[1], 'TROPHY: ' + t[2], `${t[3]} · 💎 ${t[6]}`); xp(40, 'trophy'); safe(() => jingle(2)); if (isOpen()) paint(); break; } }
function afterMatch(win) { poll(); if (m0 !== M) { m0 = M; mm = { fish: 0, lamb: 0, phone: 0 }; } const m = M, r = run, place = m.place || 99, kills = m.kills || 0; inc('matches');
  D.s.streak = win ? (D.s.streak || 0) + 1 : 0; top_('bestStreak', D.s.streak);
  if (win) { const me = (m.squad || [])[0] || {}; if (!m.gotUp) inc('chair'); if (!mm.touched) inc('idle'); if (mm.phone >= 20) inc('phone'); if ((me.hp || 0) >= 99.5) inc('clean'); if (m.fps) inc('hands'); if (safe(() => isNight(), false)) inc('night'); if ((m.squad || []).some(a => a.name === 'Simba')) inc('dogwin'); if (r.simba && r.simba.lapSleep) inc('lap'); }
  if (!D.best || kills > D.best.kills) D.best = { kills, place };
  xp(win ? 160 : place <= 5 ? 90 : place <= 10 ? 60 : place <= 25 ? 35 : 15, 'placement');
  const day = new Date().toDateString(); if (D.day !== day) { D.day = day; xp(150, 'first match today'); say_('🎟 First match of the day: +150 pass XP', '#ffd25a'); }
  const got = matchXp; matchXp = 0; setTimeout(() => say_(`🎟 +${got} pass XP · tier ${D.lv}, ${Math.floor(100 * D.xp / need(D.lv))}% to the next`, '#ffe8a0'), 3600);
  leagueMatch(win, place, kills); if (isOpen()) paint(); }

wrap('endMatch', (go, a) => { const was = safe(() => M.ended, true), out = go(...a); if (!was) safe(() => afterMatch(!!a[0])); return out; });
wrap('dogMet', (go, a) => { const out = go(...a); safe(() => { inc('dog'); xp(15, 'dog care'); }); return out; });
wrap('cookieDone', (go, a) => { const n = safe(() => a[0].eaten | 0, 0), out = go(...a); if (n > 0) safe(() => { inc('cookies', n); xp(n * 3, 'cookies'); }); return out; });
wrap('takePizza', (go, a) => { const had = safe(() => !!run.pizza, false), out = go(...a); if (had && safe(() => !run.pizza, false)) safe(() => { inc('pizza'); xp(20, 'pizza'); }); return out; });
wrap('powerOut', (go, a) => { const out = go(...a); safe(() => inc('outs')); return out; });
wrap('pop', (go, a) => { if (a[0] === '*wipe*') safe(() => { inc('wipes'); xp(3, 'wiping'); }); return go(...a); });
wrap('sendReply', (go, a) => { safe(() => { const v = view, who = v && (v.item ? v.item.from : run.call && run.call.from); if (relName(who) === 'Wife' && /\b(babe|honey|love)\b/i.test((v.typed || []).join(' '))) inc('pet'); }); return go(...a); });

// the item shop shows pass cosmetics but sends you to the pass for them
wrap('renderIShop', (go, a) => { const out = go(...a); safe(() => $id('ishop').querySelectorAll('.card').forEach(card => { const cv2 = card.querySelector('canvas[data-it]'), it = cv2 && IT(cv2.dataset.it), bt = card.querySelector('button'); if (!it || !it.pass || !bt || LOCK.own.includes(it.id)) return; bt.removeAttribute('onclick'); bt.disabled = false; bt.style.opacity = 1; bt.style.background = '#6a3ab0'; bt.textContent = '🎟 PASS TIER ' + it.pass; bt.onclick = () => { safe(() => closeIShop()); openPass('pass'); }; })); return out; });
wrap('ishopBuy', (go, a) => { const it = safe(() => IT(a[0]), {}); if (it && it.pass && !safe(() => LOCK.own.includes(it.id), true)) { openPass('pass'); return; } return go(...a); });

// ---------------------------------------------------------------- panel
let tab = 'pass';
const isOpen = () => { const el = $id('pass'); return !!el && el.classList.contains('on'); };
const RC = ['#8a8f9c', '#46c46e', '#4a8ae8', '#b06ae0', '#ffb02a'], KN = { skin: 'SKIN', glider: 'WINGS', wrap: 'TRACERS', emote: 'EMOTE', pick: 'PICKAXE' };
function css() { if ($id('passCss')) return; const s = document.createElement('style'); s.id = 'passCss'; s.textContent = `
#pass{position:fixed;inset:0;z-index:19;display:none;align-items:center;justify-content:center;background:rgba(5,6,12,.72);font-family:"Press Start 2P",monospace;font-size:12px;line-height:1.6;color:#fff}
#pass.on{display:flex}#pass *,#passPop *{box-sizing:border-box;font-family:inherit}
#pass .pw{display:flex;flex-direction:column;width:min(1160px,96vw);height:min(840px,92vh);background:#1a1d28;border:4px solid #000;box-shadow:0 0 0 4px #3b3e48,8px 8px 0 4px #000}
#pass .ph{display:flex;align-items:center;gap:14px;padding:12px 14px;background:#2a2f3e;border-bottom:4px solid #000;flex-wrap:wrap}
#pass .ph h2{margin:0;font-size:18px;color:#ffd25a;font-weight:normal;white-space:nowrap;text-shadow:3px 3px 0 #000}
#pass .bar{position:relative;height:20px;background:#0c0d12;border:3px solid #000;overflow:hidden}#pass .bar>i{display:block;height:100%;background:#46c46e;box-shadow:inset 0 5px 0 #7fe0a0}
#pass .bar>b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:normal;text-shadow:2px 2px 0 #000}
#pass .ph .bar{flex:1;min-width:180px;height:24px}
#pass button{font-size:12px;color:#fff;background:#3a4052;border:3px solid #000;padding:9px 12px;cursor:pointer;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25)}#pass button:hover{filter:brightness(1.2)}
#pass .x{background:#e23b3b}#pass .tabs{display:flex;gap:6px;padding:10px 14px 0;background:#1a1d28}
#pass .tabs button{border-bottom:0;padding:11px 16px;background:#2a2f3e;color:#9aa0b0}#pass .tabs button.on{background:#ffd25a;color:#1a1a22}
#pass .bd{flex:1;overflow:auto;padding:14px;border-top:4px solid #000;background:#20232f;overscroll-behavior:contain}
#pass .lead{margin:0 0 12px;color:#cfd3dd;font-size:12px}
#pass .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
#pass .tc{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;background:#2a2f3e;border:3px solid #000;border-top:6px solid var(--r,#8a8f9c);padding:8px 6px;min-height:148px;font-size:11px;line-height:1.5}
#pass .tc.lock{background:#1c1f2a;color:#8a90a0}#pass .tc.lock .em,#pass .tc.lock canvas{filter:grayscale(.8) brightness(.6)}
#pass .tc.next{outline:4px solid #ffd25a;background:#3a3620;color:#fff}#pass .tc .no{color:#ffd25a}#pass .tc .em{font-size:30px;line-height:48px;height:48px}
#pass canvas,#passPop canvas{width:48px;height:48px;image-rendering:pixelated}#pass .tc button{margin-top:auto;font-size:11px;padding:6px 8px;background:#2f8f50}#pass .tc button.eq{background:#ffd25a;color:#1a1a22}#pass .tc .ok{margin-top:auto;color:#7fe0a0}
#pass .tr{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
#pass .t{display:flex;gap:10px;align-items:center;background:#1c1f2a;border:3px solid #000;padding:9px;font-size:11px;color:#9aa0b0}#pass .t.on{background:#4a3a10;color:#fff}#pass .t .em{font-size:26px;width:38px;text-align:center;filter:grayscale(1) brightness(.6)}#pass .t.on .em{filter:none}
#pass .t>div{flex:1;min-width:0}#pass .t b{display:block;font-weight:normal;font-size:12px;color:#fff;margin-bottom:3px}#pass .t.on b{color:#ffd25a}#pass .t .bar{height:16px;margin-top:6px;border-width:2px}#pass .t .bar>b{font-size:11px;color:#fff;margin:0}
#pass .lg{width:100%;border-collapse:separate;border-spacing:0 5px;font-size:12px}#pass .lg td{background:#2a2f3e;padding:9px 8px;border-top:3px solid #000;border-bottom:3px solid #000}#pass .lg td:first-child{border-left:3px solid #000;width:50px;text-align:center;color:#ffd25a}#pass .lg td:last-child{border-right:3px solid #000;width:74px;color:#7fe0a0;text-align:right}
#pass .lg tr.me td{background:#ffd25a;color:#1a1a22}#pass .lg .w{width:42%}#pass .lg .bar{height:18px}
#pass .qt{margin:12px 0 0;padding:12px;background:#e8e4d8;color:#1a1a22;border:3px solid #000;box-shadow:4px 4px 0 #000}
#topbar #passTop{position:relative;font-size:11px!important;background:#6a3ab0;color:#fff;border:3px solid #000;padding:6px 10px 9px!important;cursor:pointer;white-space:nowrap}#passTop u{position:absolute;left:0;right:0;bottom:0;height:4px;background:#000;text-decoration:none}#passTop u i{display:block;height:100%;background:#ffd25a}#passTop em{font-style:normal;background:#e23b3b;border:2px solid #000;padding:0 4px;margin-left:5px}
#passPop{position:fixed;left:50%;bottom:20px;z-index:34;transform:translate(-50%,160%);display:flex;align-items:center;gap:14px;max-width:94vw;background:#6a3ab0;color:#fff;border:4px solid #000;box-shadow:6px 6px 0 #000;padding:12px 20px;font-family:"Press Start 2P",monospace;font-size:12px;line-height:1.7;pointer-events:none;visibility:hidden}
#passPop b{font-weight:normal;font-size:16px;color:#ffd25a}#passPop .ic{font-size:34px;line-height:48px}#passPop.go{visibility:visible;animation:passUp 2.6s ease-out forwards}
#passPop>i{position:absolute;bottom:80%;width:9px;height:9px;opacity:0}#passPop.go>i{animation:passBit 1.3s ease-out}
@keyframes passUp{0%{transform:translate(-50%,160%)}10%{transform:translate(-50%,-8%)}15%,86%{transform:translate(-50%,0)}100%{transform:translate(-50%,170%)}}
@keyframes passBit{0%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-130px) rotate(400deg)}}
@media (max-width:1100px){#passTop u{display:none}#topbar #passTop{padding:6px 8px!important}}
@media (max-height:480px){#pass .pw{height:98vh}#pass .ph{padding:6px 10px}#pass .ph h2{font-size:13px}#pass .tabs{padding-top:5px}#pass .tabs button{padding:7px 10px}#pass .bd{padding:8px}}`; document.head.appendChild(s); }
function icons(el) { el.querySelectorAll('canvas[data-it]').forEach(c => safe(() => iconFor(IT(c.dataset.it), c))); }
const pct = () => Math.min(100, Math.floor(100 * D.xp / need(D.lv)));
function headHTML() { return `<h2>🎟 TIER ${D.lv}</h2><div class="bar"><i style="width:${pct()}%"></i><b>${D.xp} / ${need(D.lv)} XP${D.lv >= MAXT ? ' · BONUS 💎300' : ''}</b></div><button class="x" onclick="closePass()">✕ CLOSE</button>`; }
function paintHead() { const h = $id('pass') && $id('pass').querySelector('.ph'); if (h) h.innerHTML = headHTML(); }
function passHTML() { return `<p class="lead">Free, like everything here. Elims, placements, quests, jobs, sales and looking after Simba all give XP. Rewards arrive by themselves.</p><div class="grid">` + TIERS.map((t, l) => { if (!t) return ''; const it = t.id ? safe(() => IT(t.id), null) : null, own = l <= D.lv, nx = l === D.lv + 1, eq = it && safe(() => LOCK[it.k] === it.id, false);
  return `<div class="tc ${own ? 'own' : nx ? 'next' : 'lock'}" style="--r:${it ? RC[it.r] : t.sp ? '#5affd8' : '#5ab0ff'}"><span class="no">TIER ${l}</span>${it ? `<canvas width="24" height="24" data-it="${it.id}"></canvas><span>${esc(it.n)}${t.bux ? '<br>+ 💎' + t.bux : ''}</span><span style="opacity:.75">${KN[it.k] || ''}</span>` : `<span class="em">${t.sp ? '⭐' : '💎'}</span><span>${t.sp ? t.sp + ' SKILL POINT' + (t.sp > 1 ? 'S' : '') : t.bux + ' BUX'}</span>`}${own && it ? `<button class="${eq ? 'eq' : ''}" onclick="passEquip('${it.id}')">${eq ? '✔ ON' : 'EQUIP'}</button>` : own ? '<span class="ok">✔ GOT IT</span>' : nx ? `<span class="ok" style="color:#ffd25a">${need(D.lv) - D.xp} XP TO GO</span>` : '<span class="ok" style="color:#8a90a0">🔒</span>'}</div>`; }).join('') + '</div>'; }
function trophyHTML() { const got = TROPHIES.filter(t => D.t[t[0]]).length, S = D.s;
  return `<p class="lead">${got} of ${TROPHIES.length} trophies · ${S.wins || 0} wins in ${S.matches || 0} matches · ${S.kills || 0} elims · best match ${D.best ? D.best.kills : 0} elims · win streak ${S.streak || 0} (best ${S.bestStreak || 0})</p><div class="tr">` + TROPHIES.slice().sort((a, b) => (D.t[b[0]] ? 1 : 0) - (D.t[a[0]] ? 1 : 0) || val(b[4]) / b[5] - val(a[4]) / a[5]).map(t => { const on_ = !!D.t[t[0]], v = Math.min(t[5], Math.floor(val(t[4]))); return `<div class="t ${on_ ? 'on' : ''}"><span class="em">${t[1]}</span><div><b>${esc(t[2])}</b>${esc(t[3])} · 💎${t[6]}${on_ ? '' : `<div class="bar"><i style="width:${100 * v / t[5]}%"></i><b>${v}/${t[5]}</b></div>`}</div></div>`; }).join('') + '</div>'; }
function leagueHTML() { const L = league(), T = table(), mx = Math.max(1, T[0][1]);
  return `<p class="lead">SEASON ${L.season} · MATCH ${L.n}/${SEASON} · 1st 💎1500 · 2nd 💎800 · 3rd 💎500${L.prev ? ` · Last season you finished #${L.prev.rank}` : ''}</p><table class="lg">` + T.map(([n, p], i) => { const me = n === 'Steve', r = RIV[n]; return `<tr class="${me ? 'me' : ''}"><td>${i + 1}</td><td>${me ? '🛋' : r.i} ${esc(n)}</td><td class="w"><div class="bar"><i style="width:${100 * p / mx}%;background:${me ? '#e23b6a' : r.c};box-shadow:none"></i><b style="color:#fff">${p} PTS</b></div></td><td>${L.last[n] != null && L.n ? '+' + L.last[n] : ''}</td></tr>`; }).join('') + `</table>${L.line && RIV[L.line[0]] ? `<div class="qt">${RIV[L.line[0]].i} ${esc(L.line[0])}: "${esc(L.line[1])}"</div>` : '<div class="qt">Play a match and everybody will have an opinion about it.</div>'}`; }
function paint() { safe(() => { const el = $id('pass'); if (!el) return; const old = el.querySelector('.bd'), keep = old && el.dataset.tab === tab ? old.scrollTop : 0; el.dataset.tab = tab;
  el.innerHTML = `<div class="pw" role="dialog" aria-label="Couch Pass"><div class="ph">${headHTML()}</div><div class="tabs">${[['pass', '🎟 PASS'], ['trophies', '🏅 TROPHIES'], ['league', '🏆 LEAGUE']].map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" onclick="openPass('${k}')">${n}</button>`).join('')}</div><div class="bd">${tab === 'trophies' ? trophyHTML() : tab === 'league' ? leagueHTML() : passHTML()}</div></div>`;
  icons(el); el.querySelector('.bd').scrollTop = keep; }); }
window.openPass = t => { safe(() => { css(); let el = $id('pass'); if (!el) { el = document.createElement('div'); el.id = 'pass'; el.tabIndex = -1; el.addEventListener('click', e => { if (e.target === el) window.closePass(); }); document.body.appendChild(el); }
  const was = isOpen(), old = tab; tab = ['pass', 'trophies', 'league'].includes(t) ? t : 'pass'; el.classList.add('on'); D.fresh = 0; save(); paint(); paintBtn(); if (!was) { el.focus({ preventScroll: true }); if (document.body.classList.contains('phoneUp')) safe(() => phoneUp(false)); }
  if (tab === 'pass' && (!was || old !== tab)) { const c = el.querySelector('.tc.next'); if (c && el.querySelector('.bd')) el.querySelector('.bd').scrollTop = Math.max(0, c.offsetTop - el.querySelector('.bd').offsetTop - 170); } }); };
window.closePass = () => { const el = $id('pass'); if (el) el.classList.remove('on'); };
window.passEquip = id => safe(() => { const it = IT(id); if (!LOCK.own.includes(id)) return; LOCK[it.k] = id; saveLock(); beep(990, .06); paint(); });
// Escape closes the panel (and nothing else); other keys do not steer Steve while it is open
window.addEventListener('keydown', e => { if (!isOpen()) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); window.closePass(); } else if (!/^(Tab|Enter|F\d+)$/.test(e.key)) e.stopPropagation(); }, true);

// ---------------------------------------------------------------- top bar button
let btn = null;
function button() { css(); if (!btn) { btn = document.createElement('button'); btn.id = 'passTop'; btn.title = 'Couch Pass, trophies and league'; btn.onclick = () => { btn.blur(); isOpen() ? window.closePass() : window.openPass(D.lv ? tab : 'pass'); }; } paintBtn(); return btn; }
function paintBtn() { if (!btn) return; const h = `🎟 PASS ${D.lv}${D.fresh ? ` <em>${D.fresh}</em>` : ''}<u><i style="width:${pct()}%"></i></u>`; if (btn._h !== h) { btn._h = h; btn.innerHTML = h; } }
function place() { safe(() => { const b = button(); if (document.contains(b)) return; const p = $id('phoneTop'), tb = $id('topbar'); if (p && p.parentNode) p.parentNode.insertBefore(b, p); else if (tb) tb.appendChild(b); }); }

window.PASS = { xp: (n, why) => safe(() => xp(n, why), D.lv), level: () => D.lv, button, data: D, open: t => window.openPass(t), close: () => window.closePass(), trophies: TROPHIES, tiers: TIERS, stat: inc };

// ---------------------------------------------------------------- start
safe(() => { css(); if (dev()) snap = JSON.stringify(D); league(); for (let l = 1; l <= Math.min(D.lv, MAXT); l++) if (TIERS[l].id && !LOCK.own.includes(TIERS[l].id)) LOCK.own.push(TIERS[l].id); });
safe(() => { const nb = $id('notes'); if (nb) nb.addEventListener('click', e => { const row = e.target.closest && e.target.closest('.nt'); if (!row) return; const ic = (row.querySelector('.ic') || {}).textContent || '', to = ic.startsWith('🎟') ? 'pass' : ic.startsWith('🏅') ? 'trophies' : ic.startsWith('🏆') ? 'league' : null; if (to) { e.stopPropagation(); window.openPass(to); } }, true); });
setTimeout(place, 1000);
const owed = setInterval(() => safe(() => { if (!R_()) return; clearInterval(owed); if (league().n >= SEASON) endSeason(rankOf(table(), 'Steve')); }), 3000);
setInterval(() => safe(poll), 250);
setInterval(() => safe(trophies), 1100);
setInterval(() => safe(flush), 2000);
addEventListener('pagehide', () => safe(flush));
})();
