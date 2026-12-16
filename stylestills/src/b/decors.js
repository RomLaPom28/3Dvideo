// DÉCORS « 3D simplifiée » : volumes chanfreinés, matières mates à texture procédurale légère, lumière douce (ombres floues + AO au rendu).
// Échelle des meubles réglée sur les personnages (jambes courtes) : assise 0,36 m, table 0,66 m, plan de travail 0,74 m, porte 2,1 m.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rng } from '../lib.js';

export const ECHELLE = { assise: 0.36, table: 0.66, plan: 0.74, porte: 2.1, lit: 0.36, canape: 0.34 };
const C = (c) => new THREE.Color(c);
export const rb = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const hexCss = (c) => '#' + C(c).getHexString();
const nuance = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();

// ======================= Matières =======================
// Toutes mates sauf métal (reflet doux de l'environnement) et verre (transparent, reflets peints en traits).
const cacheM = new Map();
const memo = (k, f) => (cacheM.has(k) ? cacheM.get(k) : (cacheM.set(k, f()), cacheM.get(k)));
export const MAT = {
  bois: (c = 0x9a7048, rep = [1, 1]) => memo('bois' + c + rep, () => new THREE.MeshStandardMaterial({ roughness: 0.85, map: tex(256, 256, (g, W, H) => {
    g.fillStyle = hexCss(c); g.fillRect(0, 0, W, H); const R = rng(c & 255);
    for (let i = 0; i < 22; i++) { const y = R() * H; g.strokeStyle = `rgba(60,30,10,${0.08 + R() * 0.12})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x / 40 + i) * 3); g.stroke(); }
  }, rep) })),
  metal: (c = 0x9aa0a6) => memo('metal' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.65, roughness: 0.38, envMapIntensity: 1.1 })),
  tissu: (c = 0x8a5a7a, motif = null, rep = [1, 1]) => memo('tissu' + c + motif + rep, () => new THREE.MeshStandardMaterial({ roughness: 1, map: tex(256, 256, (g, W, H) => {
    g.fillStyle = hexCss(c); g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.07; g.fillStyle = '#000'; for (let i = 0; i < W; i += 4) { g.fillRect(i, 0, 2, H); g.fillRect(0, i, W, 2); } g.globalAlpha = 1;
    if (motif === 'rayures') { g.fillStyle = 'rgba(255,255,255,0.28)'; for (let i = 0; i < W; i += 64) g.fillRect(i, 0, 22, H); }
    if (motif === 'carreaux') { g.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < W; i += 64) { g.fillRect(i, 0, 24, H); g.fillRect(0, i, W, 24); } }
    if (motif === 'tapis') { g.strokeStyle = 'rgba(255,240,210,0.5)'; g.lineWidth = 10; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 4; g.strokeRect(40, 40, W - 80, H - 80);
      g.fillStyle = 'rgba(255,240,210,0.35)'; g.beginPath(); g.moveTo(W / 2, 70); g.lineTo(W - 70, H / 2); g.lineTo(W / 2, H - 70); g.lineTo(70, H / 2); g.closePath(); g.fill(); }
  }, rep) })),
  verre: (c = 0xcfe6ea) => memo('verre' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false,
    alphaMap: tex(256, 256, (g, W, H) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.rotate(-0.6);
      g.fillStyle = '#ffffff'; g.fillRect(-W * 0.5, -W * 0.42, W, 26); g.fillRect(-W * 0.5, -W * 0.3, W, 10); g.restore(); }) })),
  beton: (c = 0xa3a09a, joints = 1) => memo('beton' + c + joints, () => new THREE.MeshStandardMaterial({ roughness: 1, map: tex(256, 256, (g, W, H) => {
    g.fillStyle = hexCss(c); g.fillRect(0, 0, W, H); const R = rng(9);
    for (let i = 0; i < 900; i++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'; g.fillRect(R() * W, R() * H, 2 + R() * 3, 2 + R() * 3); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.beginPath(); g.arc(R() * W, R() * H, 20 + R() * 40, 0, 7); g.fill(); }
    if (joints) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, W, 3); g.fillRect(0, 0, 3, H); }
  }, [joints, joints]) })),
  plastique: (c = 0x2f8a4e) => memo('plast' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 })),
  mat: (c) => memo('mat' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })),
  lumiere: (c, k = 3) => new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) }),
  texte: (map, rough = 0.95) => new THREE.MeshStandardMaterial({ map, roughness: rough }),
};

// Ajout d'un objet de décor (projette et reçoit des ombres douces).
export function obj(par, geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], ombre = true, nom } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s);
  m.castShadow = ombre && !mat.transparent; m.receiveShadow = true; if (nom) m.name = nom; par.add(m); return m;
}
const grp = (par, p = [0, 0, 0], ry = 0) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; par.add(g); return g; };

// ======================= Lumières =======================
export function lumiereDouce(L, taille = 2048, rayon = 8) { L.castShadow = true; L.shadow.mapSize.set(taille, taille); L.shadow.radius = rayon; L.shadow.blurSamples = 16; L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; return L; }
let pmrem = null;
export function environnement(scene, renderer, k = 0.35) {
  if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = k;
}
// Ambiances. teinte : couleur multipliée sur les personnages (non éclairés) pour qu'ils appartiennent à la lumière du lieu.
export const AMBIANCES = {
  jour: { teinte: 0xffffff, env: 0.35 },
  interieur: { teinte: 0xfff1df, env: 0.25 },
  nuit: { teinte: 0x7d8bb8, env: 0.06 },
  soir: { teinte: 0xffe2c6, env: 0.15 },
};
// Teinte locale d'un personnage la nuit : ambiance + lampes proches (point lights) — aplats, mais lisibles sous un réverbère.
export function teinteLocale(scene, pos, base) {
  const t = C(base); scene.traverse((o) => {
    if (!o.isPointLight || !o.userData.eclaire) return; const d = o.getWorldPosition(new THREE.Vector3()).distanceTo(pos);
    const k = Math.max(0, 1 - d / (o.distance || 8)) ** 2 * o.userData.eclaire; t.add(o.color.clone().multiplyScalar(k));
  });
  t.r = Math.min(t.r, 1.05); t.g = Math.min(t.g, 1.05); t.b = Math.min(t.b, 1.05); return t.getHex();
}

// ======================= Briques de décor =======================
function piece3(s, { w, d, h, mur, sol, plafond = 0xe6e0d2, plinthe = 0x6e5a3e, ouvert = 'avant' }) {
  // sol, plafond, mur du fond, deux murs latéraux ; l'avant est ouvert (caméra)
  obj(s, new THREE.PlaneGeometry(w, d), sol, { p: [0, 0, 0], r: [-Math.PI / 2, 0, 0], nom: 'sol' });
  obj(s, new THREE.PlaneGeometry(w, d), MAT.mat(plafond), { p: [0, h, 0], r: [Math.PI / 2, 0, 0], ombre: false, nom: 'plafond' });
  obj(s, new THREE.PlaneGeometry(w, h), mur, { p: [0, h / 2, -d / 2], nom: 'mur' });
  for (const sx of [-1, 1]) obj(s, new THREE.PlaneGeometry(d, h), mur, { p: [sx * w / 2, h / 2, 0], r: [0, -sx * Math.PI / 2, 0], nom: 'mur' });
  obj(s, rb(w, 0.1, 0.03, 0.01), MAT.bois(plinthe), { p: [0, 0.05, -d / 2 + 0.015], nom: 'plinthe' });
  for (const sx of [-1, 1]) obj(s, rb(0.03, 0.1, d, 0.01), MAT.bois(plinthe), { p: [sx * (w / 2 - 0.015), 0.05, 0], nom: 'plinthe' });
  void ouvert;
}
const papierPeint = (a, b, w, h, motif = 'rayures') => MAT.texte(tex(256, 256, (g, W, H) => {
  g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b;
  if (motif === 'rayures') for (let i = 0; i < W; i += 64) g.fillRect(i, 0, 18, H);
  if (motif === 'fleurs') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + (y % 2) * 32 + 16, cy = y * 64 + 20; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx + Math.cos(k * 1.26) * 6, cy + Math.sin(k * 1.26) * 6, 4, 0, 7); g.fill(); } }
  if (motif === 'losanges') { g.globalAlpha = 0.6; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + (y % 2) * 32, cy = y * 64; g.beginPath(); g.moveTo(cx, cy - 10); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 10); g.lineTo(cx - 7, cy); g.fill(); } }
}, [w / 1.1, h / 1.1]));
const parquet = (base, w, d) => MAT.texte(tex(512, 512, (g, W, H) => {
  const R = rng(4); const n = 8;
  for (let i = 0; i < n; i++) for (let j = -1; j < 3; j++) { const off = (i % 2) * H / 6, y = j * H / 3 + off; g.fillStyle = nuance(base, 0.9 + R() * 0.18); g.fillRect(i * W / n, y, W / n, H / 3); g.fillStyle = 'rgba(40,20,5,0.35)'; g.fillRect(i * W / n, y, W / n, 3); }
  g.fillStyle = 'rgba(40,20,5,0.35)'; for (let i = 0; i < n; i++) g.fillRect(i * W / n, 0, 3, H);
}, [w / 2.2, d / 2.2]), 0.8);
const carrelage = (a, b, w, d, k = 0.3) => MAT.texte(tex(256, 256, (g, W, H) => {
  const R = rng(2); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = nuance(R() < 0.5 ? a : b, 0.94 + R() * 0.1); g.fillRect(x * 64, y * 64, 64, 64); }
  g.fillStyle = 'rgba(240,235,225,0.9)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 2, 0, 4, H); g.fillRect(0, i * 64 - 2, W, 4); }
}, [w / (4 * k), d / (4 * k)]), 0.7);

export function fenetre(par, { p, w = 1.2, h = 1.3, ry = 0, ciel = 'jour', rideaux = null, cadre = 0xece4d2 }) {
  const g = grp(par, p, ry);
  const cielMat = ciel === 'nuit' ? new THREE.MeshBasicMaterial({ map: tex(64, 128, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b1230'); gr.addColorStop(1, '#2a3a6a'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) c.fillRect((i * 37) % W, (i * 53) % (H * 0.7), 1.5, 1.5); }) })
    : new THREE.MeshBasicMaterial({ map: tex(64, 128, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fb7de'); gr.addColorStop(1, '#dfe9ee'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }) });
  obj(g, new THREE.PlaneGeometry(w, h), cielMat, { ombre: false, nom: 'vitre' });
  for (const [ww, hh, x, y] of [[w + 0.16, 0.08, 0, h / 2 + 0.04], [w + 0.2, 0.1, 0, -h / 2 - 0.05], [0.08, h + 0.16, -w / 2 - 0.04, 0], [0.08, h + 0.16, w / 2 + 0.04, 0], [0.05, h, 0, 0], [w, 0.05, 0, h * 0.1]])
    obj(g, rb(ww, hh, 0.08, 0.015), MAT.bois(cadre), { p: [x, y, 0.04], nom: 'cadre' });
  obj(g, rb(w + 0.3, 0.05, 0.2, 0.015), MAT.bois(cadre), { p: [0, -h / 2 - 0.1, 0.1], nom: 'rebord' });
  obj(g, new THREE.PlaneGeometry(w, h), MAT.verre(), { p: [0, 0, 0.02], ombre: false, nom: 'verre' });
  if (rideaux) for (const s of [-1, 1]) {
    const cr = obj(g, new THREE.CylinderGeometry(0.2, 0.24, h + 0.5, 16, 1), MAT.tissu(rideaux, 'rayures', [2, 1]), { p: [s * (w / 2 + 0.22), -0.05, 0.16], s: [1, 1, 0.45], nom: 'rideau' });
    void cr;
  }
  if (rideaux) obj(g, new THREE.CylinderGeometry(0.02, 0.02, w + 1.0, 10), MAT.metal(0x6a6a6a), { p: [0, h / 2 + 0.22, 0.16], r: [0, 0, Math.PI / 2], nom: 'tringle' });
  return g;
}
function cadreTableau(par, p, w, h, draw) {
  obj(par, rb(w + 0.08, h + 0.08, 0.04, 0.015), MAT.bois(0x4a3424), { p, nom: 'tableau' });
  obj(par, new THREE.PlaneGeometry(w, h), MAT.texte(tex(256, Math.round(256 * h / w), draw)), { p: [p[0], p[1], p[2] + 0.022], ombre: false });
}
export function chaise(par, p, ry, bois) {
  const c = grp(par, p, ry), A = ECHELLE.assise;
  obj(c, rb(0.42, 0.05, 0.42, 0.015), bois, { p: [0, A, 0], nom: 'assise' });
  obj(c, rb(0.42, 0.5, 0.045, 0.015), bois, { p: [0, A + 0.27, -0.19], nom: 'dossier' });
  for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) obj(c, rb(0.045, A, 0.045, 0.01), bois, { p: [a, A / 2, b], nom: 'pied' });
  return c;
}
function table(par, p, w, d, bois, h = ECHELLE.table) {
  const t = grp(par, p);
  obj(t, rb(w, 0.06, d, 0.02), bois, { p: [0, h - 0.03, 0], nom: 'plateau' });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) obj(t, rb(0.06, h - 0.06, 0.06, 0.012), bois, { p: [a * (w / 2 - 0.08), (h - 0.06) / 2, b * (d / 2 - 0.08)], nom: 'pied table' });
  return t;
}
function suspension(par, p, { teinte = 0xffcf8a, intensite = 4, abat = 0x3e5a52, portee = 8 } = {}) {
  const [x, y, z] = p;
  obj(par, new THREE.CylinderGeometry(0.006, 0.006, 3, 6), MAT.mat(0x222222), { p: [x, y + 1.5 + 0.12, z], ombre: false, nom: 'fil' });
  obj(par, new THREE.ConeGeometry(0.3, 0.22, 32, 1, true), new THREE.MeshStandardMaterial({ color: abat, roughness: 0.6, side: THREE.DoubleSide }), { p: [x, y + 0.06, z], ombre: false, nom: 'abat-jour' });
  obj(par, new THREE.SphereGeometry(0.07, 16, 12), MAT.lumiere(0xfff2cc, 5), { p: [x, y - 0.02, z], ombre: false, nom: 'ampoule' });
  const L = lumiereDouce(new THREE.PointLight(teinte, intensite, portee, 1.4), 1024, 7); L.position.set(x, y - 0.12, z); L.userData.eclaire = 0.35; par.add(L); return L;
}
function etagereLivres(par, p, w, h, bois) {
  const g = grp(par, p); const R = rng(7);
  obj(g, rb(w, h, 0.32, 0.02), bois, { p: [0, h / 2, 0], s: [1, 1, 1], nom: 'meuble' });
  const n = Math.round(h / 0.38);
  for (let k = 0; k < n; k++) {
    const y = 0.08 + k * (h - 0.1) / n; obj(g, rb(w - 0.06, 0.03, 0.3, 0.005), MAT.bois(0x7a5636), { p: [0, y, 0.04] });
    let x = -w / 2 + 0.06; while (x < w / 2 - 0.12) { const bw = 0.03 + R() * 0.04, bh = 0.18 + R() * 0.1;
      obj(g, rb(bw, bh, 0.2, 0.006), MAT.plastique([0xb8392b, 0x2f6fd6, 0xe0b54a, 0x55704a, 0x8a4fc2, 0xe8e0d0][Math.floor(R() * 6)]), { p: [x + bw / 2, y + 0.015 + bh / 2, 0.06] }); x += bw + 0.006; }
  }
  return g;
}
function plante(par, p, k = 1) {
  const g = grp(par, p); obj(g, new THREE.CylinderGeometry(0.16 * k, 0.12 * k, 0.3 * k, 24), MAT.beton(0xb9a48a, 0), { p: [0, 0.15 * k, 0], nom: 'pot' });
  const R = rng(3); for (let i = 0; i < 9; i++) { const a = i * 0.7, e = obj(g, new THREE.SphereGeometry(0.16 * k, 12, 10), MAT.mat(0x4f7a46), { p: [Math.cos(a) * 0.1 * k, (0.45 + R() * 0.35) * k, Math.sin(a) * 0.1 * k], s: [0.7, 1.4, 0.4], r: [R() - 0.5, a, (R() - 0.5) * 0.8] }); void e; }
  return g;
}

// ======================= Décors =======================
// Chaque décor : construit dans la scène, renvoie { teinte, cams: { nom: [pos, cible, fov] }, sol: fonction hauteur, places: {…} }.
export function studio(s, { fond = 0xd9d4c8 } = {}) {
  s.background = C(fond);
  obj(s, new THREE.PlaneGeometry(40, 40), MAT.mat(fond), { r: [-Math.PI / 2, 0, 0], nom: 'sol' });
  obj(s, new THREE.PlaneGeometry(40, 20), MAT.mat(C(fond).multiplyScalar(0.92).getHex()), { p: [0, 10, -6], nom: 'fond' });
  const L = lumiereDouce(new THREE.DirectionalLight(0xfff4e6, 1.4), 2048, 10); L.position.set(3, 8, 6); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); s.add(L, L.target);
  s.add(new THREE.HemisphereLight(0xffffff, 0x9a9488, 1.5));
  return { ambiance: 'jour' };
}

export function cuisine(s, { ciel = 'jour', places = null } = {}) {
  s.background = C(0x1d1812);
  const W = 6, D = 11, H = 2.8, zb = -2.4; const r = grp(s, [0, 0, zb + D / 2]);
  piece3(r, { w: W, d: D, h: H, mur: papierPeint('#d9cfae', '#cbbf98', W, H, 'losanges'), sol: carrelage('#b9673f', '#a85a36', W, D, 0.3) });
  // crédence carrelée + plans de travail + placards (le long du mur du fond)
  obj(s, new THREE.PlaneGeometry(4.2, 0.62), carrelage('#e8eef0', '#d8e4e6', 4.2, 0.62, 0.15), { p: [0.6, ECHELLE.plan + 0.31, zb + 0.005], ombre: false, nom: 'credence' });
  const facade = MAT.bois(0x6f8f86), plan = MAT.bois(0xc9a673);
  for (let i = 0; i < 6; i++) { const x = -1.35 + i * 0.66; obj(s, rb(0.64, ECHELLE.plan - 0.1, 0.58, 0.02), facade, { p: [x, (ECHELLE.plan - 0.1) / 2 + 0.06, zb + 0.3], nom: 'placard' });
    obj(s, rb(0.12, 0.02, 0.02, 0.008), MAT.metal(0xb5b0a4), { p: [x, ECHELLE.plan - 0.14, zb + 0.6], nom: 'poignee' }); }
  obj(s, rb(4.0, 0.05, 0.64, 0.015), plan, { p: [0.3, ECHELLE.plan, zb + 0.32], nom: 'plan de travail' });
  for (let i = 0; i < 4; i++) obj(s, rb(0.64, 0.6, 0.34, 0.02), facade, { p: [-0.7 + i * 0.66, 1.95, zb + 0.17], nom: 'placard haut' });
  // évier (métal) et robinet
  obj(s, rb(0.6, 0.04, 0.44, 0.02), MAT.metal(0xc4c8cc), { p: [1.0, ECHELLE.plan + 0.02, zb + 0.32], nom: 'evier' });
  const rob = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 20, Math.PI), MAT.metal(0xc4c8cc)); rob.position.set(1.0, ECHELLE.plan + 0.14, zb + 0.12); rob.castShadow = true; s.add(rob);
  obj(s, new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10), MAT.metal(0xc4c8cc), { p: [0.9, ECHELLE.plan + 0.07, zb + 0.12] });
  // réfrigérateur (émail, plastique) à gauche
  obj(s, rb(0.7, 1.75, 0.66, 0.08), MAT.plastique(0xe9e4d6), { p: [-2.15, 0.875, zb + 0.34], nom: 'frigo' });
  obj(s, rb(0.04, 0.4, 0.04, 0.015), MAT.metal(0xb5b0a4), { p: [-1.86, 1.1, zb + 0.69] });
  // casseroles suspendues (métal) + bocaux (verre) + bouilloire (plastique)
  obj(s, new THREE.CylinderGeometry(0.012, 0.012, 1.6, 8), MAT.metal(0x6a6a6a), { p: [0.6, 1.5, zb + 0.06], r: [0, 0, Math.PI / 2], nom: 'barre' }); for (const x of [-0.18, 1.38]) obj(s, rb(0.03, 0.03, 0.06, 0.01), MAT.metal(0x6a6a6a), { p: [x, 1.5, zb + 0.03], nom: 'support barre' });
  for (const [x, r] of [[0.0, 0.13], [0.35, 0.11], [0.68, 0.15], [1.05, 0.1]]) { const yb = 1.3 - r * 0.45;
    obj(s, new THREE.CylinderGeometry(r, r * 0.9, r * 0.9, 24), MAT.metal(x === 0.35 ? 0xb87333 : 0x9aa0a6), { p: [x, yb, zb + 0.08 + r], nom: 'casserole' });
    obj(s, new THREE.CylinderGeometry(0.008, 0.008, 1.5 - (yb + r * 0.45) + 0.02, 6), MAT.metal(0x6a6a6a), { p: [x, (1.5 + yb + r * 0.45) / 2, zb + 0.08 + r * 0.3], nom: 'crochet' });
    obj(s, rb(0.02, 0.02, r * 0.75, 0.005), MAT.metal(0x6a6a6a), { p: [x, yb + r * 0.45, zb + 0.08 + r * 0.6], nom: 'crochet' }); }
  for (const [x, c] of [[-0.6, 0xe0b54a], [-0.4, 0xb8392b], [-0.22, 0x55704a]]) { obj(s, new THREE.CylinderGeometry(0.07, 0.07, 0.2, 20), MAT.verre(), { p: [x, ECHELLE.plan + 0.125, zb + 0.18], nom: 'bocal' });
    obj(s, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), MAT.mat(c), { p: [x, ECHELLE.plan + 0.085, zb + 0.18] }); obj(s, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20), MAT.bois(0xc9a673), { p: [x, ECHELLE.plan + 0.24, zb + 0.18] }); }
  obj(s, new THREE.SphereGeometry(0.13, 20, 14), MAT.plastique(0xc0473a), { p: [1.6, ECHELLE.plan + 0.14, zb + 0.3], s: [1, 0.9, 1], nom: 'bouilloire' });
  fenetre(s, { p: [2.0, 1.75, zb + 0.01], w: 0.9, h: 0.9, ciel, rideaux: 0xe9e0c8 });
  // table et trois chaises, bols
  const bois = MAT.bois(0x9a7048), tz = 0.15;
  // places de côté tournées de 35° vers la caméra (mise en scène de face, comme la référence)
  table(s, [0, 0, tz], 1.25, 0.9, bois);
  const PL = places ? places.map(([x, z, ry]) => [x, tz + z, ry]) : [[-0.84, tz + 0.12, 1.0], [0, tz - 0.68, 0], [0.84, tz + 0.12, -1.0]];
  const ch = PL.map(([x, z, ry]) => chaise(s, [x, 0, z], ry, bois));
  for (const [x, z] of [[-0.38, tz + 0.05], [0, tz - 0.22], [0.38, tz + 0.05]]) { obj(s, new THREE.SphereGeometry(0.12, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.6, side: THREE.DoubleSide }), { p: [x, ECHELLE.table + 0.12, z], nom: 'bol' });
    obj(s, new THREE.CircleGeometry(0.1, 24), MAT.mat(0xd98a3c), { p: [x, ECHELLE.table + 0.09, z], r: [-Math.PI / 2, 0, 0], ombre: false }); }
  obj(s, new THREE.CylinderGeometry(0.05, 0.04, 0.22, 16), MAT.verre(0xd8efe6), { p: [0.15, ECHELLE.table + 0.11, tz + 0.25], nom: 'carafe' });
  const L = suspension(s, [0, 2.15, tz], { intensite: 3.2 });
  const sun = lumiereDouce(new THREE.DirectionalLight(ciel === 'nuit' ? 0x6a7ab8 : 0xcfe0ff, ciel === 'nuit' ? 0.25 : 0.9), 2048, 10);
  sun.position.set(3, 4, 3); sun.target.position.set(0, 0.5, -1); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(0xf3e8d2, 0x6a5440, ciel === 'nuit' ? 0.45 : 1.0));
  void L; void ch;
  return { ambiance: ciel === 'nuit' ? 'soir' : 'interieur', plafond: H, places: { table: PL, tableY: ECHELLE.table },
    cams: { large: [[0, 1.55, 4.6], [0, 0.95, -0.6], 44], face: [[0.2, 1.2, 3.6], [0, 1.0, 0], 34] } };
}

export function salon(s, { ciel = 'jour' } = {}) {
  s.background = C(0x1d1812);
  const W = 7, D = 11, H = 2.8, zb = -2.6; const r = grp(s, [0, 0, zb + D / 2]);
  piece3(r, { w: W, d: D, h: H, mur: papierPeint('#a9b59a', '#9aa78b', W, H, 'rayures'), sol: parquet('#8a5a36', W, D) });
  // tapis, canapé (tissu), fauteuil, table basse (verre + métal), lampadaire, bibliothèque, télé (plastique), plante (béton)
  obj(s, rb(3.0, 0.015, 2.0, 0.005), MAT.tissu(0x8e3b3b, 'tapis', [1, 1]), { p: [0, 0.008, -0.6], nom: 'tapis' });
  const can = grp(s, [0, 0, -1.75]), tis = MAT.tissu(0x3f6f8f, null, [2, 1]);
  obj(can, rb(2.1, 0.22, 0.8, 0.08), tis, { p: [0, 0.18, 0], nom: 'canape' }); obj(can, rb(2.1, 0.5, 0.22, 0.08), tis, { p: [0, 0.5, -0.33], nom: 'dossier canape' });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) obj(can, new THREE.CylinderGeometry(0.03, 0.025, 0.07, 10), MAT.bois(0x3a2a1e), { p: [a * 0.95, 0.035, b * 0.32], nom: 'pied canape' });
  for (const sx of [-1, 1]) obj(can, rb(0.22, 0.42, 0.8, 0.08), tis, { p: [sx * 1.0, 0.35, 0], nom: 'accoudoir' });
  for (const sx of [-1, 0, 1]) obj(can, rb(0.66, 0.1, 0.64, 0.05), MAT.tissu(0x4a7c9c), { p: [sx * 0.67, ECHELLE.canape - 0.03, 0.05], nom: 'coussin' });
  obj(can, rb(0.4, 0.34, 0.12, 0.06), MAT.tissu(0xe0b54a, 'carreaux', [1, 1]), { p: [-0.7, 0.55, -0.2], r: [-0.2, 0.2, 0.1], nom: 'coussin deco' });
  const tb = grp(s, [0, 0, -0.55]);
  obj(tb, rb(1.1, 0.025, 0.6, 0.01), MAT.verre(0xcfe6ea), { p: [0, 0.32, 0], nom: 'plateau verre' });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) obj(tb, new THREE.CylinderGeometry(0.015, 0.015, 0.31, 10), MAT.metal(0x2e2e30), { p: [a * 0.5, 0.155, b * 0.26], nom: 'pied metal' });
  obj(tb, new THREE.CylinderGeometry(0.05, 0.045, 0.1, 18), MAT.plastique(0xe9e4d6), { p: [0.25, 0.385, 0.05], nom: 'tasse' });
  obj(tb, rb(0.22, 0.03, 0.3, 0.005), MAT.mat(0xb8392b), { p: [-0.2, 0.35, -0.05], r: [0, 0.3, 0], nom: 'magazine' });
  const fa = grp(s, [-2.3, 0, -0.9], 0.6), tf = MAT.tissu(0x9c6b3e, 'carreaux', [1, 1]);
  obj(fa, rb(0.8, 0.3, 0.75, 0.08), tf, { p: [0, 0.2, 0] }); obj(fa, rb(0.8, 0.55, 0.2, 0.08), tf, { p: [0, 0.55, -0.3] });
  for (const sx of [-1, 1]) obj(fa, rb(0.16, 0.38, 0.75, 0.06), tf, { p: [sx * 0.36, 0.38, 0] });
  const lp = grp(s, [2.4, 0, -1.8]);
  obj(lp, new THREE.CylinderGeometry(0.16, 0.18, 0.03, 24), MAT.metal(0x2e2e30), { p: [0, 0.015, 0] });
  obj(lp, new THREE.CylinderGeometry(0.014, 0.014, 1.5, 10), MAT.metal(0x2e2e30), { p: [0, 0.76, 0] });
  obj(lp, new THREE.CylinderGeometry(0.17, 0.26, 0.3, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0e2c0, roughness: 1, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.6 }), { p: [0, 1.6, 0], ombre: false, nom: 'abat-jour' });
  const Ll = lumiereDouce(new THREE.PointLight(0xffc98a, 2.6, 7, 1.4), 1024, 7); Ll.position.set(2.4, 1.45, -1.8); Ll.userData.eclaire = 0.3; s.add(Ll);
  etagereLivres(s, [-2.55, 0, zb + 0.2], 1.2, 1.9, MAT.bois(0x6e4a2e));
  const tv = grp(s, [2.2, 0, zb + 0.35]);
  obj(tv, rb(1.2, 0.45, 0.42, 0.02), MAT.bois(0x6e4a2e), { p: [0, 0.225, 0], nom: 'meuble tv' });
  obj(tv, rb(0.9, 0.55, 0.06, 0.02), MAT.plastique(0x1d1f24), { p: [0, 0.78, 0], nom: 'tele' });
  obj(tv, new THREE.PlaneGeometry(0.82, 0.47), new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.2, metalness: 0.2 }), { p: [0, 0.78, 0.032], ombre: false });
  plante(s, [-1.6, 0, -2.25], 1.1);
  fenetre(s, { p: [0.6, 1.6, zb + 0.01], w: 1.3, h: 1.25, ciel, rideaux: 0xc9a24f });
  cadreTableau(s, [-0.9, 1.75, zb + 0.03], 0.6, 0.45, (g, w, h) => { g.fillStyle = '#e9dfc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d7d8c'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.35, h * 0.35); g.lineTo(w * 0.6, h * 0.7); g.lineTo(w * 0.8, h * 0.45); g.lineTo(w, h); g.fill(); g.fillStyle = '#e0b54a'; g.beginPath(); g.arc(w * 0.75, h * 0.25, 18, 0, 7); g.fill(); });
  const sun = lumiereDouce(new THREE.DirectionalLight(ciel === 'nuit' ? 0x6a7ab8 : 0xd8e6ff, ciel === 'nuit' ? 0.2 : 0.8), 2048, 10);
  sun.position.set(-2, 4, 4); sun.target.position.set(0, 0.5, -1); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(0xf1e6d0, 0x5a4634, ciel === 'nuit' ? 0.4 : 1.05));
  const Lc = lumiereDouce(new THREE.PointLight(0xffe0b0, 1.6, 8, 1.6), 1024, 7); Lc.position.set(-0.5, 2.5, 0.8); Lc.userData.eclaire = 0.2; s.add(Lc);
  return { ambiance: 'interieur', plafond: H, cams: { large: [[0, 1.45, 4.4], [0, 0.95, -1.0], 46], face: [[0, 1.2, 3.4], [0, 0.95, -0.5], 36] } };
}

export function chambre(s, { ciel = 'jour' } = {}) {
  s.background = C(0x1d1812);
  const W = 5.5, D = 10, H = 2.7, zb = -2.4; const r = grp(s, [0, 0, zb + D / 2]);
  piece3(r, { w: W, d: D, h: H, mur: papierPeint('#c9b8d6', '#b9a6c9', W, H, 'fleurs'), sol: parquet('#a07048', W, D) });
  obj(s, rb(2.0, 0.015, 1.3, 0.005), MAT.tissu(0x5d7d8c, 'tapis'), { p: [0.2, 0.008, -0.2], nom: 'tapis' });
  // lit : cadre bois, matelas, couette (tissu), oreiller
  const lit = grp(s, [0.9, 0, -1.35]);
  obj(lit, rb(1.3, 0.26, 2.0, 0.04), MAT.bois(0x8a5a36), { p: [0, 0.13, 0], nom: 'cadre lit' });
  obj(lit, rb(1.32, 0.95, 0.08, 0.04), MAT.bois(0x8a5a36), { p: [0, 0.48, -1.0], nom: 'tete de lit' });
  obj(lit, rb(1.22, 0.14, 1.9, 0.06), MAT.tissu(0xf2ece0), { p: [0, 0.32, 0], nom: 'matelas' });
  obj(lit, rb(1.3, 0.12, 1.4, 0.06), MAT.tissu(0xd9822b, 'carreaux', [2, 2]), { p: [0, 0.4, 0.3], nom: 'couette' });
  obj(lit, rb(0.75, 0.14, 0.38, 0.07), MAT.tissu(0xffffff), { p: [0, 0.46, -0.7], nom: 'oreiller' });
  const cn = grp(s, [-0.05, 0, -2.0]); obj(cn, rb(0.45, 0.45, 0.4, 0.02), MAT.bois(0x8a5a36), { p: [0, 0.225, 0], nom: 'chevet' });
  obj(cn, new THREE.CylinderGeometry(0.06, 0.08, 0.04, 18), MAT.plastique(0x2f6fd6), { p: [0, 0.47, 0] });
  obj(cn, new THREE.CylinderGeometry(0.012, 0.012, 0.25, 8), MAT.metal(0xb5b0a4), { p: [0, 0.6, 0] });
  obj(cn, new THREE.CylinderGeometry(0.09, 0.14, 0.14, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 1, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: ciel === 'nuit' ? 1.2 : 0.3 }), { p: [0, 0.74, 0], ombre: false, nom: 'lampe chevet' });
  const Lc = lumiereDouce(new THREE.PointLight(0xffc98a, ciel === 'nuit' ? 2.2 : 0.8, 6, 1.5), 1024, 7); Lc.position.set(-0.05, 0.85, -1.9); Lc.userData.eclaire = 0.35; s.add(Lc);
  // armoire, bureau + chaise, poster, fenêtre
  const ar = grp(s, [-2.2, 0, -1.7], Math.PI / 2);
  obj(ar, rb(1.1, 1.9, 0.55, 0.03), MAT.bois(0xb08050), { p: [0, 0.95, 0], nom: 'armoire' });
  for (const sx of [-1, 1]) obj(ar, rb(0.03, 0.14, 0.03, 0.01), MAT.metal(0xc9a24f), { p: [sx * 0.06, 1.0, 0.29] });
  const bu = grp(s, [-1.0, 0, zb + 0.35]); obj(bu, rb(1.0, 0.04, 0.55, 0.01), MAT.bois(0xd9b88a), { p: [0, ECHELLE.table, 0], nom: 'bureau' });
  for (const sx of [-1, 1]) obj(bu, rb(0.04, ECHELLE.table, 0.5, 0.01), MAT.metal(0xe9e4d6), { p: [sx * 0.46, ECHELLE.table / 2, 0] });
  obj(bu, rb(0.3, 0.03, 0.22, 0.005), MAT.plastique(0x2a2a30), { p: [0.1, ECHELLE.table + 0.035, 0.05], nom: 'ordinateur' });
  chaise(s, [-1.0, 0, zb + 0.85], Math.PI, MAT.bois(0xd9b88a));
  cadreTableau(s, [-1.0, 1.6, zb + 0.03], 0.5, 0.7, (g, w, h) => { g.fillStyle = '#20304a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2d46b'; g.beginPath(); g.arc(w / 2, h * 0.35, w * 0.2, 0, 7); g.fill(); g.fillStyle = '#e8735a'; g.fillRect(w * 0.15, h * 0.7, w * 0.7, h * 0.12); });
  fenetre(s, { p: [1.4, 1.65, zb + 0.01], w: 1.0, h: 1.0, ciel, rideaux: 0x8a4fc2 });
  const sun = lumiereDouce(new THREE.DirectionalLight(ciel === 'nuit' ? 0x5a6aa8 : 0xd8e6ff, ciel === 'nuit' ? 0.25 : 0.8), 2048, 10);
  sun.position.set(2, 4, 4); sun.target.position.set(0, 0.5, -1); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(ciel === 'nuit' ? 0x8a96c8 : 0xf1e6d0, 0x4a3a2c, ciel === 'nuit' ? 0.35 : 1.0));
  return { ambiance: ciel === 'nuit' ? 'nuit' : 'interieur', plafond: H, cams: { large: [[0, 1.4, 4.0], [0, 0.85, -1.0], 46] } };
}

function immeuble(s, x, z, { w, etages, mur, seed, nuit = false, rdc = null }) {
  const R = rng(seed), hE = 1.15, h = etages * hE + 0.3, g = grp(s, [x, 0, z]);
  obj(g, rb(w, h, 1.4, 0.03), MAT.beton(mur, 0), { p: [0, h / 2, 0], nom: 'facade' });
  obj(g, rb(w + 0.2, 0.12, 1.55, 0.02), MAT.beton(0x8f8a80, 0), { p: [0, h, 0] });
  obj(g, new THREE.ConeGeometry(w * 0.72, 0.9, 4, 1), MAT.mat(0x4f5763), { p: [0, h + 0.45, 0], r: [0, Math.PI / 4, 0], s: [1, 1, 0.55] });
  const nf = Math.max(1, Math.floor((w - 0.3) / 0.75));
  for (let e = rdc ? 1 : 0; e < etages; e++) for (let i = 0; i < nf; i++) {
    const fx = -w / 2 + (i + 0.5) * (w / nf), fy = 0.6 + e * hE, lit = nuit ? R() < 0.45 : R() < 0.12;
    obj(g, new THREE.PlaneGeometry(0.42, 0.62), lit ? MAT.lumiere(0xffd89a, nuit ? 1.6 : 1.0) : MAT.mat(nuit ? 0x1a2238 : 0x3a4a5e), { p: [fx, fy, 0.705], ombre: false, nom: 'fenetre' });
    obj(g, rb(0.5, 0.06, 0.1, 0.01), MAT.beton(0xe6e0d2, 0), { p: [fx, fy - 0.34, 0.72] });
    for (const sx of [-1, 1]) obj(g, rb(0.16, 0.64, 0.03, 0.01), MAT.bois(0x55704a), { p: [fx + sx * 0.3, fy, 0.715] });
  }
  if (rdc) { // rez-de-chaussée commerçant : vitrine (verre), store (tissu), enseigne
    obj(g, new THREE.PlaneGeometry(w * 0.7, 0.85), nuit ? MAT.lumiere(0xffe0a8, 1.2) : MAT.mat(0x5a6a72), { p: [0, 0.6, 0.705], ombre: false, nom: 'vitrine' });
    obj(g, new THREE.PlaneGeometry(w * 0.7, 0.85), MAT.verre(), { p: [0, 0.6, 0.72], ombre: false });
    const st = obj(g, rb(w * 0.8, 0.04, 0.6, 0.01), MAT.tissu(rdc, 'rayures', [3, 1]), { p: [0, 1.2, 0.95], r: [0.35, 0, 0], nom: 'store' }); void st;
  }
  return g;
}
function reverbere(s, p, { nuit = false } = {}) {
  const g = grp(s, p); const m = MAT.metal(0x2e3236);
  obj(g, new THREE.CylinderGeometry(0.06, 0.08, 0.2, 14), m, { p: [0, 0.1, 0] });
  obj(g, new THREE.CylinderGeometry(0.035, 0.045, 2.9, 12), m, { p: [0, 1.55, 0], nom: 'reverbere' });
  obj(g, new THREE.ConeGeometry(0.2, 0.25, 6, 1), m, { p: [0, 3.15, 0], r: [Math.PI, 0, 0] });
  obj(g, new THREE.CylinderGeometry(0.11, 0.08, 0.22, 6), nuit ? MAT.lumiere(0xffe0a0, 4) : MAT.verre(0xf2ead2), { p: [0, 2.94, 0], ombre: false, nom: 'lanterne' });
  if (nuit) { const L = lumiereDouce(new THREE.PointLight(0xffc77a, 9, 9, 1.5), 1024, 6); L.position.set(p[0], 2.75, p[2]); L.userData.eclaire = 0.9; s.add(L); }
  return g;
}
export function rue(s, { nuit = false } = {}) {
  s.background = nuit ? C(0x101a36) : C(0xbfc8d0); s.fog = new THREE.Fog(nuit ? 0x101a36 : 0xbfc8d0, 10, 40);
  // chaussée (asphalte), trottoir (dalles de béton), bordure
  obj(s, new THREE.PlaneGeometry(80, 8), MAT.beton(0x55575a, 0), { p: [0, 0, -12], r: [-Math.PI / 2, 0, 0], nom: 'chaussee' });
  const tro = obj(s, new THREE.BoxGeometry(80, 0.08, 18), MAT.beton(0xb3aea4, 1), { p: [0, 0.04, 1.0], nom: 'trottoir' }); // place piétonne : tout le mobilier y est posé
  tro.material = tro.material.clone(); tro.material.map = tro.material.map.clone(); tro.material.map.repeat.set(80 / 1.2, 18 / 1.2); tro.material.map.needsUpdate = true;
  obj(s, rb(80, 0.1, 0.25, 0.02), MAT.beton(0x9a958c, 0), { p: [0, 0.05, -8.0], nom: 'bordure' });
  obj(s, new THREE.PlaneGeometry(80, 0.12), MAT.mat(0xe8e2d0), { p: [0, 0.005, -10.8], r: [-Math.PI / 2, 0, 0], ombre: false });
  // le trottoir est surélevé de 8 cm : sol des personnages à y = 0,08 (voir places)
  const walls = [0xa9a49a, 0x9aa3ad, 0xc4b39a, 0x8f9a9a, 0xb7b3a8, 0x9ca7b4];
  let x = -9; for (let i = 0; i < 8; i++) { const w = 2.3 + (i % 3) * 0.5; immeuble(s, x + w / 2, -13.2, { w, etages: 3 + (i % 2), mur: walls[i % 6], seed: i + 5, nuit, rdc: i % 3 === 1 ? [0xb8392b, 0x2f6fd6, 0x55704a][i % 3] : null }); x += w + 0.05; }
  // banc (bois + métal), poubelle (plastique), arrêt de bus (verre + métal), arbres, réverbères
  const bz = -1.4, banc = grp(s, [-1.2, 0.08, bz]);
  for (let i = 0; i < 3; i++) obj(banc, rb(1.6, 0.04, 0.12, 0.01), MAT.bois(0x8a5a36), { p: [0, ECHELLE.assise, -0.15 + i * 0.14], nom: 'banc' });
  for (let i = 0; i < 2; i++) obj(banc, rb(1.6, 0.1, 0.04, 0.01), MAT.bois(0x8a5a36), { p: [0, ECHELLE.assise + 0.2 + i * 0.14, -0.24], r: [-0.15, 0, 0] });
  for (const sx of [-1, 1]) { obj(banc, rb(0.05, ECHELLE.assise, 0.4, 0.01), MAT.metal(0x2e3236), { p: [sx * 0.7, ECHELLE.assise / 2, 0], nom: 'pied banc' });
    obj(banc, rb(0.05, 0.42, 0.05, 0.01), MAT.metal(0x2e3236), { p: [sx * 0.7, ECHELLE.assise + 0.2, -0.24], r: [-0.15, 0, 0], nom: 'montant banc' }); }
  const pb = grp(s, [1.0, 0.08, -1.5]); obj(pb, new THREE.CylinderGeometry(0.22, 0.19, 0.7, 24), MAT.plastique(0x2f7a4e), { p: [0, 0.35, 0], nom: 'poubelle' });
  obj(pb, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), MAT.plastique(0x25653f), { p: [0, 0.72, 0] });
  const ab = grp(s, [3.4, 0.08, -2.4]);
  for (const sx of [-1, 1]) obj(ab, new THREE.CylinderGeometry(0.03, 0.03, 2.2, 10), MAT.metal(0x6a7078), { p: [sx * 0.9, 1.1, 0] });
  obj(ab, rb(1.9, 0.06, 0.9, 0.02), MAT.metal(0x6a7078), { p: [0, 2.22, 0.3] });
  obj(ab, new THREE.PlaneGeometry(1.8, 1.7), MAT.verre(), { p: [0, 1.15, 0], ombre: false, nom: 'abri verre' });
  obj(ab, new THREE.PlaneGeometry(0.6, 0.9), MAT.texte(tex(128, 192, (g, W, H) => { g.fillStyle = '#e8735a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.fillText('BUS', 22, 70); g.fillRect(20, 100, 88, 8); g.fillRect(20, 120, 60, 8); })), { p: [0.5, 1.3, 0.02], ombre: false });
  for (const [tx, tz] of [[-4.2, -1.8], [5.8, -1.7]]) { const t = grp(s, [tx, 0.08, tz]);
    obj(t, new THREE.CylinderGeometry(0.09, 0.13, 2.0, 10), MAT.bois(0x5a4030), { p: [0, 1.0, 0], nom: 'tronc' });
    const R = rng(tx * 10 | 0); for (let i = 0; i < 6; i++) obj(t, new THREE.SphereGeometry(0.55 + R() * 0.2, 16, 12), MAT.mat(nuit ? 0x2e4a3a : 0x6a8f4e), { p: [(R() - 0.5) * 0.9, 2.3 + R() * 0.7, (R() - 0.5) * 0.6] }); }
  for (const rx of [-3.0, 2.2]) reverbere(s, [rx, 0.08, -0.7], { nuit });
  if (nuit) {
    const moon = obj(s, new THREE.CircleGeometry(0.9, 32), MAT.lumiere(0xf2ecd8, 1.2), { p: [-6, 9.5, -25], ombre: false, nom: 'lune' }); moon.userData.float = true;
    const L = lumiereDouce(new THREE.DirectionalLight(0x8a9ad8, 0.35), 2048, 10); L.position.set(-4, 9, 6); L.target.position.set(0, 0, -3); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(L, L.target);
    s.add(new THREE.HemisphereLight(0x4a5a9a, 0x1a1a24, 0.7));
  } else {
    const L = lumiereDouce(new THREE.DirectionalLight(0xfff1dc, 1.5), 2048, 10); L.position.set(4, 9, 6); L.target.position.set(0, 0, -3); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(L, L.target);
    s.add(new THREE.HemisphereLight(0xdfe6ee, 0x6a6458, 1.5));
  }
  return { ambiance: nuit ? 'nuit' : 'jour', sol: 0.08, banc: { x: -1.2, z: bz, y: 0.08 + ECHELLE.assise },
    cams: { large: [[0, 1.5, 5.2], [0, 1.2, -2], 46], face: [[0, 1.2, 3.2], [0, 1.0, -1], 36] } };
}

// Planche de matières : six présentoirs (bois, métal, tissu, verre, béton, plastique) avec deux objets chacun.
export function presentoir(s, { ciel = 'interieur' } = {}) {
  s.background = C(0x2a2622);
  obj(s, new THREE.PlaneGeometry(20, 20), MAT.mat(0x8f8676), { r: [-Math.PI / 2, 0, 0], nom: 'sol' });
  obj(s, new THREE.PlaneGeometry(20, 8), papierPeint('#cfc6b2', '#c2b9a3', 20, 8, 'rayures'), { p: [0, 4, -1.6], nom: 'mur' });
  const lignes = [
    ['bois', (g) => { obj(g, rb(0.5, 0.36, 0.4, 0.03), MAT.bois(0xa87a4a), { p: [-0.18, 0.18, 0] }); obj(g, rb(0.12, 0.7, 0.12, 0.02), MAT.bois(0x7a5232), { p: [0.3, 0.35, 0.05] }); }],
    ['metal', (g) => { obj(g, new THREE.CylinderGeometry(0.2, 0.18, 0.22, 32), MAT.metal(0x9aa0a6), { p: [-0.16, 0.11, 0] }); obj(g, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 16), MAT.metal(0xb87333), { p: [0.3, 0.35, 0] }); obj(g, new THREE.TorusGeometry(0.12, 0.03, 12, 28), MAT.metal(0xc9a24f), { p: [0.05, 0.13, 0.25], r: [Math.PI / 2, 0, 0] }); }],
    ['tissu', (g) => { obj(g, rb(0.5, 0.18, 0.5, 0.08), MAT.tissu(0x8e3b3b, 'carreaux'), { p: [-0.12, 0.09, 0] }); obj(g, rb(0.4, 0.3, 0.12, 0.06), MAT.tissu(0x3f6f8f, 'rayures'), { p: [0.18, 0.33, -0.05], r: [-0.25, 0.3, 0] }); }],
    ['verre', (g) => { obj(g, new THREE.CylinderGeometry(0.08, 0.1, 0.42, 24), MAT.verre(0xc8e8d8), { p: [-0.18, 0.21, 0] }); obj(g, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 16), MAT.verre(0xc8e8d8), { p: [-0.18, 0.48, 0] }); obj(g, new THREE.SphereGeometry(0.16, 24, 18), MAT.verre(), { p: [0.22, 0.16, 0.05] }); }],
    ['beton', (g) => { obj(g, rb(0.5, 0.3, 0.35, 0.02), MAT.beton(0xa3a09a, 1), { p: [-0.12, 0.15, 0] }); obj(g, new THREE.CylinderGeometry(0.13, 0.13, 0.75, 20), MAT.beton(0xb3aea4, 0), { p: [0.3, 0.375, -0.05] }); }],
    ['plastique', (g) => { obj(g, new THREE.CylinderGeometry(0.2, 0.15, 0.32, 28), MAT.plastique(0x2f6fd6), { p: [-0.16, 0.16, 0] }); obj(g, rb(0.22, 0.22, 0.22, 0.06), MAT.plastique(0xe0b54a), { p: [0.24, 0.11, 0.05] }); obj(g, new THREE.SphereGeometry(0.1, 20, 14), MAT.plastique(0xc0473a), { p: [0.24, 0.32, 0.05] }); }],
  ];
  lignes.forEach(([nom, f], i) => { const x = (i % 3 - 1) * 1.25, z = i < 3 ? -0.9 : 0.3, g = grp(s, [x, 0.3, z]);
    obj(s, rb(1.0, 0.3, 0.8, 0.03), MAT.mat(0xd9d2c2), { p: [x, 0.15, z], nom: 'socle' });
    const lab = obj(s, new THREE.PlaneGeometry(0.7, 0.14), MAT.texte(tex(512, 100, (c, W, H) => { c.fillStyle = '#2a2420'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2ead8'; c.font = '700 62px Fraunces, serif'; c.textAlign = 'center'; c.fillText({ bois: 'Bois', metal: 'Métal', tissu: 'Tissu', verre: 'Verre', beton: 'Béton', plastique: 'Plastique' }[nom], W / 2, 72); })), { p: [x, 0.15, z + 0.405], ombre: false }); void lab;
    f(g); });
  if (ciel === 'jour') { const L = lumiereDouce(new THREE.DirectionalLight(0xfff1dc, 1.6), 2048, 10); L.position.set(3, 7, 5); Object.assign(L.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); s.add(L, L.target); s.add(new THREE.HemisphereLight(0xdfe6ee, 0x6a6458, 1.3)); }
  else if (ciel === 'nuit') { const L = lumiereDouce(new THREE.PointLight(0xffc77a, 6, 8, 1.5), 1024, 6); L.position.set(0.5, 2.4, 1.2); s.add(L); s.add(new THREE.HemisphereLight(0x4a5a9a, 0x1a1a24, 0.6)); }
  else { const L = lumiereDouce(new THREE.PointLight(0xffc98a, 5, 9, 1.4), 1024, 7); L.position.set(0, 2.6, 0.8); s.add(L); const W = lumiereDouce(new THREE.DirectionalLight(0xcfe0ff, 0.6), 2048, 10); W.position.set(-3, 4, 4); Object.assign(W.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); s.add(W, W.target); s.add(new THREE.HemisphereLight(0xf3e8d2, 0x6a5440, 0.9)); }
  return { ambiance: ciel, cams: { large: [[0, 2.3, 4.2], [0, 0.35, -0.3], 38] } };
}

export const DECORS = { studio, cuisine, salon, chambre, rue, presentoir };
