// Xbox-era 3D renderer for the TV game (Three.js, WebGL).
// Reads the same match state the 2D game uses (window.M etc.) and draws it in 3D.
// World units: map x,y (0..1000) become three.js x,z. Heights are in the same units.
// Speed rules: geometry is merged with vertex colours and shared, moving things are pooled, nothing is built per frame.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const G = window; let S = {};
const PI = Math.PI, HIP = 3.65, V3 = THREE.Vector3;
let R = null, scene, cam, sun, hemi, boomLight, built = null, terrain, waterMesh, waterTex, foam, clouds, stormMesh, stormTex, busGrp, coasterCart, focusRing, meMark, cardTex, bank = [];
let frameNo = 0, lastT = 0, lastSize = '', shake = 0, camD = 15, kx = null, kz = null, solidsN = -1;
const tmpV = new V3(), tmpV2 = new V3(), dirV = new V3(), midV = new V3(), scv = new V3(), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0)), eul = new THREE.Euler(), tmpC = new THREE.Color(), UP = new V3(0, 1, 0), FWD = new V3(0, 0, 1), timeU = { value: 0 };
const HS = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const rr = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cols = {}, CC = c => cols[c] || (cols[c] = new THREE.Color(c));
const shade = (c, k) => '#' + tmpC.set(c).multiplyScalar(k).getHexString();

function canvasTex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function noiseTex(base, var1, n = 128) { return canvasTex(n, n, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 3; i++) { g.fillStyle = var1[i % var1.length]; g.globalAlpha = Math.random() * .35; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } g.globalAlpha = 1; }); }

function heightAt(x, z) {
  const M = S.M; if (!M || M.cx0 == null) return 0; let h = 0;
  const dc = Math.hypot(x - M.cx0, z - M.cy0), edge = M.isR + 12; if (dc > edge) h -= Math.min(6, (dc - edge) * .16);
  for (const q of M.hills || []) { const d = Math.hypot(x - q.x, z - q.y); if (d < q.r) { const k = 1 - d / q.r; h += k * k * (3 - 2 * k) * q.h; } }
  if (M.mtn) { const d = Math.hypot(x - M.mtn.x, (z - M.mtn.y) * 1.3); if (d < 100) h += Math.pow(1 - d / 100, 1.6) * 70; }
  if (M.lake) { const d = Math.hypot((x - M.lake.x) / 1.4, z - M.lake.y); if (d < 34) h -= (1 - d / 34) * 4; }
  return h;
}
G.x3dHeight = heightAt;

// ---------- shared shapes, materials, merging ----------
const shared = g => { g.userData.shared = true; return g; };
const BOX = shared(new THREE.BoxGeometry(1, 1, 1)), SPH = shared(new THREE.SphereGeometry(1, 11, 8)), SPL = shared(new THREE.SphereGeometry(1, 7, 5)), HALF = shared(new THREE.SphereGeometry(1, 11, 6, 0, PI * 2, 0, PI * .52)), CYL = shared(new THREE.CylinderGeometry(1, 1, 1, 9)), CON = shared(new THREE.ConeGeometry(1, 1, 7)), ICO = shared(new THREE.IcosahedronGeometry(1, 1)), ICO0 = shared(new THREE.IcosahedronGeometry(1, 0)), TOR = shared(new THREE.TorusGeometry(1, .16, 6, 18)), TORSO = shared(new THREE.CylinderGeometry(1.3, .9, 2.7, 9)), TAPER = shared(new THREE.CylinderGeometry(.56, .72, 1, 4, 1).rotateY(PI / 4));
const caps = {}, CAP = (r, l) => caps[r + '_' + l] || (caps[r + '_' + l] = shared(new THREE.CapsuleGeometry(r, l, 3, 7)));
const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
const VC = () => mat('vc', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
const FLASH = () => mat('fl', () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xb83020 }));
const VCF = () => mat('vcf', () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
const LEAF = () => mat('leaf', () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); m.onBeforeCompile = sh => { sh.uniforms.uT = timeU; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float swk = max(0.0, position.y - 2.5) * 0.035; transformed.x += sin(uT * 1.5 + instanceMatrix[3].x * 0.13) * swk; transformed.z += cos(uT * 1.2 + instanceMatrix[3].z * 0.11) * swk;\n#endif'); }; return m; });
const GLOW = c => mat('g' + c, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));

// one geometry out of many coloured parts: [geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz]
function merge(parts) {
  const P = [], N = [], C = [];
  for (const [g0, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); m4.compose(tmpV.set(x, y, z), qt.setFromEuler(eul.set(rx, ry, rz)), scv.set(sx, sy, sz)); g.applyMatrix4(m4);
    const p = g.attributes.position.array, n = g.attributes.normal.array; tmpC.set(c); const { r, g: gg, b } = tmpC;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(r, gg, b); } g.dispose();
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return shared(o);
}
const geos = {}, geo = (k, f) => geos[k] || (geos[k] = f());
function gable(w, d, h) { const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, 0, d / 2], e = [-w / 2, 0, d / 2], f = [-w / 2, h, 0], k = [w / 2, h, 0]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([e, c, k, e, k, f, b, a, f, b, f, k, a, e, f, c, b, k].flat(), 3)); g.computeVertexNormals(); return shared(g); }

export function init() {
  const c = document.createElement('canvas');
  try { R = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  scene = new THREE.Scene();
  scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f6ed2'); gr.addColorStop(.5, '#8cc4f2'); gr.addColorStop(1, '#f2ead8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog(0xcfe2f0, 170, 560);
  cam = new THREE.PerspectiveCamera(62, 16 / 9, .5, 1400);
  hemi = new THREE.HemisphereLight(0xd6ecff, 0x6a8a4a, 1.25); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff0d2, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 500 }); sun.shadow.bias = -.0007; scene.add(sun); scene.add(sun.target);
  boomLight = new THREE.PointLight(0xffa04a, 0, 90, 1.6); scene.add(boomLight);
  initFx(); G.x3dCanvas = c; return true;
}

// ---------- guns: a recognisable silhouette for each tier and special weapon (barrel along -z) ----------
function gunGeo(id, c) {
  return geo('gun' + id + c, () => { const K = '#2a2a30', L = '#8a8e96', Z = (col, r, len, z, y = .1, x = 0) => [CYL, col, x, y, z, PI / 2, 0, 0, r, len, r], B = (col, w, h, d, x, y, z, rx = 0) => [BOX, col, x, y, z, rx, 0, 0, w, h, d], grip = B(K, .26, .75, .36, 0, -.42, .15, .25);
    switch (id) {
      case 'shotgun': return merge([grip, B('#6a4a2a', .34, .5, 1.3, 0, -.1, .95, -.12), B(K, .38, .5, 1.1, 0, .06, -.1), Z(L, .13, 2.8, -1.8, .2), Z(L, .13, 2.5, -1.7, -.06), Z(c, .24, .8, -1.5, -.06)]);
      case 'rocket': return merge([grip, Z('#4a5a3a', .48, 3.9, -.6, .45), Z(c, .56, .4, -2.4, .45), Z(c, .56, .4, 1.2, .45), [CON, c, 0, .45, -2.9, -PI / 2, 0, 0, .42, .9, .42], B(K, .2, .5, .6, .5, .75, -.4)]);
      case 'laser': return merge([grip, B('#dfe6ee', .42, .55, 1.7, 0, .05, -.4), Z('#dfe6ee', .16, 1.6, -1.9, .12), Z(c, .3, .16, -1.3, .12), Z(c, .3, .16, -1.75, .12), Z(c, .3, .16, -2.2, .12), [SPL, c, 0, .12, -2.75, 0, 0, 0, .24, .24, .24]]);
      case 'bubble': return merge([grip, [TOR, c, 0, .2, -.9, 0, PI / 2, 0, 1.35, 1.35, .9], Z('#ffffff', .1, 2.4, -.9, .2), [SPH, '#c8f0ff', 0, .2, -2.2, 0, 0, 0, .42, .42, .42]]);
      case 'mini': return merge([grip, B(K, .6, .7, 1.2, 0, 0, .1), Z(c, .5, .24, -.6), Z(c, .46, .2, -2.2), ...[0, 1, 2, 3, 4, 5].map(i => Z(L, .11, 2.2, -1.6, .1 + Math.sin(i * PI / 3) * .28, Math.cos(i * PI / 3) * .28)), B('#6a7a3a', .5, .6, .6, -.5, -.2, .2)]);
      case 'sniper': return merge([grip, B('#4a4a3a', .34, .5, 1.4, 0, -.06, 1, -.08), B(K, .36, .46, 1.4, 0, .06, -.2), Z(L, .1, 3.6, -2.6, .16), Z(c, .16, .5, -4.3, .16), Z(K, .2, 1.3, -.3, .56), [SPL, '#7ad0ff', 0, .56, -.98, 0, 0, 0, .17, .17, .06]]);
      case 'snow': return merge([grip, Z('#ffffff', .5, 2.3, -.7, .2), Z(c, .56, .3, -1.7, .2), Z('#5ab0ff', .56, .24, -.2, .2), [SPH, '#ffffff', 0, .2, -1.95, 0, 0, 0, .4, .4, .4]]);
      case 'g0': return merge([grip, B(c, .28, .36, 1.35, 0, .06, -.3), Z(K, .09, .3, -1.05, .1)]);
      case 'g1': return merge([grip, B(K, .32, .46, 1.7, 0, .04, -.3), B(c, .35, .2, 1.3, 0, .18, -.35), Z(L, .09, 1.2, -1.7, .08), B(K, .24, .7, .34, 0, -.45, -.55, -.2), B(K, .26, .4, .9, 0, -.04, .95)]);
      case 'g2': return merge([grip, B(K, .34, .48, 2, 0, .04, -.4), B(c, .37, .24, 1.6, 0, .16, -.45), Z(L, .1, 1.5, -2, .08), B(K, .24, .7, .36, 0, -.45, -.6, -.2), B(K, .28, .44, 1, 0, -.04, 1), Z(K, .14, .8, -.3, .5)]);
      case 'g3': return merge([grip, B(c, .4, .55, 1.3, 0, .06, -.3), Z(K, .15, .8, -1.2, .1), B(K, .22, 1.1, .3, 0, -.6, -.5), B(K, .12, .12, .9, 0, .2, .7)]);
      default: return merge([grip, B(c, .4, .56, 2.1, 0, .06, -.4), B('#fff0a0', .43, .12, 1.8, 0, .28, -.4), Z('#fff0a0', .12, 1.7, -2.2, .1), B(K, .26, .85, .38, 0, -.5, -.6, -.2), B(c, .3, .5, 1.1, 0, -.04, 1.1), Z(K, .16, 1, -.3, .62)]);
    } });
}

