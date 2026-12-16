// CHARACTER ENGINE, phase B : personnage articulé à proportions variables (registre de la charte, contours, visage paramétrique).
// Un personnage = une fiche de données { body, colors, face, hair, traits, register }. Chaque articulation est un THREE.Group
// pivot : l'animation (vidéo) ne fait que tourner des groupes via setPose(). Pas de cinématique inverse.
// Conventions : pieds à l'origine, regard vers +z. Rotation x < 0 = membre vers l'avant ; x > 0 = genou plié / dos penché en avant.
import * as THREE from 'three';
import { part, limb, tube, mat, head, glow } from './lib.js';
import { face, hair } from './charte.js';

// ---------- Proportions (unités monde ; tête de 0,52 = adulte de la charte v1) ----------
// torso : rayons du tronc de bas en haut (hip, belly, chest, shoulder) ; depth : épaisseur avant-arrière relative.
// hunch : dos voûté (rad) ; crouch : genoux fléchis (rad). armLen / legLen : longueur totale du membre.
const B = { headR: 0.52, neck: 0, torsoH: 0.8, hip: 0.4, belly: 0.37, chest: 0.31, shoulder: 0.22, depth: 1,
  legLen: 0.34, legR: 0.075, footL: 0.13, armLen: 0.56, armR: 0.082, handR: 0.1, hunch: 0, crouch: 0 };
export const BODY = {
  base: B,
  enfant: { ...B, headR: 0.5, torsoH: 0.52, hip: 0.3, belly: 0.3, chest: 0.26, shoulder: 0.18, legLen: 0.24, legR: 0.07, footL: 0.11, armLen: 0.46, armR: 0.07, handR: 0.088 },
  mince: { ...B, headR: 0.46, neck: 0.07, torsoH: 0.86, hip: 0.25, belly: 0.21, chest: 0.25, shoulder: 0.25, depth: 0.82, legLen: 0.74, legR: 0.062, footL: 0.14, armLen: 0.78, armR: 0.058, handR: 0.085 },
  corpulent: { ...B, headR: 0.5, torsoH: 0.86, hip: 0.43, belly: 0.58, chest: 0.5, shoulder: 0.34, depth: 1.05, legLen: 0.38, legR: 0.115, footL: 0.16, armLen: 0.64, armR: 0.1, handR: 0.115 },
  age: { ...B, headR: 0.5, neck: 0.02, torsoH: 0.74, hip: 0.34, belly: 0.36, chest: 0.31, shoulder: 0.2, legLen: 0.44, legR: 0.062, footL: 0.14, armLen: 0.62, armR: 0.064, handR: 0.09, hunch: 0.32, crouch: 0.14 },
  renard: { ...B, headR: 0.44, torsoH: 0.62, hip: 0.27, belly: 0.27, chest: 0.24, shoulder: 0.17, depth: 0.9, legLen: 0.5, legR: 0.06, footL: 0.17, armLen: 0.5, armR: 0.056, handR: 0.075, crouch: 0.12 },
  creature: { ...B, headR: 0.36, neck: -0.04, torsoH: 1.0, hip: 0.3, belly: 0.42, chest: 0.6, shoulder: 0.5, depth: 0.88, legLen: 0.62, legR: 0.12, footL: 0.2, armLen: 1.25, armR: 0.11, handR: 0.15, hunch: 0.42, crouch: 0.3 },
};

// Rayon du tronc à la hauteur relative u ∈ [0,1] (spline sur les 4 rayons de la fiche, épaule arrondie vers le cou).
function torsoRadius(b) {
  const c = new THREE.SplineCurve([[0, b.hip * 0.9], [0.06, b.hip], [0.36, b.belly], [0.7, b.chest], [0.9, b.shoulder], [1, b.shoulder * 0.45]].map(([u, r]) => new THREE.Vector2(u, r)));
  const pts = c.getPoints(40);
  return (u) => { let best = pts[0]; for (const p of pts) if (Math.abs(p.x - u) < Math.abs(best.x - u)) best = p; return best.y; };
}

