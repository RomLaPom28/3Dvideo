// HISTORIA : acteurs animables (rig.js) pour la production. Chaque acteur expose update(t, state) appelé à chaque image.
import * as THREE from 'three';
import { part, soft, glow, rng, setFace, head, INK } from '../lib.js';
import { character, setPose, mixPose, walk, POSES } from '../rig.js';
import { expr, drawFace, hair, mixFace, bandage } from '../charte.js';
import { hard, onSphere, zombieFace, OUTFITS, ZSKINS } from '../scenes5.js';

const key = (P) => JSON.stringify(P, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));

// Poses supplémentaires de la production.
export const EXTRA_POSES = {
  dort: {},
  assis: { hipL: [-1.5, 0, 0], hipR: [-1.5, 0, 0], knL: [1.5, 0, 0], knR: [1.5, 0, 0], lift: -0.32 },
  tape: { shL: [-0.9, 0, -0.1], shR: [-0.9, 0, 0.1], elL: [-0.7, 0, 0], elR: [-0.7, 0, 0], spine: [0.12, 0, 0], head: [0.25, 0, 0] },
  bras_zombie: { shL: [-1.45, 0, 0.12], shR: [-1.35, 0, -0.12], elL: [-0.15, 0, 0], elR: [-0.2, 0, 0], spine: [0.1, 0, 0], head: [0.15, 0, 0.18] },
  fuite: { ...POSES.course },
  regarde_bas: { head: [0.55, 0, 0], neck: [0.2, 0, 0] },
  recul: { spine: [-0.12, 0, 0], shL: [-0.5, 0, -0.3], shR: [-0.5, 0, 0.3], elL: [-1.2, 0, 0], elR: [-1.2, 0, 0], head: [-0.1, 0, 0] },
  // saisie : bras tendus vers l'avant, buste penché (agresseur) ; agrippé : buste rejeté, bras qui repoussent (victime)
  saisie: { spine: [0.32, 0, 0], shL: [-1.75, 0, 0.25], shR: [-1.6, 0, -0.3], elL: [-0.35, 0, 0], elR: [-0.45, 0, 0], head: [-0.1, 0, 0], hipL: [-0.35, 0, 0], knL: [0.25, 0, 0], hipR: [0.25, 0, 0], knR: [0.35, 0, 0] },
  agrippe: { spine: [-0.22, 0, 0.12], shL: [-1.1, 0, -0.5], shR: [-0.3, 0, 1.1], elL: [-1.3, 0, 0], elR: [0, 0, 0.6], head: [-0.25, 0.3, 0.1], hipL: [-0.5, 0, 0], knL: [0.6, 0, 0], hipR: [0.3, 0, 0], knR: [0.2, 0, 0] },
  surprise: { spine: [-0.1, 0, 0], shL: [-0.25, 0, -0.55], shR: [-0.25, 0, 0.55], elL: [-0.9, 0, 0], elR: [-0.9, 0, 0], head: [-0.12, 0, 0] },
};
export function poseAt(name) { return typeof name === 'object' ? name : (POSES[name] || EXTRA_POSES[name] || {}); }