// ---------- people ----------
const looks = new Map();
function look(o) {
  const key = [o.skin, o.body, o.legs, o.acc, o.hair, o.style, o.pack || '', o.suit ? 1 : 0].join('|'); let L = looks.get(key); if (L) return L;
  const { skin, body, legs, acc, hair, style } = o, dk = shade(body, .7), boot = o.suit ? '#c8ccd4' : '#33333c', glove = o.suit ? (o.pack || acc) : skin, fore = o.suit || style === 2 ? body : skin;
  const T = [[TORSO, body, 0, 1.38, 0, 0, 0, 0, 1, 1, .64], [SPH, body, -1.2, 2.36, 0, 0, 0, 0, .5, .48, .52], [SPH, body, 1.2, 2.36, 0, 0, 0, 0, .5, .48, .52], [CYL, '#2a2018', 0, .12, 0, 0, 0, 0, .97, .36, .66], [BOX, '#ffd25a', 0, .12, -.66, 0, 0, 0, .46, .3, .1], [BOX, acc, 0, 1.85, -.76, .09, 0, 0, 1.2, .5, .14], [BOX, dk, 0, .85, -.67, .12, 0, 0, .1, 1.2, .1], [CYL, skin, 0, 2.85, 0, 0, 0, 0, .4, .5, .4]];
  if (o.pack) T.push([BOX, o.pack, 0, 1.6, .98, 0, 0, 0, 1.75, 1.95, .75], [CYL, '#c8ccd2', -.5, .55, 1.1, 0, 0, 0, .27, .8, .27], [CYL, '#c8ccd2', .5, .55, 1.1, 0, 0, 0, .27, .8, .27], [BOX, shade(o.pack, .7), 0, 2.15, 1.38, 0, 0, 0, 1.2, .3, .1]);
  const eye = x => [[SPL, '#ffffff', x, 1.04, -.79, 0, 0, 0, .21, .22, .13], [SPL, '#16161e', x * .94, 1.03, -.9, 0, 0, 0, .1, .13, .06], [BOX, hair, x, 1.36, -.83, 0, 0, x > 0 ? -.14 : .14, .42, .1, .12]];
  const H = [[SPH, skin, 0, .95, 0, 0, 0, 0, .92, 1.02, .94], [SPL, skin, -.92, .9, 0, 0, 0, 0, .15, .23, .19], [SPL, skin, .92, .9, 0, 0, 0, 0, .15, .23, .19], ...eye(-.34), ...eye(.34), [SPL, shade(skin, .86), 0, .84, -.94, 0, 0, 0, .13, .17, .15], [BOX, '#7a2a2a', 0, .5, -.8, -.25, 0, 0, .44, .09, .1]];
  if (style === 1) H.push([HALF, acc, 0, 1.12, .02, 0, 0, 0, 1.01, .92, 1.03], [BOX, shade(acc, .75), 0, 1.2, -1.2, .12, 0, 0, 1.15, .1, .8]);
  else if (style === 2) H.push([HALF, acc, 0, 1.1, .02, 0, 0, 0, 1.03, 1.1, 1.03], [CYL, shade(acc, .75), 0, 1.16, .02, 0, 0, 0, 1.04, .3, 1.04], [SPL, '#ffffff', 0, 2.26, 0, 0, 0, 0, .26, .26, .26]);
  else if (style === 3) { H.push([HALF, shade(hair, .8), 0, 1.04, .08, -.25, 0, 0, .96, .98, .98]); for (let i = 0; i < 5; i++) H.push([CON, hair, 0, 2.15 - Math.abs(i - 1.5) * .14, -.55 + i * .36, .35 - i * .28, 0, 0, .2, .85, .28]); }
  else { H.push([HALF, hair, 0, 1.04, .08, -.25, 0, 0, .99, 1.04, 1.02], [BOX, hair, 0, 1.62, -.72, .5, 0, .08, 1.1, .3, .34]); if (style === 4) H.push([SPH, hair, 0, .62, .5, 0, 0, 0, .9, 1.15, .6]); }
  if (o.suit) H.push([TOR, acc, 0, .06, 0, PI / 2, 0, 0, 1.02, 1.02, 1.1]);
  L = { torso: merge(T), head: merge(H), ua: merge([[CAP(.36, .8), body, 0, -.6, 0]]), fa: merge([[CAP(.29, .75), fore, 0, -.52, 0], [CYL, o.suit ? acc : shade(fore, .86), 0, -.92, 0, 0, 0, 0, .33, .16, .33], [SPH, glove, 0, -1.2, 0, 0, 0, 0, .34, .37, .34]]), th: merge([[CAP(.46, .95), legs, 0, -.85, 0]]), sh: merge([[CAP(.37, .85), legs, 0, -.7, 0], [CYL, boot, 0, -1.36, 0, 0, 0, 0, .45, .46, .45], [BOX, boot, 0, -1.62, -.2, 0, 0, 0, .74, .46, 1.2], [BOX, '#15151a', 0, -1.85, -.2, 0, 0, 0, .78, .1, 1.26]]) };
  looks.set(key, L); return L;
}
const joint = (par, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); par.add(q); return q; };
function skinMesh(u, g, par) { const q = new THREE.Mesh(g, VC()); q.castShadow = true; par.add(q); u.meshes.push(q); return q; }
function makeGuy(o) {
  const g = new THREE.Group(), u = g.userData, L = look(o); u.meshes = []; u.kind = 'guy';
  u.body = joint(g, 0, HIP, 0); u.chest = joint(u.body, 0, 0, 0); skinMesh(u, L.torso, u.chest); u.head = joint(u.chest, 0, 3.02, 0); skinMesh(u, L.head, u.head);
  u.aL = joint(u.chest, -1.38, 2.32, 0); skinMesh(u, L.ua, u.aL); u.eL = joint(u.aL, 0, -1.22, 0); skinMesh(u, L.fa, u.eL);
  u.aR = joint(u.chest, 1.38, 2.32, 0); skinMesh(u, L.ua, u.aR); u.eR = joint(u.aR, 0, -1.22, 0); skinMesh(u, L.fa, u.eR);
  u.lL = joint(u.body, -.52, .05, 0); skinMesh(u, L.th, u.lL); u.kL = joint(u.lL, 0, -1.75, 0); skinMesh(u, L.sh, u.kL);
  u.lR = joint(u.body, .52, .05, 0); skinMesh(u, L.th, u.lR); u.kR = joint(u.lR, 0, -1.75, 0); skinMesh(u, L.sh, u.kR);
  if (o.suit) { const dome = new THREE.Mesh(SPH, mat('dome', () => new THREE.MeshPhongMaterial({ color: 0xdff0ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: .24, depthWrite: false }))); dome.scale.setScalar(1.52); dome.position.y = 1; u.head.add(dome); }
  u.gun = new THREE.Mesh(gunGeo('g0', '#9a9a9a'), VC()); u.gun.rotation.x = -PI / 2; u.gun.position.set(0, -1.25, -.12); u.gun.castShadow = true; u.eR.add(u.gun); return g;
}
function makeDog(o) {
  const g = new THREE.Group(), u = g.userData, tan = o.body || '#c98f4e', dk = '#8a5a2e', lt = '#e8c08a'; u.meshes = []; u.kind = 'dog';
  u.body = joint(g, 0, 2.55, 0); skinMesh(u, geo('dogB' + tan, () => merge([[CAP(.86, 2), tan, 0, 0, .1, PI / 2], [SPH, tan, 0, .12, -1.05, 0, 0, 0, .98, 1, .9], [SPH, lt, 0, -.32, -1, 0, 0, 0, .75, .75, .85], [CAP(.52, .7), tan, 0, .75, -1.65, -.75], [TOR, '#c8a0e8', 0, .72, -1.62, PI / 2 - .75, 0, 0, .62, .62, .9], [SPL, '#ffd25a', 0, .2, -2.02, 0, 0, 0, .17, .17, .1]])), u.body);
  u.head = joint(u.body, 0, 1.45, -2.1); skinMesh(u, geo('dogH' + tan, () => merge([[SPH, tan, 0, 0, 0, 0, 0, 0, .78, .74, .8], [CAP(.34, .55), lt, 0, -.2, -.8, PI / 2], [SPL, '#15151a', 0, -.08, -1.4, 0, 0, 0, .19, .16, .15], [SPL, '#15151a', -.33, .18, -.68, 0, 0, 0, .12, .14, .1], [SPL, '#15151a', .33, .18, -.68, 0, 0, 0, .12, .14, .1], [CON, dk, -.5, .8, .12, 0, 0, .18, .28, .85, .2], [CON, dk, .5, .8, .12, 0, 0, -.18, .28, .85, .2], [BOX, '#ff8a9a', 0, -.55, -.98, .2, 0, 0, .26, .08, .55]])), u.head);
  u.tail = joint(u.body, 0, .4, 1.75); skinMesh(u, geo('dogT' + tan, () => merge([[CAP(.17, 1.3), tan, 0, .65, .35, .5], [SPL, dk, 0, 1.4, .75, 0, 0, 0, .2, .26, .2]])), u.tail);
  const lg = geo('dogL' + tan, () => merge([[CAP(.25, 1.5), tan, 0, -1.15, 0], [SPL, lt, 0, -2.32, -.12, 0, 0, 0, .32, .22, .42]])); u.legs = [[-.52, -1.1], [.52, -1.1], [-.52, 1.2], [.52, 1.2]].map(([x, z]) => { const j = joint(u.body, x, -.1, z); skinMesh(u, lg, j); return j; }); return g;
}
// rigs are pooled by look, so new opponents cost nothing once their look has been seen
const live = new Map(), pools = new Map();
function rigFor(obj, key, o) { let g = live.get(obj); if (g && g.userData.key !== key) { drop3(obj, g); g = null; } if (!g) { const p = pools.get(key); g = p && p.pop(); if (!g) { g = o.dog ? makeDog(o) : makeGuy(o); g.userData.key = key; g.userData.seed = Math.random() * 9; scene.add(g); } const u = g.userData; u.lx = null; u.rec = u.aimT = 0; u.fl = false; u.meshes.forEach(m => m.material = VC()); g.visible = true; g.scale.setScalar(1); live.set(obj, g); } g.userData.seen = frameNo; return g; }
function drop3(obj, g) { g.visible = false; if (g.userData.bar) g.userData.bar.visible = false; live.delete(obj); const k = g.userData.key; (pools.get(k) || pools.set(k, []).get(k)).push(g); }
const WINGG = () => geo('wing', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .5, -1, -5.4, 1.1, 1.2, 0, .1, 1.7, 0, .5, -1, 0, .1, 1.7, 5.4, 1.1, 1.2, 0, .5, -1, -2.2, .9, -1.2, -5.4, 1.1, 1.2, 0, .5, -1, 5.4, 1.1, 1.2, 2.2, .9, -1.2], 3)); g.computeVertexNormals(); return shared(g); });
function wingMat(c) { if (c === 'rainbow') { const m = mat('wrb', () => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })); m.color.setHSL(timeU.value * .4 % 1, .85, .6); return m; } return mat('w' + c, () => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); }