// ---------- Construction ----------
// spec : { body (nom ou objet), p, ry, scale, register, skin, top, bottom, shoes, hairStyle, hairColor, seed, face (params charte), traits }
// traits : { ears: 'human'|'pointy'|'round'|'long'|'none', earColor, earInner, snout: 0..1, snoutColor, nose, horns: 0..1, hornColor,
//            tail: { len, rad, color, tip }, spikes: n, spikeColor, claws: bool, teeth: bool }
export function character(parent, spec = {}) {
  const b = { ...B, ...(typeof spec.body === 'string' ? BODY[spec.body] : spec.body) };
  const reg = spec.register || 'doux', M = (c) => mat(c, reg);
  const skin = spec.skin ?? 0xe9c9a6, top = spec.top ?? 0x2f6fd6, bottom = spec.bottom ?? 0x22305a, shoes = spec.shoes ?? 0x3a2a22;
  const tr = spec.traits || {}, o = reg === 'menace' ? 0.035 : 0.03;
  const G = (par, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; };

  const root = G(parent, spec.p || [0, 0, 0]);
  root.rotation.y = spec.ry || 0; root.scale.setScalar(spec.scale || 1);
  root.userData.actor = spec.name || 'personnage';
  const J = {};
  const footH = b.legR * 1.1, th = b.legLen * 0.5, sh = b.legLen * 0.5;
  J.hips = G(root, [0, b.legLen + footH * 1.4, 0]); // la semelle (ellipsoïde du pied) affleure le sol
  J.spine = G(J.hips);
  // tronc : tour (lathe) généré depuis la fiche, légèrement sous la hanche pour couvrir le haut des jambes
  const R = torsoRadius(b), prof = [new THREE.Vector2(0.001, -0.05)];
  for (let i = 0; i <= 24; i++) { const u = i / 24; prof.push(new THREE.Vector2(Math.max(0.001, R(u)), -0.05 + u * (b.torsoH + 0.05))); }
  prof.push(new THREE.Vector2(0.001, b.torsoH + 0.01));
  part(J.spine, new THREE.LatheGeometry(prof, 48), M(top), { s: [1, 1, b.depth], o });
  // cou et tête
  J.neck = G(J.spine, [0, b.torsoH - 0.02, 0]);
  if (b.neck > 0) limb(J.neck, [0, -0.04, 0], [0, b.neck + 0.04, 0], b.headR * 0.22, M(skin), o * 0.7);
  J.head = G(J.neck, [0, b.neck + b.headR * 0.86, 0]);
  const fp = spec.face || {};
  const skinCss = '#' + new THREE.Color(skin).getHexString();
  const hd = head(J.head, { r: b.headR, skin, face: face({ skin: skinCss, ...(reg === 'menace' ? { blush: 0 } : {}), ...fp }), ears: (tr.ears || 'human') === 'human', o: o * 1.15 });
  if (spec.hairStyle) hair(hd, spec.hairStyle, spec.hairColor ?? 0x1b1714, b.headR, spec.seed || 1);
  // bras : épaule → coude → main (groupes hand* = points d'ancrage des accessoires)
  const shY = b.torsoH * 0.86, shX = R(0.86) * 0.92, ua = b.armLen * 0.5, fa = b.armLen * 0.5;
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const S = J['sh' + k] = G(J.spine, [s * shX, shY, 0]);
    limb(S, [0, 0, 0], [0, -ua, 0], b.armR, M(top), o);
    const E = J['el' + k] = G(S, [0, -ua, 0]);
    limb(E, [0, 0, 0], [0, -fa, 0], b.armR * 0.92, M(top), o);
    const H = J['ha' + k] = G(E, [0, -fa, 0]);
    part(H, new THREE.SphereGeometry(b.handR, 20, 14), M(skin), { o });
    if (tr.claws) for (let i = -1; i <= 1; i++) {
      const c = part(H, new THREE.ConeGeometry(b.handR * 0.22, b.handR * 0.9, 8), M(0xe6dcb2), { p: [i * b.handR * 0.5, -b.handR * 0.9, b.handR * 0.35], o: 0.012 });
      c.rotation.x = Math.PI + 0.5;
    }
  }
  // jambes : hanche → genou → cheville (pied)
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const Hp = J['hip' + k] = G(J.hips, [s * b.hip * 0.45, 0, 0]);
    limb(Hp, [0, 0.02, 0], [0, -th, 0], b.legR, M(bottom), o);
    const K = J['kn' + k] = G(Hp, [0, -th, 0]);
    limb(K, [0, 0, 0], [0, -sh, 0], b.legR * 0.95, M(bottom), o);
    const F = J['ft' + k] = G(K, [0, -sh, 0]);
    part(F, new THREE.SphereGeometry(1, 20, 14), M(shoes), { p: [0, -footH * 0.45, b.footL * 0.35], s: [b.legR * 1.6, footH * 0.95, b.footL], o });
  }
  traits(J, hd, b, tr, M, o, R);

  // pose de repos : bras dégagés du ventre, dos voûté compensé au cou, genoux fléchis pieds à plat
  const clear = Math.max(R(0.36) * b.depth, R(0.36)) * 0.9 + b.armR - shX;
  const spread = Math.max(0.1, Math.asin(Math.min(0.9, clear / b.armLen)) + 0.04);
  const rest = { spine: [b.hunch, 0, 0], neck: [-b.hunch * 0.75, 0, 0], shL: [0.05, 0, -spread], shR: [0.05, 0, spread], elL: [-0.18, 0, 0], elR: [-0.18, 0, 0],
    hipL: [-b.crouch, 0, 0], hipR: [-b.crouch, 0, 0], knL: [2 * b.crouch, 0, 0], knR: [2 * b.crouch, 0, 0] };
  const rig = { root, J, head: hd, body: b, rest, hipY: J.hips.position.y, legs: [th, sh], spec };
  setPose(rig, {});
  return rig;
}

