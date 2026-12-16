// CHARTE : visages, expressions, coiffures, accessoires. Tout personnage passe par ici.
import * as THREE from 'three';
import { part, limb, tube, toon, eye, rng, setFace, INK } from './lib.js';

export const PALETTE = {
  skins: ['#f3dcc8', '#e9c9a6', '#d9a77e', '#b07a52', '#7a4e32', '#ffffff'],
  hair: [0x1b1714, 0x5a3a24, 0xc4552a, 0xe0b54a, 0x9a9a9a, 0x7a4a2a],
  clothes: [0xf2b928, 0x2f6fd6, 0xc0473a, 0x55704a, 0x8a5a3c, 0x1f9e8f, 0x8a4fc2, 0xe8735a],
};

// ---------- Visage paramétrique ----------
// Un visage = un vecteur de paramètres (unités : radians sur la sphère de la tête). Les humeurs sont des préréglages,
// mélangeables (mixFace) et animables (updateFace) : mêmes données pour les images fixes et la vidéo.
export const NEUTRAL = {
  eyeX: 0.27, eyeY: 0, eyeR: 0.17, eyeOpen: 1, closeDir: 1, pupil: 0.62, lookX: 0, lookY: 0, lid: 0, slit: 0, eyeShape: 'round',
  browIn: 0, browOut: 0, browBend: 0.04, browW: 0.032, browInR: null, browOutR: null, browBendR: null,
  mouthX: 0, mouthY: -0.26, mouthW: 0.09, smile: 0.035, mouthOpen: 0, round: 0, wave: 0, skew: 0,
  blush: 0.08, tears: 0, sweat: 0,
};
export const EXPR = {
  calm: {},
  talk: { mouthY: -0.29, mouthW: 0.07, smile: 0, mouthOpen: 0.06, round: 1 },
  happy: { eyeOpen: 0, browIn: 0.02, browOut: 0.02, mouthY: -0.25, mouthW: 0.11, smile: 0.06, browW: 0.03 },
  laugh: { eyeOpen: 0, browIn: 0.05, browOut: 0.05, browBend: 0.05, browW: 0.03, mouthY: -0.22, mouthW: 0.16, smile: 0.1, mouthOpen: 0.09 },
  love: { eyeShape: 'heart', browIn: 0.03, browOut: 0.03, browW: 0.03, mouthY: -0.25, mouthW: 0.11, smile: 0.055 },
  sad: { lookY: -0.6, browIn: 0.04, browOut: -0.03, browBend: 0, mouthY: -0.32, smile: -0.03 },
  cry: { eyeOpen: 0, closeDir: -1, browIn: 0.03, browOut: -0.04, browBend: 0, tears: 1, mouthY: -0.29, mouthW: 0.12, smile: 0, mouthOpen: 0.045, round: 0.3, wave: 0.02 },
  scared: { eyeR: 0.2, pupil: 0.33, browIn: 0.05, browOut: -0.02, browBend: 0, sweat: 1, mouthY: -0.3, mouthW: 0.12, smile: 0, wave: 0.02 },
  angry: { pupil: 0.55, browIn: -0.08, browOut: 0.03, browBend: 0, browW: 0.045, mouthY: -0.31, mouthW: 0.1, smile: -0.035 },
  surprised: { eyeR: 0.2, pupil: 0.42, browIn: 0.06, browOut: 0.06, browBend: 0.06, mouthY: -0.31, mouthW: 0.055, smile: 0, mouthOpen: 0.07, round: 1 },
  blase: { lid: 0.5, browIn: -0.03, browOut: -0.02, browBend: 0, mouthX: 0.01, mouthY: -0.295, smile: 0, skew: 0.01 },
  shy: { lookX: 0.7, lookY: -0.5, browIn: 0.03, browOut: -0.01, browBend: 0, mouthY: -0.28, mouthW: 0.075, smile: 0, wave: 0.01, blush: 0.13 },
  smug: { lookX: 0.5, lookY: 0, lid: 0.4, browIn: -0.02, browOut: -0.02, browBend: 0, browInR: 0.05, browOutR: 0.05, browBendR: 0.06,
    mouthX: 0.025, mouthY: -0.29, mouthW: 0.105, smile: 0.02, skew: 0.05 },
};
// Paramètres résolus d'une humeur (+ surcharges). look [x, y] remplit lookX/lookY sauf si l'humeur les fixe.
export function expr(mood = 'calm', over = {}) {
  const P = { ...NEUTRAL, ...(over.look ? { lookX: over.look[0], lookY: over.look[1] } : {}), ...EXPR[mood], ...over };
  if (over.look && EXPR[mood] && 'lookY' in EXPR[mood] && !('lookX' in EXPR[mood])) P.lookX = over.look[0];
  return P;
}
// Mélange de deux visages (t ∈ [0,1]). Les valeurs non numériques basculent à mi-chemin.
export function mixFace(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    let x = a[k], y = b[k];
    if (k.endsWith('R') && k.startsWith('brow')) { const base = k.slice(0, -1); x ??= a[base]; y ??= b[base]; }
    o[k] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : t < 0.5 ? x : y;
  }
  return o;
}

