// HISTORIA : acteurs animables (rig.js) pour la production. Chaque acteur expose update(t, state) appelé à chaque image.
import * as THREE from 'three';
import { part, soft, glow, rng, setFace, head, INK } from '../lib.js';
import { character, setPose, mixPose, walk, POSES } from '../rig.js';
import { expr, drawFace, hair } from '../charte.js';
import { hard, onSphere, zombieFace, OUTFITS, ZSKINS } from '../scenes5.js';

// Pansement sur la joue du héros (repris de scenes5.heroFace), visage paramétrique animable.
function heroDraw(P) {
  return (f) => {
    drawFace(f, P, { skin: '#e9c9a6' });
    const [x, y] = f.P(0.44, -0.08), k = f.K, g = f.g;
    g.save(); g.translate(x, y); g.rotate(-0.35);
    g.fillStyle = '#f1dcc0'; g.strokeStyle = INK; g.lineWidth = 0.02 * k;
    g.beginPath(); g.roundRect(-0.11 * k, -0.06 * k, 0.22 * k, 0.12 * k, 0.04 * k); g.fill(); g.stroke();
    g.fillStyle = '#d9b48e'; g.fillRect(-0.035 * k, -0.04 * k, 0.07 * k, 0.08 * k);
    g.restore();
  };
}
const key = (P) => JSON.stringify(P, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));

// Pose courante d'un acteur : base (nom de POSES ou objet) + marche éventuelle + respiration.
export const EXTRA_POSES = {
  dort: {},
  assis: { hipL: [-1.5, 0, 0], hipR: [-1.5, 0, 0], knL: [1.5, 0, 0], knR: [1.5, 0, 0], lift: -0.32 },
  tape: { shL: [-0.9, 0, -0.1], shR: [-0.9, 0, 0.1], elL: [-0.7, 0, 0], elR: [-0.7, 0, 0], spine: [0.12, 0, 0], head: [0.25, 0, 0] },
  bras_zombie: { shL: [-1.45, 0, 0.12], shR: [-1.35, 0, -0.12], elL: [-0.15, 0, 0], elR: [-0.2, 0, 0], spine: [0.1, 0, 0], head: [0.15, 0, 0.18] },
  fuite: { ...POSES.course },
  regarde_bas: { head: [0.55, 0, 0], neck: [0.2, 0, 0] },
  recul: { spine: [-0.12, 0, 0], shL: [-0.5, 0, -0.3], shR: [-0.5, 0, 0.3], elL: [-1.2, 0, 0], elR: [-1.2, 0, 0], head: [-0.1, 0, 0] },
};
export function poseAt(name) { return typeof name === 'object' ? name : (POSES[name] || EXTRA_POSES[name] || {}); }

function animate(rig, st, t) {
  let P = poseAt(st.pose || 'neutre');
  if (st.walk) P = mixPose(P, walk((t * st.walk.cadence + (st.phase || 0)) % 1, st.walk.amp ?? 1), 1 - (st.walk.keep ?? 0));
  const br = Math.sin((t + (st.phase || 0) * 3) * 2.2) * 0.012;  // respiration
  P = { ...P, spine: (P.spine || [0, 0, 0]).map((v, i) => v + (i === 0 ? br : 0)) };
  if (st.headTurn) P = { ...P, head: (P.head || [0, 0, 0]).map((v, i) => v + (st.headTurn[i] || 0)) };
  setPose(rig, P);
}

export function heroActor(s, { p = [0, 0, 0], ry = 0, scale = 1 } = {}) {
  const rig = character(s, { name: 'hero', body: 'base', p, ry, scale, skin: 0xe9c9a6, top: 0xec7426, bottom: 0x26324f, shoes: 0x2a2320,
    hairStyle: 'spiky', hairColor: 0x1b1714, seed: 5, face: { mood: 'blase' } });
  part(rig.head, new THREE.SphereGeometry(0.52 * 1.035, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), soft(0x1b1714), { r: [-0.55, 0, 0], o: 0.025 });
  const top = rig.body.torsoH;
  for (const [u, rad] of [[0.3, 0.37], [0.6, 0.33]]) part(rig.J.spine, new THREE.TorusGeometry(rad, 0.028, 8, 48), soft(0xd9dde0), { p: [0, u * top, 0], r: [Math.PI / 2, 0, 0], o: 0 });
  rig.update = (t, st) => {
    animate(rig, st, t);
    const P = expr(st.mood || 'blase', { look: st.look || [0, 0], ...(st.blink && (t % 3.7) < 0.12 ? { eyeOpen: 0 } : {}) });
    setFace(rig.head, heroDraw(P), key(P));
  };
  return rig;
}

// Zombie articulé, registre menace : peau verte, yeux lumineux, dents 3D, tête penchée, bras tendus.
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
  const tilt = [(R() - 0.5) * 0.2, (R() - 0.5) * 0.3, (R() - 0.5) * 0.5], ph = R();
  rig.update = (t, st) => {
    const base = mixPose(poseAt(st.pose || 'bras_zombie'), {}, 0);
    let P = { ...base, head: (base.head || [0, 0, 0]).map((v, i) => v + tilt[i] + (st.headTurn?.[i] || 0)) };
    if (st.walk) { const w = walk((t * st.walk.cadence + ph) % 1, st.walk.amp ?? 0.6); P = { ...P, hipL: w.hipL, hipR: w.hipR, knL: w.knL, knR: w.knR, lift: w.lift,
      spine: [(P.spine?.[0] || 0), 0, Math.sin((t * st.walk.cadence + ph) * Math.PI * 2) * 0.08] }; }
    setPose(rig, P);
  };
  return rig;
}

// Habitant qui fuit (registre doux).
export function civilActor(s, { p = [0, 0, 0], ry = 0, seed = 1 } = {}) {
  const R = rng(seed);
  const rig = character(s, { name: 'habitant', body: ['base', 'mince', 'corpulent'][seed % 3], p, ry, skin: [0xf3dcc8, 0xd9a77e, 0xb07a52][seed % 3],
    top: [0x2f6fd6, 0x8a4fc2, 0x1f9e8f, 0xc0473a][seed % 4], bottom: 0x2a2a35, hairStyle: ['curly', 'bob', 'ponytail', 'bald'][seed % 4], hairColor: [0x1b1714, 0x5a3a24, 0xe0b54a][seed % 3], seed, face: { mood: 'scared' } });
  const ph = R();
  rig.update = (t, st) => { animate(rig, { ...st, phase: ph }, t); };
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
