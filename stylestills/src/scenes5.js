// Test « La ville qui se cache » : adaptation du concept d'une vidéo US (zombies + 100 bunkers) dans la charte.
// Personnages registre doux (tête ronde), zombies registre menace (ombrage dur, yeux lumineux, dents 3D).
import * as THREE from 'three';
import { part, limb, tube, toon, soft, flat, rng, setShading, makeGrad, faceTexture, glow, mat as regMat } from './lib.js';
import { human, canvasTex, rbox, skyTex, INK, shade } from './build.js';
import { townHouse, softLight, checker, mat } from './scenes2.js';
import { face, hair, expr, drawFace, bandage, sunglasses } from './charte.js';

export const hard = (c, o = {}) => regMat(c, 'menace', o);
export const cam = (pos, look, fov, up) => { const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 400); if (up) c.up.set(...up); c.position.set(...pos); c.lookAt(...look); return c; };
export const onSphere = (r, lon, lat, k = 1) => [r * k * Math.sin(lon) * Math.cos(lat), r * k * Math.sin(lat), r * k * Math.cos(lon) * Math.cos(lat)];
export const POST = (bloom = 0.5) => ({ ao: 0.9, bloom, grain: 0.04 });

// ---------- Le héros (« moi ») : gilet orange à bandes, pansement sur la joue ----------
export function heroFace(o) {
  const { mood = 'calm', skin = '#e9c9a6', ...over } = o, P = expr(mood, over);
  return (f) => { drawFace(f, P, { skin }); bandage(f, P); };
}
export function hero(s, { p = [0, 0, 0], ry = 0, scale = 1, mood = 'blase', look = [0, 0], armL, armR } = {}) {
  const r = human(s, { p, ry, scale, coat: 0xec7426, pants: 0x26324f, shoes: 0x2a2320, hair: 0x1b1714, hairStyle: 'spiky', seed: 5, buttons: false,
    armL, armR, face: heroFace({ mood, look }) });
  for (const [y, rad] of [[0.55, 0.385], [0.8, 0.345]]) part(r.g, new THREE.TorusGeometry(rad, 0.028, 8, 48), soft(0xd9dde0), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], o: 0 });
  return r;
}

// ---------- Les zombies (registre menace) ----------
export const OUTFITS = [
  { shirt: 0x6f7680, tie: 0x3a2f6a },  // employé de bureau
  { shirt: 0xd4dc4a, band: 0x9aa0a6 },  // gilet de chantier
  { shirt: 0x2f5f8f },                  // sweat
  { shirt: 0x7fb8b0 },                  // blouse d'infirmier
  { shirt: 0x9a3a32 },                  // chemise rouge
  { shirt: 0x4a4038 },                  // manteau
];
// verts saturés : restent verts sous les lampes sodium (les verts grisés viraient au beige)
export const ZSKINS = [0x6fa85a, 0x7cb463, 0x5f9a58, 0x88b466];
export function zombieFace(f) {
  for (const sx of [-1, 1]) {
    f.ell(sx * 0.27, 0.0, 0.2, 0.17, 'rgba(38,50,32,0.7)');
    f.ell(sx * 0.27, 0.0, 0.135, 0.115, '#e6e2c4', INK, 0.035);
    f.path([[sx * 0.11, 0.16], [sx * 0.44, 0.26]], { lw: 0.055 });
  }
  f.path([[-0.17, -0.235], [0.17, -0.225], [0.12, -0.37], [0, -0.41], [-0.13, -0.36]], { fill: '#2a0b0e', lw: 0.03, close: true });
  f.path([[0.36, -0.12], [0.52, 0.14]], { lw: 0.016, stroke: '#3b2a22' });
  for (let i = 0; i < 4; i++) { const t = 0.15 + i * 0.22, lo = 0.36 + 0.16 * t, la = -0.12 + 0.26 * t; f.path([[lo - 0.035, la + 0.02], [lo + 0.035, la - 0.02]], { lw: 0.012, stroke: '#3b2a22' }); }
  f.ell(-0.52, 0.32, 0.07, 0.05, 'rgba(70,92,52,0.55)');
  f.ell(0.15, 0.42, 0.05, 0.04, 'rgba(70,92,52,0.5)');
}
export function zombie(parent, { p, ry = 0, scale = 1, seed = 1, outfit, skin, reach = true, eyes = 3 }) {
  const R = rng(seed);
  const o = outfit || OUTFITS[seed % OUTFITS.length];
  const sk = skin || ZSKINS[seed % ZSKINS.length];
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; g.scale.setScalar(scale); g.userData.actor = 'zombie'; parent.add(g);
  const body = new THREE.Group(); body.rotation.x = 0.06 + R() * 0.06; body.rotation.z = (R() - 0.5) * 0.08; g.add(body);
  for (const sx of [-1, 1]) {
    limb(body, [sx * 0.13, 0.12, 0], [sx * 0.13, 0.42, 0], 0.075, hard(0x2a2d36));
    part(body, new THREE.SphereGeometry(0.12, 20, 14), hard(0x2a2320), { p: [sx * 0.14, 0.07, 0.05], s: [0.85, 0.55, 1.25] });
  }
  const prof = [[0.001, 0.33], [0.36, 0.33], [0.42, 0.36], [0.41, 0.42], [0.35, 0.72], [0.3, 0.98], [0.2, 1.1], [0.001, 1.13]].map(([x, y]) => new THREE.Vector2(x, y));
  part(body, new THREE.LatheGeometry(prof, 40), hard(o.shirt), { o: 0.03 });
  if (o.tie) {
    part(body, rbox(0.09, 0.42, 0.03, 0.01), hard(o.tie), { p: [0.02, 0.82, 0.335], r: [-0.18, 0, 0.12], o: 0.012 });
    part(body, new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), hard(0xe8e6de), { p: [0, 1.02, 0.02], o: 0.015 });
  }
  if (o.band) for (const [y, rad] of [[0.55, 0.385], [0.8, 0.345]]) part(body, new THREE.TorusGeometry(rad, 0.03, 8, 40), hard(o.band), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], o: 0 });
  // déchirures : taches sombres sur le vêtement
  for (let i = 0; i < 3; i++) { const a = (R() - 0.5) * 1.6, y = 0.45 + R() * 0.4, rr = 0.42 - (y - 0.36) * 0.19;
    part(body, new THREE.CircleGeometry(0.05 + R() * 0.04, 3), flat(0x1c1a18), { p: [Math.sin(a) * (rr + 0.006), y, Math.cos(a) * (rr + 0.006)], r: [0, a, R() * 3], o: 0, shadow: false }); }
  // bras : tendus vers l'avant ou ballants
  const shs = [[-0.27, 0.98, 0], [0.27, 0.98, 0]];
  shs.forEach((sh, i) => {
    const sx = i ? 1 : -1;
    const up = reach && (i === 0 || R() < 0.75);
    const h = up ? [sx * (0.24 + R() * 0.1), 0.98 + (R() - 0.3) * 0.18, 0.62 + R() * 0.12] : [sx * 0.42, 0.5, 0.12];
    limb(body, sh, h, 0.08, hard(o.shirt));
    part(body, new THREE.SphereGeometry(0.095, 18, 12), hard(sk), { p: h });
  });
  // tête penchée
  const r = 0.52;
  const hd = new THREE.Group(); hd.position.set(0, 1.1 + r * 0.82, 0.04); hd.rotation.set(0.12 + R() * 0.1, (R() - 0.5) * 0.3, (R() - 0.5) * 0.45); body.add(hd); hd.userData.head = { r, face: true };
  part(hd, new THREE.SphereGeometry(r, 48, 32), hard(sk), { o: 0.035 }).children[0].receiveShadow = false;
  const fm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.004, 96, 64), new THREE.MeshBasicMaterial({ map: faceTexture(zombieFace), transparent: true, depthWrite: false }));
  fm.renderOrder = 2; hd.add(fm);
  for (const sx of [-1, 1]) {
    part(hd, new THREE.SphereGeometry(r * 0.16, 16, 12), hard(sk), { p: [sx * r * 0.97, -r * 0.05, 0], s: [0.6, 1, 1], o: 0.025 });
    if (eyes) part(hd, new THREE.SphereGeometry(0.048, 12, 10), glow(0xffe45a, eyes), { p: onSphere(r, sx * 0.27, 0.0, 1.0), s: [1, 1, 0.5], o: 0, shadow: false });
  }
  // dents en 3D
  for (let i = 0; i < 5; i++) { const lo = -0.12 + i * 0.06; const t = part(hd, new THREE.ConeGeometry(0.024, 0.075 + (i % 2) * 0.02, 6), hard(0xe6dcb2), { p: onSphere(r, lo, -0.255, 1.0), r: [Math.PI, 0, 0], o: 0.008 }); }
  for (let i = 0; i < 3; i++) part(hd, new THREE.ConeGeometry(0.022, 0.06, 6), hard(0xe6dcb2), { p: onSphere(r, -0.07 + i * 0.07, -0.36, 1.0), o: 0.008 });
  // cheveux en bataille ou crâne dégarni
  if (R() < 0.75) {
    const hc = [0x1b1714, 0x3a2a1e, 0x5a4a3a, 0x7a7a72][seed % 4];
    part(hd, new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.36), hard(hc), { r: [-0.35, 0, 0], o: 0.03 });
    for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2; part(hd, new THREE.ConeGeometry(0.07, 0.25, 6), hard(hc), { p: [Math.cos(a) * r * 0.55, r * 0.92, Math.sin(a) * r * 0.55 - 0.1], r: [(R() - 0.5) * 1.2, 0, (R() - 0.5) * 1.2], o: 0.015 }); }
  }
  return g;
}