const cub = (p0, p1, p2, p3, u) => { const v = 1 - u; return v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3; };
// Bord de bouche échantillonné : coins (x0,y0)-(x1,y1), creux au centre `depth` (>0 = vers le bas), rondeur, ondulation.
function mouthEdge(P, depth, wave) {
  const x0 = P.mouthX - P.mouthW, x1 = P.mouthX + P.mouthW, y0 = P.mouthY, y1 = P.mouthY + P.skew;
  const a = 0.33 + 0.6 * P.round, off = depth / 0.75, pts = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = cub(x0, x0 + (x1 - x0) * (1 - a) / 2, x1 - (x1 - x0) * (1 - a) / 2, x1, u);
    const y = cub(y0, y0 - off, y1 - off, y1, u) - wave * Math.cos(4 * Math.PI * u);
    pts.push([x, y]);
  }
  return pts;
}

// Dessine un visage à partir de paramètres résolus.
export function drawFace(f, P, { skin = '#e9c9a6', glasses = false, mustache = false, freckles = false } = {}) {
  f.lidColor = skin;
  const { eyeX: ex, eyeY: ey, eyeR: er } = P;
  for (const sx of [-1, 1]) {
    if (P.eyeShape === 'heart') {
      const [x, y] = f.P(sx * ex, ey), k = f.K * 0.2, g = f.g;
      g.beginPath(); g.moveTo(x, y + k * 0.9);
      g.bezierCurveTo(x - k * 1.6, y - k * 0.2, x - k * 0.8, y - k * 1.3, x, y - k * 0.5);
      g.bezierCurveTo(x + k * 0.8, y - k * 1.3, x + k * 1.6, y - k * 0.2, x, y + k * 0.9);
      g.fillStyle = '#e8384f'; g.fill(); g.lineWidth = 0.025 * f.K; g.strokeStyle = INK; g.stroke();
    } else if (P.eyeOpen < 0.15) { // œil fermé : arc (joie ^, pleurs v)
      const d = P.closeDir;
      f.arc([sx * ex - 0.11, ey - 0.02 * d], [sx * ex, ey + 0.1 * d], [sx * ex + 0.11, ey - 0.02 * d], { lw: 0.035 });
    } else {
      eye(f, sx * ex, ey, { r: er, look: [P.lookX, P.lookY], pupil: P.pupil, slit: P.slit,
        lid: P.lid, sy: P.eyeOpen, glow: P.eyeShape === 'glow' ? P.glow || { white: '#ffe066', pupil: '#ff9a1f' } : undefined });
    }
    // sourcil : du coin intérieur au coin extérieur, cambré de `bend`
    const by = ey + er + 0.1, R = sx > 0;
    const bi = by + (R && P.browInR != null ? P.browInR : P.browIn), bo = by + (R && P.browOutR != null ? P.browOutR : P.browOut);
    const bb = R && P.browBendR != null ? P.browBendR : P.browBend;
    const xi = sx * (ex - 0.095), xo = sx * (ex + 0.1);
    if (P.browW > 0) f.arc([xi, bi], [(xi + xo) / 2, (bi + bo) / 2 + bb], [xo, bo], { lw: P.browW });
  }
  // bouche : trait fermé, ou forme pleine (lèvre haute / basse) quand elle s'ouvre
  if (P.mouth === false) { /* pas de bouche dessinée (museau 3D, beast.js) */ } else if (P.mouthOpen < 0.005) f.path(mouthEdge(P, P.smile, P.wave), { lw: 0.028 });
  else {
    const up = mouthEdge(P, P.smile * 0.2 - P.mouthOpen * P.round, P.wave), lo = mouthEdge(P, P.smile + P.mouthOpen, 0).reverse();
    f.path([...up, ...lo], { fill: '#6b2228', lw: 0.028, close: true });
    if (P.mouthOpen > 0.05 && P.round < 0.5) f.ell(P.mouthX, P.mouthY - P.smile - P.mouthOpen * 0.6, P.mouthW * 0.45, P.mouthOpen * 0.35, '#e8737a');
  }
  if (P.tears > 0) for (const sx of [-1, 1]) f.path([[sx * ex, ey - 0.06], [sx * (ex + 0.02), ey - 0.06 - 0.14 * P.tears], [sx * (ex - 0.01), ey - 0.06 - 0.3 * P.tears]], { stroke: '#6cc0f0', lw: 0.055 });
  if (P.sweat > 0.5) {
    const [x, y] = f.P(0.5, 0.3), k = f.K, g = f.g;
    g.beginPath(); g.moveTo(x, y - 0.09 * k); g.quadraticCurveTo(x + 0.06 * k, y + 0.02 * k, x, y + 0.05 * k); g.quadraticCurveTo(x - 0.06 * k, y + 0.02 * k, x, y - 0.09 * k);
    g.fillStyle = '#9fd8ff'; g.fill(); g.lineWidth = 0.02 * k; g.strokeStyle = INK; g.stroke();
  }
  if (P.blush > 0) { const by = -0.17 + (P.blush - 0.08) * 0.4; f.blush(-0.45, by, P.blush); f.blush(0.45, by, P.blush); }
  if (freckles) for (const sx of [-1, 1]) for (const [a, b] of [[0.4, -0.12], [0.47, -0.16], [0.42, -0.2]]) f.ell(sx * a, b, 0.012, 0.012, '#a0623c');
  if (mustache) {
    f.path([[0, -0.2], [-0.08, -0.17], [-0.2, -0.2], [-0.24, -0.27], [-0.12, -0.25], [0, -0.23], [0.12, -0.25], [0.24, -0.27], [0.2, -0.2], [0.08, -0.17]], { fill: '#4a3022', lw: 0.02, close: true });
  }
  if (glasses) {
    for (const sx of [-1, 1]) f.ell(sx * ex, ey, er + 0.06, er + 0.06, null, INK, 0.035);
    f.arc([-ex + er + 0.06, ey + 0.02], [0, ey + 0.06], [ex - er - 0.06, ey + 0.02], { lw: 0.03 });
  }
}

