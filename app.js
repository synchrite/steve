// App shell: offline support, install button, pause when hidden, Android back
// button, wake lock, and moving saves between devices. Classic script, loaded
// after the main script in index.html, so it can read run, mode, M and friends.
// Other scripts can add closable panels: APP_PANELS.push({open:()=>bool, close:()=>{}}).
// Set window.NOPAUSE = true to stop the pause-when-hidden behaviour (for tests).
(() => {
  'use strict';
  const D = document, el = id => D.getElementById(id), body = D.body;
  const tryDo = (f, d) => { try { return f(); } catch (e) { return d; } };
  const getMode = () => tryDo(() => mode, null), setMode = m => tryDo(() => { mode = m; });
  const matchOn = () => tryDo(() => !!run && inMatch(), false);
  const say = (t, c) => tryDo(() => toast(t, c));
  const PANELS = window.APP_PANELS = window.APP_PANELS || [];
  const host = location.hostname, local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

  // ---------- offline ----------
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || (location.protocol === 'http:' && local))) {
    const reg = () => navigator.serviceWorker.register('sw.js', { scope: './' }).then(() => navigator.serviceWorker.ready).then(r => {
      // hand over what this first visit already loaded, so the next one works offline
      const send = () => r.active && r.active.postMessage({ type: 'warm', urls: [...new Set([location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(q => q.name)])] });
      setTimeout(send, 4000);
    }).catch(e => console.warn('Offline support is not available:', e.message));
    if (D.readyState === 'complete') reg(); else addEventListener('load', reg);
  }

  // ---------- menu buttons ----------
  const css = D.createElement('style');
  css.textContent = `#appSaves{display:none;width:min(360px,90vw);background:#1a1d28;border:4px solid #000;padding:10px;box-sizing:border-box;font-size:11px;line-height:1.6;color:#fff}
#appSaves textarea{display:block;width:100%;height:84px;box-sizing:border-box;margin:6px 0;background:#0a0b10;color:#7fe0a0;border:3px solid #000;font:11px monospace;resize:none;user-select:text;-webkit-user-select:text}
#menu #appSaves button{width:100%;font-size:12px;padding:10px;margin:3px 0;box-shadow:none}#menu #appSaves .bad{background:#a02a2a}
#appSaves p{margin:6px 0;color:#cfd3dd}#appPriv{color:#9aa0b0;font-size:10px}#appInstall{background:#2a6ab0!important}
#appPause{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(8,9,14,.72);cursor:pointer}
#appPause div{background:#fff8e6;color:#1a1a22;border:4px solid #000;box-shadow:8px 8px 0 #000;padding:22px 30px;text-align:center;font-size:12px;line-height:1.9}
#appPause b{display:block;font-size:22px;color:#b0306a}`;
  D.head.appendChild(css);
  const menu = el('menu'), mk = (tag, o, ...kids) => { const e = Object.assign(D.createElement(tag), o); kids.forEach(k => e.append(k)); return e; };
  const bInstall = mk('button', { id: 'appInstall', textContent: '📲 INSTALL', hidden: true });
  bInstall.style.display = 'none';
  const box = mk('textarea', { spellcheck: false, placeholder: 'Your save code shows up here. To load one, paste it here.' });
  const saves = mk('div', { id: 'appSaves' },
    mk('p', { textContent: 'Move your progress to another device, or keep a backup.' }), box,
    mk('button', { textContent: '⬆ MAKE A SAVE CODE', onclick: () => exportSaves() }),
    mk('button', { textContent: '⬇ LOAD THE CODE ABOVE', onclick: () => importSaves() }),
    mk('button', { className: 'bad', textContent: '🗑 ERASE EVERYTHING', onclick: () => resetAll() }));
  const bSaves = mk('button', { textContent: '💾 SAVES', onclick: () => { saves.style.display = saves.style.display === 'block' ? 'none' : 'block'; } });
  if (menu) {
    const after = el('menuSnd');
    if (after) after.after(bInstall, bSaves, saves); else menu.append(bInstall, bSaves, saves);
    menu.append(mk('a', { id: 'appPriv', href: 'privacy.html', target: '_blank', rel: 'noopener', textContent: 'PRIVACY' }));
  }

  // ---------- install ----------
  let prompt = null;
  const showInstall = v => { bInstall.hidden = !v; bInstall.style.display = v ? '' : 'none'; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; showInstall(true); });
  addEventListener('appinstalled', () => { prompt = null; showInstall(false); say('📲 Installed. Steve lives on your home screen now.', '#7fe0a0'); });
  bInstall.onclick = async () => { const p = prompt; if (!p) return; prompt = null; showInstall(false); await tryDo(() => p.prompt()); };

  // ---------- saves ----------
  // Every save is a localStorage entry whose name starts with "steve".
  const names = () => tryDo(() => Object.keys(localStorage).filter(k => k.startsWith('steve')), []);
  const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const enc = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(o).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  // the game shows some saved text as HTML, so a code from someone else must not carry markup
  const clean = v => { if (/[<>]/.test(v)) return false; let ok = true; tryDo(() => JSON.parse(v, (k, x) => { if (/[<>]/.test(k) || (typeof x === 'string' && /[<>]/.test(x))) ok = false; return x; })); return ok; };
  const freeze = () => { tryDo(() => { Storage.prototype.setItem = () => {}; }); }; // the running game must not save over it before the reload
  function exportSaves() {
    tryDo(() => saveStory());
    const o = {}; for (const k of names()) o[k] = localStorage.getItem(k);
    const s = JSON.stringify(o); box.value = `STEVE1.${sum(s)}.${enc(s)}`; box.focus(); box.select();
    const ok = () => say('💾 Save code copied', '#7fe0a0');
    if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(ok, () => {}); else if (tryDo(() => D.execCommand('copy'))) ok();
  }
  function importSaves() {
    const m = /^STEVE1\.([0-9a-z]+)\.([\w-]+)$/.exec(box.value.replace(/\s+/g, ''));
    if (!m || m[2].length > 400000) return alert('That does not look like a save code. Paste the whole thing, from STEVE1 to the end.');
    let o; try { const s = dec(m[2]); if (sum(s) !== m[1]) throw 0; o = JSON.parse(s); } catch (e) { return alert('The code is damaged or incomplete. Copy it again.'); }
    const list = o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : [];
    if (!list.length || list.length > 60 || list.some(([k, v]) => !/^steve\w{0,40}$/.test(k) || typeof v !== 'string' || !clean(v))) return alert('This code has something in it the game will not load.');
    if (!confirm('Load this save? It replaces the progress on this device.')) return;
    const old = Object.fromEntries(names().map(k => [k, localStorage.getItem(k)]));
    try { names().forEach(k => localStorage.removeItem(k)); list.forEach(([k, v]) => localStorage.setItem(k, v)); }
    catch (e) { names().forEach(k => localStorage.removeItem(k)); Object.entries(old).forEach(([k, v]) => tryDo(() => localStorage.setItem(k, v))); return alert('There was no room to store that save. Nothing was changed.'); }
    freeze(); location.reload();
  }
  function resetAll() {
    if (!confirm('Erase all progress, unlocks, items and settings on this device? This cannot be undone.')) return;
    freeze(); names().forEach(k => tryDo(() => localStorage.removeItem(k))); location.reload();
  }

  // ---------- pause while hidden ----------
  const card = mk('div', { id: 'appPause', onclick: () => wake() });
  card.innerHTML = '<div><b>PAUSED</b>Steve put the controller down.<br>Tap to continue</div>';
  body.append(card);
  let paused = false;
  const cardOn = () => card.style.display === 'flex';
  function wake() { card.style.display = 'none'; if (paused) { paused = false; if (getMode() === 'pause') setMode('play'); } sound(true); lock(); }
  const sound = on => tryDo(() => { if (AC) { if (on) AC.resume(); else AC.suspend(); } });
  function hidden() {
    if (window.NOPAUSE || paused || getMode() !== 'play') { if (!window.NOPAUSE) sound(false); return; }
    paused = true; setMode('pause'); sound(false); tryDo(() => saveStory());
    tryDo(() => { for (const k in keys) keys[k] = false; }); // let go of any held movement key
  }
  function shown() { if (paused && matchOn()) card.style.display = 'flex'; else if (paused) wake(); else { sound(true); lock(); } }
  D.addEventListener('visibilitychange', () => D.hidden ? hidden() : shown());
  addEventListener('pagehide', () => tryDo(() => saveStory()));
  addEventListener('keydown', e => { if (cardOn() && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); e.stopImmediatePropagation(); wake(); } }, true);

  // ---------- keep the screen on during a match ----------
  let sentinel = null, asking = false;
  async function lock() {
    if (!('wakeLock' in navigator) || asking) return;
    const want = !D.hidden && getMode() === 'play' && matchOn();
    if (want && !sentinel) { asking = true; try { sentinel = await navigator.wakeLock.request('screen'); sentinel.addEventListener('release', () => { sentinel = null; }); } catch (e) { sentinel = null; } asking = false; }
    else if (!want && sentinel) { const s = sentinel; sentinel = null; s.release().catch(() => {}); }
  }
  setInterval(lock, 3000);

  // ---------- landscape ----------
  const isApp = () => matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches;
  const turn = () => { if (D.fullscreenElement || isApp()) tryDo(() => { const p = screen.orientation.lock('landscape'); p && p.catch(() => {}); }); };
  D.addEventListener('fullscreenchange', turn); turn();

  // ---------- Android back button ----------
  // Back closes the top layer first, then opens the menu. Back again from the menu leaves.
  const flexed = id => { const e = el(id); return !!e && getComputedStyle(e).display !== 'none' && !e.hidden; };
  const layers = [
    { open: cardOn, close: wake },
    { open: () => body.classList.contains('phoneUp'), close: () => window.phoneUp(false) },
    { open: () => PANELS.some(p => tryDo(p.open, false)), close: () => { const p = [...PANELS].reverse().find(q => tryDo(q.open, false)); p && tryDo(p.close); } },
    { open: () => flexed('tipsPage'), close: () => closeTips() },
    { open: () => flexed('themes'), close: () => window.closeThemes() },
    { open: () => flexed('ishop'), close: () => window.closeIShop() },
    { open: () => flexed('deck'), close: () => window.closeDeck() },
    { open: () => flexed('unlock'), close: () => { el('unlock').style.display = 'none'; } },
    { open: () => tryDo(() => !!(M && M.fps), false), close: () => exitFPS() },
    { open: () => tryDo(() => !!boardOpen, false), close: () => { boardOpen = false; } }
  ];
  const usesBack = () => isApp() || /Android/i.test(navigator.userAgent);
  let armed = false;
  const arm = () => { if (armed || !usesBack()) return; armed = true; tryDo(() => history.pushState({ steve: 1 }, '')); };
  addEventListener('pointerdown', arm, true); // browsers ignore history entries added without a touch
  addEventListener('popstate', () => {
    if (!armed) return; armed = false;
    const top = layers.find(l => tryDo(l.open, false));
    if (top) { tryDo(top.close); arm(); return; }
    if (menu && menu.classList.contains('on')) { history.back(); return; }
    if (tryDo(() => !!run, false) && window.openMenu) { window.openMenu(); arm(); } else history.back();
  });
})();
