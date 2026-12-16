// CHARACTER ENGINE, phase D : animaux et créatures paramétriques.
// Une espèce = une fiche de données (SPECIES). beast(parent, fiche) construit un squelette de groupes pivots,
// animé par setPose() de rig.js (même API que les personnages). Pas de cinématique inverse.
// Conventions (comme rig.js) : pattes au sol à y = 0, regard vers +z. Rotation x > 0 = segment qui part vers l'arrière
// (genou plié, mâchoire ouverte, tête qui baisse) ; x < 0 = vers l'avant / vers le haut.
//
// Squelette : hips (bassin) → spine (dos, de la hanche au poitrail) → chest (poitrail) → neck → head → jaw, earL/earR
//   pattes avant  : chest → shL → elL → wrL → haL   (bras pour un bipède)
//   pattes arrière : hips  → hipL → knL → hkL → ftL  (hk = jarret / cheville)
//   queue : hips → tail0 → tail1 → … ; ailes : chest → wingL → wingLt (pointe repliable)
import * as THREE from 'three';
import { part as part0, mat, head, tube as tube0 } from './lib.js';
import { drawFace, expr } from './charte.js';
import { setPose } from './rig.js';

// Contour constant en unités monde quelle que soit la taille (size) : les épaisseurs locales sont divisées par size.
let OS = 1;
const part = (par, geo, m, opt = {}) => part0(par, geo, m, { ...opt, o: (opt.o ?? 0.03) * OS });
const tube = (par, pts, rad, m, o = 0.03, taper = true) => tube0(par, pts, rad, m, o * OS, taper);

// ---------- Géométries ----------
const GEO = new Map();
// Segment fuselé : capsule dont le rayon passe de r0 à r1 sur la longueur len (bulge = renflement musculaire au milieu).
// dir : 'down' (-y, membres), 'fwd' (+z, cou, museau), 'back' (-z, queue), 'up' (+y).
export function taperGeo(len, r0, r1, bulge = 0, dir = 'down') {
  const k = [len, r0, r1, bulge, dir].map((v) => (typeof v === 'number' ? v.toFixed(4) : v)).join();
  if (GEO.has(k)) return GEO.get(k);
  const pts = [];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0005, r0 * Math.cos(a)), r0 * Math.sin(a))); }
  for (let i = 1; i < 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(r0 + (r1 - r0) * t + bulge * Math.max(r0, r1) * Math.sin(Math.PI * t), t * len)); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0005, r1 * Math.cos(a)), len + r1 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, 22);
  if (dir === 'down') g.rotateX(Math.PI); else if (dir === 'fwd') g.rotateX(Math.PI / 2); else if (dir === 'back') g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  GEO.set(k, g);
  return g;
}
const sphere = (() => { const g = new THREE.SphereGeometry(1, 32, 22); return () => g; })();
const cone = (r, h) => { const k = 'c' + r.toFixed(4) + h.toFixed(4); if (!GEO.has(k)) GEO.set(k, new THREE.ConeGeometry(r, h, 12)); return GEO.get(k); };
const Y = new THREE.Vector3(0, 1, 0);
// cône orienté selon dir (base au point p) : griffes, crocs, épines, touffes
function spikeAt(parent, p, dir, len, rad, M, o) {
  const d = new THREE.Vector3(...dir).normalize();
  const g = part(parent, cone(rad, len), M, { p: [p[0] + d.x * len / 2, p[1] + d.y * len / 2, p[2] + d.z * len / 2], o });
  g.quaternion.setFromUnitVectors(Y, d);
  return g;
}