// Placement de figurants : tirage à graine avec distance minimale (jamais deux personnages imbriqués).
export function scatter(seed, n, { x = [-3, 3], z = [-14, -1], minD = 0.95, avoid = [] } = {}) {
  const R = rng(seed), pts = [];
  for (let t = 0; t < n * 40 && pts.length < n; t++) {
    const q = [x[0] + R() * (x[1] - x[0]), z[0] + R() * (z[1] - z[0])];
    if ([...pts, ...avoid.map((a) => a.slice(0, 2))].some((a, i) => Math.hypot(a[0] - q[0], a[1] - q[1]) < (i >= pts.length ? avoid[i - pts.length][2] : minD))) continue;
    pts.push(q);
  }
  return pts;
}

// ---------- Rue de nuit ----------
export function street(s, { seed = 1 } = {}) {
  s.background = skyTex('#05070f', '#1c2340', '#0b1024');
  s.fog = new THREE.FogExp2(0x121830, 0.038);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), soft(0x23252c)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  for (const sx of [-1, 1]) part(s, rbox(1.8, 0.16, 60, 0.03), soft(0x3a3b42), { p: [sx * 3.9, 0.08, -20], o: 0 });
  for (let i = 0; i < 14; i++) part(s, new THREE.PlaneGeometry(0.14, 1.1), soft(0xb8963a), { p: [0, 0.006, 3 - i * 2.4], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
  const walls = [0x4a4f63, 0x5a5058, 0x46545c, 0x5c5450];
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) townHouse(s, sx * 6.1, 2 - i * 3.2, { w: 3.1, floors: 3 + ((i * 3 + (sx > 0)) % 3), wall: walls[(i + (sx > 0)) % 4], seed: seed * 50 + i * 7 + (sx > 0), ry: -sx * Math.PI / 2 });
  for (const [x, z] of [[-3.3, -1.5], [3.3, -7], [-3.3, -13], [3.3, -19]]) {
    const sx = Math.sign(x);
    limb(s, [x, 0, z], [x, 4.2, z], 0.06, soft(0x1c1e24), 0);
    limb(s, [x, 4.2, z], [x - sx * 0.8, 4.3, z], 0.04, soft(0x1c1e24), 0);
    part(s, new THREE.SphereGeometry(0.16, 16, 12), glow(0xffd08a, 3), { p: [x - sx * 0.8, 4.12, z], s: [1.2, 0.6, 1.2], o: 0, shadow: false });
    const L = new THREE.PointLight(0xffb060, 14, 10, 1.5); L.position.set(x - sx * 0.8, 3.9, z); s.add(L);
  }
  const moon = softLight(new THREE.DirectionalLight(0x8fa6ff, 1.3), 2048, 4); moon.position.set(-4, 14, -22); moon.target.position.set(0, 0, -4);
  Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); s.add(moon, moon.target);
  s.add(new THREE.HemisphereLight(0x3a4a7a, 0x1a1410, 0.9));
}