// ---------- Couche de vie : clignements, saccades, micro-mouvements (déterministe : même seed + même t → même image) ----------
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function lifeOf(seed) {
  const R = rng(seed * 13 + 7), blinks = [], sacc = [];
  for (let t = 0.4 + R() * 2.5; t < 200; t += 2.4 + R() * 3.2) { blinks.push(t); if (R() < 0.18) blinks.push(t + 0.3); }
  for (let t = 0; t < 200; t += 0.7 + R() * 1.8) sacc.push([t, (R() - 0.5) * 0.36, (R() - 0.5) * 0.2]);
  const ph = Array.from({ length: 6 }, () => R() * Math.PI * 2), sp = 0.85 + R() * 0.3;
  const find = (a, t) => { let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if ((a[m][0] ?? a[m]) <= t) lo = m; else hi = m - 1; } return lo; };
  return {
    // ouverture de l'œil (1 = ouvert) : fermeture 60 ms, réouverture 110 ms
    blink(t) { const b = blinks[find(blinks, t)], d = t - b; if (d < 0 || d > 0.17) return 1; return d < 0.06 ? 1 - d / 0.06 : (d - 0.06) / 0.11; },
    // saccade : le regard saute (50 ms) puis tient
    sacc(t) { const i = find(sacc, t), a = sacc[Math.max(0, i - 1)], b = sacc[i], w = sm((t - b[0]) / 0.05); return [a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]; },
    // transfert de poids, respiration, dérive de la tête
    idle(t, amp = 1) {
      const w = Math.sin(t * 0.55 * sp + ph[0]), br = Math.sin(t * 2.1 * sp + ph[1]);
      const hy = 0.06 * Math.sin(t * 0.33 * sp + ph[2]) + 0.03 * Math.sin(t * 0.81 + ph[3]), hx = 0.025 * Math.sin(t * 0.47 + ph[4]);
      return { hips: [0, 0.03 * w * amp, 0.03 * w * amp], spine: [0.014 * br, -0.02 * w * amp, -0.04 * w * amp],
        head: [hx * amp, hy * amp, 0.025 * w * amp], shL: [0, 0, -0.025 * br], shR: [0, 0, 0.025 * br], hipL: [0, 0, 0.03 * w * amp], hipR: [0, 0, 0.03 * w * amp] };
    },
    ph,
  };
}
const add = (P, D, k = 1) => { const o = { ...P }; for (const [j, v] of Object.entries(D)) o[j] = (o[j] || [0, 0, 0]).map((x, i) => x + v[i] * k); return o; };

// Regard : angles (lacet, tangage) de la cible dans le repère du corps, à partir de la position de la tête.
const _v = new THREE.Vector3(), _h = new THREE.Vector3();
function gazeAngles(rig, target) {
  rig.root.updateMatrixWorld(true);
  rig.head.getWorldPosition(_h); rig.root.worldToLocal(_h);
  rig.root.worldToLocal(_v.copy(target));
  const dx = _v.x - _h.x, dy = _v.y - _h.y, dz = _v.z - _h.z;
  return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))];
}
// Les yeux précèdent la tête : à un changement de cible, les yeux sautent en 80 ms, la tête suit en ~0,4 s et 60 % de l'angle.
function gaze(rig, st, t) {
  if (!st.gazeAt) return null;
  const cur = gazeAngles(rig, st.gazeAt(0)), lag = gazeAngles(rig, st.gazeAt(-0.18));
  let prev = st.gazePrevAt ? gazeAngles(rig, st.gazePrevAt(0)) : [0, 0];
  const s = st.since?.gaze ?? 99, we = sm(s / 0.08), wh = sm((s - 0.06) / 0.4);
  const lim = (a, m) => Math.max(-m, Math.min(m, a));
  const eye = [prev[0] + (cur[0] - prev[0]) * we, prev[1] + (cur[1] - prev[1]) * we];
  const hd = [lim(prev[0] + (lag[0] - prev[0]) * wh, 1.3) * 0.65, lim(prev[1] + (lag[1] - prev[1]) * wh, 0.6) * 0.6];
  return { head: [-hd[1] * 0.7, hd[0] * 0.7, 0], neck: [-hd[1] * 0.3, hd[0] * 0.3, 0], look: [lim((eye[0] - hd[0]) / 0.55, 1), lim((eye[1] - hd[1]) / 0.5, 1)] };
}

// Pose courante : base (avec fondu entre poses), marche (phase liée à la distance parcourue), couche de vie, regard.
function animate(rig, st, t, life, { idle = 1 } = {}) {
  let P = poseAt(st.pose || 'neutre');
  if (st.posePrev !== undefined) P = mixPose(poseAt(st.posePrev), P, sm((st.since?.pose ?? 99) / 0.3));
  const wk = st.walk;
  if (wk) {
    const amp = (wk.amp ?? 1) * (st.speedK ?? 1);
    const phase = st.walkPhase ?? (t * wk.cadence + (st.phase || 0));
    P = mixPose(P, walk(((phase % 1) + 1) % 1, amp), (1 - (wk.keep ?? 0)) * Math.min(1, (st.speedK ?? 1) * 3));
  }
  if (!st.still) P = add(P, life.idle(t, wk ? 0.35 : 1) , idle);
  const g = gaze(rig, st, t);
  if (g) { P = add(P, { head: g.head, neck: g.neck }); }
  if (st.headTurn) P = add(P, { head: st.headTurn });
  setPose(rig, P);
  return g;
}