// Traits animaux et créatures (posés sur la tête, le dos, les hanches).
function traits(J, hd, b, tr, M, o, R) {
  const r = b.headR;
  if (tr.ears === 'pointy' || tr.ears === 'long' || tr.ears === 'round') for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * r * 0.55, r * 0.72, -r * 0.05); e.rotation.z = -s * 0.38; hd.add(e);
    if (tr.ears === 'round') part(e, new THREE.SphereGeometry(r * 0.3, 20, 14), M(tr.earColor ?? 0x6b4a32), { s: [1, 1, 0.5], o });
    else {
      const h = r * (tr.ears === 'long' ? 1.1 : 0.62);
      part(e, tr.ears === 'long' ? new THREE.CapsuleGeometry(r * 0.16, h, 6, 14) : new THREE.ConeGeometry(r * 0.28, h, 16), M(tr.earColor ?? 0xd9772e), { p: [0, h * 0.45, 0], s: [1, 1, 0.45], o });
      part(e, tr.ears === 'long' ? new THREE.CapsuleGeometry(r * 0.09, h * 0.8, 6, 14) : new THREE.ConeGeometry(r * 0.16, h * 0.7, 16), M(tr.earInner ?? 0x3a2a22), { p: [0, h * 0.38, r * 0.07], s: [1, 1, 0.3], o: 0 });
    }
  }
  if (tr.snout) { // museau : seconde sphère à visage (truffe + bouche), comme le chien de la charte
    const sr = r * (0.32 + 0.12 * tr.snout);
    const sn = head(hd, { r: sr, skin: tr.snoutColor ?? 0xf4e8d8, p: [0, -r * 0.3, r * (0.72 + 0.25 * tr.snout)], ears: false, o: o * 0.8,
      face: (f) => { f.ell(0, 0.42, 0.26, 0.17, tr.nose || '#2a1e18'); f.ell(-0.06, 0.48, 0.07, 0.04, '#8a7a70');
        f.path([[0, 0.25], [0, 0.05]], { lw: 0.035 }); f.arc([-0.32, 0.08], [-0.16, -0.08], [0, 0.05], { lw: 0.035 }); f.arc([0, 0.05], [0.16, -0.08], [0.32, 0.08], { lw: 0.035 }); } });
    sn.scale.set(1 - 0.3 * tr.snout, 0.85, 1 + 0.6 * tr.snout);
  }
  if (tr.teeth) for (let i = 0; i < 4; i++) { // crocs 3D sous la bouche (registre menace)
    const lo = -0.15 + i * 0.1, la = -0.3;
    part(hd, new THREE.ConeGeometry(r * 0.06, r * (i % 3 ? 0.14 : 0.24), 6), M(0xe6dcb2), { p: [r * Math.sin(lo) * Math.cos(la), r * Math.sin(la), r * Math.cos(lo) * Math.cos(la)], r: [Math.PI, 0, 0], o: 0.01 });
  }
  if (tr.horns) for (const s of [-1, 1]) {
    const k = r * (0.8 + tr.horns);
    tube(hd, [[s * r * 0.45, r * 0.7, -r * 0.05], [s * r * 0.75, r * 0.7 + k * 0.45, -r * 0.2], [s * r * 0.7, r * 0.7 + k * 0.9, -r * 0.55]], r * 0.17, M(tr.hornColor ?? 0xe6dcb2), 0.02);
  }
  if (tr.spikes) for (let i = 0; i < tr.spikes; i++) { // piquants le long du dos
    const u = 0.3 + 0.62 * (i / Math.max(1, tr.spikes - 1)), y = -0.05 + u * (b.torsoH + 0.05), z = -R(u) * b.depth;
    const c = part(J.spine, new THREE.ConeGeometry(0.07 + 0.05 * Math.sin(u * 3), 0.28, 8), M(tr.spikeColor ?? 0x3a2a3e), { p: [0, y, z * 0.96], o: 0.015 });
    c.rotation.x = -1.2;
  }
  if (tr.tail) {
    const t = tr.tail, L = t.len, z0 = -b.hip * b.depth * 0.85;
    const g = new THREE.Group(); g.position.set(0, 0.05, z0); J.hips.add(g); J.tail = g;
    tube(g, [[0, 0, 0], [0, -L * 0.15, -L * 0.4], [0, L * 0.05, -L * 0.75], [0, L * 0.35, -L * 0.95]], t.rad, M(t.color ?? 0xd9772e), o, true);
    if (t.tip) part(g, new THREE.SphereGeometry(t.rad * 0.75, 16, 12), M(t.tip), { p: [0, L * 0.3, -L * 0.93], s: [1, 1.3, 1], o: 0.02 });
  }
}