// 1. Accroche : la horde passe autour de lui sans le toucher
export function zHorde() {
  setShading('flat');
  const s = new THREE.Scene(); street(s);
  const R = rng(7);
  const front = [[-1.55, 1.2], [1.6, 0.9]];
  scatter(7, 46, { x: [-3.3, 3.3], z: [-14.5, -0.6], avoid: [[-0.3, 0.5, 1.6], [-0.3, -1.5, 1.2], ...front.map(([a, b]) => [a, b, 1])] })
    .forEach(([x, z], i) => zombie(s, { p: [x, 0, z], ry: (R() - 0.5) * 0.7, seed: 100 + i, scale: 0.95 + R() * 0.1, eyes: 1.7 }));

  hero(s, { p: [-0.3, 0, 0.5], ry: 0.12, mood: 'blase', look: [0.15, 0] });
  const fill = new THREE.PointLight(0xffd9b0, 5, 5, 2); fill.position.set(0.7, 2.3, 2.5); s.add(fill);
  const crowd = new THREE.PointLight(0x7f9cff, 16, 12, 1.4); crowd.position.set(1.5, 4.5, -3); s.add(crowd);
  return { scene: s, camera: cam([0.45, 1.7, 4.0], [0.1, 1.5, -1], 54), sub: '', banner: ['Toute la ville', 'se cache de moi'], post: POST(0.5) };
}

// 2. Gros plan zombie : contre-plongée, lumière par en dessous
export function zCloseup() {
  setShading('flat');
  const s = new THREE.Scene(); street(s, { seed: 2 });
  const R = rng(9);
  scatter(9, 14, { x: [-3, 3], z: [-13, -3] }).forEach(([x, z], i) => zombie(s, { p: [x, 0, z], ry: (R() - 0.5) * 0.6, seed: 200 + i, eyes: 1.5 }));
  zombie(s, { p: [0, 0, 0], ry: -0.1, seed: 0, scale: 1.15, outfit: OUTFITS[0], skin: 0x7fa46a, eyes: 1.3, reach: false });
  const under = new THREE.PointLight(0x7dffb0, 2.2, 3.5, 1.8); under.position.set(0.5, 0.2, 1.2); s.add(under);
  const rim = new THREE.PointLight(0x8fb0ff, 26, 7, 1.5); rim.position.set(-1.4, 3.0, -1.4); s.add(rim);
  return { scene: s, camera: cam([0.5, 0.95, 2.6], [0, 1.85, 0], 56), sub: 'Depuis <b>14 ans</b>, ils ont pris la ville.', post: POST(0.4) };
}

// ---------- Bunkers ----------
export function concrete(base, w, h, seed = 1, { frost = 0, seams = true } = {}) {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.04)'; g.beginPath(); g.arc(R() * W, R() * H, 6 + R() * 40, 0, 7); g.fill(); }
    for (let i = 0; i < frost * 60; i++) { g.fillStyle = 'rgba(240,250,255,0.22)'; g.beginPath(); g.arc(R() * W, R() * H, 10 + R() * 50, 0, 7); g.fill(); }
    if (seams) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, H / 2, W, 3); g.fillRect(W / 2, 0, 3, H); g.fillRect(0, 0, W, 3); g.fillRect(0, 0, 3, H); }
  }, [w / 2.5, h / 2.5]);
}
// Mur de béton coffré : une texture couvre toute la hauteur (dégradé de salissure, coulures sous les joints, trous de banches,
// soubassement peint en option), répétée en largeur seulement. Un mur se lit comme une matière, pas comme un aplat.
export function wallTex(base, w, h, seed = 1, { frost = 0, paint = null, paintH = 1.1 } = {}) {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(seed * 31 + 3), y = (m) => H * (1 - m / h);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.03 + R() * 0.04})` : `rgba(255,255,255,${0.02 + R() * 0.04})`; g.beginPath(); g.arc(R() * W, R() * H, 3 + R() * 26, 0, 7); g.fill(); }
    // banches : joints horizontaux tous les ~1,2 m, joint vertical, trous de tiges
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 3, H); g.fillRect(W / 2, 0, 2, H);
    for (let m = 1.2; m < h; m += 1.2) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y(m), W, 2);
      for (const x of [W * 0.25, W * 0.75]) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(x, y(m) + 22, 5, 0, 7); g.fill(); } }
    // coulures sous les joints (eau, rouille)
    for (let i = 0; i < 26; i++) { const x = R() * W, y0 = y(1.2 * (1 + Math.floor(R() * Math.max(1, h / 1.2 - 1)))), len = 30 + R() * 160;
      const gr = g.createLinearGradient(0, y0, 0, y0 + len); const c = R() < 0.3 ? '120,70,30' : '0,0,0';
      gr.addColorStop(0, `rgba(${c},0.22)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x, y0, 2 + R() * 7, len); }
    // fissures
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { let cx = R() * W, cy = R() * H; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 7; k++) { cx += (R() - 0.5) * 40; cy += 10 + R() * 25; g.lineTo(cx, cy); } g.stroke(); }
    if (paint) {  // soubassement peint, écaillé, filet sombre
      const py = y(paintH); g.fillStyle = paint; g.fillRect(0, py, W, H - py);
      for (let i = 0; i < 40; i++) { g.fillStyle = base; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(R() * W, py + R() * (H - py), 3 + R() * 14, 2 + R() * 8, R() * 3, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, py - 4, W, 6);
    }
    // salissure en pied de mur (occlusion « peinte ») et plinthe de crasse
    const gb = g.createLinearGradient(0, y(0.9), 0, H); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = gb; g.fillRect(0, y(0.9), W, H);
    const gt = g.createLinearGradient(0, 0, 0, y(h - 0.5)); gt.addColorStop(0, 'rgba(0,0,0,0.25)'); gt.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gt; g.fillRect(0, 0, W, y(h - 0.5));
    for (let i = 0; i < frost * 70; i++) { g.fillStyle = 'rgba(240,250,255,0.22)'; g.beginPath(); g.arc(R() * W, R() * H, 10 + R() * 50, 0, 7); g.fill(); }
  }, [Math.max(1, Math.round(w / h)), 1]);
}
// Sol : dalles, usure claire au centre (passage), taches, bords sombres.
export function floorTex(base, w, d, seed = 1, { frost = 0 } = {}) {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(seed * 17 + 1);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 380; i++) { g.fillStyle = R() < 0.55 ? `rgba(0,0,0,${0.03 + R() * 0.05})` : `rgba(255,255,255,${0.02 + R() * 0.04})`; g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 30, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(20,14,8,0.12)'; g.beginPath(); g.ellipse(R() * W, R() * H, 20 + R() * 60, 10 + R() * 40, R() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, W, 3); g.fillRect(0, 0, 3, H); g.fillRect(0, H / 2, W, 2); g.fillRect(W / 2, 0, 2, H);
    for (let i = 0; i < frost * 60; i++) { g.fillStyle = 'rgba(240,250,255,0.22)'; g.beginPath(); g.arc(R() * W, R() * H, 10 + R() * 50, 0, 7); g.fill(); }
  }, [w / 2.5, d / 2.5]);
}
// Pièce de bunker : sol, plafond, murs texturés + structure (poutres, gaines, plinthe sombre) pour casser la « boîte ».
export function bunkerRoom(s, { w = 7, d = 10, h = 3.4, wall = '#8f949a', floor = '#6e7074', ceil = '#7a7e84', seed = 1, frost = 0, z = 0, paint = null, beams = true }) {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(floorTex(floor, w, d, seed, { frost }))); fl.rotation.x = -Math.PI / 2; fl.position.z = z; fl.receiveShadow = true; s.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(concrete(ceil, w, d, seed + 1, { frost }))); ce.rotation.x = Math.PI / 2; ce.position.set(0, h, z); s.add(ce);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(wallTex(wall, w, h, seed + 2, { frost, paint }))); back.position.set(0, h / 2, z - d / 2); back.receiveShadow = true; s.add(back);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mat(wallTex(wall, d, h, seed + 3, { frost, paint }))); m.position.set(sx * w / 2, h / 2, z); m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; s.add(m); }
  if (!beams) return;
  const bc = soft(new THREE.Color(ceil).multiplyScalar(0.85).getHex());
  for (let zz = z + d / 2 - 1.2; zz > z - d / 2 + 0.5; zz -= 2.6) {
    part(s, rbox(w, 0.28, 0.32, 0.03), bc, { p: [0, h - 0.14, zz], o: 0.012 });
    for (const sx of [-1, 1]) part(s, rbox(0.22, h, 0.32, 0.03), bc, { p: [sx * (w / 2 - 0.11), h / 2, zz], o: 0.012 });
  }
  const pipe = soft(0x6a5a48, { roughness: 0.6, metalness: 0.2 });
  for (const [x, y, r] of [[-w / 2 + 0.35, h - 0.45, 0.07], [-w / 2 + 0.6, h - 0.38, 0.045]]) {
    const c = part(s, new THREE.CylinderGeometry(r, r, d, 14), pipe, { p: [x, y, z], r: [Math.PI / 2, 0, 0], o: 0.012 });
    for (let zz = z + d / 2 - 0.6; zz > z - d / 2; zz -= 1.6) part(s, new THREE.TorusGeometry(r + 0.012, 0.014, 6, 16), soft(0x3a3a3a), { p: [x, y, zz], o: 0 });
  }
}
function breath(s, at, R) { for (let i = 0; i < 4; i++) part(s, new THREE.SphereGeometry(0.06 + i * 0.025, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 - i * 0.1, roughness: 1 }), { p: [at[0] + i * 0.07 + (R() - 0.5) * 0.04, at[1] + i * 0.05, at[2] + i * 0.09], o: 0, shadow: false }); }

