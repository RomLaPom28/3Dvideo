// PERSONNAGES « 3D simplifiée » (direction B validée le 16/12/2026) : banc d'essai des images fixes, ne modifie pas la charte.
// Un personnage = une fiche de données { morpho, peau, coiffure, cheveux, haut, bas, chaussures, visage, accessoires }.
// Recette : volumes 3D simples en aplats (matcap à ombrage ≈ 6 %), contour noir en coque inversée d'épaisseur
// proportionnelle à la tête (≈ 5 % du rayon) avec un minimum en pixels, visage dessiné en 2D projeté sur la face avant,
// détails de vêtement peints sur le tronc. Squelette compatible avec rig.js (mêmes articulations : setPose, poses existantes).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { setPose } from '../rig.js';
import { rng, INK } from '../lib.js';

// ======================= Matériaux des personnages =======================
// Contour : épaisseur monde tw (fixée par personnage) avec un minimum de minPx pixels à l'écran (pxk = taille d'un pixel à 1 m).
export const TRAIT = { pxk: { value: 0.0008 }, minPx: { value: 2.0 } };
export function regleTrait(camera, H) { TRAIT.pxk.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H; }
function traitMat(u) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { ink: { value: new THREE.Color(INK) } }]), tw: u.tw, pxk: TRAIT.pxk, minPx: TRAIT.minPx },
    vertexShader: `uniform float tw, pxk, minPx;
      #include <fog_pars_vertex>
      void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
        float w = max(tw, minPx * (-mvPosition.z) * pxk); mvPosition.xyz += n * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 ink;
      #include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(ink, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide, fog: true,
  });
}
// Ombrage quasi plat : matcap lumière haut-gauche ; ombre = assombrissement maximal (0,06 ≈ référence).
const MATCAPS = new Map();
// brillant > 0 (matière laquée) : la couleur est cuite dans la texture (le reflet blanc s'ajoute au lieu d'être multiplié).
export function matcap(ombre = 0.07, brillant = 0, couleur = 0xffffff) {
  const mk = ombre + '|' + brillant + (brillant ? '|' + couleur : ''); if (MATCAPS.has(mk)) return MATCAPS.get(mk);
  const C = brillant ? new THREE.Color(couleur).convertLinearToSRGB() : new THREE.Color(1, 1, 1);
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N);
  const L = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (x + 0.5) / N * 2 - 1, ny = 1 - (y + 0.5) / N * 2, r2 = nx * nx + ny * ny;
    const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, r2))), d = nx * L.x + ny * L.y + nz * L.z;
    const t = THREE.MathUtils.smoothstep(d, -0.25, 0.85), k = (y * N + x) * 4;
    // brillant (matière laquée) : reflet net en haut à gauche + liseré clair sur le bord, au-dessus de l'aplat
    const spec = brillant ? brillant * (THREE.MathUtils.smoothstep(d, 0.9, 0.97) * 1.6 + 0.35 * THREE.MathUtils.smoothstep(r2, 0.72, 0.98)) : 0;
    const sh = 1 - ombre * (1 - t);
    im.data[k] = Math.min(255, 255 * (C.r * sh + spec * 0.6)); im.data[k + 1] = Math.min(255, 255 * (C.g * sh + spec * 0.6)); im.data[k + 2] = Math.min(255, 255 * (C.b * sh + spec * 0.6)); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; MATCAPS.set(mk, t); return t;
}
const col = (c) => new THREE.Color(c);

// ======================= Morphologies =======================
// R : rayon de tête (m). Longueurs en rayons de tête. tronc : hanches → haut des épaules ; ampleur : bas d'un vêtement évasé ;
// taille / poitrine / epaule : rayons du tronc ; prof : épaisseur avant-arrière ; voute : dos voûté (rad) ; flechi : genoux (rad).
export const MORPHO = {
  enfant: { nom: 'Enfant', R: 0.25, jambe: 1.3, jambeR: 0.14, tronc: 1.55, ampleur: 0.78, taille: 0.62, poitrine: 0.6, epaule: 0.56, prof: 0.85, bras: 1.45, brasR: 0.15, main: 0.2, pied: 0.36, voute: 0, flechi: 0, cou: 0.72 },
  adulte: { nom: 'Adulte', R: 0.3, jambe: 1.95, jambeR: 0.13, tronc: 2.25, ampleur: 0.95, taille: 0.62, poitrine: 0.66, epaule: 0.62, prof: 0.78, bras: 1.95, brasR: 0.15, main: 0.19, pied: 0.38, voute: 0, flechi: 0, cou: 0.72 },
  mince: { nom: 'Adulte mince', R: 0.28, jambe: 2.55, jambeR: 0.11, tronc: 2.65, ampleur: 0.7, taille: 0.47, poitrine: 0.55, epaule: 0.56, prof: 0.7, bras: 2.45, brasR: 0.125, main: 0.17, pied: 0.36, voute: 0, flechi: 0, cou: 0.74 },
  corpulent: { nom: 'Adulte corpulent', R: 0.31, jambe: 1.6, jambeR: 0.19, tronc: 2.45, ampleur: 1.05, taille: 1.28, poitrine: 1.08, epaule: 0.8, prof: 0.95, bras: 1.95, brasR: 0.21, main: 0.24, pied: 0.42, voute: 0, flechi: 0, cou: 0.7 },
  age: { nom: 'Personne âgée', R: 0.29, jambe: 1.6, jambeR: 0.12, tronc: 2.15, ampleur: 0.92, taille: 0.64, poitrine: 0.6, epaule: 0.56, prof: 0.8, bras: 1.9, brasR: 0.14, main: 0.18, pied: 0.38, voute: 0.3, flechi: 0.1, cou: 0.68 },
  colosse: { nom: 'Colosse (morphologie originale)', R: 0.25, jambe: 1.35, jambeR: 0.18, tronc: 3.5, ampleur: 0.75, taille: 0.82, poitrine: 1.55, epaule: 1.5, prof: 0.68, bras: 2.7, brasR: 0.3, main: 0.4, pied: 0.48, voute: 0.06, flechi: 0, cou: 0.6 },
};
// Vêtements du haut : longueur sous les hanches (jupe, en R) et forme du bas (évasé = ampleur de la morphologie, droit = taille).
const COUPE = {
  manteau: { jupe: 0.75, evase: 1 }, pull: { jupe: 0.14, evase: 0 }, robe: { jupe: 1.15, evase: 1.12 },
  gilet: { jupe: 0.32, evase: 0.6 }, costume: { jupe: 0.42, evase: 0.25 }, salopette: { jupe: 0.16, evase: 0 },
};

// ======================= Visage (2D, repère : centre de la tête, rayon 1, y vers le haut) =======================
const NEUTRE = {
  oeil: { forme: 'rond', rx: 0.2, ry: 0.25, pup: 0.135, reg: [0, 0], haut: null, bas: 0, brille: 0, tremble: 0 },
  sourcil: { y: 0.4, i: 0, o: 0, courbe: 0.045, ep: 0.058, asym: 0 },
  bouche: { type: 'courbe', x: 0, y: -0.47, w: 0.09, h: 0.08, courbe: 0.05, pente: 0, langue: false },
  larmes: null, sueur: 0, peur: 0, veine: 0, vert: 0, joues: 0.6,
};
// 12 expressions de la planche + « parle » et « sourire » pour la mise en scène.
export const EXPRESSIONS = {
  neutre: {},
  joie: { oeil: { bas: 0.13, pup: 0.145, brille: 1 }, sourcil: { y: 0.42, i: 0.05, o: 0.035, courbe: 0.07 }, bouche: { type: 'ouverte', w: 0.17, h: 0.13, courbe: 0.05, langue: true }, joues: 0.85 },
  tristesse: { oeil: { haut: [0, 0.2], pup: 0.155, brille: 1, reg: [0, -0.3] }, sourcil: { i: 0.085, o: -0.04, courbe: -0.005 }, bouche: { type: 'zigzag', w: 0.12 }, joues: 0.45 },
  colere: { oeil: { haut: [0.4, 0.06], pup: 0.115 }, sourcil: { i: -0.11, o: 0.05, ep: 0.078, courbe: -0.012 }, bouche: { type: 'dents', w: 0.15, h: 0.085 }, joues: 0.25 },
  peur: { oeil: { rx: 0.21, ry: 0.27, pup: 0.085, tremble: 1, reg: [0.25, 0] }, sourcil: { i: 0.11, o: 0.0, courbe: 0.02 }, bouche: { type: 'vague', w: 0.13, h: 0.03 }, sueur: 1, peur: 1, joues: 0.15 },
  surprise: { oeil: { rx: 0.215, ry: 0.285, pup: 0.1 }, sourcil: { y: 0.42, i: 0.11, o: 0.1, courbe: 0.085 }, bouche: { type: 'o', w: 0.07, h: 0.095 }, joues: 0.5 },
  // dégoût : yeux plissés qui se détournent, sourcils bas, nez froncé (plis entre les yeux), lèvre retroussée d'un côté, teint verdâtre
  degout: { oeil: { haut: [0.3, 0.42], bas: 0.36, pup: 0.12, reg: [-0.55, -0.25] }, sourcil: { i: -0.09, o: -0.01, asym: -0.05, courbe: 0.0, ep: 0.064 }, bouche: { type: 'degout', w: 0.16, h: 0.08 }, nezFronce: true, vert: 0.6, joues: 0 },
  rire: { oeil: { forme: 'arc' }, sourcil: { i: 0.07, o: 0.06, courbe: 0.07 }, bouche: { type: 'ouverte', w: 0.24, h: 0.21, courbe: 0.08, langue: true }, joues: 1, larmes: 'joie' },
  pleurs: { oeil: { forme: 'serre' }, sourcil: { i: 0.11, o: -0.04, courbe: 0 }, bouche: { type: 'sanglot', w: 0.18, h: 0.13 }, larmes: 'flots', joues: 0.9 },
  mefiance: { oeil: { haut: [0.48, 0.48], bas: 0.14, pup: 0.13, reg: [0.65, -0.1] }, sourcil: { i: -0.05, o: -0.03, asym: 0.09, courbe: 0.02 }, bouche: { type: 'plate', w: 0.1, x: 0.06, pente: 0.03 }, joues: 0.3 },
  determination: { oeil: { haut: [0.26, 0.02], pup: 0.135, brille: 0 }, sourcil: { i: -0.075, o: 0.035, ep: 0.072, courbe: 0 }, bouche: { type: 'courbe', w: 0.11, courbe: -0.015, pente: 0.0 }, joues: 0.4 },
  panique: { oeil: { rx: 0.225, ry: 0.295, pup: 0.06, tremble: 2 }, sourcil: { y: 0.43, i: 0.15, o: 0.03, courbe: 0.02 }, bouche: { type: 'cri', w: 0.19, h: 0.22 }, sueur: 2, peur: 1, joues: 0 },
  parle: { bouche: { type: 'ouverte', w: 0.12, h: 0.1, courbe: 0.015, langue: true } },
  sourire: { bouche: { type: 'courbe', w: 0.13, courbe: 0.07 }, sourcil: { i: 0.02, o: 0.015 }, joues: 0.75 },
};
export const PLANCHE_EXPR = ['neutre', 'joie', 'tristesse', 'colere', 'peur', 'surprise', 'degout', 'rire', 'pleurs', 'mefiance', 'determination', 'panique'];
export const NOMS_EXPR = { neutre: 'Neutre', joie: 'Joie', tristesse: 'Tristesse', colere: 'Colère', peur: 'Peur', surprise: 'Surprise', degout: 'Dégoût', rire: 'Rire', pleurs: 'Pleurs', mefiance: 'Méfiance', determination: 'Détermination', panique: 'Panique', parle: 'Parle', sourire: 'Sourire' };
export function expression(nom = 'neutre', over = {}) {
  const e = EXPRESSIONS[nom] || {}, m = (k) => ({ ...NEUTRE[k], ...(e[k] || {}), ...(over[k] || {}) });
  return { ...NEUTRE, ...e, ...over, oeil: m('oeil'), sourcil: m('sourcil'), bouche: m('bouche') };
}

export function dessineVisage(g, E, { peau = '#e9c9a6', lunettes = false, moustache = false, taches = false, sansYeux = false, sansSourcils = false } = {}) {
  const LW = 0.055;
  const trace = (lw = LW, c = INK) => { g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const ell = (x, y, rx, ry, fill, lw) => { g.beginPath(); g.ellipse(x, y, Math.max(1e-3, rx), Math.max(1e-3, ry), 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) trace(lw); };
  const O = E.oeil, S = E.sourcil, B = E.bouche, ey = -0.04;
  // voiles de couleur (sous les traits) : peur = front bleuté, dégoût = bas du visage verdâtre
  if (E.peur) { const gr = g.createLinearGradient(0, 0.75, 0, 0.0); gr.addColorStop(0, 'rgba(80,95,190,0.42)'); gr.addColorStop(1, 'rgba(80,95,190,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); }
  if (E.vert) { const gr = g.createLinearGradient(0, -0.9, 0, -0.15); gr.addColorStop(0, 'rgba(120,170,70,0.55)'); gr.addColorStop(1, 'rgba(120,170,70,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); }
  // joues
  if (E.joues > 0) for (const s of [-1, 1]) {
    const x = s * 0.6, y = -0.3, gr = g.createRadialGradient(x, y, 0, x, y, 0.2), a = 0.65 * E.joues;
    gr.addColorStop(0, `rgba(238,128,138,${a})`); gr.addColorStop(0.55, `rgba(238,128,138,${a * 0.55})`); gr.addColorStop(1, 'rgba(238,128,138,0)');
    g.save(); g.translate(x, y); g.scale(1, 0.62); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 0.2, 0, 7); g.fill(); g.restore();
  }
  // yeux
  for (const s of [-1, 1]) {
    const x = s * 0.34;
    if (sansYeux) { /* yeux en volume (lumineux) */ }
    else if (O.forme === 'arc') { g.beginPath(); g.moveTo(x - 0.17, ey - 0.05); g.quadraticCurveTo(x, ey + 0.19, x + 0.17, ey - 0.05); trace(0.064); }
    else if (O.forme === 'serre') { g.beginPath(); g.moveTo(x + s * 0.15, ey + 0.11); g.lineTo(x - s * 0.13, ey + 0.0); g.lineTo(x + s * 0.15, ey - 0.11); trace(0.064); }
    else {
      const rx = O.rx, ry = O.ry;
      ell(x, ey, rx, ry, '#ffffff');
      g.save(); g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.clip();
      const pr = O.pup, px = x + O.reg[0] * (rx - pr) * 0.8, py = ey + O.reg[1] * (ry - pr) * 0.8;
      ell(px, py, pr, pr * 1.04, INK);
      const hl = O.brille ? 1.3 : 1;
      ell(px - pr * 0.34, py + pr * 0.4, pr * 0.34 * hl, pr * 0.34 * hl, '#ffffff');
      ell(px + pr * 0.38, py - pr * 0.36, pr * 0.15 * hl, pr * 0.15 * hl, '#ffffff');
      if (O.brille) { ell(px + pr * 0.05, py - pr * 0.05, pr * 0.1, pr * 0.1, '#ffffff'); g.beginPath(); g.ellipse(x, ey - ry * 0.95, rx * 0.8, ry * 0.25, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(120,190,240,0.75)'; g.fill(); }
      if (O.haut) { // paupière supérieure : coupe droite de l'intérieur (i) vers l'extérieur (o), part couverte depuis le haut
        const yi = ey + ry - 2 * ry * O.haut[0], yo = ey + ry - 2 * ry * O.haut[1], xi = x - s * rx * 1.2, xo = x + s * rx * 1.2;
        g.beginPath(); g.moveTo(xi, yi); g.lineTo(xo, yo); g.lineTo(xo, ey + ry * 1.3); g.lineTo(xi, ey + ry * 1.3); g.closePath(); g.fillStyle = peau; g.fill();
        g.beginPath(); g.moveTo(xi, yi); g.lineTo(xo, yo); trace(LW * 1.2);
      }
      if (O.bas > 0) { // paupière inférieure : joue qui remonte (sourire, plissement)
        const yb = ey - ry + 2 * ry * O.bas;
        g.beginPath(); g.moveTo(x - rx * 1.2, ey - ry * 1.2); g.lineTo(x - rx * 1.2, yb - ry * 0.25); g.quadraticCurveTo(x, yb + ry * 0.35, x + rx * 1.2, yb - ry * 0.25); g.lineTo(x + rx * 1.2, ey - ry * 1.2); g.closePath();
        g.fillStyle = peau; g.fill();
        g.beginPath(); g.moveTo(x - rx * 1.2, yb - ry * 0.25); g.quadraticCurveTo(x, yb + ry * 0.35, x + rx * 1.2, yb - ry * 0.25); trace(LW * 0.9);
      }
      g.restore();
      ell(x, ey, rx, ry, null, LW);
      if (O.tremble) for (let k = 0; k < O.tremble + 1; k++) { // traits de tremblement à l'extérieur de l'œil
        const a = (s > 0 ? 0 : Math.PI) + (k - O.tremble / 2) * 0.45, r0 = Math.max(rx, ry) + 0.06;
        g.beginPath(); g.moveTo(x + Math.cos(a) * r0 * 1.05, ey + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * (r0 + 0.08) * 1.05, ey + Math.sin(a) * (r0 + 0.08)); trace(0.03);
      }
    }
    // sourcils : l'extrémité intérieure monte (tristesse, peur) ou descend (colère) ; asym : le sourcil droit seul se lève
    const xi = x - s * 0.14, xo = x + s * 0.16, base = S.y + (s > 0 ? S.asym : 0);
    const yi = base + S.i, yo = base + S.o;
    if (!sansSourcils) { g.beginPath(); g.moveTo(xi, yi); g.quadraticCurveTo((xi + xo) / 2, Math.max(yi, yo) + S.courbe, xo, yo); trace(S.ep); }
    if (lunettes) ell(x, ey, 0.29, 0.29, null, 0.05);
  }
  if (lunettes) { g.beginPath(); g.moveTo(-0.05, ey + 0.05); g.quadraticCurveTo(0, ey + 0.1, 0.05, ey + 0.05); trace(0.045); }
  if (moustache) { g.beginPath(); g.moveTo(0, -0.3); g.bezierCurveTo(-0.1, -0.24, -0.22, -0.26, -0.26, -0.36); g.bezierCurveTo(-0.15, -0.34, -0.06, -0.36, 0, -0.33);
    g.bezierCurveTo(0.06, -0.36, 0.15, -0.34, 0.26, -0.36); g.bezierCurveTo(0.22, -0.26, 0.1, -0.24, 0, -0.3); g.fillStyle = '#5a4030'; g.fill(); trace(0.03); }
  if (taches) for (const s of [-1, 1]) for (const [a, b] of [[0.5, -0.2], [0.6, -0.26], [0.53, -0.3], [0.66, -0.19]]) ell(s * a, b, 0.016, 0.016, '#b07a52');
  if (E.nezFronce) for (const [y, l] of [[-0.13, 0.075], [-0.2, 0.06]]) { g.beginPath(); g.moveTo(-l, y); g.quadraticCurveTo(-l / 2, y + 0.025, 0, y); g.quadraticCurveTo(l / 2, y - 0.025, l, y); trace(0.028); }
  // bouche
  const mx = B.x, my = B.y + (moustache ? -0.04 : 0), w = B.w, h = B.h, c = B.courbe, p = B.pente;
  const sombre = '#5e2226', langue = '#e2737b';
  g.beginPath();
  if (B.type === 'courbe') { g.moveTo(mx - w, my + c * 0.5 - p); g.quadraticCurveTo(mx, my - c * 1.2, mx + w, my + c * 0.5 + p); trace(0.048); }
  else if (B.type === 'plate') { g.moveTo(mx - w, my - p); g.lineTo(mx + w, my + p); trace(0.048); }
  else if (B.type === 'zigzag') { g.moveTo(mx - w, my); for (let i = 1; i <= 6; i++) g.lineTo(mx - w + i * (w / 3), my + (i % 2 ? 0.03 : -0.005)); trace(0.043); }
  else if (B.type === 'vague') { g.moveTo(mx - w, my); for (let i = 1; i <= 16; i++) { const t = i / 16; g.lineTo(mx - w + 2 * w * t, my + Math.sin(t * Math.PI * 4) * 0.022); } trace(0.042); }
  else if (B.type === 'o') { ell(mx, my - 0.02, w, h, sombre, 0.045); }
  else if (B.type === 'crocs') { // gueule de créature : fente sombre bordée de dents pointues (h = ouverture)
    const n = B.n ?? 7, fond = B.fond ?? '#140a0c', dent = B.dent ?? '#f2eee4';
    g.ellipse(mx, my, w, Math.max(0.012, h), 0, 0, Math.PI * 2); g.fillStyle = fond; g.fill();
    g.save(); g.beginPath(); g.ellipse(mx, my, w, Math.max(0.012, h), 0, 0, Math.PI * 2); g.clip(); g.fillStyle = dent;
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) { const x0 = mx - w + (2 * w) * (i / n), x1 = x0 + 2 * w / n, yb = my + sg * h * 1.05;
      g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.lineTo((x0 + x1) / 2, yb - sg * Math.max(0.03, h * 0.75)); g.closePath(); g.fill(); }
    g.restore(); g.beginPath(); }
  else if (B.type === 'ouverte' || B.type === 'sanglot' || B.type === 'cri') {
    const up = B.type === 'ouverte' ? 1 : -1, top = my + c * 0.6;
    const forme = () => { g.beginPath();
      if (B.type === 'ouverte') { g.moveTo(mx - w, top); g.quadraticCurveTo(mx, top - c * 0.6, mx + w, top); g.bezierCurveTo(mx + w * 0.9, top - h * 1.4, mx - w * 0.9, top - h * 1.4, mx - w, top); }
      else if (B.type === 'sanglot') { g.moveTo(mx - w, my - h * 0.55); g.bezierCurveTo(mx - w * 0.85, my + h * 0.75, mx + w * 0.85, my + h * 0.75, mx + w, my - h * 0.55); g.quadraticCurveTo(mx, my - h * 0.75, mx - w, my - h * 0.55); }
      else { g.moveTo(mx - w * 0.75, my + h * 0.35); g.quadraticCurveTo(mx, my + h * 0.55, mx + w * 0.75, my + h * 0.35); g.bezierCurveTo(mx + w * 1.1, my - h * 0.4, mx + w * 0.5, my - h * 1.0, mx, my - h * 1.0); g.bezierCurveTo(mx - w * 0.5, my - h * 1.0, mx - w * 1.1, my - h * 0.4, mx - w * 0.75, my + h * 0.35); }
      g.closePath(); };
    forme(); g.fillStyle = sombre; g.fill();
    g.save(); forme(); g.clip();
    if (B.langue || B.type !== 'cri') ell(mx, (B.type === 'ouverte' ? top - h * 1.05 : my - h * 0.75), w * 0.6, h * 0.42, langue);
    if (B.type === 'cri') { g.fillStyle = '#ffffff'; g.fillRect(mx - w, my + h * 0.12, 2 * w, h * 0.4); ell(mx, my - h * 0.95, w * 0.5, h * 0.3, langue); }
    g.restore(); forme(); trace(0.046);
    void up;
  }
  else if (B.type === 'dents') { // dents serrées
    g.beginPath(); g.roundRect(mx - w, my - h * 0.6, 2 * w, h * 1.1, h * 0.4); g.fillStyle = '#ffffff'; g.fill(); trace(0.045);
    g.beginPath(); g.moveTo(mx - w * 0.95, my - h * 0.05); g.lineTo(mx + w * 0.95, my - h * 0.05); for (const t of [-0.5, 0, 0.5]) { g.moveTo(mx + t * w, my + h * 0.48); g.lineTo(mx + t * w, my - h * 0.58); } trace(0.025);
  }
  else if (B.type === 'degout') { // rictus : coin gauche tiré vers le bas, lèvre supérieure retroussée à droite sur des dents serrées
    const forme = () => { g.beginPath(); g.moveTo(mx - w, my - 0.035);
      g.bezierCurveTo(mx - w * 0.4, my + 0.0, mx + w * 0.1, my + h * 1.1, mx + w * 0.55, my + h * 0.95);
      g.quadraticCurveTo(mx + w * 0.9, my + h * 0.7, mx + w, my + h * 0.25);
      g.bezierCurveTo(mx + w * 0.7, my - h * 0.35, mx - w * 0.2, my - h * 0.2, mx - w, my - 0.035); g.closePath(); };
    forme(); g.fillStyle = sombre; g.fill();
    g.save(); forme(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(mx - w * 0.3, my + h * 0.15, w * 1.4, h * 0.95);
    g.beginPath(); for (const t of [0.05, 0.35, 0.65]) { g.moveTo(mx + t * w, my + h * 1.1); g.lineTo(mx + t * w, my + h * 0.2); } trace(0.02); g.restore();
    forme(); trace(0.046);
  }
  else if (B.type === 'grimace') { // dégoût : lèvre retroussée d'un côté, langue sortie
    if (B.langue) { g.save(); g.beginPath(); g.ellipse(mx - w * 0.3, my - 0.07, w * 0.34, 0.075, 0.2, 0, Math.PI * 2); g.fillStyle = langue; g.fill(); trace(0.035); g.restore(); g.beginPath(); }
    g.moveTo(mx - w, my - 0.01); g.bezierCurveTo(mx - w * 0.4, my + 0.04, mx - w * 0.1, my - 0.05, mx + w * 0.3, my + 0.02); g.quadraticCurveTo(mx + w * 0.7, my + 0.07, mx + w, my + 0.09); trace(0.046);
  }
  // larmes, sueur, veine
  const goutte = (x, y, k = 1) => { g.beginPath(); g.moveTo(x, y + 0.13 * k); g.quadraticCurveTo(x + 0.075 * k, y, x, y - 0.06 * k); g.quadraticCurveTo(x - 0.075 * k, y, x, y + 0.13 * k); g.fillStyle = '#7cc3ef'; g.fill(); trace(0.026); };
  if (E.larmes === 'goutte') goutte(0.44, ey - 0.32);
  if (E.larmes === 'joie') for (const s of [-1, 1]) goutte(s * 0.56, ey - 0.02, 0.7);
  if (E.larmes === 'flots') for (const s of [-1, 1]) { // deux ruisseaux du coin de l'œil vers le menton
    const x0 = s * 0.3, pts = [[x0, ey - 0.1], [x0 + s * 0.03, -0.35], [x0 - s * 0.01, -0.6], [x0 + s * 0.04, -0.85]];
    g.beginPath(); g.moveTo(pts[0][0] - 0.05, pts[0][1]); for (const [a, b] of pts.slice(1)) g.lineTo(a - 0.045, b); for (const [a, b] of pts.slice().reverse()) g.lineTo(a + 0.045, b);
    g.closePath(); g.fillStyle = 'rgba(124,195,239,0.95)'; g.fill(); trace(0.026);
  }
  if (E.sueur) for (let k = 0; k < E.sueur; k++) goutte(0.74 - k * 0.12, 0.42 - k * 0.2, 0.75);
  if (E.veine) { const x = -0.62, y = 0.56; g.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(x + a * 0.035, y + b * 0.035); g.quadraticCurveTo(x + a * 0.05, y + b * 0.11, x + a * 0.11, y + b * 0.05); } trace(0.032, '#c0392b'); }
}

// ======================= Construction =======================
const G = (par, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; };
// Pièce : maillage + contour optionnel (coque inversée qui partage l'épaisseur du personnage).
function piece(ctx, parent, geo, couleur, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], trait = true, map = null, ombre } = {}) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r);
  const m = new THREE.Mesh(geo, ctx.mat(couleur, map, ombre)); m.scale.set(...s); m.castShadow = true; m.receiveShadow = false; g.add(m);
  if (trait) { const h = new THREE.Mesh(geo, ctx.trait); h.scale.set(...s); g.add(h); }
  parent.add(g); return g;
}
function membre(ctx, parent, a, b, rad, couleur, opt = {}) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), len = A.distanceTo(Bv);
  const g = piece(ctx, parent, new THREE.CapsuleGeometry(rad, Math.max(0.001, len), 6, 18), couleur, { p: A.clone().add(Bv).multiplyScalar(0.5).toArray(), ...opt });
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); return g;
}

// Rayon du tronc à la hauteur y (repère colonne : 0 = hanches) d'après la fiche et la coupe du vêtement.
function profilTronc(M, coupe, R) {
  const T = M.tronc * R, j = coupe.jupe * R;
  const bas = coupe.evase ? Math.max(M.taille, M.ampleur * coupe.evase) : M.taille * 1.02;
  const pts = [[-j, bas * 0.9], [-j + 0.05 * R, bas], [Math.max(-j + 0.1 * R, T * 0.3), M.taille], [T * 0.66, M.poitrine], [T * 0.87, M.epaule], [T, M.epaule * 0.45]];
  const c = new THREE.SplineCurve(pts.map(([y, r]) => new THREE.Vector2(y, r * R))), P = c.getPoints(80);
  const rad = (y) => { let b = P[0]; for (const q of P) if (Math.abs(q.x - y) < Math.abs(b.x - y)) b = q; return b.y; };
  return { rad, y0: -j, y1: T };
}

// Texture du tronc (u = tour, 0,5 = devant ; v = hauteur) : boutons, fermeture, bandes, col, cravate, bretelles…
function texTronc(H, y0, y1, haut, R) {
  const W = 1024, Hc = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = Hc; const g = cv.getContext('2d');
  const N = 40, vOf = (y) => (1 + ((y - y0) / (y1 - y0)) * N) / (N + 2), Y = (y) => (1 - vOf(y)) * Hc;
  const U = (a) => (0.5 + a / (2 * Math.PI)) * W; // a : angle depuis le devant (rad)
  const c1 = '#' + col(haut.couleur).getHexString(), c2 = haut.couleur2 ? '#' + col(haut.couleur2).getHexString() : '#e8e2d4';
  g.fillStyle = c1; g.fillRect(0, 0, W, Hc);
  const ink = (lw) => { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  const bouton = (a, y, r = 0.09) => { g.beginPath(); g.ellipse(U(a), Y(y), r * R * 260, r * R * 260 * 1.6, 0, 0, 7); g.fillStyle = haut.boutons || '#2b2420'; g.fill(); };
  const T = y1, t = haut.type;
  if (t === 'manteau') { for (const k of [0.15, 0.42, 0.68]) bouton(0, T * k - (y0 < 0 ? 0 : 0), 0.085); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(U(0) - 2, Y(T * 0.92), 4, Y(y0) - Y(T * 0.92)); }
  if (t === 'gilet') {
    g.fillStyle = c2; for (const k of [0.12, 0.45]) { const y = T * k; g.fillRect(0, Y(y + 0.12 * R), W, Y(y) - Y(y + 0.12 * R)); }
    g.beginPath(); g.moveTo(U(0), Y(T * 0.95)); g.lineTo(U(0), Y(y0)); ink(6);
  }
  if (t === 'pull') { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, Y(y0 + 0.22 * R), W, Y(y0) - Y(y0 + 0.22 * R));
    if (haut.rayures) { g.fillStyle = c2; for (let k = 0; k < 4; k++) { const y = T * (0.28 + k * 0.14); g.fillRect(0, Y(y + 0.1 * R), W, Y(y) - Y(y + 0.1 * R)); } } }
  if (t === 'robe') { g.fillStyle = c2; g.fillRect(0, Y(T * 0.32), W, Y(T * 0.25) - Y(T * 0.32));
    if (haut.pois) { const Rg = rng(5); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 140; i++) { g.beginPath(); g.arc(Rg() * W, Rg() * Hc, 7, 0, 7); g.fill(); } } }
  if (t === 'costume') { // chemise en V, cravate, revers, deux boutons
    const yV = T * 0.48, top = T * 0.99;
    g.beginPath(); g.moveTo(U(-0.55), Y(top)); g.lineTo(U(0), Y(yV)); g.lineTo(U(0.55), Y(top)); g.closePath(); g.fillStyle = '#f2efe8'; g.fill(); ink(5);
    g.beginPath(); g.moveTo(U(-0.07), Y(top)); g.lineTo(U(0.07), Y(top)); g.lineTo(U(0.05), Y(yV + 0.1 * R)); g.lineTo(U(0), Y(yV - 0.05 * R)); g.lineTo(U(-0.05), Y(yV + 0.1 * R)); g.closePath(); g.fillStyle = haut.cravate || '#8e2a2a'; g.fill(); ink(4);
    bouton(0, T * 0.36, 0.06); bouton(0, T * 0.2, 0.06); g.beginPath(); g.moveTo(U(0), Y(yV)); g.lineTo(U(0), Y(y0)); ink(4);
  }
  if (t === 'salopette') { // bas en couleur 2 jusqu'à la taille, bavette devant, bretelles
    g.fillStyle = c2; g.fillRect(0, Y(T * 0.42), W, Hc - Y(T * 0.42));
    g.fillRect(U(-0.5), Y(T * 0.8), U(0.5) - U(-0.5), Y(T * 0.42) - Y(T * 0.8));
    g.beginPath(); g.rect(U(-0.5), Y(T * 0.8), U(0.5) - U(-0.5), Y(T * 0.42) - Y(T * 0.8)); ink(4);
    for (const a of [-0.38, 0.38]) { g.fillRect(U(a) - 14, Y(T), 28, Y(T * 0.8) - Y(T)); g.fillRect(U(a > 0 ? Math.PI - 0.4 : -Math.PI + 0.4) - 14, Y(T), 28, Y(T * 0.42) - Y(T)); }
    for (const a of [-0.38, 0.38]) bouton(a, T * 0.77, 0.06);
    g.beginPath(); g.rect(U(-0.22), Y(T * 0.66), U(0.22) - U(-0.22), Y(T * 0.52) - Y(T * 0.66)); ink(3);
  }
  // insignes : écusson ou badge sur la poitrine (a = angle depuis le devant, côté gauche du porteur par défaut)
  for (const b of [].concat(haut.insignes || [])) { const a = b.a ?? 0.45, y = (b.y ?? 0.72) * T, r = (b.r ?? 0.11) * R, cx = U(a), cy = Y(y), px = (U(a + 0.01) - U(a)) / (0.01) / (R * M_TOUR), py = (Y(y) - Y(y + 0.01 * R)) / (0.01 * R);
    g.fillStyle = b.couleur || '#e0b84a'; g.beginPath();
    if (b.forme === 'bande') g.rect(cx - r * 1.3 * px, cy - r * 0.5 * py, r * 2.6 * px, r * py); else g.ellipse(cx, cy, r * px, r * py, 0, 0, 7);
    g.fill(); ink(3); if (b.couleur2) { g.fillStyle = b.couleur2; g.beginPath(); g.ellipse(cx, cy, r * 0.45 * px, r * 0.45 * py, 0, 0, 7); g.fill(); } }
  const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8; return t2;
}
const M_TOUR = 0.6; // rayon moyen du tronc (en R) pour convertir un angle en largeur peinte

// Couvre-chefs : indépendants de la coiffure (posés par-dessus), détachables (groupe nommé 'couvreChef' : chute, vol).
// type : casquette (visière), kepi (calot cylindrique + visière), chapeau (bords ronds), casque (demi-sphère), haut_de_forme.
export function couvreChef(ctx, hd, c, R) {
  const g = new THREE.Group(); g.name = 'couvreChef'; hd.add(g);
  const k = c.couleur ?? 0x2a3550, k2 = c.couleur2 ?? 0x15161a, ins = c.insigne;
  const y0 = (c.hauteur ?? 0.62) * R, tl = c.inclinaison ?? -0.12;
  g.position.set(0, y0, -0.05 * R); g.rotation.x = tl;
  if (c.type === 'casquette' || c.type === 'kepi') {
    const h = (c.type === 'kepi' ? 0.55 : 0.42) * R, rb = 0.98 * R, rt = (c.type === 'kepi' ? 1.02 : 1.08) * R;
    piece(ctx, g, new THREE.CylinderGeometry(rt, rb, h, 40), k, { p: [0, h / 2, 0], s: [1, 1, c.type === 'kepi' ? 1 : 1.04] });
    if (c.type === 'casquette') piece(ctx, g, new THREE.SphereGeometry(rt, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), k, { p: [0, h, 0], s: [1, 0.28, 1.04] });
    piece(ctx, g, new THREE.CylinderGeometry(rb * 1.005, rb * 1.005, 0.13 * R, 40), k2, { p: [0, 0.07 * R, 0] });
    const v = piece(ctx, g, new THREE.CylinderGeometry(0.62 * R, 0.62 * R, 0.05 * R, 32, 1, false, -Math.PI / 2, Math.PI), k2, { p: [0, 0.02 * R, 0.72 * R], s: [1.15, 1, 0.75] }); v.rotation.x = 0.22;
    if (ins) piece(ctx, g, new THREE.CylinderGeometry(0.15 * R, 0.15 * R, 0.03 * R, 20), ins, { p: [0, h * 0.55, rb * 1.0 + 0.01 * R], r: [Math.PI / 2, 0, 0] });
  } else if (c.type === 'chapeau' || c.type === 'haut_de_forme') {
    const h = (c.type === 'haut_de_forme' ? 1.2 : 0.6) * R;
    piece(ctx, g, new THREE.CylinderGeometry(0.85 * R, 0.98 * R, h, 40), k, { p: [0, h / 2, 0] });
    piece(ctx, g, new THREE.CylinderGeometry(1.55 * R, 1.55 * R, 0.06 * R, 48), k, { p: [0, 0.03 * R, 0] });
    piece(ctx, g, new THREE.CylinderGeometry(0.99 * R, 0.99 * R, 0.16 * R, 40), k2, { p: [0, 0.12 * R, 0] });
  } else if (c.type === 'casque') {
    piece(ctx, g, new THREE.SphereGeometry(1.1 * R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), k, { p: [0, -0.15 * R, 0] });
  }
  return g;
}

// Coiffures : une CALOTTE MODELÉE sur le crâne (coque dont l'épaisseur suit une ligne d'implantation : front, tempes,
// pattes devant l'oreille, nuque) puis des volumes propres au style. L'épaisseur s'effile jusqu'à zéro au bord : plus de
// marche nette sur le front, donc plus d'effet « casque ». La frange est découpée en mèches pointues ; la raie est un sillon.
export const OMBRE_CHEVEUX = 0.2;
export const COIFFURES = ['boucles', 'piques', 'chignon', 'chauve', 'carre', 'longs', 'queue', 'bonnet', 'raie'];
const lisse = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Interpolation douce d'une suite de clés [angle, valeur].
const courbe = (cles, x) => { if (x <= cles[0][0]) return cles[0][1]; for (let i = 1; i < cles.length; i++) if (x <= cles[i][0]) { const [x0, y0] = cles[i - 1], [x1, y1] = cles[i]; return y0 + (y1 - y0) * lisse(x0, x1, x); } return cles[cles.length - 1][1]; };
// o : front (élévation de la ligne au milieu du front, rad), tempe, patte (bas de la patte), oreille, nuque, ep / epHaut (épaisseur en R),
//     frange { h, dents, amp, larg }, raie (angle de la raie, rad), couronne (chauve : bande de l'oreille à la nuque), bosse (relief).
function calotteModelee(ctx, hd, R, couleur, o = {}) {
  const { front = 0.62, tempe = 0.3, patte = -0.04, oreille = 0.16, nuque = -0.42, ep = 0.07, epHaut = 0.17, frange = null, raie = null, couronne = false, bosse = 0.05, seed = 1, fondu = 0.16 } = o;
  const geo = new THREE.SphereGeometry(R, 144, 96), P = geo.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    d.set(P.getX(i), P.getY(i), P.getZ(i)).normalize();
    const a = Math.atan2(d.x, d.z), aa = Math.abs(a), el = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
    let e, th;
    if (couronne) { // chauve : couronne continue au-dessus des oreilles et autour de la nuque, bord haut et bas effilés
      // bord haut festonné (touffes), bord bas qui suit l'oreille puis descend à la nuque ; épaisseur maximale au milieu de la bande
      const lo = courbe([[1.15, 0.0], [1.6, -0.16], [2.4, -0.36], [Math.PI, -0.42]], aa) + 0.03 * Math.sin(a * 13 + seed);
      const hi = courbe([[1.15, 0.1], [1.6, 0.24], [2.4, 0.26], [Math.PI, 0.22]], aa) - 0.07 * Math.abs(Math.sin(a * 7 + seed));
      e = Math.min(el - lo, hi - el, (aa - 1.1) * 0.8); th = ep * (0.55 + 0.45 * lisse(0, 0.12, e));
    } else {
      let h = courbe([[0, front], [0.6, front - 0.04], [0.92, tempe], [1.03, patte], [1.12, patte], [1.32, oreille], [1.9, oreille], [2.5, nuque * 0.7], [Math.PI, nuque]], aa);
      if (frange) { // mèches pointues : la pointe descend à frange.h, le creux entre deux mèches remonte de frange.amp
        const u = (a / frange.larg + 1) / 2 * frange.dents, tri = Math.abs((u % 1) - 0.5) * 2, w = lisse(frange.larg, frange.larg - 0.25, aa);
        h = Math.min(h, h + (frange.h + frange.amp * (1 - tri) - h) * w);
      }
      e = el - h; th = ep + (epHaut - ep) * lisse(0.1, 1.3, el);
      if (raie != null) th *= 1 - 0.75 * Math.exp(-(((a - raie) / 0.05) ** 2)) * lisse(0.45, 0.8, el) * (aa < 1.6 ? 1 : 0);
    }
    th *= 1 + bosse * Math.sin(a * 9 + seed) * Math.sin(el * 7 + seed * 2);
    const t = th * THREE.MathUtils.clamp(e / fondu, -0.25, 1);
    P.setXYZ(i, d.x * R * (1 + t), d.y * R * (1 + t), d.z * R * (1 + t));
  }
  geo.computeVertexNormals(); geo.userData.garder = true;
  return piece(ctx, hd, geo, couleur);
}
function coiffure(ctx0, hd, style, couleur, R, seed = 1, couleur2 = 0xc0473a) {
  const c0 = col(couleur); if (c0.getHSL({}).l < 0.12) couleur = c0.lerp(col(0x3a332e), 0.55).getHex(); // un noir pur avale les contours intérieurs
  const ctx = { ...ctx0, mat: (c, map, om) => ctx0.mat(c, map, om ?? OMBRE_CHEVEUX) };
  const Rg = rng(seed), sph = (r, ws = 32, hs = 22) => new THREE.SphereGeometry(r, ws, hs);
  const calotte = (o) => calotteModelee(ctx, hd, R, couleur, { seed, ...o });
  const lobe = (dir, r, k = 0.98, c = couleur, s = [1, 1, 1]) => piece(ctx, hd, sph(r * R), c, { p: dir.clone().normalize().multiplyScalar(k * R).toArray(), s });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (style === 'boucles') { // calotte bosselée + boucles rondes sur le dessus ; bord du front en boucles irrégulières
    calotte({ front: 0.6, ep: 0.1, epHaut: 0.2, bosse: 0.12, frange: { h: 0.5, dents: 6, amp: 0.12, larg: 0.85 } });
    for (let i = 0; i < 22; i++) {
      const th = (i / 22) * Math.PI * 2 + Rg() * 0.2, ph = 0.2 + (i % 3) * 0.3 + Rg() * 0.12;
      const d = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
      if (d.z > 0.3 && d.y < 0.7) continue;
      lobe(d, 0.22 + Rg() * 0.08, 1.04);
    }
    for (const i of [-2, -0.7, 0.6, 1.9]) lobe(V(i * 0.22, 0.8, 0.55), 0.17 + Rg() * 0.04, 1.06);
  } else if (style === 'piques') { // calotte à frange pointue + mèches en pointes sur le dessus et la nuque
    calotte({ front: 0.6, ep: 0.06, epHaut: 0.14, frange: { h: 0.46, dents: 7, amp: 0.16, larg: 0.95 } });
    const pique = (base, tip, r) => { const b = V(...base).multiplyScalar(R), t = V(...tip).multiplyScalar(R), L = b.distanceTo(t);
      const g = piece(ctx, hd, new THREE.ConeGeometry(r * R, L, 12), couleur, { p: b.clone().add(t).multiplyScalar(0.5).toArray(), s: [1, 1, 0.55] });
      g.quaternion.setFromUnitVectors(V(0, 1, 0), t.clone().sub(b).normalize()); };
    for (let i = 0; i < 5; i++) { const a = -1.3 + i * 0.65; pique([Math.sin(a) * 0.4, 0.9, Math.cos(a) * 0.3 - 0.12], [Math.sin(a) * 0.72, 1.32 + Rg() * 0.08, Math.cos(a) * 0.5 - 0.25], 0.27); }
    for (let i = 0; i < 4; i++) { const a = Math.PI * (0.75 + i * 0.17); pique([Math.sin(a) * 0.82, 0.45, Math.cos(a) * 0.82], [Math.sin(a) * 1.1, 0.02, Math.cos(a) * 1.1], 0.22); }
  } else if (style === 'chignon') { // cheveux tirés vers le haut : nuque haute, chignon et ruban
    calotte({ front: 0.64, ep: 0.05, epHaut: 0.12, nuque: -0.2, patte: 0.0, bosse: 0.03 });
    piece(ctx, hd, sph(0.42 * R), couleur, { p: [0, 1.1 * R, -0.25 * R] });
    piece(ctx, hd, new THREE.TorusGeometry(0.3 * R, 0.06 * R, 10, 28), couleur2, { p: [0, 0.86 * R, -0.2 * R], r: [Math.PI / 2 + 0.35, 0, 0] });
  } else if (style === 'chauve') { // couronne continue de l'oreille à la nuque, crâne nu
    calotteModelee(ctx, hd, R, couleur, { couronne: true, ep: 0.075, bosse: 0.2, fondu: 0.12, seed });
  } else if (style === 'carre') { // carré au menton, frange découpée sur le front
    calotte({ front: 0.6, ep: 0.08, epHaut: 0.15, nuque: -0.6, tempe: 0.22, patte: -0.45, oreille: -0.4, frange: { h: 0.36, dents: 8, amp: 0.13, larg: 0.98 } });
    for (const s of [-1, 1]) piece(ctx, hd, sph(0.45 * R), couleur, { p: [s * 0.8 * R, -0.18 * R, -0.16 * R], s: [0.55, 1.35, 1.05] });
    piece(ctx, hd, sph(0.95 * R), couleur, { p: [0, -0.12 * R, -0.32 * R], s: [1.1, 0.95, 0.82] });
  } else if (style === 'longs') { // cheveux longs jusqu'aux épaules, raie au milieu
    calotte({ front: 0.62, ep: 0.08, epHaut: 0.15, nuque: -0.6, patte: -0.35, raie: 0 });
    for (const s of [-1, 1]) membre(ctx, hd, [s * 0.86 * R, 0.2 * R, -0.12 * R], [s * 0.95 * R, -1.05 * R, -0.28 * R], 0.28 * R, couleur);
    piece(ctx, hd, new THREE.CapsuleGeometry(0.9 * R, 1.2 * R, 8, 24), couleur, { p: [0, -0.45 * R, -0.42 * R], s: [1.08, 1, 0.55] });
  } else if (style === 'queue') { // cheveux tirés en queue de cheval
    calotte({ front: 0.62, ep: 0.05, epHaut: 0.12, nuque: -0.3, patte: -0.05, frange: { h: 0.5, dents: 5, amp: 0.1, larg: 0.6 } });
    piece(ctx, hd, new THREE.TorusGeometry(0.14 * R, 0.06 * R, 10, 24), couleur2, { p: [0, 0.55 * R, -1.04 * R], r: [0.9, 0, 0] });
    const crv = new THREE.CatmullRomCurve3([V(0, 0.55, -1.04), V(0, 0.4, -1.35), V(0.05, -0.1, -1.42), V(0.12, -0.6, -1.25)].map((v) => v.multiplyScalar(R)));
    const geo = new THREE.TubeGeometry(crv, 40, 0.2 * R, 16, false), P = geo.attributes.position;
    for (let i = 0; i <= 40; i++) { const c = crv.getPointAt(i / 40), f = 1 - 0.75 * Math.pow(i / 40, 1.5); for (let j = 0; j <= 16; j++) { const k = i * 17 + j; const v = V(P.getX(k), P.getY(k), P.getZ(k)).sub(c).multiplyScalar(f).add(c); P.setXYZ(k, v.x, v.y, v.z); } }
    geo.computeVertexNormals(); geo.userData.garder = true; piece(ctx, hd, geo, couleur);
    piece(ctx, hd, sph(0.2 * R), couleur, { p: crv.getPointAt(0).toArray() });
  } else if (style === 'bonnet') { // bonnet de laine (couleur2) avec revers et pompon, mèches sur les côtés
    for (const s of [-1, 1]) piece(ctx, hd, sph(0.24 * R), couleur, { p: [s * 0.85 * R, 0.12 * R, -0.25 * R], s: [0.6, 1, 1.1] });
    piece(ctx, hd, sph(R, 48, 32), couleur2, { p: [0, 0.32 * R, -0.12 * R], s: [1.06, 0.9, 1.06] });
    piece(ctx, hd, new THREE.TorusGeometry(0.93 * R, 0.13 * R, 14, 48), couleur2, { p: [0, 0.5 * R, -0.08 * R], r: [Math.PI / 2 + 0.28, 0, 0], s: [1.08, 1.08, 1] });
    piece(ctx, hd, sph(0.25 * R), 0xf2ece0, { p: [0, 1.28 * R, -0.25 * R] });
  } else if (style === 'raie') { // court, raie sur le côté avec une mèche qui balaie le front
    calotte({ front: 0.6, ep: 0.07, epHaut: 0.15, raie: -0.55 });
    const g = piece(ctx, hd, sph(0.5 * R), couleur, { p: [0.26 * R, 0.84 * R, 0.28 * R], s: [1.3, 0.45, 0.85] }); g.rotation.z = -0.35;
  }
}

// Accessoires tenus en main (accrochés au groupe main) : tasse, livre, téléphone, lanterne, canne, parapluie.
export function objetEnMain(ctx, main, type, R) {
  const o = new THREE.Group(); main.add(o);
  const box = (w, h, d, c, p, r = 0.01) => piece(ctx, o, new RoundedBoxGeometry(w, h, d, 3, r), c, { p });
  if (type === 'tasse') { piece(ctx, o, new THREE.CylinderGeometry(0.06, 0.05, 0.11, 24), 0xe8e0d0, { p: [0, 0.03, 0.08] }); piece(ctx, o, new THREE.TorusGeometry(0.03, 0.01, 8, 16), 0xe8e0d0, { p: [0.065, 0.03, 0.08], r: [0, Math.PI / 2, 0] }); }
  if (type === 'livre') { box(0.2, 0.26, 0.05, 0xb8392b, [0, 0.06, 0.06]); box(0.19, 0.25, 0.04, 0xf4ecd8, [0.008, 0.06, 0.062], 0.005); }
  if (type === 'telephone') box(0.08, 0.15, 0.015, 0x22252b, [0, 0.07, 0.05]);
  if (type === 'lanterne') { membre(ctx, o, [0, 0, 0], [0, -0.12, 0], 0.008, 0x2e2e30); box(0.14, 0.18, 0.14, 0x3a3a3c, [0, -0.24, 0], 0.02);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd28a).multiplyScalar(2) })); l.position.set(0, -0.24, 0.0); o.add(l); }
  if (type === 'canne') { main.updateMatrixWorld(true); let rt = main; while (rt.parent && !rt.userData.actor) rt = rt.parent; rt.updateMatrixWorld(true); const hy = main.getWorldPosition(new THREE.Vector3()).y - rt.getWorldPosition(new THREE.Vector3()).y;
    membre(ctx, o, [0, 0.02, 0.02], [0, -Math.max(0.2, hy - 0.02), 0.06], 0.018, 0x6e4a2e); const h = piece(ctx, o, new THREE.TorusGeometry(0.05, 0.018, 8, 20, Math.PI), 0x6e4a2e, { p: [0, 0.02, 0.07] }); h.rotation.y = Math.PI / 2; }
  if (type === 'parapluie') { membre(ctx, o, [0, -0.1, 0], [0, 0.9, 0], 0.012, 0x2e2e30); piece(ctx, o, new THREE.SphereGeometry(0.6, 24, 10, 0, Math.PI * 2, 0, 1.0), 0x2f6fd6, { p: [0, 0.4, 0], trait: true }); }
  return o;
}

// spec : { nom, morpho, peau, coiffure, cheveux, cheveux2, haut: { type, couleur, couleur2, … }, bas, chaussures, expr, regard,
//          lunettes, moustache, taches, echarpe: { couleur, couleur2 }, objet: { main: 'R'|'L', type }, ombre, teinte, p, ry }
export function personnage(parent, spec = {}) {
  const M = { ...MORPHO[spec.morpho || 'adulte'], ...(spec.ajuste || {}) }, R = M.R;
  const coupe = COUPE[spec.haut?.type || 'pull'];
  const teinte = col(spec.teinte ?? 0xffffff), ombre = spec.ombre ?? 0.07;
  const ech = spec.echelle || 1, mats = new Map(), u = { tw: { value: (spec.trait ?? 0.05) * R * ech } };
  const ctx = {
    trait: traitMat(u),
    mat(c, map, om) { const k = c + '|' + (map ? map.uuid : '') + '|' + (om ?? ombre);
      const br = spec.brillant || 0;
      if (!mats.has(k)) mats.set(k, new THREE.MeshMatcapMaterial({ color: (br ? col(0xffffff) : col(c)).multiply(teinte), map: map || null, matcap: matcap(om ?? ombre, br, c) }));
      return mats.get(k); },
  };
  const root = G(parent, spec.p || [0, 0, 0]); root.rotation.y = spec.ry || 0; root.scale.setScalar(ech); root.userData.actor = spec.nom || 'personnage';
  const J = {}, footH = 0.13 * R, th = M.jambe * R / 2, sh = th;
  const hipY = M.jambe * R + footH * 1.4;
  J.hips = G(root, [0, hipY, 0]); J.spine = G(J.hips);
  // tronc (tour) avec texture de vêtement
  const pf = profilTronc(M, coupe, R), N = 40, prof = [new THREE.Vector2(0.001, pf.y0)];
  for (let i = 0; i <= N; i++) { const y = pf.y0 + (i / N) * (pf.y1 - pf.y0); prof.push(new THREE.Vector2(Math.max(0.001, pf.rad(y)), y)); }
  prof.push(new THREE.Vector2(0.001, pf.y1 + 0.005));
  const haut = { type: 'pull', couleur: 0x2f6fd6, ...(spec.haut || {}) };
  piece(ctx, J.spine, new THREE.LatheGeometry(prof, 64, Math.PI), 0xffffff, { s: [1, 1, M.prof], map: texTronc(0, pf.y0, pf.y1, haut, R) }).userData.vetement = true;
  // tête (pas de cou : la tête repose sur le haut du tronc)
  J.neck = G(J.spine, [0, pf.y1 - 0.06 * R, 0]);
  J.head = G(J.neck, [0, M.cou * R, 0]);
  const hd = J.head; hd.userData.head = { r: R, face: true };
  const peau = spec.peau ?? 0xe9c9a6, peauCss = '#' + col(peau).getHexString();
  piece(ctx, hd, new THREE.SphereGeometry(R, 64, 48), peau);
  // visage : dessin 2D projeté le long de l'axe du regard sur la face avant
  const rig0 = {}; const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const fg = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const dessine = (E) => { rig0.E = E; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, S, S); fg.setTransform(S * 0.488, 0, 0, -S * 0.488, S / 2, S / 2);
    dessineVisage(fg, E, { peau: peauCss, lunettes: spec.lunettes, moustache: spec.moustache, taches: spec.taches, sansYeux: !!spec.yeux?.lumineux, sansSourcils: spec.yeux?.sourcils === false }); tex.needsUpdate = true;
    if (rig0.yeux) { const o = E.oeil, open = o.ouvert ?? 1; for (const e of rig0.yeux) e.scale.set(e.userData.base[0] * o.rx / 0.2, Math.max(0.004, e.userData.base[1] * o.ry / 0.25 * open), 0.08); } };
  const rr = R * 1.006, fgeo = new THREE.SphereGeometry(rr, 96, 64, 0, Math.PI), P = fgeo.attributes.position, UV = fgeo.attributes.uv;
  fgeo.userData.garder = true; // UV propres : ne pas remplacer par une version allégée (aperçu)
  for (let i = 0; i < P.count; i++) UV.setXY(i, 0.5 + 0.5 * (P.getX(i) / rr) * 0.976, 0.5 + 0.5 * (P.getY(i) / rr) * 0.976);
  const faceMesh = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: teinte.clone() }));
  faceMesh.renderOrder = 2; const pivotVisage = G(hd); pivotVisage.add(faceMesh);
  // tête non sphérique (créatures, ovoïde) : facteurs [largeur, hauteur, profondeur], appliqués au crâne, au visage et à la coiffure
  if (spec.tete?.forme) { const f = spec.tete.forme; for (const c of hd.children) c.scale.multiply(new THREE.Vector3(...f)); }
  // yeux lumineux (créatures) : deux lentilles émissives posées sur le crâne à la place des yeux dessinés ; suivent ouverture et taille de l'œil
  if (spec.yeux?.lumineux) {
    const y = spec.yeux, f = spec.tete?.forme || [1, 1, 1], m = new THREE.MeshBasicMaterial({ color: new THREE.Color(y.lumineux).multiplyScalar(y.intensite ?? 3), toneMapped: true });
    rig0.yeux = [-1, 1].map((sx) => { const x = sx * (y.x ?? 0.34), yy = y.y ?? -0.04, z = Math.sqrt(Math.max(0.05, 1 - x * x - yy * yy));
      const e = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), m); e.position.set(x * R * f[0], yy * R * f[1], z * R * f[2] * 0.97);
      e.lookAt(e.position.clone().multiplyScalar(2)); e.userData.base = [(y.rx ?? 0.2) * (y.k ?? 1), (y.ry ?? 0.25) * (y.k ?? 1)]; e.scale.set(e.userData.base[0], e.userData.base[1], 0.08);
      e.userData.noRim = true; hd.add(e); return e; });
  }
  dessine(expression(spec.expr || 'neutre', spec.regard ? { oeil: { ...EXPRESSIONS[spec.expr || 'neutre']?.oeil, reg: spec.regard } } : {}));
  if (spec.coiffure) coiffure(ctx, hd, spec.coiffure, spec.cheveux ?? 0x1b1714, R, spec.seed || 1, spec.cheveux2 ?? 0xc0473a);
  if (spec.couvreChef) rig0.couvreChef = couvreChef(ctx, hd, spec.couvreChef, R);
  // écharpe : anneau autour de la base de la tête + pan qui tombe devant
  if (spec.echarpe) { // anneau autour des épaules, juste sous le menton, et pan plaqué devant
    const e = spec.echarpe, ey = pf.y1 - 0.4 * R, re = pf.rad(ey) + 0.02 * R;
    piece(ctx, J.spine, new THREE.TorusGeometry(re, 0.15 * R, 14, 48), e.couleur, { p: [0, ey, 0], r: [Math.PI / 2, 0, 0], s: [1, M.prof, 1] });
    const yb = ey - 0.85 * R, zb = pf.rad(yb) * M.prof + 0.05 * R, zt = re * M.prof + 0.08 * R;
    membre(ctx, J.spine, [0.32 * R, ey - 0.1 * R, zt], [0.36 * R, yb, zb], 0.13 * R, e.couleur2 ?? e.couleur, { s: [1, 1, 0.55] });
  }
  // bras : épaule → coude → main
  const shY = pf.y1 * 0.85, shX = pf.rad(shY) * 0.86, ua = M.bras * R / 2, fa = ua;
  const manche = haut.type === 'salopette' ? haut.couleur : haut.manches ?? haut.couleur;
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const Sg = J['sh' + k] = G(J.spine, [s * shX, shY, 0]);
    membre(ctx, Sg, [0, 0, 0], [0, -ua, 0], M.brasR * R, manche).userData.vetement = true;
    const E = J['el' + k] = G(Sg, [0, -ua, 0]);
    membre(ctx, E, [0, 0, 0], [0, -fa, 0], M.brasR * R * 0.94, manche).userData.vetement = true;
    const H = J['ha' + k] = G(E, [0, -fa, 0]);
    piece(ctx, H, new THREE.SphereGeometry(M.main * R, 20, 14), peau);
    // doigts longs articulés (créatures, mains expressives) : n doigts de 2 phalanges en éventail ; pliés par la clé de pose serre[L|R]
    if (spec.mains?.doigts) {
      const md = spec.mains, n = md.doigts, Lg = (md.long ?? 1) * M.main * R, ep = (md.ep ?? 0.22) * M.main * R, coul = md.couleur ?? peau;
      for (let i = 0; i < n; i++) {
        const a = ((i - (n - 1) / 2) / Math.max(1, n - 1)) * (md.eventail ?? 0.9) * -s, pouce = md.pouce && i === 0;
        const F = J[`f${k}${i}a`] = G(H, [Math.sin(a) * M.main * R * 0.6, -M.main * R * 0.6, M.main * R * (pouce ? 0.5 : 0.15)]);
        F.rotation.z = a; membre(ctx, F, [0, 0, 0], [0, -Lg * 0.55, 0], ep, coul);
        const F2 = J[`f${k}${i}b`] = G(F, [0, -Lg * 0.55, 0]); membre(ctx, F2, [0, 0, 0], [0, -Lg * 0.45, 0], ep * 0.8, coul);
        if (md.griffe) { const c = piece(ctx, F2, new THREE.ConeGeometry(ep * 0.8, Lg * 0.22, 10), md.griffe, { p: [0, -Lg * 0.45 - Lg * 0.09, 0], r: [Math.PI, 0, 0] }); }
        rig0.doigts = (rig0.doigts || 0) + 1;
      }
    }
  }
  // jambes : hanche → genou → pied
  const bas = spec.bas ?? 0x26324f, chaus = spec.chaussures ?? 0x2a2320;
  const jambeCoul = haut.type === 'robe' ? (spec.collants ?? peau) : bas;
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const Hp = J['hip' + k] = G(J.hips, [s * 0.3 * R * (M.taille / 0.62) ** 0.5, 0, 0]);
    const cuisse = spec.assis && coupe.jupe > 0.5 ? haut.couleur : jambeCoul, cuisseR = spec.assis && coupe.jupe > 0.5 ? M.taille * 0.55 * R : M.jambeR * R;
    membre(ctx, Hp, [0, 0.02, 0], [0, -th, 0], cuisseR, cuisse);
    const K = J['kn' + k] = G(Hp, [0, -th, 0]);
    membre(ctx, K, [0, 0, 0], [0, -sh, 0], M.jambeR * R * 0.95, jambeCoul);
    const F = J['ft' + k] = G(K, [0, -sh, 0]);
    piece(ctx, F, new THREE.SphereGeometry(1, 20, 14), chaus, { p: [0, -footH * 0.45, M.pied * R * 0.3], s: [M.jambeR * R * 1.7, footH * 0.95, M.pied * R] });
  }
  // pose de repos : bras écartés juste assez pour que la main dégage le vêtement, dos voûté compensé au cou
  let spread = 0.06;
  for (; spread < 0.9; spread += 0.02) {
    let ok = true;
    for (const t of [0.55, 0.8, 1.0]) { const a = spread, x = shX + Math.sin(a) * M.bras * R * t, y = shY - Math.cos(a) * M.bras * R * t;
      const need = (y >= pf.y0 ? pf.rad(y) : 0) + M.brasR * R * (t === 1 ? 0.5 : 0.6) + (t === 1 ? M.main * R * 0.4 : 0); if (x < need) ok = false; }
    if (ok) break;
  }
  const rest = { spine: [M.voute, 0, 0], neck: [-M.voute * 0.8, 0, 0], shL: [0.04, 0, -spread], shR: [0.04, 0, spread], elL: [-0.12, 0, 0], elR: [-0.12, 0, 0],
    hipL: [-M.flechi, 0, 0], hipR: [-M.flechi, 0, 0], knL: [2 * M.flechi, 0, 0], knR: [2 * M.flechi, 0, 0] };
  for (const [k, j] of Object.entries(J)) if (/^f[LR]\d+[ab]$/.test(k)) rest[k] = [j.rotation.x, j.rotation.y, j.rotation.z];
  const rig = { ...rig0, root, J, head: hd, body: { headR: R, ...M }, rest, hipY, legs: [th, sh], spec, M, R, ctx, faceMesh, pivotVisage, dessine, profil: pf, outline: u };
  setPose(rig, spec.pose || {});
  Object.defineProperty(rig, 'E', { get: () => rig0.E });
  if (spec.objet) objetEnMain(ctx, J['ha' + (spec.objet.main || 'R')], spec.objet.type, R);
  root.updateMatrixWorld(true);
  return rig;
}

// Change l'expression (redessine le calque du visage).
export function exprime(rig, nom, over = {}) { rig.dessine(expression(nom, over)); }

// Pliage des doigts longs : serre = 0 (ouverts) … 1 (poing / griffes refermées), par côté ; renvoie des clés de pose pour setPose.
export function poseDoigts(rig, serre) {
  const P = {}; if (!serre) return P;
  for (const k of Object.keys(rig.J)) { const m = /^f([LR])(\d+)([ab])$/.exec(k); if (!m) continue;
    const v = Array.isArray(serre) ? serre[m[1] === 'L' ? 0 : 1] : serre; P[k] = [(m[3] === 'a' ? 0.9 : 1.2) * v, 0, 0]; }
  return P;
}

// Assis : cuisses à l'horizontale sur une assise de hauteur yAssise (m, monde), tibias vers le sol (pieds à plat ou dans le vide).
export function asseoir(rig, yAssise, { ecart = 0.08 } = {}) {
  const { J, M, R } = rig, [th, sh] = rig.legs, footH = 0.13 * R;
  rig.root.updateMatrixWorld(true);
  const y0 = rig.root.position.y;
  J.hips.position.y = yAssise - y0 + M.jambeR * R * 1.0;
  const hk = J.hips.position.y + y0 - 0.0; // hauteur du genou (cuisse horizontale)
  // jambes courtes : si les pieds n'atteignent pas le sol, les cuisses descendent vers l'avant (assis au bord) ; enfant : pieds dans le vide
  let phi = 0; const manque = hk - footH * 1.4 - sh;
  if (manque > 0 && rig.spec.morpho !== 'enfant') phi = Math.asin(Math.min(0.75, manque / th));
  const hkk = hk - th * Math.sin(phi), c = (hkk - footH * 1.4) / sh, theta = c >= 1 ? 0 : Math.acos(Math.max(-1, c));
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    J['hip' + k].rotation.set(-Math.PI / 2 + phi, 0, s * ecart);
    J['kn' + k].rotation.set(Math.PI / 2 - phi - theta, 0, 0);
    J['ft' + k].rotation.set(-(J['hip' + k].rotation.x + J['kn' + k].rotation.x), 0, 0);
  }
  rig.root.updateMatrixWorld(true);
  return { piedsDansLeVide: c > 1.02, cuisses: phi };
}

// Cinématique inverse à deux segments pour un bras : la main va au point cible (monde) ; coude dirigé vers « pole » (repère tronc).
export function atteindre(rig, cote, cible, pole = [0, -0.3, -1]) {
  const { J } = rig, S = J['sh' + cote], E = J['el' + cote], L1 = -J['el' + cote].position.y, L2 = -J['ha' + cote].position.y;
  rig.root.updateMatrixWorld(true);
  const t = S.parent.worldToLocal(new THREE.Vector3(...cible)).sub(S.position);
  const d = Math.min(Math.max(t.length(), 0.01), (L1 + L2) * 0.999), dir = t.clone().normalize();
  const a = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const pv = new THREE.Vector3(...pole), perp = pv.sub(dir.clone().multiplyScalar(pv.dot(dir))).normalize();
  const up = dir.clone().multiplyScalar(Math.cos(a)).add(perp.multiplyScalar(Math.sin(a)));
  const elbow = up.clone().multiplyScalar(L1), fore = dir.clone().multiplyScalar(d).sub(elbow).normalize();
  S.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), up);
  E.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), fore.applyQuaternion(S.quaternion.clone().invert()));
  rig.root.updateMatrixWorld(true);
  return t.length() <= (L1 + L2) * 1.001; // false : cible hors de portée (la main s'arrête avant)
}

// Oriente le visage vers la caméra. Deux méthodes, comparées sur la planche 1d :
//  - 'tete' (retenue) : la TÊTE ENTIÈRE (visage + cheveux) tourne sur le cou d'une fraction k de l'écart, plafonnée à max rad ;
//    rotation rigide, donc aucune déformation : un profil reste un profil de tête tournée. Les pupilles compensent pour que
//    le regard garde sa cible (l'interlocuteur) ;
//  - 'glisse' (ancienne) : seul le calque du visage glisse sur la sphère, les cheveux restent : visage décollé de la coiffure.
export function visageVersCamera(rig, camera, k = 0.5, { methode = 'tete', max = 0.6, compense = true } = {}) {
  const hd = rig.head; if (hd.userData.baseRy === undefined) hd.userData.baseRy = hd.rotation.y;
  hd.rotation.y = hd.userData.baseRy; rig.pivotVisage.rotation.y = 0; rig.root.updateMatrixWorld(true);
  const c = hd.worldToLocal(camera.position.clone()), yaw = Math.atan2(c.x, c.z);
  if (methode === 'glisse') { rig.pivotVisage.rotation.y = THREE.MathUtils.clamp(yaw, -1.4, 1.4) * k; return 0; }
  const d = THREE.MathUtils.clamp(yaw * k, -max, max);
  hd.rotation.y = hd.userData.baseRy + d; rig.root.updateMatrixWorld(true);
  if (compense && rig.E && Math.abs(d) > 0.02) { // les pupilles reviennent vers l'axe du corps (regard inchangé)
    if (!rig.E0) rig.E0 = rig.E; const E = rig.E0, reg = E.oeil.reg || [0, 0];
    rig.dessine({ ...E, oeil: { ...E.oeil, reg: [THREE.MathUtils.clamp(reg[0] - d / max * 0.6, -0.85, 0.85), reg[1]] } });
  }
  return d;
}

// Main sur l'ÉPAULE PROCHE du partenaire (jamais l'épaule opposée : le bras passerait à travers sa grosse tête).
// La main se pose sur le haut de l'épaule, poussée hors de la sphère de la tête ; le coude descend vers l'extérieur.
export function mainSurEpaule(a, b) {
  a.root.updateMatrixWorld(true); b.root.updateMatrixWorld(true);
  const pa = a.root.position, pb = b.root.position, side = new THREE.Vector3(1, 0, 0).applyQuaternion(a.root.quaternion);
  const cote = side.dot(pb.clone().sub(pa)) > 0 ? 'R' : 'L'; // bras de a tourné vers b (épaule R en +x local)
  const eb = ['L', 'R'].map((k) => b.J['sh' + k].getWorldPosition(new THREE.Vector3()));
  const proche = eb[0].distanceTo(pa) < eb[1].distanceTo(pa) ? eb[0] : eb[1];
  const tete = b.head.getWorldPosition(new THREE.Vector3()), mr = a.M.main * a.R;
  const t = proche.clone(); t.y += b.M.brasR * b.R + mr * 0.6; t.z -= 0.03;
  const dx = new THREE.Vector3(t.x - tete.x, 0, t.z - tete.z), need = b.R + mr * 1.1, dy = tete.y - t.y;
  const horiz = Math.sqrt(Math.max(0, need * need - dy * dy)); // la main reste hors de la sphère de la tête de b
  if (dx.length() < horiz) { dx.setLength(horiz); t.x = tete.x + dx.x; t.z = tete.z + dx.z; }
  const ok = atteindre(a, cote, t.toArray(), [0, -0.85, -0.5]);
  return { cote, ok, cible: t };
}

// Repères utiles au cadrage et au contrôle (monde).
export function reperes(rig) {
  rig.root.updateMatrixWorld(true);
  const w = (o, p = [0, 0, 0]) => o.localToWorld(new THREE.Vector3(...p));
  const box = new THREE.Box3(); rig.root.traverse((o) => { if (o.isMesh && !o.material.isShaderMaterial && o !== rig.faceMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  return { tete: w(rig.head), R: rig.R, hanches: w(rig.J.hips), boite: box, sommet: box.max.y, pieds: box.min.y,
    mains: ['L', 'R'].map((k) => w(rig.J['ha' + k])), epaules: ['L', 'R'].map((k) => w(rig.J['sh' + k])), coudes: ['L', 'R'].map((k) => w(rig.J['el' + k])),
    genoux: ['L', 'R'].map((k) => w(rig.J['kn' + k])), chevilles: ['L', 'R'].map((k) => w(rig.J['ft' + k])) };
}