function pose(g, x, z, face, st, t, dt) {
  const u = g.userData; if (u.lx == null) { u.lx = x; u.lz = z; u.f = face || 0; u.v = 0; u.ph = u.seed; }
  const d = Math.hypot(x - u.lx, z - u.lz), v = d > 14 ? 0 : d / Math.max(dt, .008); u.lx = x; u.lz = z; u.v += (Math.min(60, v) - u.v) * Math.min(1, dt * 9);
  if (u.aimT > 0) { u.aimT -= dt; if (!st.lockFace) face = u.aimF; if (!st.dance && !st.spin && !st.air) st.aim = true; } u.rec *= Math.exp(-dt * 13);
  if (face != null) { let a = face - u.f; a = Math.atan2(Math.sin(a), Math.cos(a)); u.f += a * Math.min(1, dt * (st.lockFace ? 40 : 11)); }
  g.position.set(x, heightAt(x, z) + (st.y || 0), z); g.rotation.y = -u.f - PI / 2 + (st.spin || 0);
  u.ph += Math.min(.6, d * .5); const amp = Math.min(1, u.v / 15), sn = Math.sin(u.ph), cs = Math.cos(u.ph), k = Math.min(1, dt * 18), br = Math.sin(t * 2.2 + u.seed);
  const fl = !!st.flash; if (fl !== u.fl) { u.fl = fl; const m = fl ? FLASH() : VC(); for (const q of u.meshes) q.material = m; }
  const to = (o, ax, ay, az) => { const r = o.rotation; r.x += (ax - r.x) * k; r.y += (ay - r.y) * k; r.z += (az - r.z) * k; };
  if (u.kind === 'dog') { const run = amp > .08; u.body.position.y += ((st.down ? .8 : 2.55 + (run ? Math.abs(cs) * .3 : br * .04)) - u.body.position.y) * k; to(u.body, run ? sn * .1 : 0, 0, st.down ? 1.45 : 0); u.legs.forEach((l, i) => to(l, run ? ((i === 0 || i === 3) ? sn : -sn) * .85 * amp : 0, 0, 0)); u.tail.rotation.y = Math.sin(t * (st.down ? 3 : 15)) * .65; to(u.head, run ? -.1 : br * .08, run ? 0 : Math.sin(t * .8 + u.seed) * .4, run ? 0 : Math.sin(t * .5) * .15); return; }
  let by = HIP, bx = 0, bz = 0, ch = -.05, tw = 0, hx = 0, hy = 0, LL = 0, KL = -.08, LR = 0, KR = -.08, AL = .72, aLz = .42, EL = 1, AR = .28, aRz = -.06, ER = 1.2;
  if (amp > .06) { LL = sn * .95 * amp; LR = -LL; KL = -.12 - Math.max(0, cs) * 1.3 * amp; KR = -.12 - Math.max(0, -cs) * 1.3 * amp; by += Math.abs(cs) * .24 * amp - .12 * amp; ch = -.22 * amp; tw = sn * .14 * amp; AR += sn * .14 * amp; AL -= sn * .14 * amp; hx = .12 * amp; }
  else { hy = Math.sin(t * .6 + u.seed) * .4; AR += br * .03; AL += br * .03; by += br * .035; }
  if (st.aim) { AR = 1.5 + u.rec * .35; aRz = -.05; ER = .04; AL = 1.36; aLz = .5; EL = .3; ch = -.06 + u.rec * .12; tw = 0; hx = 0; hy = 0; }
  if (st.air) { AR = 2.95; aRz = 0; ER = .05; AL = .3; aLz = -.9; EL = .8; hx = .55; hy = 0; }
  if (st.jump) { LL = .95; KL = -1.45; LR = .15; KR = -1; if (!st.aim && !st.air) { AL = .4; aLz = -1.3; } }
  if (st.duck) { by = HIP - 1.6; LL = 1.4; KL = -2.25; LR = .85; KR = -2.2; ch = -.4; hx = .3; }
  if (st.spin) { AL = 0; aLz = -1.5; EL = 0; AR = 0; aRz = 1.5; ER = 0; }
  if (st.dance) { const b = t * 9 + u.seed, q = Math.sin(b); by += Math.abs(q) * .35; bz = q * .16; AL = .2; aLz = -1.9 - q * .8; AR = .2; aRz = 1.9 - q * .8; EL = ER = .6; LL = Math.max(0, q) * .6; KL = -LL * 1.7; LR = Math.max(0, -q) * .6; KR = -LR * 1.7; hy = Math.sin(b * .5) * .5; ch = 0; }
  if (st.sit) { by = 1.7; LL = LR = 1.5; KL = KR = -1.5; AL = AR = 2.85; aLz = -.35; aRz = .35; EL = ER = .1; hx = .2; }
  if (st.fly) { bx = -1; by = HIP + .5; LL = -.12; LR = -.2; KL = KR = -.3; if (!st.aim) { AL = .25; aLz = -1.35; EL = .1; AR = .25; aRz = 1.35; ER = .1; } else AR = 2.4; hx = .8; ch = 0; }
  if (st.down) { by = .95; bx = -1.5; LL = -.1 + br * .05; LR = .15; KL = -.15; KR = -.3; AL = 2.6 + Math.sin(t * 3) * .3; aLz = -.2; EL = .3; AR = 2.6 - Math.sin(t * 3) * .3; aRz = .2; ER = .3; hx = .75; ch = 0; }
  u.body.position.y += (by - u.body.position.y) * k; to(u.body, bx, 0, bz); to(u.chest, ch, tw, 0); to(u.head, hx, hy, 0); to(u.aL, AL, 0, aLz); to(u.eL, EL, 0, 0); to(u.aR, AR, 0, aRz); to(u.eR, ER, 0, 0); to(u.lL, LL, 0, 0); to(u.kL, KL, 0, 0); to(u.lR, LR, 0, 0); to(u.kR, KR, 0, 0);
  const hs = st.bigH ? 2.1 : 1; if (u.head.scale.x !== hs) u.head.scale.setScalar(hs);
  if (st.crown) { if (!u.crown) { u.crown = new THREE.Mesh(geo('crown', () => merge([[CYL, '#ffd25a', 0, 0, 0, 0, 0, 0, .95, .5, .95], ...[0, 1, 2, 3, 4, 5].map(i => [CON, '#ffd25a', Math.cos(i * 1.047) * .8, .6, Math.sin(i * 1.047) * .8, 0, 0, 0, .3, .8, .3]), [SPL, '#e23b3b', 0, .05, -.95, 0, 0, 0, .2, .2, .1]])), VC()); u.crown.position.y = 2.55; u.head.add(u.crown); } u.crown.visible = true; } else if (u.crown) u.crown.visible = false;
  if (st.gun) { const gk = st.gun + st.gunC; if (u.gk !== gk) { u.gk = gk; u.gun.geometry = gunGeo(st.gun, st.gunC); } } u.gun.visible = !st.down && !st.sit && !st.dance;
  if (st.wing) { if (!u.wing) { u.wing = new THREE.Mesh(WINGG(), wingMat(st.wing)); u.wing.position.set(0, 1.9, 1.1); u.wing.rotation.x = .5; u.wing.castShadow = true; u.chest.add(u.wing); } u.wing.material = wingMat(st.wing); u.wing.visible = true; u.wing.scale.setScalar(1 + Math.sin(t * 9) * .04); } else if (u.wing) u.wing.visible = false;
  if (st.rotor) { if (!u.rotor) { u.rotor = new THREE.Mesh(geo('rotor', () => merge([[BOX, '#3a3a44', 0, 0, 0, 0, 0, 0, 9, .12, .5], [BOX, '#3a3a44', 0, 0, 0, 0, PI / 2, 0, 9, .12, .5], [CYL, '#ffd25a', 0, -.9, 0, 0, 0, 0, .14, 1.8, .14]])), VC()); u.rotor.position.y = 9.6; g.add(u.rotor); } u.rotor.visible = true; u.rotor.rotation.y = t * 34; } else if (u.rotor) u.rotor.visible = false;
  if (amp > .7 && !st.y && !st.fly && (sn > 0) !== u.foot && g.userData.dust) { u.foot = sn > 0; puff(1, x, heightAt(x, z) + .3, z, { s: 2, up: 1.6, l: .45, z: .5, c: DUST }); }
}
function hpBar(g, hp, sh, on, y) {
  const u = g.userData; if (!on) { if (u.bar) u.bar.visible = false; return; }
  if (!u.bar) { const b = u.bar = new THREE.Group(), pl = geo('pl', () => shared(new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0))), mk = (c, w, h, x, yy, o) => { const q = new THREE.Mesh(pl, mat('hb' + c, () => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false }))); q.scale.set(w, h, 1); q.position.set(x, yy, 0); q.renderOrder = o; b.add(q); return q; }; mk(0x0a0a10, 6.4, 1.5, -3.2, 0, 20); u.hp3 = mk(0xe23b3b, 6, .7, -3, -.3, 21); u.sh3 = mk(0x5ab0ff, 6, .36, -3, .4, 21); scene.add(b); }
  u.bar.visible = true; u.bar.position.set(g.position.x, g.position.y + y, g.position.z); u.bar.quaternion.copy(cam.quaternion); u.hp3.scale.x = Math.max(.01, 6 * clamp(hp, 0, 1)); u.sh3.scale.x = Math.max(.01, 6 * clamp(sh, 0, 1));
}