// 3. Bunker 03 : le chauffage a lâché
export function zBunker03() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0e1a26);
  s.fog = new THREE.FogExp2(0x9ec6e0, 0.07);
  bunkerRoom(s, { w: 6, d: 12, h: 3.3, wall: '#9fb2c0', floor: '#8ea0ae', ceil: '#8ea0ae', seed: 3, frost: 1, z: -2 });
  const R = rng(31);
  const ice = soft(0xdff3ff, { roughness: 0.35, emissive: 0x1a3a50 });
  for (let i = 0; i < 70; i++) { const len = 0.15 + R() * 0.55; part(s, new THREE.ConeGeometry(0.03 + R() * 0.05, len, 6), ice, { p: [(R() - 0.5) * 5.8, 3.3 - len / 2, -8 + R() * 10], r: [Math.PI, 0, 0], o: 0, shadow: false }); }
  for (let i = 0; i < 26; i++) part(s, new THREE.CircleGeometry(0.2 + R() * 0.5, 16), soft(0xeef8ff), { p: [(R() - 0.5) * 5.5, 0.004 + i * 0.0003, -7 + R() * 8.5], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
  // tubes néon au plafond
  for (let i = 0; i < 4; i++) part(s, rbox(0.14, 0.05, 1.6, 0.02), glow(0xdff0ff, 2.2), { p: [0, 3.26, 0.5 - i * 2.6], o: 0, shadow: false });
  // radiateur gelé, panneau « 03 »
  part(s, rbox(1.3, 0.75, 0.18, 0.04), soft(0xb9c4cc), { p: [-1.6, 0.6, -7.9], o: 0 });
  for (let i = 0; i < 8; i++) part(s, rbox(0.1, 0.7, 0.22, 0.04), soft(0xc8d2d8), { p: [-2.15 + i * 0.155, 0.6, -7.88], o: 0 });
  const t = canvasTex(256, 256, (g, W) => { g.fillStyle = '#e7c23a'; g.fillRect(0, 0, W, W); g.fillStyle = '#1b1714'; g.font = '190px Anton'; g.textAlign = 'center'; g.fillText('03', W / 2, 210); });
  part(s, new THREE.PlaneGeometry(0.9, 0.9), mat(t), { p: [1.4, 2.2, -7.98], o: 0 });
  // la famille, serrée
  const sk1 = '#f3dcc8';
  const pa = human(s, { p: [-0.5, 0, -0.9], ry: 0.3, coat: 0x2f6fd6, pants: 0x2d3b6e, scarf: 0xc0473a, skin: 0xf3dcc8, hairStyle: 'none', seed: 3, armL: [-0.3, 0.85, 0.32], armR: [0.32, 0.85, 0.32],
    face: face({ mood: 'scared', mustache: true, skin: sk1, look: [0.3, 0.2] }) });
  hair(pa.head, 'bald', 0x9a9a9a, 0.52, 2);
  const ki = human(s, { p: [0.65, 0, -0.5], ry: -0.35, scale: 0.82, coat: 0xe8735a, pants: 0x55704a, scarf: 0xf2b928, skin: 0xf3dcc8, hairStyle: 'none', seed: 4,
    face: face({ mood: 'sad', freckles: true, skin: sk1, look: [-0.3, 0] }) });
  hair(ki.head, 'ponytail', 0xe0b54a, 0.52, 3);
  for (const who of [pa, ki]) { part(who.head, new THREE.SphereGeometry(0.53, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.16), soft(0xf6fbff), { r: [-0.15, 0, 0], o: 0.02 });
    for (const sx of [-1, 1]) part(who.g, new THREE.SphereGeometry(0.12, 12, 8), soft(0xf6fbff), { p: [sx * 0.26, 1.02, 0], s: [1.2, 0.45, 1], o: 0.015 }); }
  for (let i = 0; i < 120; i++) part(s, new THREE.SphereGeometry(0.01 + R() * 0.015, 6, 4), glow(0xffffff, 1.4), { p: [(R() - 0.5) * 5, R() * 3.2, -7 + R() * 9], o: 0, shadow: false });
  const key = softLight(new THREE.DirectionalLight(0xe6f4ff, 1.6), 2048, 6); key.position.set(1.5, 8, 3); key.target.position.set(0, 0, -1);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); s.add(key, key.target);
  s.add(new THREE.HemisphereLight(0xcfe8ff, 0x4a6a80, 1.4));
  return { scene: s, camera: cam([0.25, 1.3, 3.3], [0.05, 1.35, -2], 50), tag: 'Bunker 03', sub: 'Au <b>3</b>, le chauffage a lâché.', post: POST(0.45) };
}