// API historique : face({ mood, look, skin, glasses, mustache, freckles, ...paramètres }) → fonction de dessin pour head().
export function face({ mood = 'calm', skin = '#e9c9a6', glasses = false, mustache = false, freckles = false, ...over } = {}) {
  const P = expr(mood, over);
  return (f) => drawFace(f, P, { skin, glasses, mustache, freckles });
}
// Animation : redessine le visage d'une tête (head() ou human().head) seulement si les paramètres ont changé.
export function updateFace(hd, P, opts = {}) {
  const key = JSON.stringify(P, (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)) + JSON.stringify(opts);
  setFace(hd, (f) => drawFace(f, P, opts), key);
}

// Coiffures (toutes), posées sur un groupe tête de rayon r : curly, spiky, bowl, bun, ponytail, afro, bald, cap, bob ; autre valeur = aucune.
export function hair(hd, style, color, r = 0.52, seed = 1) {
  const m = toon(color), R = rng(seed);
  const cap = (rx = -0.25, ext = 0.42) => part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * ext), m, { r: [rx, 0, 0], o: 0.03 });
  if (style === 'curly') {
    part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), m, { r: [-0.3, 0, 0], o: 0.03 });
    for (let i = 0; i < 14; i++) {
      const th = R() * Math.PI * 2, ph = 0.1 + R() * 0.6;
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      dir.applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.3);
      if (dir.z > 0.3 && dir.y < 0.8) continue; // dégager le front
      part(hd, new THREE.SphereGeometry(r * (0.2 + R() * 0.12), 16, 12), m, { p: dir.multiplyScalar(r * 0.95).toArray(), o: 0.025 });
    }
  } else if (style === 'spiky') {
    // mèches : cônes aplatis qui partent du crâne et retombent (frange, côtés, nuque)
    part(hd, new THREE.SphereGeometry(r * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.45), m, { r: [-0.2, 0, 0], o: 0.025 });
    const locks = [];
    for (let i = 0; i < 7; i++) locks.push([-0.75 + i * 0.25, 0.82, 0.32]);         // frange courte, au-dessus des sourcils
    for (let i = 0; i < 9; i++) locks.push([Math.PI * (0.45 + i * 0.14), 0.3, 1.0]);  // côtés et nuque
    for (const [a, el, len] of locks) {
      const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const base = dir.clone().multiplyScalar(r * 0.78).add(new THREE.Vector3(0, r * el, 0));
      const tip = dir.clone().multiplyScalar(r * 1.02).add(new THREE.Vector3(0, r * (el - 0.55 * len) + (R() - 0.5) * 0.06, 0));
      tip.x += (R() - 0.5) * 0.08;
      const lk = part(hd, new THREE.ConeGeometry(r * 0.2, base.distanceTo(tip) + 0.12, 10), m, { p: base.clone().add(tip).multiplyScalar(0.5).toArray(), s: [1, 1, 0.45], o: 0.02 });
      lk.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tip.clone().sub(base).normalize());
      lk.rotateY(a);
    }
  } else if (style === 'bowl') {
    part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), m, { r: [-0.35, 0, 0], o: 0.03 });
  } else if (style === 'bun') {
    part(hd, new THREE.SphereGeometry(r * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), m, { r: [-0.3, 0, 0], o: 0.03 });
    part(hd, new THREE.SphereGeometry(r * 0.32, 24, 16), m, { p: [0, r * 1.02, -r * 0.25] });
  } else if (style === 'ponytail') {
    cap(-0.2, 0.45);
    tube(hd, [[0, r * 0.55, -r * 0.85], [0, r * 0.2, -r * 1.25], [0, -r * 0.4, -r * 1.2], [0, -r * 0.85, -r * 0.95]], 0.13, m, 0.025);
    part(hd, new THREE.TorusGeometry(0.08, 0.035, 10, 20), toon(0xe8384f), { p: [0, r * 0.45, -r * 1.0], r: [0.9, 0, 0], o: 0.015 });
  } else if (style === 'afro') {
    for (let i = 0; i < 22; i++) {
      const th = R() * Math.PI * 2, ph = R() * 1.4;
      const d = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      if (d.z > 0.45 && d.y < 0.7) continue;
      part(hd, new THREE.SphereGeometry(r * 0.38, 18, 14), m, { p: d.multiplyScalar(r * 0.95).add(new THREE.Vector3(0, r * 0.12, -r * 0.05)).toArray(), o: 0.025 });
    }
  } else if (style === 'bald') {
    for (const sx of [-1, 1]) part(hd, new THREE.SphereGeometry(r * 0.3, 16, 12), m, { p: [sx * r * 0.88, r * 0.15, -r * 0.25], s: [0.6, 0.9, 1.2], o: 0.02 });
  } else if (style === 'cap') {
    cap(-0.2, 0.36);
    part(hd, new THREE.SphereGeometry(r * 1.07, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.3), toon(0xc0473a), { r: [-0.25, 0, 0], o: 0.03 });
    part(hd, new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.04, 32, 1, false, -Math.PI / 2, Math.PI), toon(0xc0473a), { p: [0, r * 0.62, r * 0.55], r: [0.25, 0, 0], o: 0.02 });
  } else if (style === 'bob') {
    cap(-0.15, 0.48);
    for (const sx of [-1, 1]) part(hd, new THREE.SphereGeometry(r * 0.42, 24, 16), m, { p: [sx * r * 0.82, -r * 0.05, -r * 0.15], s: [0.55, 1.35, 1.1], o: 0.025 });
    part(hd, new THREE.SphereGeometry(r * 0.9, 32, 16), m, { p: [0, 0, -r * 0.3], s: [1.15, 1, 0.9], o: 0.025 });
  }
}