// ---------- effects: pooled, instanced ----------
const DUST = ['#d8c8a0', '#c8b890'], FIRE = ['#fff0a0', '#ffb03a', '#ff6a2a', '#ff3a1a'], SMOKE = ['#6a6a70', '#8a8a90', '#4a4a50'], SPARK = ['#fff6c0', '#ffd25a'], SHINE = ['#7fe8ff', '#ffffff', '#ffd25a'], CHIP = ['#a89a88', '#7a6a5a', '#c8b8a0'];
const PN = 340, TN = 60, FN = 48, RN = 24; let pMesh, tMesh, fMesh, rMesh; const pp = []; let seenFx = new WeakSet();
function im3(g, m, n) { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) q.setColorAt(i, tmpC.set(0xffffff)); q.count = 0; scene.add(q); return q; }
function initFx() { const add = () => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); pMesh = im3(ICO0, new THREE.MeshBasicMaterial({ toneMapped: false }), PN); tMesh = im3(BOX, add(), TN); fMesh = im3(ICO, add(), FN); rMesh = im3(shared(new THREE.TorusGeometry(1, .05, 5, 36)), add(), RN); }
function puff(n, x, y, z, o) { for (let i = 0; i < n && pp.length < PN; i++) { const l = o.l * rr(.6, 1.2); pp.push({ x: x + rr(-.4, .4), y, z: z + rr(-.4, .4), vx: rr(-1, 1) * o.s, vy: (o.up || 0) * rr(.4, 1.2) + (o.ball ? rr(-1, 1) * o.s : 0), vz: rr(-1, 1) * o.s, l, m: l, sz: o.z * rr(.6, 1.3), c: CC(o.c[(Math.random() * o.c.length) | 0]), g: o.g || 0, grow: o.grow || 0 }); } }
function stepParticles(dt) {
  for (let i = pp.length - 1; i >= 0; i--) { const p = pp[i]; p.l -= dt; if (p.l <= 0) { pp[i] = pp[pp.length - 1]; pp.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const dr = Math.exp(-dt * 1.8); p.vx *= dr; p.vz *= dr; }
  for (let i = 0; i < pp.length; i++) { const p = pp[i], k = p.l / p.m, s = p.sz * (p.grow ? (1 + (1 - k) * p.grow) * Math.min(1, k * 2.5) : k); m4.makeScale(s, s, s); m4.setPosition(p.x, p.y, p.z); pMesh.setMatrixAt(i, m4); pMesh.setColorAt(i, p.c); }
  pMesh.count = pp.length; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
}
function shooterAt(x, z, f) { let b = null, bd = 9; for (const g of live.values()) { const d = Math.hypot(g.position.x - x, g.position.z - z); if (d < bd) { bd = d; b = g; } } if (b) { const u = b.userData; u.rec = 1; u.aimT = .6; if (f != null) u.aimF = f; } return b; }
function fxFrame(M, me, dt) {
  let nt = 0, nf = 0, nr = 0; const flash = (x, y, z, s, c, k) => { if (nf >= FN) return; m4.makeScale(s, s, s); m4.setPosition(x, y, z); fMesh.setMatrixAt(nf, m4); fMesh.setColorAt(nf++, tmpC.copy(CC(c)).multiplyScalar(k)); }, ring = (x, z, r, c, k) => { if (nr >= RN || r <= 0) return; m4.compose(tmpV.set(x, heightAt(x, z) + .5, z), qFlat, scv.set(r, r, 1)); rMesh.setMatrixAt(nr, m4); rMesh.setColorAt(nr++, tmpC.copy(CC(c)).multiplyScalar(clamp(k, 0, 1))); };
  for (const f of M.fx || []) {
    if (f.x1 == null) continue; const x = f.x1, z = f.y1, neu = !seenFx.has(f); if (neu) seenFx.add(f); const y = heightAt(x, z);
    if ((f.t === 'shot' || f.t === 'laser' || f.t === 'bub' || f.t === 'rocket') && f.x2 != null) {
      const air = f.t === 'shot' && Math.abs(f.y2 - f.y1 + 40) < .5 && Math.abs(f.x2 - f.x1) < 9; tmpV.set(x, y + (air ? 9.5 : 5.5), z); if (air) tmpV2.set(f.x2, y + 46, z); else tmpV2.set(f.x2, heightAt(f.x2, f.y2) + 4.6, f.y2);
      const len = dirV.copy(tmpV2).sub(tmpV).length(); if (len < .5) continue; dirV.divideScalar(len); if (!air) tmpV.addScaledVector(dirV, Math.min(3.4, len * .4)); const c = f.c && f.c[0] === '#' && f.c.length === 7 ? f.c : '#fff36a';
      if (neu) { shooterAt(x, z, air ? null : Math.atan2(f.y2 - f.y1, f.x2 - f.x1)); if (!air) puff(3, tmpV2.x, tmpV2.y, tmpV2.z, { s: 9, up: 7, l: .3, z: .32, g: 26, c: SPARK }); }
      if (f.t === 'rocket') { const k = clamp(1 - f.life / .3, 0, 1); midV.lerpVectors(tmpV, tmpV2, k); flash(midV.x, midV.y, midV.z, 1.1, '#ffb03a', 1); puff(1, midV.x, midV.y, midV.z, { s: 1.5, up: 1, l: .5, z: .9, grow: 1, c: SMOKE }); continue; }
      if (f.t === 'bub') { midV.lerpVectors(tmpV, tmpV2, clamp(1 - f.life / .1, 0, 1)); flash(midV.x, midV.y, midV.z, 1.3, c, .8); continue; }
      const l2 = tmpV.distanceTo(tmpV2), w = f.t === 'laser' ? .42 : .2; if (nt < TN) { midV.addVectors(tmpV, tmpV2).multiplyScalar(.5); m4.compose(midV, qt.setFromUnitVectors(FWD, dirV), scv.set(w, w, l2)); tMesh.setMatrixAt(nt, m4); tMesh.setColorAt(nt++, CC(c)); }
      flash(tmpV.x, tmpV.y, tmpV.z, .95, '#ffe28a', 1);
    } else if (f.t === 'boom' || f.t === 'nade') { const k = clamp(f.life / .5, 0, 1); flash(x, y + 3, z, 2 + (1 - k) * (f.t === 'nade' ? 5 : 8), '#ff9a3a', k * .9);
      if (neu) { const dm = Math.hypot(x - me.x, z - me.y); puff(16, x, y + 3, z, { s: 20, up: 16, l: .55, z: 1.5, g: 22, ball: 1, c: FIRE }); puff(9, x, y + 3, z, { s: 6, up: 8, l: 1.2, z: 1.7, grow: 1.4, c: SMOKE }); puff(8, x, y + 4, z, { s: 13, up: 18, l: .9, z: .5, g: 20, c: SHINE }); boomLight.position.set(x, y + 9, z); boomLight.intensity = 900; shake = Math.min(1.6, shake + clamp(1.3 - dm / 60, 0, 1.2)); } }
    else if (f.t === 'ring') ring(x, z, (.6 - f.life) * 60, '#ffc878', f.life * 1.7); else if (f.t === 'ping') ring(x, z, (.6 - f.life) * 12, '#ffffff', f.life * 1.7); else if (f.t === 'tap') ring(x, z, (.35 - f.life) * 26 + 3, '#7fe8ff', f.life * 2.6);
    else if (neu && f.t === 'dash') puff(9, x, y + .6, z, { s: 9, up: 4, l: .5, z: .8, c: DUST }); else if (neu && f.t === 'chip') puff(10, x, y + 5, z, { s: 12, up: 12, l: .7, z: .7, g: 30, c: CHIP });
  }
  tMesh.count = nt; fMesh.count = nf; rMesh.count = nr; for (const q of [tMesh, fMesh, rMesh]) { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }
  boomLight.intensity *= Math.exp(-dt * 9); shake *= Math.exp(-dt * 6); stepParticles(dt);
}

// ---------- world ----------
const KIT = { THREE, merge, geo, shared, BOX, CYL, CON, SPH, SPL, HALF, ICO, ICO0, TOR, TAPER, CAP, GLOW, VC, mat, heightAt, puff, HS, shade, canvasTex, rig: (o, k, l) => rigFor(o, k, l), pose: (...a) => pose(...a), dyn: (o, f) => dynGet(o, f), beam: c => BEAM(c) };
function clearBuilt() {
  if (built) { scene.remove(built); built.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); if (terrain) { terrain.material.map.dispose(); terrain.material.dispose(); } built = null; }
  for (const [o, g] of [...live]) drop3(o, g); for (const [o, m] of dyn) { scene.remove(m); dyn.delete(o); } pp.length = 0; seenFx = new WeakSet(); kx = kz = null; shake = 0; bank = []; solidsN = -1; busGrp = coasterCart = null;
}
const dyn = new Map();
function dynGet(o, make) { let m = dyn.get(o); if (!m) { m = make(o); dyn.set(o, m); scene.add(m); } m.userData.seen = frameNo; return m; }
const at = (x, y, z, ry = 0, s = 1, sy = s) => m4.compose(tmpV.set(x, y, z), qt.setFromAxisAngle(UP, ry), scv.set(s, sy, s));
function inst(g, m, items, place, cast = true) { if (!items.length) return null; const q = new THREE.InstancedMesh(g, m, items.length); items.forEach((it, i) => { place(it, i); q.setMatrixAt(i, m4); }); q.castShadow = cast; built.add(q); return q; }
const wallTexes = {};
function wallTex(kind, v) { return wallTexes[kind + v] || (wallTexes[kind + v] = (() => { const pal = { house: ['#d8c4a0', '#a9bccb', '#e2d4b8', '#b8c8a4', '#d8a898'], ware: ['#a0a8b0', '#8a98a8', '#b0a890', '#98a49a', '#a0a0a8'], barn: ['#a83030', '#a83030', '#8a3a2a', '#a83030', '#9a2a2a'] }[kind][v]; const t = canvasTex(64, 64, (g, w, h) => { g.fillStyle = pal; g.fillRect(0, 0, w, h); if (kind === 'ware' || kind === 'barn') for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 3, 0, 2, h); } else for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, y + 2, w, 2); } for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'ware' ? 4 : 3, 3); return t; })()); }
function houseGeo(kind, w, d, H, v) {
  return geo(['hs', kind, w, d, H, v].join(), () => { const P = [], B = (c, x, y, z, a, b, e) => P.push([BOX, c, x, y, z, 0, 0, 0, a, b, e]), W = '#f4f1e8', GL = '#86c8ea';
    const win = (x, y, z, s, side) => { const f = side ? [.35, s + .8, s + .8] : [s + .8, s + .8, .35], gl = side ? [.5, s, s] : [s, s, .5]; B(W, x, y, z, ...f); B(GL, x, y, z, ...gl); B(W, x, y, z, ...(side ? [.6, s, .22] : [.22, s, .6])); B(W, x, y, z, ...(side ? [.6, .22, s] : [s, .22, .6])); };
    B('#8a8478', 0, .5, 0, w + .5, 1, d + .5);
    if (kind === 'house') { const roof = ['#9a4030', '#4a5f86', '#7a5238', '#55704a', '#6a4a6a'][v], door = ['#5a3a22', '#2f6a8a', '#a03030', '#3a6a3a', '#d8a030'][v]; P.push([gable(w + 2.4, d + 3, 6.4), roof, 0, H, 0]); B(W, 0, H + .1, d / 2 + 1.4, w + 2.6, .6, .35); B(W, 0, H + .1, -d / 2 - 1.4, w + 2.6, .6, .35);
      B(W, 0, 4.4, d / 2 + .1, 4.4, 8.6, .3); B(door, 0, 4.2, d / 2 + .25, 3.4, 7.8, .35); P.push([SPL, '#ffd25a', 1.2, 4, d / 2 + .5, 0, 0, 0, .22, .22, .22]); B('#b8b0a0', 0, .6, d / 2 + 1.5, 5.6, 1.2, 2.8); B(roof, 0, 9.2, d / 2 + 1.5, 6.4, .5, 3.2); B(W, -2.8, 5, d / 2 + 2.7, .3, 8.4, .3); B(W, 2.8, 5, d / 2 + 2.7, .3, 8.4, .3);
      for (const x of [-5.4, 5.4]) { win(x, 5.4, d / 2 + .1, 2.6); win(x, 11, d / 2 + .1, 2.4); win(x, 5.4, -d / 2 - .1, 2.6); win(x, 11, -d / 2 - .1, 2.4); } win(0, 11.6, d / 2 + .1, 2); for (const s of [-1, 1]) { win(s * (w / 2 + .1), 5.4, -2.6, 2.6, 1); win(s * (w / 2 + .1), 11, 2.4, 2.4, 1); }
      B('#9a5a44', w * .27, H + 4.6, -d * .14, 2, 6.4, 2); B('#6a4034', w * .27, H + 7.9, -d * .14, 2.5, .5, 2.5); B('#7a5a3a', -5.4, 3.5, d / 2 + .6, 3.4, .8, .9); for (const x of [-6.2, -5.4, -4.6]) P.push([SPL, ['#ff5a7a', '#ffd25a', '#ffffff'][Math.round(x * 1.25 + 7.75) % 3], x, 4.2, d / 2 + .6, 0, 0, 0, .4, .4, .4]); }
    else if (kind === 'ware') { const c = ['#e0a020', '#c8402a', '#2d6fa8', '#4a9a5a', '#c87a2a'][v]; P.push([gable(w + 1.6, d + 1.6, 3.6), '#6a7078', 0, H, 0, 0, PI / 2, 0, (d + 1.6) / (w + 1.6), 1, (w + 1.6) / (d + 1.6)]); B('#5a6068', 0, 6.4, d / 2 + .15, 12.6, 12.8, .3); for (let i = 0; i < 8; i++) B(i % 2 ? '#c8ccd2' : '#b4b8c0', 0, 1 + i * 1.5, d / 2 + .35, 11.4, 1.42, .3); B(c, 0, 16.2, d / 2 + .3, 14, 3, .5); B('#ffffff', 0, 16.2, d / 2 + .6, 9, .8, .1); B(c, -9.3, 3.8, d / 2 + .2, 3, 6.8, .4); for (const s of [-1, 1]) for (const z of [-9, 0, 9]) win(s * (w / 2 + .1), 15, z, 3, 1); for (const z of [-8, 3]) { P.push([CYL, '#8a9098', 5, H + 3.4, z, 0, 0, 0, 1.3, 3, 1.3], [CON, '#6a7078', 5, H + 5.4, z, 0, 0, 0, 1.8, 1.2, 1.8]); } }
    else { P.push([gable(w + 2.4, d + 2.6, 8.6), '#5a4640', 0, H, 0]); B(W, 0, 5.4, d / 2 + .15, 10.8, 10.8, .3); B('#8a2424', 0, 5.2, d / 2 + .3, 9.6, 9.8, .3); P.push([BOX, W, 0, 5.2, d / 2 + .5, 0, 0, .8, .7, 12.6, .2], [BOX, W, 0, 5.2, d / 2 + .5, 0, 0, -.8, .7, 12.6, .2]); B(W, 0, 12.6, d / 2 + .15, 4, 2.4, .3); B('#3a2a20', 0, 12.6, d / 2 + .3, 3.2, 1.8, .3); for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) B(W, x, H / 2, z, .8, H, .8); for (const s of [-1, 1]) win(s * (w / 2 + .1), 7, 0, 3, 1); }
    return merge(P); });
}
const carGeo = c => geo('car' + c, () => { const K = '#1a1a20', P = [[BOX, c, 0, 2.3, 0, 0, 0, 0, 12, 1.9, 5.7], [CYL, c, 5.6, 2.25, 0, PI / 2, 0, 0, .95, 5.6, .95], [CYL, c, -5.6, 2.25, 0, PI / 2, 0, 0, .95, 5.6, .95], [TAPER, c, -.8, 4.3, 0, 0, 0, 0, 7.2, 2.4, 5], [TAPER, '#243440', -.8, 4.2, 0, 0, 0, 0, 7.36, 1.7, 4.7], [TAPER, '#243440', -.8, 4.2, 0, 0, 0, 0, 6.6, 1.7, 5.18], [BOX, shade(c, .8), 0, 1.4, 0, 0, 0, 0, 11.6, .5, 5.9], [BOX, '#c8ccd2', 6.35, 1.6, 0, 0, 0, 0, .4, .6, 5.4], [BOX, '#c8ccd2', -6.35, 1.6, 0, 0, 0, 0, .4, .6, 5.4], [BOX, K, 6.42, 2.4, 0, 0, 0, 0, .3, .7, 2.4]]; for (const z of [-2, 2]) P.push([SPL, '#fff6d0', 6.3, 2.5, z, 0, 0, 0, .4, .48, .6], [BOX, '#e02020', -6.45, 2.5, z, 0, 0, 0, .3, .6, 1]); for (const x of [-3.7, 3.7]) for (const z of [-2.8, 2.8]) P.push([CYL, K, x, 1.35, z, PI / 2, 0, 0, 1.35, 1, 1.35], [CYL, '#b8bcc4', x, 1.35, z * 1.06, PI / 2, 0, 0, .7, .92, .7]); return merge(P); });