// 4. Bunker 09 : la piscine du roi
function kingFace() {
  const P = expr('smug');
  return (f) => { drawFace(f, P, { skin: '#e9c9a6' }); sunglasses(f, P); };
}
function palm(s, p, seed) {
  const R = rng(seed);
  const top = [p[0] + 0.3, p[1] + 3.0, p[2]];
  tube(s, [p, [p[0] + 0.05, p[1] + 1.3, p[2]], [p[0] + 0.2, p[1] + 2.3, p[2]], top], 0.12, soft(0x8a6a44), 0, false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + R() * 0.3;
    const lf = part(s, new THREE.SphereGeometry(1, 16, 8), soft(0x3f8a4a), { p: [top[0] + Math.cos(a) * 0.75, top[1] - 0.25, top[2] + Math.sin(a) * 0.75], s: [0.9, 0.05, 0.22], o: 0 });
    lf.rotation.set(0, -a, -0.45);
  }
  part(s, new THREE.CylinderGeometry(0.4, 0.3, 0.5, 20), soft(0xc8a27a), { p: [p[0], p[1] + 0.25, p[2]], o: 0 });
}
export function zBunker09() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x2a1e16);
  s.fog = new THREE.Fog(0x6a4a30, 9, 22);
  const W = 9, D = 13, H = 4.2;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(checker('#efe4d0', '#d8c4a2', W, D))); fl.rotation.x = -Math.PI / 2; fl.position.z = -3; fl.receiveShadow = true; s.add(fl);
  const wm = soft(0xe2cba6);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm); back.position.set(0, H / 2, -9.5); back.receiveShadow = true; s.add(back);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wm); m.position.set(sx * W / 2, H / 2, -3); m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; s.add(m); }
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), soft(0xb89a74)); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, -3); s.add(ce);
  // fausse fenêtre de coucher de soleil peinte au fond
  const sky = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f28a5a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a2e3a'; const R = rng(2); for (let x = 0; x < w; x += 26) { const bh = 40 + R() * 120; g.fillRect(x, h - bh, 22, bh); } });
  part(s, new THREE.PlaneGeometry(4.6, 1.8), new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.5, 1.5, 1.5) }), { p: [0.8, 2.5, -9.48], o: 0, shadow: false });
  // piscine éclairée par en dessous
  const rip = canvasTex(256, 256, (g, w) => { g.fillStyle = '#4fc3dc'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; const R = rng(5);
    for (let i = 0; i < 22; i++) { g.beginPath(); g.ellipse(R() * w, R() * w, 14 + R() * 26, 5 + R() * 8, R() * 3, 0, 7); g.stroke(); } }, [2, 3]);
  part(s, rbox(4.4, 0.16, 5.6, 0.04), soft(0xf3ece0), { p: [1.4, 0.08, -4.6], o: 0 });
  part(s, new THREE.PlaneGeometry(3.9, 5.1), new THREE.MeshBasicMaterial({ map: rip, color: new THREE.Color(1.25, 1.25, 1.25) }), { p: [1.4, 0.17, -4.6], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
  const pl = new THREE.PointLight(0x6fe0ff, 10, 6, 1.6); pl.position.set(1.4, 0.6, -4.6); s.add(pl);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = -2.6 + j * 0.85, z = -5.5 - i * 1.7;
    part(s, rbox(0.6, 0.14, 1.5, 0.06), soft(0xc0392b), { p: [x, 0.25, z], o: 0 });
    part(s, rbox(0.6, 0.5, 0.12, 0.05), soft(0xc0392b), { p: [x, 0.45, z - 0.7], r: [-0.5, 0, 0], o: 0 });
    for (const [dx, dz] of [[-0.25, -0.65], [0.25, -0.65], [-0.25, 0.65], [0.25, 0.65]]) part(s, rbox(0.05, 0.19, 0.05, 0.01), soft(0xd8d2c8), { p: [x + dx, 0.095, z + dz], o: 0 });
  }
  for (const x of [-3.8, 3.8]) part(s, new THREE.CylinderGeometry(0.28, 0.32, H, 24), soft(0xf1e6d2), { p: [x, H / 2, -8.2], o: 0 });
  palm(s, [-3.6, 0, -2.2], 1); palm(s, [3.7, 0, -6.6], 2);
  // le roi
  const k = human(s, { p: [-0.55, 0, 0.1], ry: 0.3, coat: 0x8a1f2a, pants: 0x241c1c, shoes: 0x1a1414, hair: 0xe0b54a, hairStyle: 'bowl', seed: 9, buttons: false,
    armL: [-0.45, 0.6, 0.15], armR: [0.35, 0.92, 0.42], face: kingFace() });
  part(k.g, new THREE.TorusGeometry(0.2, 0.022, 8, 32), glow(0xf2c44a, 1.15), { p: [0, 1.0, 0.14], r: [1.25, 0, 0], o: 0.008 });
  part(k.g, new THREE.SphereGeometry(0.05, 10, 8), glow(0xf2c44a, 1.15), { p: [0, 0.82, 0.29], o: 0.008 });
  part(k.g, new THREE.CylinderGeometry(0.065, 0.05, 0.2, 16), soft(0xff8a6a, { transparent: true, opacity: 0.85 }), { p: [0.37, 1.08, 0.45], o: 0.01 });
  limb(k.g, [0.37, 1.1, 0.45], [0.33, 1.26, 0.43], 0.008, soft(0xffffff), 0);
  const key = softLight(new THREE.DirectionalLight(0xffd6a0, 1.5), 2048, 6); key.position.set(4, 7, 4); key.target.position.set(0, 0, -2);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); s.add(key, key.target);
  s.add(new THREE.HemisphereLight(0xffe8c8, 0x7a5a3a, 1.4));
  return { scene: s, camera: cam([0.2, 1.35, 3.7], [-0.5, 1.4, -2], 52), tag: 'Bunker 09', sub: 'Au <b>9</b>, ils vivent comme des rois.', post: POST(0.45) };
}