// ---------- Fiches par défaut ----------
// Toutes les longueurs sont en unités monde (tête humaine de la charte = 0,52). size multiplie l'ensemble.
// Dans head, les longueurs du museau, des oreilles, des cornes… sont relatives au rayon du crâne r.
export const BEAST_DEFAULT = {
  name: 'Animal', register: 'doux', stance: 'quad', size: 1, seed: 1,
  colors: { fur: 0xd9772e, belly: 0xf4e8d8, muzzle: null, head: null, sock: null, nose: 0x2a1e18, inner: 0x3a2a22, horn: 0xe6dcb2,
    claw: 0xe6dcb2, wing: 0x8a4fc2, spike: 0x3a2a3e, tip: 0xf4e8d8, ruff: null, mask: null, mouth: 0x5a1a22 },
  // corps : len = distance bassin → poitrail ; hip / belly / chest = rayons des trois masses ; width, tall = facteurs de section.
  // hump = bosse au garrot (ours) ; lean = inclinaison vers l'avant d'un bipède (0 = droit).
  body: { len: 0.5, hip: 0.2, belly: 0.2, chest: 0.22, width: 1, tall: 1, hump: 0, lean: 0.15, bellyPatch: true, bib: true },
  neck: { len: 0.12, rad: 0.1, angle: 0.8 },
  // tête : r = rayon du crâne ; skull = facteurs [largeur, hauteur, profondeur] ; mood = humeur de charte.js
  head: { r: 0.24, skull: [1, 1, 1], pitch: 0, mood: 'calm', face: {},
    eyes: { x: 0.33, y: 0.14, r: 0.17, pupil: 0.62, slit: 0, glow: null },
    muzzle: { len: 0.8, w: 0.42, h: 0.36, tip: 0.5, drop: 0.3, pitch: 0.08 }, nose: 0.11, nostrils: false,
    ears: { type: 'pointy', size: 1, spread: 0.45, lat: 0.55, tilt: 0.25, back: 0.1 },
    cheeks: 0, fangs: 0, teeth: false, incisors: false, horns: null },
  // membres : len = longueur totale ; rad = rayon ; paw = rayon de la patte ; foot = allongement du pied ; legs = préréglage d'angles
  front: { len: 0.4, rad: 0.05, paw: 0.065, foot: 1, legs: 'digiF' },
  hind: { len: 0.45, rad: 0.055, thigh: 0.11, paw: 0.07, foot: 1, legs: 'digiH' },
  // queue : shape 'taper' (fine), 'bushy' (touffue), 'puff' (pompon), 'none' ; droop = abaissement à la base ; curve = courbure par segment ;
  // tip = fraction colorée au bout ; spikes = épines sur le dessus
  tail: { shape: 'taper', len: 0.5, rad: 0.06, n: 6, droop: 0.4, curve: 0.08, tip: 0, spikes: 0 },
  // appendices
  claws: false, spikes: 0, ruff: null, wings: null,
};
// Préréglages de membres : fractions de longueur des 3 segments et angles de repos (somme nulle = patte d'aplomb).
export const LEGS = {
  digiF: { k: [0.42, 0.42, 0.16], a: [0.22, -0.3, 0.08] },       // patte avant d'un quadrupède digitigrade (renard, loup, chat)
  digiH: { k: [0.36, 0.38, 0.26], a: [-0.5, 1.05, -0.55] },      // patte arrière digitigrade (jarret haut)
  plantiF: { k: [0.5, 0.44, 0.06], a: [0.08, -0.12, 0.04] },     // ours : colonne droite
  plantiH: { k: [0.48, 0.46, 0.06], a: [-0.22, 0.38, -0.16] },
  hopH: { k: [0.4, 0.42, 0.18], a: [-1.15, 2.15, -1.0] },        // lapin : cuisse repliée, grand pied à plat
  bipedH: { k: [0.4, 0.4, 0.2], a: [-0.5, 1.15, -0.65] },        // bipède à genou inversé (créatures)
  arm: { k: [0.48, 0.44, 0.08], a: [0.08, -0.3, 0.12] },         // bras d'un bipède (pendant)
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) {
  if (!isObj(b)) return b === undefined ? a : b;
  const o = { ...a };
  for (const k of Object.keys(b)) o[k] = isObj(a?.[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k];
  return o;
}
// Dérive une espèce : species('loup', { size: 0.55, colors: { fur: 0xffffff } }) ou species(SPECIES.loup, {...}).
export function species(base, over = {}) { return merge(typeof base === 'string' ? SPECIES[base] : base, over); }

// ---------- Construction ----------
// spec : fiche (voir BEAST_DEFAULT) + { p, ry, name }. Renvoie un rig compatible rig.js : { root, J, rest, chains, … }.
export function beast(parent, spec = {}) {
  const S = merge(BEAST_DEFAULT, spec);
  OS = 1 / S.size;
  const C = S.colors, b = S.body, h = S.head, reg = S.register, biped = S.stance === 'biped';
  const M = (c) => mat(c, reg);
  const o = reg === 'menace' ? 0.035 : 0.03;
  const fur = M(C.fur), belly = M(C.belly), sock = M(C.sock ?? C.fur);
  const G = (par, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; };
  const J = {}, rest = {}, chains = [];

  const root = G(parent, spec.p || [0, 0, 0]);
  root.rotation.y = spec.ry || 0; root.scale.setScalar(S.size);
  root.userData.actor = spec.name || S.name;
  J.hips = G(root, [0, 1, 0]);
  J.spine = G(J.hips);
  J.chest = G(J.spine, [0, 0, b.len]);
  const W = b.width, T = b.tall;

  // masses du corps : croupe, ventre, poitrail (ellipsoïdes qui se fondent grâce au contour par coque inversée)
  const masses = [[0, b.hip, b.hip * 1.1], [b.len * 0.5, b.belly, b.len * 0.5 + b.belly * 0.3], [b.len, b.chest, b.chest * 1.1]];
  part(J.spine, sphere(), fur, { s: [b.hip * W, b.hip * T, b.hip * 1.1], o });
  part(J.spine, sphere(), fur, { p: [0, 0, b.len * 0.5], s: [b.belly * W, b.belly * T, masses[1][2]], o });
  part(J.chest, sphere(), fur, { s: [b.chest * W, b.chest * T, b.chest * 1.1], o });
  if (b.bellyPatch) part(J.spine, sphere(), belly, { p: [0, -b.belly * T * 0.32, b.len * 0.52], s: [b.belly * W * 0.72, b.belly * T * 0.72, masses[1][2] * 0.82], o: o * 0.6 });
  if (b.bib) part(J.chest, sphere(), belly, biped ? { p: [0, b.chest * 0.05, b.chest * 0.38], s: [b.chest * W * 0.7, b.chest * T * 0.75, b.chest * 0.72], o: o * 0.6 }
    : { p: [0, -b.chest * T * 0.12, b.chest * 0.42], s: [b.chest * W * 0.62, b.chest * T * 0.72, b.chest * 0.72], o: o * 0.6 });
  if (b.hump) part(J.chest, sphere(), fur, { p: [0, b.chest * T * 0.5, -b.chest * 0.35], s: [b.chest * W * 0.7 * b.hump, b.chest * 0.6 * b.hump, b.chest * 0.8 * b.hump], o });

  // ---------- membres ----------
  function leg(side, k, front) {
    const L = front ? S.front : S.hind, pre = LEGS[L.legs], s = side === 'L' ? -1 : 1;
    const [n1, n2, n3, n4] = front ? ['sh', 'el', 'wr', 'ha'] : ['hip', 'kn', 'hk', 'ft'];
    const at = front ? (biped ? [s * b.chest * W * 0.92, b.chest * T * 0.32, 0] : [s * b.chest * W * 0.58, -b.chest * T * 0.25, b.chest * 0.12])
      : (biped ? [s * b.hip * W * 0.55, -b.hip * T * 0.35, 0] : [s * b.hip * W * 0.58, -b.hip * T * 0.25, -b.hip * 0.05]);
    const len = pre.k.map((f) => f * L.len), r = L.rad, r0 = front ? r * 1.35 : L.thigh;
    const A = J[n1 + side] = G(front ? J.chest : J.hips, at);
    part(A, taperGeo(len[0], r0, r, 0.12, 'down'), fur, { o });
    const B = J[n2 + side] = G(A, [0, -len[0], 0]);
    part(B, taperGeo(len[1], r, r * 0.82, 0.06, 'down'), L.legs === 'arm' ? fur : len[2] < 0.1 * L.len ? sock : fur, { o });
    const Cg = J[n3 + side] = G(B, [0, -len[1], 0]);
    part(Cg, taperGeo(len[2], r * 0.82, r * 0.78, 0, 'down'), sock, { o });
    const P = J[n4 + side] = G(Cg, [0, -len[2], 0]);
    const pr = L.paw, fl = L.foot;
    if (L.legs === 'arm') { // main : boule + doigts griffus
      part(P, sphere(), sock, { p: [0, -pr * 0.7, 0], s: [pr, pr * 1.1, pr * 0.9], o });
      if (S.claws) for (let i = -1; i <= 1; i++) spikeAt(P, [i * pr * 0.5, -pr * 1.5, pr * 0.3], [i * 0.15, -1, 0.35], pr * 0.9, pr * 0.22, M(C.claw), 0.012);
    } else {
      part(P, sphere(), sock, { p: [0, -pr * 0.5, pr * 0.35 * fl], s: [pr, pr * 0.62, pr * 1.25 * fl], o });
      if (S.claws) for (let i = -1; i <= 1; i++) spikeAt(P, [i * pr * 0.45, -pr * 0.7, pr * (0.35 * fl + 1.05 * fl)], [i * 0.12, -0.5, 1], pr * 0.55, pr * 0.15, M(C.claw), 0.012);
      const sole = new THREE.Object3D(); sole.position.set(0, -pr * 1.12, 0); P.add(sole);
      chains.push({ foot: n4 + side, sole, ground: true });
    }
    const z = L.legs === 'arm' ? s * 0.14 : 0;
    rest[n1 + side] = [pre.a[0], 0, z]; rest[n2 + side] = [pre.a[1], 0, 0]; rest[n3 + side] = [pre.a[2], 0, 0];
    if (L.legs === 'arm') rest[n4 + side] = [0, 0, 0];
  }
  for (const s of ['L', 'R']) { leg(s, 0, false); leg(s, 0, true); }

  // ---------- cou et tête ----------
  const r = h.r, [sx, sy, sz] = h.skull;
  J.neck = G(J.chest, biped ? [0, b.chest * T * 0.62, b.chest * 0.12] : [0, b.chest * T * 0.38, b.chest * 0.5]);
  part(J.neck, taperGeo(S.neck.len, S.neck.rad * 1.2, S.neck.rad, 0, 'fwd'), fur, { o });
  rest.neck = [-S.neck.angle, 0, 0];
  J.head = G(J.neck, [0, 0, S.neck.len]);
  rest.head = [S.neck.angle + h.pitch, 0, 0];
  const H = G(J.head, [0, r * 0.2, r * 0.3]); // centre du crâne (pivot de la tête à l'arrière, sur le cou)
  const headCol = C.head ?? C.fur, css = (c) => '#' + new THREE.Color(c).getHexString();
  const E = h.eyes, glowEye = E.glow ? { white: E.glow[0], pupil: E.glow[1] } : undefined;
  const FP = expr(h.mood, { eyeX: E.x, eyeY: E.y, eyeR: E.r, pupil: E.pupil, slit: E.slit, ...(glowEye ? { eyeShape: 'glow', glow: glowEye } : {}),
    blush: reg === 'doux' ? 0.07 : 0, browW: reg === 'doux' ? 0.032 : 0.045, mouth: false, ...h.face });
  const skull = head(H, { r, skin: headCol, ears: false, o: o * 1.1 * OS, face: (f) => {
    if (C.mask) f.ell(0, -0.5, 0.95, 0.42, css(C.mask));
    if (C.socket) for (const s of [-1, 1]) f.ell(s * E.x, E.y + 0.01, E.r * 1.55, E.r * 1.35, css(C.socket)); // orbites (crâne d'os)
    drawFace(f, FP, { skin: css(headCol) });
  } });
  skull.scale.set(sx, sy, sz);
  root.userData.face = FP;
  // museau (dessus) + mâchoire (dessous, articulée) + intérieur de la gueule + truffe
  const mz = h.muzzle, mcol = M(C.muzzle ?? C.belly);
  const mL = mz.len * r, mW = mz.w * r, mH = mz.h * r;
  const mb = new THREE.Group(); mb.position.set(0, -mz.drop * r, sz * r * 0.45); mb.rotation.x = mz.pitch; H.add(mb);
  if (mL > 0) {
    part(mb, taperGeo(mL, mW, mW * mz.tip, 0, 'fwd'), mcol, { s: [1, mH / mW, 1], o });
    part(mb, taperGeo(mL * 0.8, mW * 0.62, mW * mz.tip * 0.45, 0, 'fwd'), M(C.mouth), { p: [0, -mH * 0.55, 0], s: [1, 0.28, 1], o: 0 }); // intérieur de la gueule
    J.jaw = G(mb, [0, -mH * 0.55, -mW * 0.2]);
    rest.jaw = [0.04, 0, 0];
    part(J.jaw, taperGeo(mL * 0.82, mW * 0.78, mW * mz.tip * 0.72, 0, 'fwd'), mcol, { s: [1, 0.5, 1], o: o * 0.9 });
    part(J.jaw, sphere(), M(0xe06a78), { p: [0, mW * 0.25, mL * 0.4], s: [mW * 0.45, mW * 0.12, mL * 0.4], o: 0 }); // langue
    const tipZ = mL + mW * mz.tip * 0.75, tipY = mH * mz.tip * 0.35;
    if (h.nose) part(mb, sphere(), M(C.nose), { p: [0, tipY, tipZ], s: [h.nose * r * 1.3, h.nose * r * 0.95, h.nose * r * 0.9], o: o * 0.8 });
    if (h.nostrils) for (const s of [-1, 1]) part(mb, sphere(), M(0x15110f), { p: [s * mW * mz.tip * 0.45, tipY + mH * mz.tip * 0.35, tipZ - mW * mz.tip * 0.3], s: [r * 0.04, r * 0.025, r * 0.04], o: 0 });
    const tooth = M(0xf4efe2);
    if (h.fangs) for (const s of [-1, 1]) spikeAt(mb, [s * mW * (0.35 + 0.45 * mz.tip), -mH * 0.3, mL * 0.78], [0, -1, 0.1], r * 0.22 * h.fangs, r * 0.05, tooth, 0.012);
    if (h.teeth) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const z = mL * (0.15 + i * 0.16), w = mW * (1 - (1 - mz.tip) * (z / mL)) * 0.82;
      spikeAt(mb, [s * w, -mH * 0.32, z], [0, -1, 0.05], r * 0.12, r * 0.035, tooth, 0.01);
      spikeAt(J.jaw, [s * w * 0.9, mW * 0.1, z * 0.82], [0, 1, 0.05], r * 0.1, r * 0.03, tooth, 0.01);
    }
    if (h.incisors) for (const s of [-1, 1]) part(mb, new THREE.BoxGeometry(r * 0.09, r * 0.13, r * 0.03), tooth, { p: [s * r * 0.05, -mH * 0.72, tipZ - mW * mz.tip * 0.35], o: 0.01 });
  }
  // oreilles (articulées : earL / earR)
  const ea = h.ears;
  if (ea.type !== 'none') for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const lon = ea.spread * Math.PI * 0.5, lat = ea.lat;
    const e = J['ear' + k] = G(H, [s * r * sx * Math.sin(lon) * Math.cos(lat) * 0.92, r * sy * Math.sin(lat) * 0.92, r * sz * Math.cos(lon) * Math.cos(lat) * 0.3 - r * 0.1]);
    rest['ear' + k] = [-ea.back, 0, -s * ea.tilt];
    const ec = M(C.fur), ei = M(C.inner), z = ea.size * r;
    if (ea.type === 'pointy') {
      part(e, cone(z * 0.36, z * 0.95), ec, { p: [0, z * 0.42, 0], s: [1, 1, 0.42], o });
      part(e, cone(z * 0.22, z * 0.62), ei, { p: [0, z * 0.36, z * 0.08], s: [1, 1, 0.3], o: 0 });
    } else if (ea.type === 'round') {
      part(e, sphere(), ec, { p: [0, z * 0.18, 0], s: [z * 0.34, z * 0.32, z * 0.16], o });
      part(e, sphere(), ei, { p: [0, z * 0.17, z * 0.07], s: [z * 0.2, z * 0.19, z * 0.08], o: 0 });
    } else if (ea.type === 'long') {
      part(e, new THREE.CapsuleGeometry(z * 0.17, z * 1.15, 6, 14), ec, { p: [0, z * 0.7, 0], s: [1, 1, 0.45], o });
      part(e, new THREE.CapsuleGeometry(z * 0.1, z * 0.95, 6, 14), ei, { p: [0, z * 0.68, z * 0.06], s: [1, 1, 0.3], o: 0 });
    } else if (ea.type === 'floppy') {
      part(e, sphere(), ec, { p: [s * z * 0.12, -z * 0.35, 0], r: [0, 0, s * 0.2], s: [z * 0.2, z * 0.48, z * 0.3], o });
    }
  }
  // touffes de joues (renard, loup)
  for (let i = 0; i < h.cheeks; i++) for (const s of [-1, 1]) {
    const y = -r * (0.36 + i * 0.16);
    spikeAt(H, [s * r * sx * 0.72, y, r * 0.12], [s, -0.6 - i * 0.3, -0.3], r * 0.36, r * 0.14, M(C.mask ?? C.fur), o * 0.8);
  }
  // cornes : 'curved' (arrière), 'straight' (licorne, n = 1), 'ram' (spirale), 'antlers' (bois ramifiés)
  if (h.horns) {
    const hn = h.horns, hc = M(C.horn), L = hn.len * r, rad = (hn.rad ?? 0.12) * r;
    const sides = hn.type === 'straight' && (hn.n ?? 2) === 1 ? [0] : [-1, 1];
    for (const s of sides) {
      const bx = s * r * sx * (hn.spread ?? 0.45), by = r * sy * 0.78, bz = r * 0.05;
      if (hn.type === 'straight') spikeAt(H, [bx, by - rad, bz + r * 0.1], [s * 0.25, 1, 0.45], L, rad, hc, 0.02);
      else if (hn.type === 'ram') tube(H, [[bx, by, bz], [s * r * 0.9, by + L * 0.25, -L * 0.3], [s * r * 1.1, by - L * 0.15, -L * 0.45], [s * r * 1.05, by - L * 0.45, -L * 0.05], [s * r * 0.95, by - L * 0.3, L * 0.2]], rad, hc, 0.02);
      else if (hn.type === 'antlers') {
        const p0 = [bx, by, bz], p1 = [bx + s * L * 0.35, by + L * 0.45, bz - L * 0.15], p2 = [bx + s * L * 0.65, by + L * 0.95, bz - L * 0.1], p3 = [bx + s * L * 0.8, by + L * 1.35, bz + L * 0.05];
        tube(H, [p0, p1, p2, p3], rad, hc, 0.02);
        tube(H, [p1, [p1[0] + s * L * 0.05, p1[1] + L * 0.3, p1[2] + L * 0.25], [p1[0] + s * L * 0.02, p1[1] + L * 0.5, p1[2] + L * 0.35]], rad * 0.75, hc, 0.018);
        tube(H, [p2, [p2[0] - s * L * 0.1, p2[1] + L * 0.3, p2[2] + L * 0.1], [p2[0] - s * L * 0.15, p2[1] + L * 0.5, p2[2] + L * 0.12]], rad * 0.7, hc, 0.018);
        tube(H, [p2, [p2[0] + s * L * 0.35, p2[1] + L * 0.15, p2[2] - L * 0.1], [p2[0] + s * L * 0.55, p2[1] + L * 0.3, p2[2] - L * 0.12]], rad * 0.65, hc, 0.018);
      } else tube(H, [[bx, by, bz], [bx + s * L * 0.25, by + L * 0.45, bz - L * 0.15], [bx + s * L * 0.2, by + L * 0.85, bz - L * 0.55]], rad, hc, 0.02);
    }
  }
  // collerette de fourrure (loup) : touffes coniques en anneau autour de la base du cou
  if (S.ruff) {
    const R = S.ruff, rc = M(C.ruff ?? C.fur);
    const nr = S.neck.rad + R.len * 0.55, z0 = S.neck.len * 0.35; // collier de fourrure autour du cou, touffes pointues sur son bord arrière
    part(J.neck, sphere(), rc, { p: [0, R.len * 0.1, z0], s: [nr, nr, S.neck.len * 0.5 + R.len * 0.5], o });
    for (let i = 0; i < R.n; i++) {
      const a = (i / R.n) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      if (sn < -0.5) continue;
      spikeAt(J.neck, [c * nr * 0.8, R.len * 0.1 + sn * nr * 0.8, z0 - S.neck.len * 0.2], [c * 0.8, sn * 0.8 - 0.3, -1], R.len * 0.85, R.len * 0.42, rc, o * 0.8);
    }
  }

  // ---------- queue (chaîne de segments : tail0 … tailN) ----------
  const tl = S.tail, tails = [];
  if (tl.shape === 'puff') {
    J.tail0 = G(J.hips, [0, b.hip * T * 0.35, -b.hip * 1.0]); tails.push('tail0'); rest.tail0 = [0, 0, 0];
    part(J.tail0, sphere(), M(C.tip), { s: [tl.rad, tl.rad, tl.rad], o });
  } else if (tl.shape !== 'none') {
    const n = tl.n, sl = tl.len / n;
    const rad = (t) => (tl.shape === 'bushy' ? tl.rad * (0.38 + 0.75 * Math.sin(Math.PI * (0.08 + 0.82 * t))) : tl.rad * (1 - 0.78 * t));
    let par = J.hips, pos = biped ? [0, -b.hip * T * 0.2, -b.hip * 0.8] : [0, b.hip * T * 0.3, -b.hip * 0.95];
    for (let i = 0; i < n; i++) {
      const g = J['tail' + i] = G(par, pos); tails.push('tail' + i);
      rest['tail' + i] = [i === 0 ? -tl.droop : tl.curve, 0, 0];
      const t0 = i / n, t1 = (i + 1) / n;
      part(g, taperGeo(sl, rad(t0), rad(t1), 0, 'back'), M(t1 > 1 - tl.tip + 1e-6 ? C.tip : C.fur), { o });
      if (tl.spikes) spikeAt(g, [0, rad(t0 + 0.5 / n) * 0.8, -sl * 0.5], [0, 1, -0.5], rad(t0) * 1.3 * tl.spikes, rad(t0) * 0.45, M(C.spike), 0.015);
      par = g; pos = [0, 0, -sl];
    }
  }

  // ---------- épines dorsales (du bassin au garrot) ----------
  if (S.spikes) {
    const top = (z) => Math.max(...masses.map(([c, rr, rz]) => (Math.abs(z - c) < rz ? rr * T * Math.sqrt(1 - ((z - c) / rz) ** 2) : 0)));
    for (let i = 0; i < S.spikes; i++) {
      const z = -b.hip * 0.5 + (b.len + b.chest * 0.2 + b.hip * 0.5) * (i / Math.max(1, S.spikes - 1)), y = top(z) * 0.94;
      const big = 0.7 + 0.3 * Math.sin(Math.PI * i / Math.max(1, S.spikes - 1));
      const onChest = z > b.len * 0.85;
      spikeAt(onChest ? J.chest : J.spine, onChest ? [0, y, z - b.len] : [0, y, z], [0, 1, -0.45], b.chest * 0.55 * big, b.chest * 0.17 * big, M(C.spike), 0.016);
    }
  }

  // ---------- ailes (wingL / wingR, pointe repliable wingLt / wingRt) ----------
  // Plan de l'aile : x vers l'extérieur (os du bord d'attaque), membrane qui pend vers -y, face vers l'avant.
  // raise lève l'os (rotation z), sweep tourne l'aile vers l'arrière (y), fold replie la pointe. Deux panneaux aux bords arrondis.
  if (S.wings) {
    const wg = S.wings, wm = M(C.wing), bw = wg.bone ?? 0.05, a = wg.span * 0.42, c = wg.span * 0.58, ch = wg.chord ?? wg.span * 0.55;
    const panel = (draw) => { // panneau de membrane : contour 2D (x, y) → volume mince extrudé, bords biseautés
      const sh = new THREE.Shape(); draw(sh);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
      g.translate(0, 0, -0.03); return g; // juste derrière l'os
    };
    for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
      const w = J['wing' + k] = G(J.chest, [s * b.chest * W * 0.35, b.chest * T * 0.72, -b.chest * 0.15]);
      rest['wing' + k] = [0, s * (wg.sweep ?? 0.5), s * (wg.raise ?? 0.6)];
      part(w, taperGeo(a, bw, bw * 0.8, 0, 'up'), fur, { r: [0, 0, -s * Math.PI / 2], o });
      part(w, panel((p) => { p.moveTo(0, 0); p.lineTo(s * a, 0); p.lineTo(s * a, -ch * 0.9); p.quadraticCurveTo(s * a * 0.55, -ch * 0.55, 0, -ch * 0.6); p.lineTo(0, 0); }), wm, { o: 0.018 });
      const t = J['wing' + k + 't'] = G(w, [s * a, 0, 0]);
      rest['wing' + k + 't'] = [0, s * (wg.fold ?? 0.3), 0];
      part(t, taperGeo(c * 0.55, bw * 0.8, bw * 0.45, 0, 'up'), fur, { r: [0, -s * 0.35, -s * Math.PI / 2], o: o * 0.8 });
      part(t, sphere(), fur, { s: [bw * 1.1, bw * 1.1, bw * 1.1], o: o * 0.8 }); // poignet
      const n = 3;
      part(t, panel((p) => {
        p.moveTo(0, 0); p.quadraticCurveTo(s * c * 0.5, 0.05 * c, s * c, -0.12 * c);
        for (let i = 1; i <= n; i++) { // bord de fuite : festons (chauve-souris) ou lobes arrondis (plumes)
          const u0 = (i - 1) / n, u1 = i / n, x1 = s * c * (1 - u1), z1 = -ch * (0.45 + 0.45 * u1);
          const xm = s * c * (1 - (u0 + u1) / 2), zm = -ch * (0.45 + 0.45 * (u0 + u1) / 2);
          if (wg.type === 'feather') p.quadraticCurveTo(xm + s * c * 0.05, zm - ch * 0.25, x1, z1);
          else p.quadraticCurveTo(xm, zm + ch * 0.22, x1, z1);
        }
        p.lineTo(0, -ch * 0.9); p.lineTo(0, 0);
      }), wm, { o: 0.018 });
    }
  }

  const rig = { root, J, rest, chains, tails, spec: S, kind: 'beast', biped, hipY: 1, head: skull, faceP: FP };
  // Calage du dos : bassin et poitrail à la bonne hauteur pour que les quatre pattes touchent le sol (ou dos redressé du bipède).
  rest.spine = [biped ? -(Math.PI / 2 - b.lean) : 0, 0, 0];
  rest.chest = [-rest.spine[0], 0, 0];
  if (!biped) for (let it = 0; it < 3; it++) {
    setPose(rig, {});
    const y = (n) => root.worldToLocal(chains.find((c) => c.foot === n).sole.getWorldPosition(new THREE.Vector3())).y;
    const dy = y('haL') - y('ftL');
    const cur = Math.asin(Math.max(-0.9, Math.min(0.9, -Math.sin(rest.spine[0]) - dy / b.len)));
    rest.spine = [-cur, 0, 0]; rest.chest = [cur, 0, 0];
  }
  setPose(rig, {});
  return rig;
}