// ---------- Poses (animation) ----------
// P : { [articulation]: [x, y, z] } en radians, ajoutés à la pose de repos. Articulations : hips, spine, neck, head,
// shL, elL, haL, shR, elR, haR, hipL, knL, hipR, knR, tail ; plus lift (m) pour monter/descendre le bassin.
// Les pieds restent à plat automatiquement (ftL/ftR s'ajoutent en correction).
export function setPose(rig, P = {}) {
  if (rig.chains) return poseChains(rig, P);
  const { J, rest } = rig;
  for (const k of Object.keys(J)) {
    if (k.startsWith('ft')) continue;
    const a = rest[k] || [0, 0, 0], d = P[k] || [0, 0, 0];
    J[k].rotation.set(a[0] + d[0], a[1] + d[1], a[2] + d[2]);
  }
  for (const s of ['L', 'R']) {
    const d = P['ft' + s] || [0, 0, 0];
    J['ft' + s].rotation.set(-(J['hip' + s].rotation.x + J['kn' + s].rotation.x) + d[0], d[1], d[2]);
  }
  // hauteur du bassin : la jambe la plus tendue touche le sol
  const [th, sh] = rig.legs;
  const h = (s) => th * Math.cos(J['hip' + s].rotation.x) * Math.cos(J['hip' + s].rotation.z) + sh * Math.cos(J['hip' + s].rotation.x + J['kn' + s].rotation.x);
  J.hips.position.y = rig.hipY - (th + sh) + Math.max(h('L'), h('R')) + (P.lift || 0);
}

// Variante générique (animaux et créatures de beast.js, rigs qui déclarent rig.chains = [{ foot, sole, ground }]) :
// mêmes clés et même sens que setPose ; les pieds de chaque chaîne restent à plat (quelle que soit la pose du bassin et du dos)
// et le corps est posé au sol par cinématique directe (la semelle la plus basse touche y = 0, plus P.lift).
// P.tail [x, y, z] est réparti sur tous les segments de la queue (rig.tails) ; tail0, tail1… restent pilotables un à un.
const Z3 = [0, 0, 0], _q = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
function poseChains(rig, P) {
  const { J, rest, root } = rig, feet = new Set(rig.chains.map((c) => c.foot)), nt = (rig.tails || []).length;
  for (const k of Object.keys(J)) {
    if (feet.has(k)) continue;
    const a = rest[k] || Z3, d = P[k] || Z3, t = nt && k.startsWith('tail') && P.tail ? P.tail : Z3;
    J[k].rotation.set(a[0] + d[0] + t[0] / nt, a[1] + d[1] + t[1] / nt, a[2] + d[2] + t[2] / nt);
  }
  J.hips.position.y = rig.hipY;
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(_qr).invert();
  for (const c of rig.chains) { // orientation du parent dans le repère du personnage, compensée : semelle horizontale
    const f = J[c.foot], d = P[c.foot] || Z3;
    f.parent.getWorldQuaternion(_q).premultiply(_qr).invert();
    f.quaternion.copy(_q).multiply(new THREE.Quaternion().setFromEuler(_e.set(d[0], d[1], d[2])));
  }
  root.updateMatrixWorld(true);
  let min = Infinity;
  for (const c of rig.chains) if (c.ground) min = Math.min(min, root.worldToLocal(c.sole.getWorldPosition(_v)).y);
  J.hips.position.y += -min + (P.lift || 0);
  root.updateMatrixWorld(true);
}

export function mixPose(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? (k === 'lift' ? 0 : [0, 0, 0]), y = b[k] ?? (k === 'lift' ? 0 : [0, 0, 0]);
    o[k] = typeof x === 'number' ? x + (y - x) * t : x.map((v, i) => v + (y[i] - v) * t);
  }
  return o;
}