// 5. Bunker 13 : on n'éteint jamais
function tiredFace() {
  const base = face({ mood: 'blase', skin: '#7a4e32', look: [0, 0] });
  return (f) => { base(f); for (const sx of [-1, 1]) { f.arc([sx * 0.27 - 0.13, -0.17], [sx * 0.27, -0.25], [sx * 0.27 + 0.13, -0.17], { stroke: '#4a2a4a', lw: 0.022 }); f.arc([sx * 0.27 - 0.1, -0.22], [sx * 0.27, -0.28], [sx * 0.27 + 0.1, -0.22], { stroke: '#4a2a4a', lw: 0.016 }); } };
}
export function zBunker13() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0xf4f4f2);
  s.fog = new THREE.Fog(0xf0f0ee, 12, 30);
  bunkerRoom(s, { w: 6, d: 7, h: 3.3, wall: '#e4e6e3', floor: '#b9bcbc', ceil: '#f2f2f0', seed: 13, z: -2, paint: '#c3c9c4' });
  for (let x = -2; x <= 2; x++) for (let z = 1; z >= -4; z--) part(s, new THREE.PlaneGeometry(0.85, 0.85), glow(0xffffff, 2.4), { p: [x * 1.15, 3.29, z * 1.1], r: [Math.PI / 2, 0, 0], o: 0, shadow: false });
  const sign = canvasTex(1024, 300, (g, W, Hh) => { g.fillStyle = '#d42a2a'; g.font = '128px Anton'; g.textAlign = 'center'; g.fillText('NE JAMAIS', W / 2, 128); g.fillText('ÉTEINDRE', W / 2, 270); });
  part(s, new THREE.PlaneGeometry(3.0, 0.88), new THREE.MeshStandardMaterial({ map: sign, transparent: true, roughness: 1 }), { p: [-0.55, 2.45, -5.48], o: 0 });
  part(s, rbox(0.5, 0.75, 0.06, 0.03), soft(0xf6f6f4), { p: [-0.55, 1.4, -5.46], o: 0 });
  part(s, rbox(0.16, 0.28, 0.06, 0.03), soft(0xdcdcd8), { p: [-0.55, 1.48, -5.42], o: 0 });
  const tape = canvasTex(256, 32, (g, W, Hh) => { g.fillStyle = '#f2c41a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1b1714'; for (let x = -32; x < W; x += 40) { g.beginPath(); g.moveTo(x, Hh); g.lineTo(x + 20, 0); g.lineTo(x + 40, 0); g.lineTo(x + 20, Hh); g.fill(); } });
  for (const a of [0.8, -0.8]) part(s, rbox(0.95, 0.12, 0.02, 0.01), mat(tape), { p: [-0.55, 1.42, -5.38], r: [0, 0, a], o: 0 });
  // lit superposé et une habitante qui n'a pas dormi
  for (const y of [0.45, 1.6]) { part(s, rbox(1.0, 0.2, 2.1, 0.05), soft(0xdfe3e6), { p: [-2.3, y, -3.6], o: 0 }); part(s, rbox(0.95, 0.1, 2.0, 0.04), soft(0x9fb8d0), { p: [-2.3, y + 0.15, -3.6], o: 0 }); }
  for (const z of [-2.6, -4.6]) limb(s, [-1.82, 0, z], [-1.82, 2.1, z], 0.04, soft(0x9aa0a6), 0);
  const w = human(s, { p: [0.7, 0, -1.0], ry: -0.3, coat: 0x8a4fc2, pants: 0x3a3a4a, skin: 0x7a4e32, hairStyle: 'none', seed: 13, face: tiredFace() });
  hair(w.head, 'afro', 0x1b1714, 0.52, 7);
  const key = softLight(new THREE.DirectionalLight(0xffffff, 1.4), 2048, 8); key.position.set(0, 9, 2); key.target.position.set(0, 0, -2);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 1, far: 20 }); s.add(key, key.target);
  s.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc0, 2.0));
  return { scene: s, camera: cam([-0.15, 1.5, 3.6], [0.25, 1.8, -4], 52), tag: 'Bunker 13', sub: 'Au <b>13</b>, on n’éteint <b>jamais</b>.', post: { ao: 1, bloom: 0.55, grain: 0.035 } };
}