// ---------- Animation ----------
const frac = (x) => x - Math.floor(x);
const smooth = (x) => x * x * (3 - 2 * x);
// Phase d'une patte : stance (au sol, recule) puis swing (en l'air, avance). Renvoie swing ∈ [-1, 1] (1 = en avant) et lift ∈ [0, 1].
function legPhase(u, duty) {
  if (u < duty) return { sw: 1 - 2 * (u / duty), lift: 0 };
  const s = (u - duty) / (1 - duty);
  return { sw: -1 + 2 * smooth(s), lift: Math.sin(Math.PI * s) };
}
const GAITS = {
  walk: { off: { L: 0, R: 0.5, fL: 0.25, fR: 0.75 }, duty: 0.65, A: 0.32, B: 0.7 },
  trot: { off: { L: 0, R: 0.5, fL: 0.5, fR: 0 }, duty: 0.5, A: 0.42, B: 0.9 },
  gallop: { off: { L: 0, R: 0.1, fL: 0.5, fR: 0.6 }, duty: 0.4, A: 0.7, B: 1.1 },
};
// Allure d'un quadrupède : gait(phase ∈ [0,1[, 'walk' | 'trot' | 'gallop', amplitude) → pose pour setPose().
// Le saut du galop passe par lift ; le dos se plie (spine / chest) ; tête et queue suivent.
export function gait(phase, kind = 'walk', a = 1) {
  const g = GAITS[kind], P = {};
  for (const s of ['L', 'R']) {
    const h = legPhase(frac(phase - g.off[s]), g.duty), f = legPhase(frac(phase - g.off['f' + s]), g.duty);
    P['hip' + s] = [-g.A * a * h.sw - 0.3 * g.B * a * h.lift, 0, 0];
    P['kn' + s] = [0.75 * g.B * a * h.lift, 0, 0];
    P['hk' + s] = [-0.55 * g.B * a * h.lift, 0, 0];
    P['sh' + s] = [-g.A * a * f.sw - 0.2 * g.B * a * f.lift, 0, 0];
    P['el' + s] = [-0.45 * g.B * a * f.lift, 0, 0];
    P['wr' + s] = [1.3 * g.B * a * f.lift, 0, 0];
  }
  const c = Math.cos(phase * Math.PI * 2), s2 = Math.sin(phase * Math.PI * 4);
  if (kind === 'gallop') {
    P.spine = [0.14 * a * c, 0, 0]; P.chest = [-0.22 * a * c, 0, 0];
    P.head = [0.12 * a * c, 0, 0]; P.lift = 0.05 * a * Math.max(0, Math.sin(phase * Math.PI * 2 - 0.8));
    P.tail = [0.25 * a * c - 0.15, 0, 0];
  } else {
    P.spine = [0, 0.04 * a * Math.sin(phase * Math.PI * 2), 0];
    P.head = [0.04 * a * s2, -0.04 * a * Math.sin(phase * Math.PI * 2), 0];
    P.tail = [0, 0.35 * a * Math.sin(phase * Math.PI * 2), 0];
  }
  return P;
}
// Remue la queue : tailWag(phase, amplitude) → pose partielle (à combiner avec mixPose ou { ...a, ...b }).
export function tailWag(phase, a = 1) { return { tail: [0.2 * a, 0.9 * a * Math.sin(phase * Math.PI * 2), 0] }; }
// Battement d'ailes : flap(phase) → ailes levées (0) puis abaissées (0,5).
export function flap(phase, a = 1) {
  const c = Math.cos(phase * Math.PI * 2), d = Math.sin(phase * Math.PI * 2);
  return { wingL: [0, 0.3 * a * d, -0.9 * a * c], wingR: [0, -0.3 * a * d, 0.9 * a * c], wingLt: [0, 0, -0.5 * a * c], wingRt: [0, 0, 0.5 * a * c] };
}