function buildWorld(M) {
  clearBuilt(); built = new THREE.Group(); scene.add(built); const c0 = M.cx0, c1 = M.cy0;
  // terrain: the generated island map as the colour texture, displaced for the mountain and coast
  const W = S.mapC.width, seg = 240, tg = new THREE.PlaneGeometry(W, W, seg, seg); tg.rotateX(-PI / 2); tg.translate(W / 2, 0, W / 2); const bio = M.bio || { snowY: c1 - 250, dx: c0 + 120, dy: c1 + 90 };
  const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i))); tg.computeVertexNormals();
  const mt = new THREE.CanvasTexture(S.mapC); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 8;
  const detail = mat('detail', () => { const q = noiseTex('#808080', ['#000', '#fff', '#606060']); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(200, 200); return q; });
  terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: mt, roughness: .95, metalness: 0, bumpMap: detail, bumpScale: .7 })); terrain.receiveShadow = true; built.add(terrain);
  let px = null; try { px = S.mapC.getContext('2d').getImageData(0, 0, W, W).data; } catch (e) { }
  const kindAt = (x, z) => { if (!px) return 'grass'; const i = ((clamp(z | 0, 0, W - 1)) * W + clamp(x | 0, 0, W - 1)) * 4, r = px[i], g = px[i + 1], b = px[i + 2]; if (g > r + 14 && g > b + 14) return 'grass'; if (r > 195 && g > 205 && b > 215) return 'snow'; if (r > 180 && g > 150 && r > b + 35) return 'sand'; if (b > r + 40) return 'water'; return 'road'; };
  // sea with moving highlights and a foam line at the beach
  waterTex = waterTex || (() => { const q = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2f74bc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = i % 3 ? 'rgba(120,190,240,.35)' : 'rgba(230,248,255,.45)'; g.lineWidth = 1 + Math.random() * 1.5; const x = Math.random() * w, y = Math.random() * h, l = 8 + Math.random() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); } }); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(44, 44); return q; })();
  waterMesh = new THREE.Mesh(geo('sea', () => shared(new THREE.PlaneGeometry(4000, 4000).rotateX(-PI / 2))), mat('sea', () => new THREE.MeshPhongMaterial({ map: waterTex, specular: 0xbfe0ff, shininess: 80, transparent: true, opacity: .9 }))); waterMesh.position.set(W / 2, -1.2, W / 2); waterMesh.receiveShadow = true; built.add(waterMesh);
  foam = new THREE.Mesh(geo('foam', () => shared(new THREE.RingGeometry(.992, 1.006, 110, 1).rotateX(-PI / 2))), mat('foam', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false }))); foam.position.set(c0, -1.02, c1); built.add(foam);
  // trees: four shapes, swaying a little
  const pine = sn => geo('pine' + sn, () => merge([[CYL, '#6a4a2a', 0, 1.8, 0, 0, 0, 0, .55, 3.6, .55], [CON, '#1f5a34', 0, 5.4, 0, 0, 0, 0, 4.2, 5.6, 4.2], [CON, '#27693c', 0, 8.6, 0, 0, .4, 0, 3.3, 4.8, 3.3], [CON, sn ? '#f2f6fa' : '#2f7a46', 0, 11.6, 0, 0, .8, 0, 2.3, 4.2, 2.3], ...(sn ? [[CON, '#f2f6fa', 0, 9.6, 0, 0, .4, 0, 2.5, 2.9, 2.5]] : [])])), oak = geo('oak', () => merge([[CYL, '#6a4a2a', 0, 2.4, 0, 0, 0, 0, .75, 5, .75], [ICO, '#2f8a3a', 0, 8, 0, 0, 0, 0, 4.1, 3.7, 4.1], [ICO, '#3a9a44', 2.4, 6.8, 1, 0, 1, 0, 2.5, 2.2, 2.5], [ICO, '#277a33', -2.3, 7, -1.1, 0, 2, 0, 2.7, 2.3, 2.7], [ICO, '#4aac50', .5, 10.4, .4, 0, 3, 0, 2.4, 2, 2.4]])), poplar = geo('poplar', () => merge([[CYL, '#d8d4c8', 0, 2.4, 0, 0, 0, 0, .42, 5, .42], [ICO, '#5aa83a', 0, 8.6, 0, 0, 0, 0, 2.3, 5.3, 2.3], [ICO, '#6cb848', .7, 6.4, .6, 0, 1, 0, 1.8, 2.8, 1.8]])), palm = geo('palm', () => merge([...[0, 1, 2, 3].map(i => [CYL, i % 2 ? '#a07a4a' : '#8a6638', i * i * .16, 1.4 + i * 2.6, 0, 0, 0, -.09 * i, .5 - i * .05, 2.8, .5 - i * .05]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [CON, i % 2 ? '#3f9a44' : '#2f8a3a', 1.6 + Math.cos(i * .9) * 2.6, 10.6, Math.sin(i * .9) * 2.6, Math.sin(i * .9) * 1.9, 0, -Math.cos(i * .9) * 1.9, .75, 5.4, .3]), [SPL, '#7a4a22', 1.5, 10.3, .5, 0, 0, 0, .5, .5, .5]])), cactus = geo('cactus', () => merge([[CAP(.7, 4.6), '#3a8a4a', 0, 3, 0], [CAP(.42, 1.5), '#3a8a4a', 1.5, 4.2, 0], [CAP(.4, .7), '#3a8a4a', .9, 3.3, 0, 0, 0, 1.4], [CAP(.42, 1.1), '#3a8a4a', -1.4, 3.4, 0], [CAP(.4, .6), '#3a8a4a', -.9, 2.7, 0, 0, 0, 1.4], [SPL, '#ff7ab0', 0, 6.2, 0, 0, 0, 0, .35, .3, .35]]));
  const T = { pineS: [], pine: [], oak: [], poplar: [] }; for (const q of M.trees || []) { const h = HS(q.x * 3.1 + q.y); (q.y < bio.snowY ? T.pineS : h < .22 ? T.pine : h < .72 ? T.oak : T.poplar).push(q); }
  const pt = (q, i) => { const h = HS(q.x + q.y * 7); at(q.x, heightAt(q.x, q.y) - .2, q.y, h * 6.28, .78 + h * .4); }; inst(pine(1), LEAF(), T.pineS, pt); inst(pine(0), LEAF(), T.pine, pt); inst(oak, LEAF(), T.oak, pt); inst(poplar, LEAF(), T.poplar, pt);
  const palms = [], cacti = [], tufts = [], blooms = [], rocks = [], lamps = [], fence = [];
  for (let i = 0; i < 260 && palms.length < 96; i++) { const a = HS(i + 5) * 6.283, r = M.isR + 2 + HS(i * 3 + 1) * 13, x = c0 + Math.cos(a) * r, y = c1 + Math.sin(a) * r; if (y > c1 - M.isR * .5) palms.push({ x, y }); }
  for (let i = 0; i < 420; i++) { const x = bio.dx + 10 + HS(i) * M.isR * .7, y = bio.dy + HS(i + 99) * M.isR * .7; if (cacti.length < 110 && kindAt(x, y) === 'sand' && Math.hypot(x - c0, y - c1) < M.isR - 10) cacti.push({ x, y }); }
  for (let i = 0; i < 11000; i++) { const a = HS(i * 1.7) * 6.283, r = Math.sqrt(HS(i * 2.3 + 7)) * (M.isR + 8), x = c0 + Math.cos(a) * r, y = c1 + Math.sin(a) * r, k = kindAt(x, y); if (k === 'grass') { if (HS(Math.floor(x / 26) * 13 + Math.floor(y / 26) * 7) > .8 && blooms.length < 900) blooms.push({ x, y }); else if (tufts.length < 4600) tufts.push({ x, y }); } else if ((k === 'snow' || k === 'sand') && i % 9 === 0 && rocks.length < 150) rocks.push({ x, y, s: .5 + HS(i) * 1.1 }); }
  if (M.mtn) for (let i = 0; i < 44; i++) { const a = HS(i + 40) * 6.283, r = 26 + HS(i + 80) * 60; rocks.push({ x: M.mtn.x + Math.cos(a) * r * 1.1, y: M.mtn.y + Math.sin(a) * r * .8, s: .9 + HS(i) * 1.9 }); }
  for (const p of M.pois || []) { for (const [dx, dy] of [[-48, -4], [48, -4], [-22, 4], [22, 4]]) lamps.push({ x: p.x + dx, y: p.y + dy, f: dy < 0 ? 0 : PI }); if (p.kind === 'resort') for (let i = 0; i < 6; i++) palms.push({ x: p.x - 42 + (i % 3) * 42, y: p.y + (i < 3 ? -32 : 32) }); if (p.kind === 'farm') { for (let i = 0; i < 12; i++) fence.push({ x: p.x - 46 + i * 8, y: p.y - 34, r: 0 }, { x: p.x - 46 + i * 8, y: p.y + 36, r: 0 }); for (let i = 0; i < 8; i++) if (i !== 4) fence.push({ x: p.x - 50, y: p.y - 30 + i * 8.6, r: PI / 2 }, { x: p.x + 50, y: p.y - 30 + i * 8.6, r: PI / 2 }); } }
  inst(palm, LEAF(), palms, pt); inst(cactus, VCF(), cacti, pt);
  inst(geo('tuft', () => merge([0, 1, 2, 3].map(i => [CON, i % 2 ? '#5fb84a' : '#448f38', Math.cos(i * 1.7) * .4, .75, Math.sin(i * 1.7) * .4, Math.sin(i * 1.7) * .3, 0, -Math.cos(i * 1.7) * .3, .15, 1.6, .15]))), LEAF(), tufts, pt, false);
  inst(geo('bloom', () => merge([[CYL, '#448f38', 0, .7, 0, 0, 0, 0, .06, 1.4, .06], [SPL, '#ff6a9a', 0, 1.5, 0, 0, 0, 0, .36, .22, .36], [SPL, '#ffe27a', 0, 1.62, 0, 0, 0, 0, .15, .16, .15], [CYL, '#448f38', .8, .5, .4, 0, 0, 0, .06, 1, .06], [SPL, '#ffffff', .8, 1.1, .4, 0, 0, 0, .3, .2, .3], [CYL, '#448f38', -.6, .6, .6, 0, 0, 0, .06, 1.2, .06], [SPL, '#ffc23a', -.6, 1.3, .6, 0, 0, 0, .32, .2, .32]])), VC(), blooms, pt, false);
  inst(geo('rock', () => merge([[ICO0, '#8a8a86', 0, .6, 0, 0, 0, 0, 1.7, 1.2, 1.4], [ICO0, '#9c9c98', 1.1, .4, .6, 0, 1, 0, .9, .7, .8]])), VCF(), rocks, q => at(q.x, heightAt(q.x, q.y) - .1, q.y, q.x, q.s));
  inst(geo('lamp', () => merge([[CYL, '#3a4048', 0, 6, 0, 0, 0, 0, .28, 12, .28], [CYL, '#3a4048', 0, .5, 0, 0, 0, 0, .7, 1, .7], [BOX, '#3a4048', 0, 12, 1.1, 0, 0, 0, .3, .3, 2.6], [SPL, '#fff2b0', 0, 11.6, 2.1, 0, 0, 0, .65, .4, .65]])), VC(), lamps, q => at(q.x, heightAt(q.x, q.y), q.y, q.f));
  inst(geo('fence', () => merge([[BOX, '#e8e0d0', -3.8, 1.6, 0, 0, 0, 0, .5, 3.2, .5], [BOX, '#e8e0d0', 0, 2.5, 0, 0, 0, 0, 8, .45, .25], [BOX, '#e8e0d0', 0, 1.3, 0, 0, 0, 0, 8, .45, .25]])), VC(), fence, q => at(q.x, heightAt(q.x, q.y), q.y, q.r));
  inst(geo('bush', () => merge([[ICO, '#3f9a3a', 0, 1.6, 0, 0, 0, 0, 3.5, 2.5, 3.5], [ICO, '#4fae48', 1.8, 1.5, 1, 0, 1, 0, 2, 1.7, 2], [ICO, '#338430', -1.7, 1.4, -.8, 0, 2, 0, 2.2, 1.7, 2.2], [SPL, '#e8405a', 1.2, 3.1, 1.6, 0, 0, 0, .3, .3, .3], [SPL, '#e8405a', -1.2, 3.2, .9, 0, 0, 0, .3, .3, .3]])), LEAF(), M.bushes || [], pt);
  // buildings from the collision boxes
  bank = []; for (const sb of M.solids || []) { if (sb[5]) { const [x, y, w, d] = sb, L = G.W3D && G.W3D.landmark(sb[5], KIT); if (L) { const grp = new THREE.Group(); grp.position.set(x + w / 2, heightAt(x + w / 2, y + d / 2), y + d / 2); L.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); grp.add(L); built.add(grp); bank.push({ key: sb.join(','), grp, x0: x, x1: x + w, z0: y, z1: y + d, H: L.userData.H || 30, alive: true, lm: 1 }); continue; } } const [x, y, w, d, hh] = sb, H = hh * 7, kind = w === 24 && d === 30 ? 'ware' : w === 24 ? 'barn' : 'house', v = Math.floor(HS(x * 1.3 + y) * 5), grp = new THREE.Group(); grp.position.set(x + w / 2, heightAt(x + w / 2, y + d / 2), y + d / 2);
    const box = new THREE.Mesh(geo(['bx', w, H, d].join(), () => shared(new THREE.BoxGeometry(w, H, d).translate(0, H / 2, 0))), mat('wl' + kind + v, () => new THREE.MeshLambertMaterial({ map: wallTex(kind, v) }))), det = new THREE.Mesh(houseGeo(kind, w, d, H, v), VC()); box.castShadow = box.receiveShadow = det.castShadow = true; det.receiveShadow = true; grp.add(box, det); built.add(grp); bank.push({ key: sb.join(','), grp, x0: x, x1: x + w, z0: y, z1: y + d, H: H + 6, alive: true }); }
  M.buildMeshes = bank;
  // cars, chests, vending machines, golden lambs
  for (const cr of M.cars || []) { const m = new THREE.Mesh((G.W3D && G.W3D.car(cr, KIT)) || carGeo(cr.col), VC()); m.castShadow = true; m.rotation.y = HS(cr.x) * .5 - .25; cr.mesh = m; cr._rx = cr.x; cr._ry = cr.y; built.add(m); }
  for (const ch of M.chests || []) { const g = new THREE.Group(), b = new THREE.Mesh(geo('chB', () => merge([[BOX, '#8a5a24', 0, 1, 0, 0, 0, 0, 4, 2, 2.6], [BOX, '#ffd25a', -1.5, 1, 0, 0, 0, 0, .4, 2.1, 2.75], [BOX, '#ffd25a', 1.5, 1, 0, 0, 0, 0, .4, 2.1, 2.75]])), VC()), l = new THREE.Mesh(geo('chL', () => merge([[CYL, '#a06a2c', 0, 0, 1.3, 0, 0, PI / 2, 1.3, 4, 1.3], [CYL, '#ffd25a', -1.5, 0, 1.3, 0, 0, PI / 2, 1.38, .4, 1.38], [CYL, '#ffd25a', 1.5, 0, 1.3, 0, 0, PI / 2, 1.38, .4, 1.38], [BOX, '#ffe890', 0, -.1, 2.65, 0, 0, 0, .8, .9, .3]])), VC()), gl = new THREE.Mesh(BOX, GLOW(0xffe27a)); l.position.set(0, 2.05, -1.3); gl.scale.set(3.9, .22, 2.5); gl.position.y = 2.05; b.castShadow = l.castShadow = true; g.add(b, l, gl); g.position.set(ch.x, heightAt(ch.x, ch.y), ch.y); g.rotation.y = HS(ch.x) * .8 - .4; ch.mesh = g; ch._lid = l; ch._gl = gl; built.add(g); }
  for (const v of M.vends || []) { const m = new THREE.Mesh(geo('vend', () => merge([[BOX, '#c82424', 0, 4, 0, 0, 0, 0, 4.2, 8, 3], [BOX, '#f4f4f4', 0, 7.4, .1, 0, 0, 0, 4.3, .9, 3.1], [BOX, '#2a2a30', 0, 1.3, 1.5, 0, 0, 0, 2.6, .9, .2], [BOX, '#2a2a30', 1.5, 4.4, 1.5, 0, 0, 0, .7, 2.4, .2]])), VC()), p = new THREE.Mesh(BOX, GLOW(0x8ae8ff)); p.scale.set(2.5, 3.4, .2); p.position.set(-.5, 4.5, 1.52); m.add(p); m.position.set(v.x, heightAt(v.x, v.y), v.y); m.castShadow = true; v._gl = p; built.add(m); }
  for (const gl of M.glambs || []) { const m = new THREE.Mesh(geo('lamb', () => merge([[SPH, '#ffd25a', 0, 1.5, 0, 0, 0, 0, 1.1, .95, 1.4], [SPL, '#ffe27a', 0, 2, -1.45, 0, 0, 0, .55, .55, .6], [SPL, '#b07a1a', -.5, 2.2, -1.3, 0, 0, 0, .28, .14, .16], [SPL, '#b07a1a', .5, 2.2, -1.3, 0, 0, 0, .28, .14, .16], ...[[-.5, -.7], [.5, -.7], [-.5, .7], [.5, .7]].map(([x, z]) => [CYL, '#b07a1a', x, .45, z, 0, 0, 0, .17, .9, .17])])), mat('gold', () => new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 90, emissive: 0x4a3000 }))); m.castShadow = true; gl._m = m; built.add(m); }
  // storm wall
  stormTex = stormTex || (() => { const q = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 130; i++) { const x = Math.random() * w, l = 40 + Math.random() * 150, y = Math.random() * h, gr = g.createLinearGradient(0, y, 0, y + l), a = .1 + Math.random() * .3; gr.addColorStop(0, 'rgba(200,130,255,0)'); gr.addColorStop(.5, 'rgba(200,130,255,' + a + ')'); gr.addColorStop(1, 'rgba(200,130,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + Math.random() * 12, l); } g.fillStyle = 'rgba(130,50,200,.3)'; g.fillRect(0, 0, w, h); }); q.wrapS = q.wrapT = THREE.RepeatWrapping; return q; })();
  stormMesh = new THREE.Mesh(geo('storm', () => shared(new THREE.CylinderGeometry(1, 1, 240, 72, 1, true))), mat('storm', () => new THREE.MeshBasicMaterial({ map: stormTex, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, fog: false }))); built.add(stormMesh);
  // ziplines, roller coaster, arcade cabinets
  for (const z of M.zips || []) { const a = new V3(z.x1, heightAt(z.x1, z.y1) + 13, z.y1), b = new V3(z.x2, heightAt(z.x2, z.y2) + 13, z.y2); for (const p of [a, b]) { const m = new THREE.Mesh(geo('zip', () => merge([[CYL, '#6a4a2a', 0, 6.5, 0, 0, 0, 0, .5, 13, .5], [BOX, '#ffd25a', 0, 12.4, 0, 0, 0, 0, 3, .5, .5], [CYL, '#8a8478', 0, .4, 0, 0, 0, 0, 1.8, .8, 1.8]])), VC()); m.position.set(p.x, p.y - 13, p.z); m.castShadow = true; built.add(m); } const len = a.distanceTo(b), rope = new THREE.Mesh(CYL, GLOW(0xe8e8e8)); rope.scale.set(.09, len, .09); rope.position.addVectors(a, b).multiplyScalar(.5); rope.position.y -= .6; rope.quaternion.setFromUnitVectors(UP, dirV.copy(b).sub(a).normalize()); built.add(rope); }
  if (M.coaster) { const c = M.coaster, gy = heightAt(c.x, c.y), P = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; P.push([CYL, '#d8dce2', Math.cos(a) * c.r, 4, Math.sin(a) * c.r * .6, 0, 0, 0, .32, 8.4, .32], [BOX, '#ffd25a', Math.cos(a) * c.r, 8.4, Math.sin(a) * c.r * .6, 0, -a, 0, 3, .3, .6]); } for (const k of [.965, 1.035]) { const tq = new THREE.TorusGeometry(c.r * k, .32, 5, 60); P.push([tq, '#d03a3a', 0, 8.8, 0, PI / 2, 0, 0, 1, .6, 1]); } P.push([BOX, '#5a3ac8', 0, 5, c.r * .6 + 6, 0, 0, 0, 14, 3, .5], [CYL, '#d8dce2', -6, 2, c.r * .6 + 6, 0, 0, 0, .3, 4, .3], [CYL, '#d8dce2', 6, 2, c.r * .6 + 6, 0, 0, 0, .3, 4, .3], [BOX, '#ffd25a', 0, 5, c.r * .6 + 6.3, 0, 0, 0, 10, .9, .1]); const g = merge(P); g.userData.shared = false; const m = new THREE.Mesh(g, VC()); m.position.set(c.x, gy, c.y); m.castShadow = true; built.add(m);
    coasterCart = new THREE.Mesh(geo('cart', () => merge([[BOX, '#ffd25a', 0, 0, 0, 0, 0, 0, 3, 1.6, 5], [CON, '#ff7a3a', 0, 0, -3.2, -PI / 2, 0, 0, 1.3, 2, 1.3], [BOX, '#c03a3a', 0, .9, 1.2, 0, 0, 0, 2.6, 1.4, .5], [BOX, '#c03a3a', 0, .9, -1, 0, 0, 0, 2.6, 1, .4]])), VC()); coasterCart.castShadow = true; built.add(coasterCart); }
  for (const a of M.arcades || []) { const m = new THREE.Mesh(geo('arc', () => merge([[BOX, '#5a2a9a', 0, 2.4, 0, 0, 0, 0, 3.8, 4.8, 3.2], [BOX, '#5a2a9a', 0, 6.4, -.5, 0, 0, 0, 3.8, 3.4, 2.2], [BOX, '#ff5ae0', 0, 8.4, -.2, 0, 0, 0, 3.9, .9, 2.8], [BOX, '#2a2a34', 0, 4.8, 1, .35, 0, 0, 3.6, .3, 1.8], [CYL, '#1a1a20', -.8, 5.2, 1, 0, 0, 0, .12, .8, .12], [SPL, '#ff3a3a', -.8, 5.7, 1, 0, 0, 0, .3, .3, .3], [SPL, '#ffd25a', .5, 5, 1.1, 0, 0, 0, .22, .14, .22], [SPL, '#3affea', 1.1, 5, 1.1, 0, 0, 0, .22, .14, .22]])), VC()), s = new THREE.Mesh(BOX, GLOW(0x3affea)); s.scale.set(2.8, 2.3, .15); s.position.set(0, 6.6, .66); m.add(s); m.position.set(a.x, heightAt(a.x, a.y), a.y); m.castShadow = true; a._s = s; built.add(m); }
  if (G.W3D) try { G.W3D.build(M, built, KIT); } catch (e) { console.warn('[world3d] build', e); }
  // clouds and the flying bus
  const puffs = []; for (let i = 0; i < 30; i++) { const x = HS(i) * W * 1.4 - W * .2, z = HS(i + 30) * W * 1.4 - W * .2, y = 120 + HS(i + 60) * 60; for (let k = 0; k < 6; k++) puffs.push({ x: x + (k - 2.5) * 15, y: y + HS(i * 9 + k) * 7, z: z + HS(i * 5 + k) * 18, s: 11 + HS(i * 3 + k) * 11 }); }
  clouds = new THREE.Group(); built.add(clouds); { const q = new THREE.InstancedMesh(ICO, mat('cloud', () => new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9ab0c4, transparent: true, opacity: .86, fog: false })), puffs.length); puffs.forEach((p, i) => { at(p.x, p.y, p.z, i, p.s, p.s * .5); q.setMatrixAt(i, m4); }); q.frustumCulled = false; clouds.add(q); }
  busGrp = new THREE.Mesh(geo('bus', () => { const P = [[BOX, '#2f6ad0', 0, 0, 0, 0, 0, 0, 15, 5.6, 6.4], [CYL, '#2f6ad0', 0, 2.8, 0, 0, 0, PI / 2, 1.6, 15, 3.2], [BOX, '#ffd25a', 0, -.9, 0, 0, 0, 0, 15.2, .7, 6.6], [BOX, '#f4f4f4', 7.6, .8, 0, 0, 0, 0, .3, 2.6, 5.4], [CYL, '#8a5a24', 0, 7, 0, 0, 0, 0, .14, 7, .14]]; for (let i = 0; i < 5; i++) for (const z of [-3.25, 3.25]) P.push([BOX, '#bfe8ff', -5.6 + i * 2.6, 1, z, 0, 0, 0, 1.9, 2, .2]); for (const x of [-4.6, 4.6]) for (const z of [-3, 3]) P.push([CYL, '#1a1a20', x, -3, z, PI / 2, 0, 0, 1.5, 1.1, 1.5], [CYL, '#c8ccd2', x, -3, z * 1.05, PI / 2, 0, 0, .7, 1.1, .7]); for (let i = 0; i < 8; i++) P.push([new THREE.SphereGeometry(9, 4, 12, i * PI / 4, PI / 4), i % 2 ? '#f4f4f4' : '#ff6a3a', 0, 18, 0, 0, 0, 0, 1, 1.12, 1]); for (const x of [-5, 5]) for (const z of [-2.4, 2.4]) P.push([CYL, '#8a5a24', x * .8, 6.6, z * .8, z * .02, 0, x * .03, .1, 8, .1]); P.push([BOX, '#3a3a44', -8.6, .5, 0, 0, 0, .6, .2, 5, .7], [BOX, '#3a3a44', -8.6, .5, 0, 0, 0, 0, .2, .7, 5]); return merge(P); }), VC()); busGrp.visible = false; built.add(busGrp);
  built.userData.match = M;
}