// 6. Bunker 47 : l'escalier sans fond (plongée verticale)
export function zBunker47({ withHero = true } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x050403);
  s.fog = new THREE.FogExp2(0x0a0705, 0.055);
  const rIn = 1.25, rOut = 3.2, N = 170, da = 0.23, dy = 0.17;
  const step = soft(0xc9b693);
  for (let i = 0; i < N; i++) {
    const a = i * da, y = -i * dy, rm = (rIn + rOut) / 2;
    part(s, rbox(rOut - rIn, 0.12, 0.6, 0.02), step, { p: [Math.cos(a) * rm, y, Math.sin(a) * rm], r: [0, -a, 0], o: 0 });
    if (i % 3 === 0) limb(s, [Math.cos(a) * rIn, y, Math.sin(a) * rIn], [Math.cos(a) * rIn, y + 0.9, Math.sin(a) * rIn], 0.018, soft(0x2a2420), 0);
    if (i % 2 === 0) part(s, new THREE.SphereGeometry(0.045, 8, 6), glow(0xffd590, 3.2), { p: [Math.cos(a) * (rIn + 0.05), y + 0.93, Math.sin(a) * (rIn + 0.05)], o: 0, shadow: false });
  }
  const rail = []; for (let i = 0; i <= N; i += 2) { const a = i * da; rail.push([Math.cos(a) * rIn, -i * dy + 0.92, Math.sin(a) * rIn]); }
  tube(s, rail, 0.03, soft(0x3a3028), 0, false);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(rOut + 0.05, rOut + 0.05, 36, 64, 1, true), new THREE.MeshStandardMaterial({ map: concrete('#8a7a62', 20, 36, 47, { seams: false }), side: THREE.BackSide, roughness: 1 }));
  wall.position.y = -16; s.add(wall);
  for (let i = 0; i < 7; i++) { const a = i * 25 * da, L = new THREE.PointLight(0xffb870, 8, 7, 1.6); L.position.set(Math.cos(a) * 2.2, -i * 25 * dy + 1.6, Math.sin(a) * 2.2); s.add(L); }
  // le héros, quelques marches plus bas, qui regarde le vide
  const iH = 48, aH = iH * da, rH = 1.75;
  const hh = withHero && hero(s, { p: [Math.cos(aH) * rH, -iH * dy + 0.06, Math.sin(aH) * rH], ry: Math.atan2(-Math.cos(aH), -Math.sin(aH)), mood: 'scared', look: [0, 0.8] });
  if (hh) hh.head.rotation.x = -0.75;
  const hl = new THREE.PointLight(0xffe2c0, 2.5, 5, 1.6); hl.position.set(Math.cos(aH) * 0.6, -iH * dy + 3.0, Math.sin(aH) * 0.6); s.add(hl);
  s.add(new THREE.HemisphereLight(0xffe2b0, 0x1a1208, 0.6));
  const top = new THREE.PointLight(0xfff0d8, 10, 8, 1.4); top.position.set(0.5, 2.5, 0.3); s.add(top);
  return { scene: s, camera: cam([0, -1.6, 0], [0, -30, 0.01], 74, [0, 0, -1]), tag: 'Bunker 47', sub: 'Le <b>47</b> n’a pas de fond.', post: POST(0.7) };
}