// Visage animé : fondu d'humeur, regard (cible + saccades), clignements.
function faceParams(st, t, life, base = 'calm') {
  let P = expr(st.mood || base, {});
  if (st.moodPrev !== undefined) P = mixFace(expr(st.moodPrev || base, {}), P, sm((st.since?.mood ?? 99) / 0.25));
  const sc = st.noSaccade ? [0, 0] : life.sacc(t), lk = st.look || [P.lookX, P.lookY], gl = st.gazeLook || [0, 0];
  P.lookX = Math.max(-1, Math.min(1, lk[0] + gl[0] + sc[0])); P.lookY = Math.max(-1, Math.min(1, lk[1] + gl[1] + sc[1]));
  if (!st.noBlink && P.eyeOpen > 0.15) P.eyeOpen = Math.max(0.1, P.eyeOpen * life.blink(t));
  return P;
}

export function heroActor(s, { p = [0, 0, 0], ry = 0, scale = 1 } = {}) {
  const rig = character(s, { name: 'hero', body: 'base', p, ry, scale, skin: 0xe9c9a6, top: 0xec7426, bottom: 0x26324f, shoes: 0x2a2320,
    hairStyle: 'spiky', hairColor: 0x1b1714, seed: 5, face: { mood: 'blase' } });
  const top = rig.body.torsoH;
  for (const [u, rad] of [[0.3, 0.37], [0.6, 0.33]]) part(rig.J.spine, new THREE.TorusGeometry(rad, 0.028, 8, 48), soft(0xd9dde0), { p: [0, u * top, 0], r: [Math.PI / 2, 0, 0], o: 0 });
  const life = lifeOf(5);
  rig.update = (t, st) => {
    const g = animate(rig, st, t, life);
    const P = faceParams({ ...st, gazeLook: g?.look }, t, life, 'blase');
    setFace(rig.head, (f) => { drawFace(f, P, { skin: '#e9c9a6' }); bandage(f, P); }, key(P));
  };
  return rig;
}

// Zombie articulé, registre menace : peau verte, yeux lumineux, dents 3D, tête penchée, bras tendus, balancement lourd.
export function zombieActor(s, { p = [0, 0, 0], ry = 0, scale = 1, seed = 1, eyes = 1.6 } = {}) {
  const R = rng(seed), o = OUTFITS[seed % OUTFITS.length], sk = ZSKINS[seed % ZSKINS.length];
  const rig = character(s, { name: 'zombie', body: 'base', register: 'menace', p, ry, scale, skin: sk, top: o.shirt, bottom: 0x2a2d36, shoes: 0x2a2320,
    hairStyle: R() < 0.7 ? ['curly', 'spiky', 'bowl', 'bald'][seed % 4] : 'none', hairColor: [0x1b1714, 0x3a2a1e, 0x5a4a3a, 0x7a7a72][seed % 4], seed,
    face: { mood: 'angry' }, traits: { teeth: true } });
  rig.root.userData.actor = 'zombie';
  setFace(rig.head, zombieFace, 'z');
  const r = rig.body.headR;
  if (eyes) for (const sx of [-1, 1]) part(rig.head, new THREE.SphereGeometry(0.048, 12, 10), glow(0xffe45a, eyes), { p: onSphere(r, sx * 0.27, 0.0, 1.0), s: [1, 1, 0.5], o: 0, shadow: false });
  if (o.tie) part(rig.J.spine, new THREE.BoxGeometry(0.09, 0.4, 0.03), hard(o.tie), { p: [0.02, rig.body.torsoH * 0.62, 0.32], r: [-0.25, 0, 0.12], o: 0.012 });
  if (o.band) for (const [u, rad] of [[0.3, 0.37], [0.6, 0.33]]) part(rig.J.spine, new THREE.TorusGeometry(rad, 0.03, 8, 40), hard(o.band), { p: [0, u * rig.body.torsoH, 0], r: [Math.PI / 2, 0, 0], o: 0 });
  const tilt = [(R() - 0.5) * 0.2, (R() - 0.5) * 0.3, (R() - 0.5) * 0.5], ph = R(), life = lifeOf(seed);
  rig.update = (t, st) => {
    let P = poseAt(st.pose || 'bras_zombie');
    if (st.posePrev !== undefined) P = mixPose(poseAt(st.posePrev || 'bras_zombie'), P, sm((st.since?.pose ?? 99) / 0.3));
    P = add(P, { head: tilt });
    const wk = st.walk;
    if (wk) {
      const amp = (wk.amp ?? 0.6) * (st.speedK ?? 1), phase = st.walkPhase ?? (t * wk.cadence + ph), c = ((phase % 1) + 1) % 1, w = walk(c, amp);
      P = { ...P, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, lift: w.lift };
      // démarche traînante : le buste roule d'un pied sur l'autre, la tête ballotte en retard
      const roll = Math.sin(c * Math.PI * 2) * 0.1 * Math.min(1, amp * 2);
      P = add(P, { spine: [0, roll * 0.6, roll], head: [0.05 * Math.sin(c * Math.PI * 4 + 1), 0, -roll * 1.4], shL: [0.12 * Math.sin(c * Math.PI * 2), 0, 0], shR: [-0.12 * Math.sin(c * Math.PI * 2), 0, 0] });
    }
    const L = life.idle(t * 0.8, 1.6);
    if (!st.still) P = add(P, { spine: L.spine, hips: L.hips, head: L.head, shL: [L.head[0] * 2, 0, 0], shR: [-L.head[0] * 2, 0, 0] });
    const g = gaze(rig, st, t);
    if (g) P = add(P, { head: g.head, neck: g.neck });
    if (st.headTurn) P = add(P, { head: st.headTurn });
    setPose(rig, P);
  };
  return rig;
}