// Poses de référence. walk(phase) : cycle de marche (phase ∈ [0,1[), amplitude a.
export const POSES = {
  neutre: {},
  salut: { shR: [-0.2, 0, 1.25], elR: [0, 0, 1.1], head: [0, 0, -0.12] },
  joie: { shL: [-0.2, 0, -1.6], shR: [-0.2, 0, 1.6], elL: [0, 0, -0.5], elR: [0, 0, 0.5], hipL: [-0.5, 0, 0], knL: [1.0, 0, 0], hipR: [-0.2, 0, 0], knR: [0.4, 0, 0], lift: 0.18, head: [-0.15, 0, 0] },
  poings: { shL: [0, 0, -0.55], elL: [0, 0, 1.9], shR: [0, 0, 0.55], elR: [0, 0, -1.9] },
  attaque: { spine: [0.1, 0, 0], shL: [-2.1, 0, 0.2], shR: [-1.8, 0, -0.2], elL: [-0.5, 0, 0], elR: [-0.7, 0, 0], hipL: [-0.4, 0, 0], knL: [0.3, 0, 0], hipR: [0.3, 0, 0], knR: [0.4, 0, 0] },
  course: { spine: [0.25, 0, 0], neck: [-0.2, 0, 0], shL: [0.9, 0, 0], elL: [-1.4, 0, 0], shR: [-1.0, 0, 0], elR: [-1.3, 0, 0], hipL: [-0.9, 0, 0], knL: [0.5, 0, 0], hipR: [0.5, 0, 0], knR: [1.3, 0, 0], tail: [0.4, 0, 0], lift: 0.06 },
};
export function walk(phase, a = 1) {
  const s = Math.sin(phase * Math.PI * 2), c = Math.cos(phase * Math.PI * 2);
  return { hipL: [-0.45 * a * s, 0, 0], hipR: [0.45 * a * s, 0, 0], knL: [0.6 * a * Math.max(0, -c), 0, 0], knR: [0.6 * a * Math.max(0, c), 0, 0],
    shL: [0.4 * a * s, 0, 0], shR: [-0.4 * a * s, 0, 0], elL: [-0.25 * a, 0, 0], elR: [-0.25 * a, 0, 0], spine: [0.04 * a, 0.06 * a * s, 0], lift: 0.03 * a * Math.abs(c) };
}

// Les six profils de test (phase B). Fiches de données uniquement : une nouvelle histoire écrit les siennes.
export const CAST_B = {
  enfant: { name: 'Enfant', body: 'enfant', skin: 0xf3dcc8, top: 0xe8735a, bottom: 0x2d3b6e, hairStyle: 'ponytail', hairColor: 0xe0b54a, seed: 3, face: { mood: 'happy' } },
  mince: { name: 'Adulte mince', body: 'mince', skin: 0xd9a77e, top: 0x1f9e8f, bottom: 0x2a2a35, hairStyle: 'curly', hairColor: 0x1b1714, seed: 5, face: { mood: 'calm' } },
  corpulent: { name: 'Adulte corpulent', body: 'corpulent', skin: 0xe9c9a6, top: 0xc0473a, bottom: 0x3a3226, hairStyle: 'bald', hairColor: 0x5a3a24, seed: 2, face: { mood: 'smug', mustache: true } },
  age: { name: 'Personne âgée', body: 'age', skin: 0xf3dcc8, top: 0x8a4fc2, bottom: 0x4a4038, hairStyle: 'bun', hairColor: 0x9a9a9a, seed: 4, face: { mood: 'calm', glasses: true, lid: 0.3 } },
  renard: { name: 'Renard', body: 'renard', skin: 0xd9772e, top: 0x2f6fd6, bottom: 0xd9772e, shoes: 0x3a2a22, seed: 6, face: { mood: 'calm', eyeY: 0.08, blush: 0.06 },
    traits: { ears: 'pointy', earColor: 0xd9772e, snout: 0.95, snoutColor: 0xf4e8d8, tail: { len: 0.95, rad: 0.17, color: 0xd9772e, tip: 0xf4e8d8 } } },
  creature: { name: 'Créature', body: 'creature', register: 'menace', skin: 0x4e6a52, top: 0x3e5644, bottom: 0x2e3e34, shoes: 0x2e3e34, seed: 7,
    face: { mood: 'angry', eyeR: 0.12, eyeY: 0.05, slit: 0.9, mouthW: 0 },
    traits: { ears: 'none', horns: 0.5, spikes: 6, spikeColor: 0x26302a, claws: true, teeth: true, tail: { len: 1.1, rad: 0.16, color: 0x3e5644 } } },
};