// 7. Bunker 100 : la porte que personne n'a ouverte
export function zBunker100({ withHero = true } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0c0a08);
  s.fog = new THREE.FogExp2(0x1a140e, 0.05);
  bunkerRoom(s, { w: 8, d: 10, h: 6.5, wall: '#5e5a54', floor: '#4a4743', ceil: '#3a3834', seed: 100, z: 1, paint: '#3e4a3c', paintH: 1.4 });
  const D = new THREE.Group(); D.position.set(0, 3.0, -3.9); s.add(D);
  const steel = soft(0x7a7c7e, { metalness: 0.35, roughness: 0.55 });
  part(D, new THREE.TorusGeometry(2.85, 0.28, 16, 72), soft(0x4a4c4e, { metalness: 0.3, roughness: 0.6 }), { o: 0.05 });
  part(D, new THREE.CylinderGeometry(2.65, 2.65, 0.4, 72), steel, { r: [Math.PI / 2, 0, 0], o: 0.05 });
  part(D, new THREE.TorusGeometry(1.75, 0.07, 10, 64), soft(0x5e6062, { metalness: 0.3 }), { p: [0, 0, 0.22], o: 0.03 });
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; part(D, new THREE.SphereGeometry(0.08, 12, 8), soft(0x4a4c4e, { metalness: 0.4 }), { p: [Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0.2], o: 0.015 }); }
  const red = soft(0xc8312a, { roughness: 0.6 });
  part(D, new THREE.TorusGeometry(0.75, 0.085, 12, 48), red, { p: [0, 0, 0.42], o: 0.03 });
  for (let i = 0; i < 3; i++) part(D, rbox(1.5, 0.09, 0.09, 0.03), red, { p: [0, 0, 0.42], r: [0, 0, (i * Math.PI) / 3], o: 0.02 });
  part(D, new THREE.CylinderGeometry(0.17, 0.17, 0.3, 24), red, { p: [0, 0, 0.35], r: [Math.PI / 2, 0, 0], o: 0.025 });
  // numéro peint au pochoir sur une plaque sombre (lisible même sous le projecteur : contraste par la valeur, pas par la couleur)
  const num = canvasTex(512, 256, (g, W, Hh) => {
    g.fillStyle = '#2a2622'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#15110f'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, Hh - 10);
    const R = rng(7); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.05})`; g.beginPath(); g.arc(R() * W, R() * Hh, 2 + R() * 14, 0, 7); g.fill(); }
    g.font = '210px Anton'; g.textAlign = 'center'; g.lineJoin = 'round';
    g.lineWidth = 14; g.strokeStyle = '#0d0b09'; g.strokeText('100', W / 2, 220); g.fillStyle = '#e8b52a'; g.fillText('100', W / 2, 220);
    g.fillStyle = '#2a2622'; for (const x of [W / 2 - 118, W / 2 - 8, W / 2 + 100]) g.fillRect(x, 120, 16, 14);  // ponts du pochoir
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(42,38,34,0.7)'; g.beginPath(); g.arc(R() * W, 40 + R() * 190, 1 + R() * 5, 0, 7); g.fill(); }  // peinture écaillée
  });
  part(D, rbox(1.62, 0.84, 0.04, 0.02), soft(0x2a2622), { p: [0, 1.3, 0.2], o: 0.012 });
  part(D, new THREE.PlaneGeometry(1.56, 0.78), new THREE.MeshStandardMaterial({ map: num, roughness: 0.9 }), { p: [0, 1.3, 0.222], o: 0 });
  // bandes de danger et gravats
  const hz = canvasTex(512, 64, (g, W, Hh) => { g.fillStyle = '#d9a81e'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#16130f'; for (let x = -64; x < W; x += 64) { g.beginPath(); g.moveTo(x, Hh); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, Hh); g.fill(); } });
  part(s, new THREE.PlaneGeometry(6, 0.5), mat(hz), { p: [0, 0.006, -2.6], r: [-Math.PI / 2, 0, 0], o: 0 });
  const R = rng(100);
  for (let i = 0; i < 26; i++) { const sz = 0.06 + R() * 0.16; part(s, rbox(sz, sz * 0.7, sz, 0.01), soft(0x6a645c), { p: [(R() - 0.5) * 6, sz * 0.35, -3.3 + R() * 4], r: [0, R() * 3, 0], o: 0 }); }
  // lampe-cage au-dessus de la porte
  part(s, new THREE.SphereGeometry(0.18, 16, 12), glow(0xffd08a, 3.5), { p: [0, 6.25, -3.6], o: 0, shadow: false });
  const lamp = new THREE.SpotLight(0xffc27a, 45, 14, 0.75, 0.6, 1.4); lamp.position.set(0, 6.1, -3.0); lamp.target.position.set(0, 1.5, -3.8); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 4; s.add(lamp, lamp.target);
  const fill = new THREE.PointLight(0x6f8fb0, 6, 9, 1.6); fill.position.set(-2.5, 2, 3); s.add(fill);
  if (withHero) hero(s, { p: [0.95, 0, -0.6], ry: Math.PI + 0.25, scale: 0.95 });
  s.userData.door = D;
  s.add(new THREE.HemisphereLight(0x8a7a6a, 0x1a1410, 0.6));
  return { scene: s, camera: cam([1.2, 0.7, 4.4], [0.1, 2.7, -3.5], 60), tag: 'Bunker 100', sub: 'Le <b>100</b>, personne ne l’a ouvert.', post: POST(0.6) };
}

// 8. La salle des écrans : le registre
export function camFeed(seed) {
  return canvasTex(256, 172, (g, W, Hh) => {
    const R = rng(seed);
    const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#2a5a6a'); gr.addColorStop(1, '#0e2630'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.fillStyle = 'rgba(160,230,240,0.35)'; g.fillRect(0, Hh * 0.72, W, 3);
    for (let i = 0; i < 2 + Math.floor(R() * 3); i++) { const x = 30 + R() * (W - 60), sc = 0.6 + R() * 0.5; g.fillStyle = 'rgba(190,240,245,0.55)'; g.beginPath(); g.arc(x, Hh * 0.72 - 62 * sc, 16 * sc, 0, 7); g.fill(); g.fillRect(x - 13 * sc, Hh * 0.72 - 46 * sc, 26 * sc, 46 * sc); }
    g.fillStyle = 'rgba(220,255,255,0.8)'; g.font = 'bold 18px monospace'; g.fillText('CAM ' + String(seed % 97).padStart(2, '0'), 10, 22);
    g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(W - 16, 16, 5, 0, 7); g.fill();
  });
}
export function zRegistre({ withHero = true } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x05080c);
  s.fog = new THREE.FogExp2(0x070b10, 0.04);
  bunkerRoom(s, { w: 8, d: 9, h: 3.8, wall: '#2a3038', floor: '#20242a', ceil: '#1a1e24', seed: 8, z: 0.5, beams: false });
  const reg = canvasTex(1024, 620, (g, W, Hh) => {
    g.fillStyle = '#0a1a2a'; g.fillRect(0, 0, W, Hh);
    g.fillStyle = '#7fd8ff'; g.font = 'bold 44px monospace'; g.fillText('REGISTRE DES HABITANTS', 48, 70);
    g.fillRect(48, 88, W - 96, 3);
    const rows = [['03', 'MOREAU', 4], ['09', 'GIRARD', 2], ['13', 'DUPUIS', 3], ['22', 'BONNET', 5], ['29', 'LAMBERT', 3], ['36', 'FONTAINE', 4], ['47', 'ROUSSEL', 1], ['64', 'MERCIER', 2], ['78', 'BLANC', 5]];
    g.font = 'bold 34px monospace';
    rows.forEach(([b, n, h], i) => { g.fillStyle = '#bfe9ff'; g.fillText(`BUNKER ${b.padEnd(3)} FAM. ${n.padEnd(9)} ${h} HAB.`, 60, 140 + i * 46); });
    g.fillStyle = 'rgba(255,60,60,0.22)'; g.fillRect(48, 140 + 9 * 46 - 34, W - 96, 46);
    g.fillStyle = '#ff6a6a'; g.fillText('BUNKER 100 ???       ? HAB.', 60, 140 + 9 * 46);
  });
  part(s, rbox(2.9, 1.85, 0.12, 0.03), soft(0x15181c), { p: [0, 2.2, -3.93], o: 0 });
  s.userData.screen = part(s, new THREE.PlaneGeometry(2.75, 1.68), new THREE.MeshBasicMaterial({ map: reg, color: new THREE.Color(1.1, 1.1, 1.1) }), { p: [0, 2.2, -3.86], o: 0, shadow: false });
  let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const x = -2.85 + c * 0.95, y = 0.95 + r * 0.62;
    if (Math.abs(x) < 1.6 && y > 1.2 && y < 3.2) continue;
    part(s, rbox(0.88, 0.56, 0.08, 0.02), soft(0x15181c), { p: [x, y, -3.94], o: 0 });
    part(s, new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ map: camFeed(11 + k++ * 7), color: new THREE.Color(1.15, 1.15, 1.15) }), { p: [x, y, -3.89], o: 0, shadow: false });
  }
  part(s, rbox(5.6, 0.85, 0.9, 0.05), soft(0x2c323a), { p: [0, 0.43, -2.95], o: 0 });
  const R = rng(81), cols = [0x3aff8a, 0xff4a4a, 0xffd24a, 0x4ac8ff];
  for (let i = 0; i < 40; i++) part(s, rbox(0.07, 0.03, 0.05, 0.01), glow(cols[i % 4], 2.5), { p: [-2.6 + R() * 5.2, 0.87, -3.3 + R() * 0.6], o: 0, shadow: false });
  if (withHero) hero(s, { p: [0.95, 0, -1.7], ry: Math.PI - 0.3 });
  const scr = new THREE.PointLight(0x6fcfff, 14, 8, 1.5); scr.position.set(0, 2.2, -3.2); s.add(scr);
  const rim = new THREE.PointLight(0xff7a3a, 5, 6, 1.8); rim.position.set(2.5, 2.6, 0.5); s.add(rim);
  s.add(new THREE.HemisphereLight(0x3a5a7a, 0x0a0a0a, 0.7));
  return { scene: s, camera: cam([1.9, 1.55, 2.5], [-0.05, 1.95, -3.9], 50), sub: 'Et moi, je ne suis sur <b>aucune</b> liste.', post: POST(0.45) };
}

export const ZSCENES = [zHorde, zCloseup, zBunker03, zBunker09, zBunker13, zBunker47, zBunker100, zRegistre];