// Habitant qui fuit (registre doux).
export function civilActor(s, { p = [0, 0, 0], ry = 0, seed = 1 } = {}) {
  const R = rng(seed);
  const rig = character(s, { name: 'habitant', body: ['base', 'mince', 'corpulent'][seed % 3], p, ry, skin: [0xf3dcc8, 0xd9a77e, 0xb07a52][seed % 3],
    top: [0x2f6fd6, 0x8a4fc2, 0x1f9e8f, 0xc0473a][seed % 4], bottom: 0x2a2a35, hairStyle: ['curly', 'bob', 'ponytail', 'bald'][seed % 4], hairColor: [0x1b1714, 0x5a3a24, 0xe0b54a][seed % 3], seed, face: { mood: 'scared' } });
  const ph = R(), life = lifeOf(seed + 50), skin = '#' + new THREE.Color([0xf3dcc8, 0xd9a77e, 0xb07a52][seed % 3]).getHexString();
  rig.update = (t, st) => {
    const g = animate(rig, { ...st, phase: ph }, t, life);
    const P = faceParams({ ...st, gazeLook: g?.look }, t, life, 'scared');
    setFace(rig.head, (f) => drawFace(f, P, { skin }), key(P) + skin);
  };
  return rig;
}

// Bébé emmailloté dans un couffin (flashback), cicatrice en zéro sur le front.
export function babyBasket(s, { p = [0, 0, 0], ry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; s.add(g); g.userData.actor = 'bebe';
  part(g, new THREE.CylinderGeometry(0.42, 0.34, 0.26, 32), soft(0xc8a06a), { p: [0, 0.13, 0], s: [1.25, 1, 0.8], o: 0.02 });
  part(g, new THREE.CylinderGeometry(0.34, 0.34, 0.02, 32), soft(0xb08a58), { p: [0, 0.01, 0], s: [1.25, 1, 0.8], o: 0 });
  part(g, new THREE.SphereGeometry(0.36, 32, 16), soft(0xf3efe6), { p: [0, 0.2, -0.05], s: [1.1, 0.5, 0.75], o: 0.02 });
  const hd = new THREE.Group(); hd.position.set(0, 0.36, 0.12); g.add(hd);
  const hdm = head(hd, { r: 0.2, skin: 0xf3dcc8, ears: false, o: 0.018, face: (f) => {
    for (const sx of [-1, 1]) f.arc([sx * 0.3 - 0.13, -0.02], [sx * 0.3, -0.1], [sx * 0.3 + 0.13, -0.02], { lw: 0.045 });  // yeux fermés, il dort
    f.blush(-0.48, -0.2, 0.12); f.blush(0.48, -0.2, 0.12);
    f.ell(0, -0.3, 0.06, 0.04, '#9a4a4a');
    f.ell(0, 0.42, 0.13, 0.17, null, '#b0483a', 0.04);  // la cicatrice en forme de zéro
  } });
  part(hd, new THREE.SphereGeometry(0.215, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), soft(0xe8d8f0), { r: [-0.5, 0, 0], o: 0.015 });
  return { root: g, head: hd, update: () => {} };
}

// ---------- Personnages de la direction B (b/perso.js) : fiche de données → acteur animé ----------
// Même interface que les autres acteurs (update(t, état)) : poses et marche de rig.js, couche de vie, regard, humeur fondue.
// L'humeur accepte les noms B (peur, surprise, colere…) ou les anciens noms (scared, surprised, angry…).
import { personnage, expression, poseDoigts } from '../b/perso.js';
const MOOD_B = { calm: 'neutre', blase: 'neutre', talk: 'parle', happy: 'joie', sad: 'tristesse', scared: 'peur', surprised: 'surprise', angry: 'colere',
  mefiant: 'mefiance', smug: 'sourire', disgust: 'degout', panic: 'panique', cry: 'pleurs', laugh: 'rire', determined: 'determination' };
const lerp = (a, b, w) => a + (b - a) * w;
function mixExpr(a, b, w) {  // fondu entre deux expressions B (nombres et tableaux interpolés, types de bouche / d'œil basculés à mi-chemin)
  if (w >= 1) return b; if (w <= 0) return a;
  const m = (x, y) => {
    if (typeof x === 'number' && typeof y === 'number') return lerp(x, y, w);
    if (Array.isArray(x) && Array.isArray(y)) return x.map((v, i) => lerp(v, y[i], w));
    if (x && y && typeof x === 'object' && typeof y === 'object') { const o = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) o[k] = m(x[k], y[k]); return o; }
    if (typeof y === 'number' && x == null) return y * w; if (typeof x === 'number' && y == null) return x * (1 - w);
    return w < 0.5 ? x : y;
  };
  return m(a, b);
}
// fiche.visage : réglages appliqués à toutes les expressions (ex. bouche de créature) ; fiche.exprOver[nom] : retouche d'une expression
const exprB = (nom, fiche) => { const n = MOOD_B[nom] || nom || 'neutre', v = fiche.visage || {}, o = fiche.exprOver?.[n] || {};
  return expression(n, { ...v, ...o, oeil: { ...v.oeil, ...o.oeil }, sourcil: { ...v.sourcil, ...o.sourcil }, bouche: { ...v.bouche, ...o.bouche } }); };