// Poses de référence des animaux (s'ajoutent au repos ; mélangeables avec mixPose de rig.js).
export const BEAST_POSES = {
  repos: {},
  alerte: { neck: [-0.35, 0, 0], head: [0.15, 0, 0], earL: [-0.2, 0, 0.15], earR: [-0.2, 0, -0.15], tail: [0.6, 0, 0] },
  regarde: { neck: [0, 0.45, 0], head: [0, 0.6, 0.1], tail: [0, -0.4, 0] },              // tourne la tête vers sa gauche
  renifle: { neck: [0.65, 0, 0], head: [0.5, 0, 0], shL: [0.15, 0, 0], shR: [0.15, 0, 0], elL: [-0.1, 0, 0], elR: [-0.1, 0, 0], tail: [0.3, 0, 0] },
  hurle: { neck: [-0.9, 0, 0], head: [-0.6, 0, 0], jaw: [0.55, 0, 0], earL: [0.5, 0, 0], earR: [0.5, 0, 0], tail: [-0.2, 0, 0] },
  grogne: { spine: [0.06, 0, 0], neck: [0.45, 0, 0], head: [-0.15, 0, 0], jaw: [0.4, 0, 0], earL: [0.7, 0, -0.3], earR: [0.7, 0, 0.3],
    hipL: [0.1, 0, 0], hipR: [0.1, 0, 0], knL: [0.35, 0, 0], knR: [0.35, 0, 0], hkL: [-0.25, 0, 0], hkR: [-0.25, 0, 0], tail: [0.2, 0, 0] },
  dresse: { spine: [-0.85, 0, 0], neck: [0.25, 0, 0], head: [0.2, 0, 0], shL: [-1.1, 0, 0.1], shR: [-0.6, 0, -0.1], elL: [-0.6, 0, 0], elR: [-1.0, 0, 0],
    wrL: [0.9, 0, 0], wrR: [0.9, 0, 0], hipL: [0.75, 0, 0], hipR: [0.75, 0, 0], tail: [-0.3, 0, 0], jaw: [0.35, 0, 0] },
  bondit: { spine: [-0.15, 0, 0], neck: [-0.2, 0, 0], shL: [-1.1, 0, 0], shR: [-1.0, 0, 0], elL: [-0.2, 0, 0], elR: [-0.2, 0, 0], wrL: [0.4, 0, 0], wrR: [0.5, 0, 0],
    hipL: [0.9, 0, 0], hipR: [0.8, 0, 0], knL: [-0.6, 0, 0], knR: [-0.5, 0, 0], hkL: [0.6, 0, 0], hkR: [0.5, 0, 0], tail: [0.3, 0, 0], lift: 0.25 },
  rugit: { spine: [-0.1, 0, 0], neck: [-0.3, 0, 0], head: [-0.35, 0, 0], jaw: [0.75, 0, 0], shL: [-0.5, 0, -0.7], shR: [-0.5, 0, 0.7], elL: [-0.9, 0, 0], elR: [-0.9, 0, 0], tail: [0.4, 0, 0] },
  ailes: { wingL: [0, 0.4, 0.15], wingR: [0, -0.4, -0.15], wingLt: [0, 0.25, 0], wingRt: [0, -0.25, 0] }, // ailes déployées (de face)
};