// ---------- pickups ----------
const kitGeo3 = k => geo('kit' + k, () => k === 'med' ? merge([[BOX, '#f6f6f6', 0, 0, 0, 0, 0, 0, 3, 2.1, 1.7], [BOX, '#e23b3b', 0, 0, .88, 0, 0, 0, 1.5, .5, .1], [BOX, '#e23b3b', 0, 0, .88, 0, 0, 0, .5, 1.5, .1], [BOX, '#e23b3b', 0, 0, -.88, 0, 0, 0, 1.5, .5, .1], [BOX, '#e23b3b', 0, 0, -.88, 0, 0, 0, .5, 1.5, .1], [BOX, '#8a8e96', 0, 1.2, 0, 0, 0, 0, 1.1, .35, .35]]) : k === 'shield' ? merge([[CYL, '#5ab0ff', 0, 0, 0, 0, 0, 0, .95, 2.5, .95], [CYL, '#e8f4ff', 0, 1.35, 0, 0, 0, 0, .8, .3, .8], [CYL, '#e8f4ff', 0, -1.35, 0, 0, 0, 0, .8, .3, .8], [BOX, '#ffffff', 0, .1, .92, 0, 0, .78, .8, .8, .15]]) : k === 'nade' ? merge([[SPH, '#5a8a2a', 0, 0, 0, 0, 0, 0, 1.05, 1.25, 1.05], [CYL, '#8a8e96', 0, 1.35, 0, 0, 0, 0, .4, .55, .4], [TOR, '#ffd25a', .7, 1.5, 0, 0, 0, 0, .4, .4, .4], [CYL, '#3a5a1a', 0, 0, 0, 0, 0, 0, 1.1, .2, 1.1]]) : k === 'heli' ? merge([[BOX, '#ffd25a', 0, -.3, 0, 0, 0, 0, 1.9, 2, 1.1], [CYL, '#3a3a44', 0, 1.2, 0, 0, 0, 0, .14, 1.4, .14], [BOX, '#3a3a44', 0, 1.9, 0, 0, .5, 0, 5, .12, .4], [BOX, '#3a3a44', 0, 1.9, 0, 0, 2.07, 0, 5, .12, .4]]) : merge([[CYL, '#ff9ae0', 0, -.6, 0, 0, 0, 0, 2.1, .6, 2.1], [CYL, '#ffffff', 0, -.2, 0, 0, 0, 0, 1.5, .3, 1.5], [CON, '#ff5ab8', 0, .9, 0, 0, 0, 0, .9, 1.5, .9]]));
const BEAM = c => mat('beam' + c, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
const gunId = M => M.wpn && M.wpn.id ? [M.wpn.id, M.wpn.c || '#cccccc'] : ['g' + clamp(M.gun || 0, 0, 4), ((S.GUNS || [])[M.gun || 0] || {}).c || '#9a9a9a'];
function insideSolid(x, z, y) { for (const b of bank) if (b.alive && x > b.x0 - .8 && x < b.x1 + .8 && z > b.z0 - .8 && z < b.z1 + .8 && y < b.H + b.grp.position.y) return true; return false; }

// over the shoulder: sits behind whoever is followed, turns towards the fight or the way they are going
let oYaw = null, oWho = null, oD = 17, ox = 0, oz = 0, oH = 0, oLk = 0, oF = 62;
function otsCam(M, tg, dt, want) {
  const g = live.get(tg), base = g ? g.position.y : heightAt(tg.x, tg.y), foe = tg.me && M.tgt && (M.enemies || []).includes(M.tgt) ? M.tgt : null, moved = Math.hypot(tg.x - ox, tg.y - oz), jump = oWho !== tg || moved > 60;
  let a = null, rate = 1.7; const manual = tg.me && M.manualT > 3.7;
  if (foe) { a = Math.atan2(foe.y - tg.y, foe.x - tg.x); rate = 3; } else if (jump) a = M.phase === 'glide' && M.target ? Math.atan2(M.target.y - tg.y, M.target.x - tg.x) : Math.atan2(tg.vy || 0, tg.vx || 1); else if (moved > dt * 5) a = Math.atan2(tg.y - oz, tg.x - ox);
  if (oYaw == null || (jump && oWho !== tg)) oYaw = a || 0;
  if (a != null) { let d = Math.atan2(Math.sin(a - oYaw), Math.cos(a - oYaw)); if (manual) { rate = Math.abs(d) > 2 ? 0 : 1.1; } oYaw += clamp(d * Math.min(1, dt * rate), -dt * 2.6, dt * 2.6); }
  oWho = tg; ox = tg.x; oz = tg.y; if (jump) oH = base; oH += (base - oH) * Math.min(1, dt * 10);
  oLk += ((tg.me && M.look || 0) * .3 - oLk) * Math.min(1, dt * 4); const yw = oYaw + oLk, c = Math.cos(yw), s = Math.sin(yw), sx = -s * 4.4, sz = c * 4.4; let ok = want;
  for (let q = 3; q <= want; q += 1.5) if (insideSolid(tg.x - c * q + sx, tg.y - s * q + sz, oH + 8)) { ok = Math.max(5, q - 1.5); break; } oD += (ok - oD) * Math.min(1, dt * (ok < oD ? 14 : 3));
  const hi = 10.4 + (want - oD) * .45; cam.position.set(tg.x - c * oD + sx, oH + hi, tg.y - s * oD + sz); const gh = heightAt(cam.position.x, cam.position.z) + 2.4; if (cam.position.y < gh) cam.position.y = gh;
  cam.lookAt(tg.x + c * 26 + sx, oH + 4.6, tg.y + s * 26 + sz);
  const f = (tg.me && (M.fly > 0 || M.car || M.ride) ? 74 : 62) - (M.elimT > 0 ? 9 : 0) + (M.kick || 0) * .25; oF += (f - oF) * Math.min(1, dt * 7); cam.fov = oF; cam.updateProjectionMatrix();
}
export const yaw = () => oYaw;
export function render(mode, w, h, st) {
  S = st || S; const M = S.M; if (!R || !M || !S.mapC || !M.solids || !M.squad || !M.squad[0]) return null;
  if (!built || built.userData.match !== M) buildWorld(M);
  const sz = w + 'x' + h; if (sz !== lastSize) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); lastSize = sz; }
  const t = performance.now() / 1000, dt = clamp(t - lastT, .001, .1), me = M.squad[0], v = M.view3d || {}, keep = mode !== 'play' && !!v.keep; lastT = t; frameNo++; timeU.value = t;
  // smashed buildings (only checked when the list changes); in the map view, buildings in front of Steve sink so he stays visible
  if (M.solids.length !== solidsN) { solidsN = M.solids.length; const ks = new Set(M.solids.map(s => s.join(','))); for (const b of bank) { const a = ks.has(b.key); if (b.alive && !a) puff(22, (b.x0 + b.x1) / 2, b.grp.position.y + 6, (b.z0 + b.z1) / 2, { s: 16, up: 14, l: 1.1, z: 1.8, g: 18, c: CHIP }); b.alive = b.grp.visible = a; } }
  for (const b of bank) { const cut = keep && v.style !== 'ots' && !b.lm && b.alive && me.y < b.z0 + 2 && b.z0 - me.y < 24 && me.x > b.x0 - 5 && me.x < b.x1 + 5, s = b.grp.scale; s.y += ((cut ? .22 : 1) - s.y) * Math.min(1, dt * 9); }
  // squad
  const SK = G.mySkin ? G.mySkin() : { suit: '#f4f4f4', visor: '#2d5fa8', pack: '#ff8a2a' }, [gi, gc] = gunId(M), gliding = M.phase === 'glide' || M.phase === 'bus', gk = clamp((M.glide || 0) / 3.5, 0, 1), dropY = M.phase === 'glide' ? Math.pow(1 - gk, 1.15) * 72 : 0; let wing = '#7a8a9a'; try { wing = IT(LOCK.glider).c || wing; } catch (e) { } // page globals if (M.wingC) wing = M.wingC;
  if (M.phase !== 'bus') M.squad.forEach((a, i) => { if (a.out) return; const hair = '#3a2a1a', g = a.dog ? rigFor(a, 'dog' + a.col, { dog: 1, body: a.col }) : a.me ? rigFor(a, 'me' + SK.suit + SK.visor + SK.pack, { suit: 1, skin: '#c08a5e', body: SK.suit, legs: SK.suit, acc: SK.visor, pack: SK.pack, hair: '#5a3e28', style: 0 }) : rigFor(a, 'ally' + a.name + a.col, { skin: '#e8b890', body: a.col, legs: '#33405a', acc: '#f4f4f4', hair: a.name === 'Mom' ? '#c9a26a' : hair, style: a.name === 'Mom' ? 4 : a.kid ? 1 : i % 2 ? 2 : 0 });
    const fly = a.me && M.fly > 0, ride = a.me && M.ride, foc = a.me && !M.fps && M.focus && !M.focus.hidden && Math.hypot(M.focus.x - a.x, M.focus.y - a.y) < 120, face = a.me && M.fps ? M.ang : foc ? Math.atan2(M.focus.y - a.y, M.focus.x - a.x) : Math.hypot(a.vx || 0, a.vy || 0) > .01 ? Math.atan2(a.vy, a.vx) : null, jy = a.me ? (M.jz || 0) * .6 + (M.jumpT > 0 ? Math.sin(clamp(M.jumpT, 0, 1) * PI) * 5 : 0) : 0, ry = ride ? (ride.k === 'coaster' ? 8.4 : ride.k === 'zip' ? 5 : ride.k === 'chute' ? Math.sin(clamp(ride.t / 3.2, 0, 1) * PI) * 34 : ride.k === 'train' ? 5.2 : 0) : a.me && M.car ? 2 : 0; g.userData.dust = a.me;
    pose(g, a.x, a.y, face, { down: a.down, y: jy + ry + dropY + (fly ? 6 + Math.sin(t * 3) : 0), jump: jy > .5, fly: (fly || gliding || (ride && ride.k === 'chute')) && !a.down, sit: (ride && (ride.k === 'coaster' || ride.k === 'train')) || (a.me && !!M.car), crown: a.me && M.crown, bigH: M.ev && M.ev.id === 'bighead', aim: a.me && (M.firing || foc) && !gliding, lockFace: a.me && !!M.fps, dance: a.me && M.emoteT > 0, spin: a.me && M.spin > 0 ? M.spin * 14 : 0, wing: a.dog ? null : gliding || fly || (ride && ride.k === 'chute') ? (a.me ? wing : a.col) : null, rotor: a.me && M.heliT > 0, gun: a.me ? gi : 'g1', gunC: a.me ? gc : '#46c46e' }, t, dt); if (keep) hpBar(g, a.hp / 100, (a.sh || 0) / 50, !a.me && a.hp < 100 && !a.dog, 11.5); else hpBar(g, 0, 0, false); });
  // opponents
  for (const e of M.enemies || []) { if (e.hidden) continue; const sk = e.skin || {}, id = Math.floor(HS((e.name || '').length * 7 + (sk.b || '').charCodeAt(1) + (sk.a || '').charCodeAt(2)) * 5), big3 = e.scale || (e.boss ? 1.9 : 1), hairs = ['#3a2a1a', '#c9a24a', '#1a1a22', '#a83a2a', '#7a4ac8'][(e.name || 'x').length % 5];
    const g = e.dog ? rigFor(e, 'dog' + sk.b, { dog: 1, body: sk.b }) : rigFor(e, 'en' + sk.b + sk.h + sk.a + id + hairs, { skin: sk.h || '#e0b088', body: sk.b || '#888888', legs: shade(sk.b || '#888888', .45), acc: sk.a || '#ffd25a', hair: hairs, style: id }); if (g.scale.x !== big3) g.scale.setScalar(big3);
    const f = e.state === 'fight', go = e.noob && f ? e.goof : null, tg = e.gun3 || (sk.b ? 'g' + (id % 4) : 'g0'); pose(g, e.x, e.y, f || !(e.vx || e.vy) ? Math.atan2(me.y - e.y, me.x - e.x) : Math.atan2(e.vy, e.vx), { bigH: M.ev && M.ev.id === 'bighead' && !e.boss, flash: e.flash > 0, y: (e.jz || 0) * 1.5 + (e.dropT > 0 ? e.dropT * 34 : 0), fly: e.dropT > 0, wing: e.dropT > 0 ? sk.a || '#ffd25a' : null, jump: (e.jz || 0) > .4, duck: e.duck, spin: go === 'spin' ? (e.spinA || 0) : 0, air: go === 'air', dance: go === 'emote' || !!M.spect, aim: f && (!go || go === 'shoot'), gun: tg, gunC: ['#9a9a9a', '#46c46e', '#4a8ae8', '#b06ae0'][id % 4] }, t, dt);
    hpBar(g, (e.hp || 0) / (e.maxHp || Math.max(100, e.hp || 0)), (e.sh || 0) / 50, keep && (f || e.hp < 100 || e === M.focus || e.boss), 11.5 * big3); }
  // cars follow the match (Steve can drive one)
  for (const cr of M.cars || []) if (cr.mesh) { const dx = cr.x - cr._rx, dz = cr.y - cr._ry; if (Math.hypot(dx, dz) > .05) cr.mesh.rotation.y = -Math.atan2(dz, dx); cr._rx = cr.x; cr._ry = cr.y; cr.mesh.position.set(cr.x, heightAt(cr.x, cr.y), cr.y); }
  // loot
  for (const ch of M.chests || []) if (ch._lid) { const r = ch._lid.rotation; r.x += ((ch.open ? -1.9 : Math.sin(t * 3 + ch.x) * .05 - .06) - r.x) * Math.min(1, dt * 8); if (ch.open && ch._gl.visible) puff(10, ch.x, heightAt(ch.x, ch.y) + 3, ch.y, { s: 7, up: 14, l: .9, z: .45, g: 14, c: SHINE }); ch._gl.visible = !ch.open; }
  for (const v3 of M.vends || []) if (v3._gl) v3._gl.visible = !v3.used; for (const a of M.arcades || []) if (a._s) { a._s.visible = !a.used; a._s.scale.x = 2.8 + Math.sin(t * 8 + a.x) * .06; }
  for (const gl of M.glambs || []) if (gl._m) { gl._m.visible = !gl.taken; if (!gl.taken) { gl._m.position.set(gl.x, heightAt(gl.x, gl.y) + .4 + Math.abs(Math.sin(t * 3 + gl.x)) * 1.2, gl.y); gl._m.rotation.y = t + gl.x; } }
  for (const k of M.kits || []) { const m = dynGet(k, q => { const z = new THREE.Mesh(kitGeo3(q.k), VC()); z.castShadow = true; return z; }); m.position.set(k.x, heightAt(k.x, k.y) + 2.6 + Math.sin(t * 3 + k.x) * .4, k.y); m.rotation.y = t * 1.2 + k.x; }
  for (const d of M.drops || []) { const c = (d.w || {}).c || '#ffd25a', m = dynGet(d, () => { const g = new THREE.Group(), gn = new THREE.Mesh(gunGeo((d.w || {}).id || 'g4', c), VC()), bm = new THREE.Mesh(geo('beam', () => shared(new THREE.CylinderGeometry(1.3, 1.3, 70, 10, 1, true).translate(0, 35, 0))), BEAM(c)); gn.scale.setScalar(1.5); gn.position.y = 3.4; gn.castShadow = true; g.add(gn, bm); g.userData.gn = gn; return g; }); m.position.set(d.x, heightAt(d.x, d.y), d.y); m.userData.gn.rotation.y = t * 1.8; m.userData.gn.position.y = 3.6 + Math.sin(t * 3) * .5; }
  for (const q of M.rares || []) { if (q.taken) continue; const c = ((S.GUNS || [])[q.tier] || {}).c || '#ffc23a', m = dynGet(q, () => { const z = new THREE.Mesh(gunGeo('g' + q.tier, c), VC()); z.scale.setScalar(1.5); return z; }); m.position.set(q.x, heightAt(q.x, q.y) + 2.8 + Math.sin(t * 2.6 + q.x) * .4, q.y); m.rotation.y = t * 1.6; if (Math.random() < dt * 2.5) puff(1, q.x, m.position.y, q.y, { s: 3, up: 5, l: .7, z: .28, c: SHINE }); }
  if (G.W3D) try { G.W3D.frame(M, t, dt, KIT); } catch (e) { if (!G.W3D.bad) { G.W3D.bad = 1; console.warn('[world3d]', e); } }
  for (const [o, g] of live) if (g.userData.seen !== frameNo) drop3(o, g);
  const fogEv = M.ev && M.ev.id === 'fog'; scene.fog.near = fogEv ? 26 : 220; scene.fog.far = fogEv ? 125 : 760;
  cardTex = cardTex || canvasTex(64, 64, (g, w2, h2) => { g.fillStyle = '#c49a5a'; g.fillRect(0, 0, w2, h2); for (let x = 0; x < w2; x += 6) { g.fillStyle = 'rgba(90,60,20,.18)'; g.fillRect(x, 0, 2, h2); } g.fillStyle = '#8a6a3a'; g.fillRect(0, 0, w2, 3); g.fillRect(0, h2 - 3, w2, 3); g.fillStyle = 'rgba(60,40,10,.5)'; g.font = 'bold 12px monospace'; g.fillText('THIS SIDE', 6, 28); g.fillText('UP ↑', 18, 44); });
  for (const wl of M.walls || []) { const m = dynGet(wl, () => { const z = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ map: cardTex })); z.castShadow = z.receiveShadow = true; z.userData.pop = 0; return z; }), len = Math.hypot(wl.x2 - wl.x1, wl.y2 - wl.y1), mx = (wl.x1 + wl.x2) / 2, mz = (wl.y1 + wl.y2) / 2, k = clamp(wl.hp / (wl.max || 90), 0, 1), u = m.userData; u.pop = Math.min(1, u.pop + dt * 7); m.scale.set(len, 9 * u.pop, .8); m.position.set(mx, heightAt(mx, mz) + 4.5 * u.pop, mz); m.rotation.y = -Math.atan2(wl.y2 - wl.y1, wl.x2 - wl.x1); m.material.color.setRGB(1, .55 + .45 * k, .45 + .55 * k); m.material.emissive.setHex(wl.hitT > 0 ? 0x553311 : 0); }
  for (const [o, m] of dyn) if (m.userData.seen !== frameNo) { scene.remove(m); dyn.delete(o); }
  if (coasterCart && M.coaster) { const c = M.coaster, a = c.a || 0; coasterCart.position.set(c.x + Math.cos(a) * c.r, heightAt(c.x, c.y) + 9.9, c.y + Math.sin(a) * c.r * .6); coasterCart.rotation.y = -Math.atan2(Math.cos(a) * .6, -Math.sin(a)) - PI / 2; }
  if (busGrp) { busGrp.visible = M.phase === 'bus' || (M.phase === 'glide' && gk < .5); if (busGrp.visible && M.bus) { const b = M.bus; busGrp.position.set(b.x, 78 + Math.sin(t * 1.4) * 1.6, b.y); busGrp.rotation.y = -Math.atan2(b.dy || 0, b.dx || 1); busGrp.rotation.z = Math.sin(t * 1.1) * .04; } }
  // ring under the target, arrow over Steve in the map view
  if (!focusRing) { focusRing = new THREE.Mesh(shared(new THREE.TorusGeometry(3.6, .38, 6, 28)), GLOW(0xfff36a)); focusRing.rotation.x = PI / 2; scene.add(focusRing); meMark = new THREE.Mesh(CON, mat('mk', () => new THREE.MeshBasicMaterial({ color: 0x7fe0a0, depthTest: false, transparent: true, toneMapped: false }))); meMark.rotation.x = PI; meMark.scale.set(1, 1.7, 1); meMark.renderOrder = 22; scene.add(meMark); }
  focusRing.visible = !!M.focus && (M.enemies || []).includes(M.focus); if (focusRing.visible) { const f = M.focus, k = (f.scale || (f.boss ? 1.9 : 1)) * (1 + Math.sin(t * 7) * .12); focusRing.position.set(f.x, heightAt(f.x, f.y) + .6, f.y); focusRing.scale.set(k, k, 1); }
  meMark.visible = keep && v.style !== 'ots' && M.phase === 'play' && !me.out; if (meMark.visible) meMark.position.set(me.x, heightAt(me.x, me.y) + 13 + Math.sin(t * 4) * .5 + (M.fly > 0 ? 6 : 0), me.y);
  // storm, sea, sky
  const sto = M.storm || { cx: 500, cy: 500, r: 700 }, sr = Math.max(1, sto.r); stormMesh.position.set(sto.cx, 95, sto.cy); stormMesh.scale.set(sr, 1, sr); stormTex.repeat.set(Math.max(3, Math.round(sr / 14)), 1); stormTex.offset.set(t * .05, -t * .12);
  waterTex.offset.set(t * .012, Math.sin(t * .25) * .05); const fr = (M.isR || 400) + 19.5 + Math.sin(t * .9) * 1.2; foam.scale.set(fr, 1, fr); foam.material.opacity = .42 + Math.sin(t * .9) * .16; clouds.position.x = (t * 2.2) % 260 - 130;
  fxFrame(M, me, dt);
  // camera
  let tx = me.x, tz = me.y; if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
  if (mode === 'play') { const a = M.ang || 0, p = (M.pitch || 0) / 60, gy = heightAt(me.x, me.y) + (M.jz || 0) * .6 + dropY, sx = Math.cos(a + PI / 2) * 4.2, sz2 = Math.sin(a + PI / 2) * 4.2; let ok = 15;
    for (let s = 2; s <= 15; s += 1) if (insideSolid(me.x - Math.cos(a) * s + sx, me.y - Math.sin(a) * s + sz2, gy + 6)) { ok = Math.max(2.5, s - 1.6); break; } camD += (ok - camD) * Math.min(1, dt * (ok < camD ? 16 : 4)); const side = insideSolid(me.x + sx, me.y + sz2, gy + 6) ? .15 : 1;
    cam.position.set(me.x - Math.cos(a) * camD + sx * side, gy + 8.4 - p * 6, me.y - Math.sin(a) * camD + sz2 * side); const ch = heightAt(cam.position.x, cam.position.z) + 2; if (cam.position.y < ch) cam.position.y = ch;
    cam.lookAt(me.x + Math.cos(a) * 30 + sx * side, gy + 5.4 + p * 22, me.y + Math.sin(a) * 30 + sz2 * side); }
  else if (M.phase === 'bus' && M.bus) { const b = M.bus, a = Math.atan2(b.dy || 0, b.dx || 1); tx = b.x; tz = b.y; cam.position.set(b.x - Math.cos(a) * 40 + Math.sin(a) * 20, 104, b.y - Math.sin(a) * 40 + 32); cam.lookAt(b.x + Math.cos(a) * 16, 78, b.y + Math.sin(a) * 16); kx = b.x; kz = b.y; }
  else if (M.phase === 'glide' && viewMode() === 'ots') otsCam(M, me, dt, 24 - gk * 7);
  else if (M.phase === 'glide') { const y = heightAt(tx, tz) + dropY; cam.position.set(tx, y + 16 + gk * 28, tz + 30 + gk * 8); cam.lookAt(tx, y + 3, tz - 6 * (1 - gk)); kx = tx; kz = tz; }
  else { const tg = (keep ? (me.out && M.spect && M.spect.k) || me : v.e || v.p || me); tx = tg.x; tz = tg.y;
    if (keep && v.style === 'ots') otsCam(M, tg, dt, 17); else if (keep) { if (kx == null || Math.hypot(kx - tx, kz - tz) > 60) { kx = tx; kz = tz; } const s = Math.min(1, dt * 9); kx += (tx - kx) * s; kz += (tz - kz) * s; const gy = heightAt(kx, kz); cam.position.set(kx, gy + 44, kz + 38); cam.lookAt(kx, gy + 4, kz); }
    else { const a = (v.a0 || 0) + (v.t || 0) * .35, rad = v.style === 'high' ? 40 : v.style === 'low' ? 14 : 24, hgt = v.style === 'high' ? 34 : v.style === 'low' ? 3.4 : 12, gy = heightAt(tx, tz); let q = rad; for (let s = 5; s <= rad; s += 2) if (insideSolid(tx + Math.cos(a) * s, tz + Math.sin(a) * s, gy + 4 + (hgt - 4) * s / rad)) { q = Math.max(6, s - 2.5); break; } cam.position.set(tx + Math.cos(a) * q, Math.max(gy + 4 + (hgt - 4) * q / rad, heightAt(tx + Math.cos(a) * q, tz + Math.sin(a) * q) + 1.6), tz + Math.sin(a) * q); cam.lookAt(tx, gy + 4.4, tz); } }
  if (shake > .02) { cam.position.x += rr(-1, 1) * shake * .7; cam.position.y += rr(-1, 1) * shake * .5; cam.position.z += rr(-1, 1) * shake * .7; }
  sun.position.set(tx + 110, 200, tz + 70); sun.target.position.set(tx, 0, tz); sun.target.updateMatrixWorld();
  R.shadowMap.needsUpdate = frameNo % 3 === 0;
  R.render(scene, cam); return R.domElement;
}
export function project(x, z, up) { if (!cam || !S.M) return null; tmpV.set(x, heightAt(x, z) + (up || 0), z).project(cam); if (tmpV.z > 1 || tmpV.z < -1) return null; return { x: (tmpV.x + 1) / 2, y: (1 - tmpV.y) / 2 }; }
// where on the ground a point of the picture is (0..1 across and down)
export function pick(nx, ny) { if (!cam || !S.M) return null; const d = new V3(nx * 2 - 1, 1 - ny * 2, .5).unproject(cam).sub(cam.position).normalize(); if (d.y > -.02) return null; const me = S.M.squad[0], k = (heightAt(me.x, me.y) + 1 - cam.position.y) / d.y; return { x: cam.position.x + d.x * k, y: cam.position.z + d.z * k }; }
G.X3D = { init, render, project, pick, yaw };