export function persoActor(s, { p = [0, 0, 0], ry = 0, seed = 1, fiche = {}, scale = 1 } = {}) {
  const rig = personnage(s, { ...fiche, p, ry, echelle: (fiche.echelle || 1) * scale });
  const life = lifeOf(seed), base = fiche.expr || 'neutre';
  let last = '';
  rig.update = (t, st) => {
    const g = animate(rig, st, t, life, { idle: st.idle ?? 1 });
    const P0 = st.serre !== undefined ? poseDoigts(rig, st.serre) : null;
    if (P0) { for (const [k, v] of Object.entries(P0)) { const r = rig.rest[k] || [0, 0, 0]; rig.J[k].rotation.set(r[0] + v[0], r[1] + v[1], r[2] + v[2]); } }
    let E = exprB(st.mood || base, fiche);
    if (st.moodPrev !== undefined) E = mixExpr(exprB(st.moodPrev || base, fiche), E, sm((st.since?.mood ?? 99) / 0.25));
    const sc = st.noSaccade ? [0, 0] : life.sacc(t), lk = st.look || [0, 0], gl = g?.look || [0, 0], r0 = E.oeil.reg || [0, 0];
    const reg = [Math.max(-1, Math.min(1, r0[0] + lk[0] + gl[0] + sc[0] * 0.6)), Math.max(-1, Math.min(1, r0[1] + lk[1] + gl[1] + sc[1] * 0.6))];
    const open = st.noBlink ? 1 : life.blink(t), h = E.oeil.haut || [0, 0];
    const oeil = { ...E.oeil, reg, ouvert: open, haut: open < 0.999 ? [Math.max(h[0], 1 - open), Math.max(h[1], 1 - open)] : E.oeil.haut };
    E = { ...E, oeil, bouche: st.bouche ? { ...E.bouche, ...st.bouche } : E.bouche };
    const k = key(E); if (k !== last) { rig.dessine(E); last = k; }
  };
  return rig;
}