// ---------- Espèces ----------
// Six espèces de validation. Une nouvelle espèce = une fiche (ou species(base, surcharges)). Aucun code par animal.
export const SPECIES = {
  renard: {
    name: 'Renard', colors: { fur: 0xe0782f, belly: 0xf6ecdc, mask: 0xf6ecdc, sock: 0x2e211b, inner: 0x2e211b, tip: 0xf6ecdc },
    body: { len: 0.4, hip: 0.17, belly: 0.155, chest: 0.19, width: 0.9 },
    neck: { len: 0.1, rad: 0.085, angle: 0.95 },
    head: { r: 0.22, skull: [1.02, 0.92, 0.95], eyes: { x: 0.36, y: 0.13, r: 0.18 }, muzzle: { len: 0.95, w: 0.4, h: 0.34, tip: 0.32, drop: 0.32, pitch: 0.12 },
      nose: 0.1, ears: { type: 'pointy', size: 1.25, spread: 0.38, lat: 0.62, tilt: 0.2, back: 0.05 }, cheeks: 2 },
    front: { len: 0.32, rad: 0.04, paw: 0.055 }, hind: { len: 0.37, rad: 0.045, thigh: 0.1, paw: 0.06 },
    tail: { shape: 'bushy', len: 0.55, rad: 0.11, n: 6, droop: 0.55, curve: 0.13, tip: 0.2 },
  },
  loup: {
    name: 'Loup', colors: { fur: 0x77818f, belly: 0xe4e1d8, mask: 0xe4e1d8, ruff: 0x9aa2ad, sock: 0x6a7380, inner: 0x3c3a40, tip: 0x3c3a40 },
    body: { len: 0.62, hip: 0.22, belly: 0.215, chest: 0.29, width: 0.92, tall: 1.05 },
    neck: { len: 0.16, rad: 0.15, angle: 0.62 },
    head: { r: 0.28, skull: [1, 0.88, 1.02], mood: 'calm', face: { browIn: -0.035, browOut: 0.02, browW: 0.045, lid: 0.12 },
      eyes: { x: 0.33, y: 0.16, r: 0.15, pupil: 0.55 }, muzzle: { len: 1.1, w: 0.44, h: 0.4, tip: 0.55, drop: 0.3, pitch: 0.04 },
      nose: 0.13, ears: { type: 'pointy', size: 0.95, spread: 0.46, lat: 0.6, tilt: 0.18, back: 0.12 }, cheeks: 1, fangs: 0.55 },
    front: { len: 0.56, rad: 0.065, paw: 0.08 }, hind: { len: 0.6, rad: 0.07, thigh: 0.15, paw: 0.085 },
    tail: { shape: 'bushy', len: 0.6, rad: 0.095, n: 6, droop: 1.05, curve: 0.04, tip: 0.17 },
    ruff: { n: 11, len: 0.16 },
  },
  ours: {
    name: 'Ours', colors: { fur: 0x7a4a2c, belly: 0xa06a44, muzzle: 0xd9b88e, inner: 0x4a2c1a, claw: 0xece2c8, tip: 0x7a4a2c },
    body: { len: 0.72, hip: 0.42, belly: 0.47, chest: 0.47, width: 1.12, hump: 0.75, bib: false },
    neck: { len: 0.1, rad: 0.28, angle: 0.25 },
    head: { r: 0.43, skull: [1.1, 0.95, 1], pitch: 0.12, eyes: { x: 0.3, y: 0.18, r: 0.14, pupil: 0.66 }, muzzle: { len: 0.55, w: 0.42, h: 0.38, tip: 0.72, drop: 0.24, pitch: 0.05 },
      nose: 0.15, ears: { type: 'round', size: 0.85, spread: 0.6, lat: 0.62, tilt: 0.3, back: 0 } },
    front: { len: 0.68, rad: 0.15, paw: 0.16, legs: 'plantiF' }, hind: { len: 0.62, rad: 0.16, thigh: 0.27, paw: 0.17, foot: 1.5, legs: 'plantiH' },
    tail: { shape: 'puff', rad: 0.1, droop: 0 }, claws: true,
  },
  lapin: {
    name: 'Lapin', colors: { fur: 0xd8cbb8, belly: 0xfbf6ee, muzzle: 0xfbf6ee, nose: 0xe8848f, inner: 0xf0a8b0, tip: 0xfbf6ee },
    body: { len: 0.14, hip: 0.15, belly: 0.13, chest: 0.115, tall: 1.05 },
    neck: { len: 0.03, rad: 0.07, angle: 1.0 },
    head: { r: 0.15, skull: [1.02, 0.96, 1.05], eyes: { x: 0.43, y: 0.15, r: 0.2, pupil: 0.66 }, muzzle: { len: 0.32, w: 0.4, h: 0.36, tip: 0.85, drop: 0.36, pitch: 0 },
      nose: 0.11, incisors: true, ears: { type: 'long', size: 1.05, spread: 0.2, lat: 0.85, tilt: 0.12, back: 0.3 } },
    front: { len: 0.13, rad: 0.026, paw: 0.035 }, hind: { len: 0.21, rad: 0.035, thigh: 0.1, paw: 0.045, foot: 2.1, legs: 'hopH' },
    tail: { shape: 'puff', rad: 0.06 },
  },
  dragonnet: {
    name: 'Dragonnet', register: 'merveilleux',
    colors: { fur: 0x3f9a7c, belly: 0xf0d78c, muzzle: 0x55b08f, wing: 0x8a4fc2, spike: 0x8a4fc2, horn: 0xf3e6c4, claw: 0xf3e6c4, tip: 0x8a4fc2 },
    body: { len: 0.66, hip: 0.28, belly: 0.3, chest: 0.33 },
    neck: { len: 0.34, rad: 0.12, angle: 0.95 },
    head: { r: 0.29, skull: [1, 0.9, 1.05], eyes: { x: 0.34, y: 0.16, r: 0.17, glow: ['#ffe066', '#ff9a1f'] }, muzzle: { len: 0.8, w: 0.48, h: 0.4, tip: 0.68, drop: 0.2, pitch: 0.06 },
      nose: 0, nostrils: true, fangs: 0.4, ears: { type: 'none' }, horns: { type: 'curved', len: 0.95, rad: 0.13, spread: 0.42 } },
    front: { len: 0.46, rad: 0.08, paw: 0.09 }, hind: { len: 0.52, rad: 0.085, thigh: 0.17, paw: 0.1 },
    tail: { shape: 'taper', len: 1.15, rad: 0.13, n: 8, droop: 0.35, curve: 0.02, tip: 0.12, spikes: 0.55 },
    claws: true, spikes: 7, wings: { type: 'bat', span: 1.15, chord: 0.62, raise: 0.6, sweep: 0.55, fold: 0.25, bone: 0.034 },
  },
  gardien: {
    name: 'Gardien des bois', register: 'menace', stance: 'biped', size: 1.3,
    colors: { fur: 0x56735a, belly: 0x6b8a64, head: 0xdccfb2, muzzle: 0xdccfb2, socket: 0x1c1a1a, horn: 0xe9dfc6, claw: 0xe9dfc6, spike: 0x8fae52, sock: 0x4a6450, mouth: 0x2a0e10, tip: 0x4a6450 },
    body: { len: 0.6, hip: 0.22, belly: 0.26, chest: 0.38, width: 1.08, lean: 0.45, bellyPatch: false, hump: 0.55 },
    neck: { len: 0.16, rad: 0.11, angle: 0.55 },
    head: { r: 0.28, skull: [0.9, 0.92, 1.2], pitch: 0.1, mood: 'angry', face: { browW: 0 },
      eyes: { x: 0.3, y: 0.12, r: 0.11, pupil: 0.5, slit: 0.85, glow: ['#ffe066', '#ff9a1f'] }, muzzle: { len: 1.05, w: 0.4, h: 0.3, tip: 0.55, drop: 0.3, pitch: 0.12 },
      nose: 0, nostrils: true, teeth: true, fangs: 0.8, ears: { type: 'none' }, horns: { type: 'antlers', len: 1.35, rad: 0.09, spread: 0.38 } },
    front: { len: 1.1, rad: 0.068, paw: 0.1, legs: 'arm' }, hind: { len: 0.95, rad: 0.075, thigh: 0.15, paw: 0.1, foot: 1.3, legs: 'bipedH' },
    tail: { shape: 'taper', len: 0.6, rad: 0.09, n: 5, droop: 1.0, curve: 0.1 },
    claws: true, spikes: 6,
  },
};
export const SPECIES_ORDER = ['renard', 'loup', 'ours', 'lapin', 'dragonnet', 'gardien'];
