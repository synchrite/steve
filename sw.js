// Offline support for Steve's Day Off.
// The game's own files are always fetched from the network first, so a player
// who is online never gets stuck on an old version. The cache is the fallback.
// Only files whose address names an exact version (three.js) and the web font
// are served from the cache first.
const PREFIX = 'steve-', CACHE = PREFIX + 'v1';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
const ROOT = new URL('./', self.registration ? self.registration.scope : self.location.href).href;
const CORE = ['./', 'x3d.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png'];
const SLOW = 5000; // ms to wait for a slow network before using a saved copy

const pinned = u => u.href === THREE_URL || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
// keep only complete, readable, successful answers: no errors, no opaque or partial ones
const good = r => !!r && r.status === 200 && r.type !== 'opaque' && r.type !== 'error' && r.type !== 'opaqueredirect';
// the game page is saved under one name, whatever ?options it was opened with
const keyFor = u => (u.href.split(/[?#]/)[0] === ROOT || u.href.split(/[?#]/)[0] === ROOT + 'index.html') ? ROOT : u.href;

async function save(key, res) {
  if (!good(res)) return;
  try { const c = await caches.open(CACHE); await c.put(key, res); } catch (e) { /* storage full: play on without it */ }
}

async function getPinned(url) {
  const c = await caches.open(CACHE), hit = await c.match(url);
  if (hit) return hit;
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (good(res)) await save(url, res.clone());
  return res;
}

// the font stylesheet names the real font files; fetch those too, or text falls back offline
async function warmFonts() {
  const css = await getPinned(FONT_CSS), body = await css.clone().text();
  const files = [...body.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]);
  await Promise.allSettled(files.map(getPinned));
}

async function warm(urls) {
  await Promise.allSettled(urls.map(async raw => {
    const u = new URL(raw, ROOT);
    if (pinned(u)) return getPinned(u.href);
    if (!u.href.startsWith(ROOT)) return;
    const res = await fetch(u.href, { credentials: 'same-origin' });
    await save(keyFor(u), res);
  }));
}

async function networkFirst(req, event) {
  const u = new URL(req.url), key = keyFor(u);
  const code = req.mode === 'navigate' || /\.(html|js|css|json|webmanifest)$/.test(u.pathname);
  let saving = null;
  const live = (async () => {
    // code is always checked with the server; pictures may use the browser's short-lived copy
    const res = await fetch(req.mode === 'navigate' ? req.url : req, code ? { cache: 'no-cache', credentials: 'same-origin' } : undefined);
    if (good(res)) saving = save(key, res.clone());
    return res;
  })();
  event.waitUntil(live.then(() => saving, () => {})); // finish saving even if a saved copy was already shown
  const saved = async () => { const c = await caches.open(CACHE); return (await c.match(key)) || c.match(key, { ignoreSearch: true }); };
  let timer;
  const slow = new Promise(r => { timer = setTimeout(r, SLOW, 'slow'); });
  try {
    const first = await Promise.race([live, slow]);
    if (first !== 'slow') return first.status >= 500 ? (await saved()) || first : first;
    return (await saved()) || await live;
  } catch (e) {
    const hit = await saved() || (req.mode === 'navigate' ? await caches.match(ROOT) : null);
    if (hit) return hit;
    throw e;
  } finally { clearTimeout(timer); }
}

self.addEventListener('install', e => {
  self.skipWaiting();
  // one missing file must not stop the rest from being saved
  e.waitUntil(Promise.allSettled([warm(CORE), getPinned(THREE_URL), warmFonts()]));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith(PREFIX) && n !== CACHE) await caches.delete(n);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (pinned(u)) { e.respondWith(getPinned(u.href)); return; }
  if (u.href.startsWith(ROOT)) e.respondWith(networkFirst(req, e));
});

// the page sends the list of files it loaded before this worker took over
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'warm' && Array.isArray(e.data.urls)) e.waitUntil(warm(e.data.urls.slice(0, 400).map(String)));
});
