// HISTORIA : le réalisateur. Construit un plan de story.json (décor + acteurs + caméra + mouvement) et le joue en fonction de t.
// Tout est fonction du temps local du plan : même t → même image.
import * as THREE from 'three';
import { SETS } from './sets.js';
import { heroActor, zombieActor, civilActor, babyBasket, persoActor } from './actors.js';
import { regleTrait } from '../b/perso.js';
import { paysage } from '../monde/paysage.js';
import { scatter } from '../scenes5.js';
import { rng, STYLE } from '../lib.js';
STYLE.litFace = true;  // vidéo HISTORIA : visages éclairés par la scène (+ légère émission)

const V = (a) => new THREE.Vector3(...a);
const ease = (u) => { const s = u * u * (3 - 2 * u); return 0.55 * u + 0.45 * s; };
const XZ = (p) => (p.length === 2 ? [p[0], 0, p[1]] : p);
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const angDiff = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

// Bibliothèque d'assets en données (library/<genre>/<nom>.json), chargée avant la construction des plans.
// Une fiche se cite par son nom (« policier »), ou { base: 'policier', ...modifs } ; story.cast définit des fiches propres à la production.
export const LIB = { persos: {}, decors: {} };
const deep = (a, b) => { if (!b || typeof b !== 'object' || Array.isArray(b)) return b ?? a; const o = { ...(a || {}) }; for (const k of Object.keys(b)) o[k] = deep(a?.[k], b[k]); return o; };
export function fiche(f) {
  if (!f) return {};
  if (typeof f === 'string') { if (!LIB.persos[f]) throw new Error(`fiche inconnue « ${f} » (library/persos/${f}.json)`); return fiche(LIB.persos[f]); }
  if (f.base) { const { base, ...over } = f; return deep(fiche(base), over); }
  return f;
}
export async function loadLibrary(story, root = '') {
  Object.assign(LIB.persos, story.cast || {});
  const names = new Set(), see = (f) => { if (typeof f === 'string') names.add(f); else if (f?.base) see(f.base); };
  for (const sh of story.shots) { for (const a of sh.actors || []) see(a.fiche); for (const c of sh.crowds || []) (c.fiches || [c.fiche]).forEach(see); }
  for (const n of Object.values(story.cast || {})) see(n);
  for (const sh of story.shots) if (!SETS[sh.set] && !LIB.decors[sh.set]) { const r = await fetch(`${root}/library/decors/${sh.set}.json`); if (r.ok) LIB.decors[sh.set] = await r.json(); }
  for (const n of names) if (!LIB.persos[n]) { const r = await fetch(`${root}/library/persos/${n}.json`); if (r.ok) { LIB.persos[n] = await r.json(); see(LIB.persos[n]); } }
  for (const n of Object.values(LIB.persos)) if (n.base && typeof n.base === 'string' && !LIB.persos[n.base]) await loadLibrary({ shots: [{ actors: [{ fiche: n.base }] }] }, root);
}

function makeActor(scene, a, i) {
  const p = XZ(a.p || [0, 0]);
  const ry = a.face ? faceTo([p[0], p[2]], a.face) : (a.ry || 0);
  const mk = { hero: heroActor, zombie: zombieActor, civil: civilActor, bebe: babyBasket, perso: persoActor }[a.who];
  if (!mk) throw new Error(`acteur inconnu « ${a.who} » (hero, zombie, civil, bebe, perso)`);
  const r = mk(scene, { p, ry, scale: a.scale || 1, seed: a.seed ?? 10 + i, eyes: a.eyes, fiche: a.who === 'perso' ? fiche(a.fiche) : undefined });
  if (a.lie) r.root.rotation.x = -Math.PI / 2;  // allongé sur le dos, tête vers -z
  return { rig: r, spec: a, p0: p, ry0: ry };
}
// État d'un acteur à l'instant u. Les clés pose / mood / gaze ne basculent plus d'un coup : on garde la valeur précédente
// et le temps écoulé depuis le changement (since, en secondes) pour que l'acteur fonde la transition.
const TRANS = ['pose', 'mood', 'gaze'];
const MOOD = { rue: 'nuit', rueZombie: 'nuit', villeCiel: 'nuit', coupe: 'nuit', bus: 'nuit', busInterieur: 'nuit', hopital: 'nuit', couloir: 'nuit', porte100: 'nuit', salle: 'nuit', studio: 'int' };
function stateAt(spec, u, dur = 1) {
  let st = { ...spec, since: {} };
  for (const [k, ov] of spec.keys || []) if (u >= k) {
    for (const n of TRANS) if (n in ov && JSON.stringify(ov[n]) !== JSON.stringify(st[n])) { st[n + 'Prev'] = st[n] ?? null; st.since[n] = (u - k) * dur; }
    st = { ...st, ...ov, since: st.since };
  }
  for (const [k, [a, b, u0 = 0, u1 = 1]] of Object.entries(spec.anim || {})) {  // interpolation douce d'une valeur
    const w = Math.min(1, Math.max(0, (u - u0) / (u1 - u0))), sm = w * w * (3 - 2 * w);
    st[k] = Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * sm) : a + (b - a) * sm;
  }
  return st;
}
// Profil de vitesse trapézoïdal : accélère puis ralentit (rampe r), au lieu d'un glissement à vitesse constante.
function travel(x, r) {
  x = Math.min(1, Math.max(0, x)); if (!r) return [x, 1];
  const v = 1 / (1 - r);
  if (x < r) return [v * x * x / (2 * r), v * x / r];
  if (x > 1 - r) return [1 - v * (1 - x) * (1 - x) / (2 * r), v * (1 - x) / r];
  return [v * (x - r / 2), v];
}
const sm01 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// Allège la géométrie (logiciel sans GPU : le coût suit le nombre de triangles). k = 1 : intacte ; 0,5 : moitié des segments.
const GEO_CACHE = new Map();
function lighter(g, k) {
  const P = g.parameters, T = g.type; if (!P || g.userData.garder) return g;  // garder : UV ou attributs modifiés après construction
  const r = (n, m) => Math.max(m, Math.round(n * k));
  const key = T + JSON.stringify(P, (kk, v) => (v && v.isVector2 ? [v.x, v.y] : v)) + k;
  if (GEO_CACHE.has(key)) return GEO_CACHE.get(key);
  let n = null;
  if (T === 'SphereGeometry' && P.widthSegments > 12) n = new THREE.SphereGeometry(P.radius, r(P.widthSegments, 12), r(P.heightSegments, 8), P.phiStart, P.phiLength, P.thetaStart, P.thetaLength);
  else if (T === 'CapsuleGeometry' && (P.capSegments > 4 || P.radialSegments > 10)) n = new THREE.CapsuleGeometry(P.radius, P.height, r(P.capSegments, 3), r(P.radialSegments, 10));
  else if (T === 'TorusGeometry' && P.tubularSegments > 16) n = new THREE.TorusGeometry(P.radius, P.tube, r(P.radialSegments, 6), r(P.tubularSegments, 16), P.arc);
  else if (T === 'LatheGeometry' && P.segments > 16) n = new THREE.LatheGeometry(P.points, r(P.segments, 16), P.phiStart, P.phiLength);
  else if (T === 'CylinderGeometry' && P.radialSegments > 16) n = new THREE.CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, r(P.radialSegments, 12), P.heightSegments, P.openEnded, P.thetaStart, P.thetaLength);
  GEO_CACHE.set(key, n || g);
  return n || g;
}
export function simplify(scene, k) {
  if (k >= 1) return;
  scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) o.geometry = lighter(o.geometry, k); });
}

// Hauteur du premier objet solide sous (x, z) : terrain, plancher, quai (eau, ciel et arbres ignorés).
function solAt(scene) {
  const rc = new THREE.Raycaster(), cibles = []; scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isMesh && !['eau', 'ciel'].includes(o.name) && !o.parent?.name?.startsWith('foret')) cibles.push(o); });
  // 5 sondes sur l'emprise d'un pied (un rayon unique peut tomber entre deux lames de plancher)
  const one = (x, z) => { rc.set(new THREE.Vector3(x, 800, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(cibles, false)[0]; return h ? h.point.y : -Infinity; };
  return (x, z) => { const y = Math.max(...[[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].map(([a, b]) => one(x + a, z + b))); return Number.isFinite(y) ? y : 0; };
}
// Caméra décrite par rapport à un acteur, en vocabulaire de tournage (aucune coordonnée à calculer) :
// { vise: indice d'acteur | [x, y, z], plan: 'tres_gros' | 'gros' | 'rapproche' | 'americain' | 'pied' | 'large', dist (m, remplace plan),
//   az: azimut en degrés autour de l'acteur (0 = face à lui, 90 = sa gauche, 180 = dans son dos), el: élévation en degrés (négatif = contre-plongée),
//   fov, decal: [x, y] décalage du sujet dans l'image (fractions de la demi-largeur / demi-hauteur, + = droite / haut) }
// Le point visé et la distance viennent du squelette (tête, buste, hanches) et de la taille réelle de la tête : valables pour un enfant comme pour un géant.
const PLANS = { tres_gros: ['tete', 0.55], gros: ['tete', 0.34], rapproche: ['cou', 0.2], americain: ['hanches', 0.11], pied: ['hanches', 0.075], large: ['hanches', 0.035] };
function autoCam(c, actors, scene) {
  const fov = c.fov ?? 40, tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  let T, ry = 0, d = c.dist ?? 4;
  if (typeof c.vise === 'number') {
    const A = actors[c.vise], rig = A.rig; rig.root.updateMatrixWorld(true); ry = rig.root.rotation.y;
    const [ou, frac] = PLANS[c.plan || 'rapproche'] || PLANS.rapproche, w = (o) => o.getWorldPosition(new THREE.Vector3());
    const tete = w(rig.head), hb = new THREE.Box3().setFromObject(rig.head), hh = hb.max.y - hb.min.y;
    T = ou === 'tete' ? tete : ou === 'cou' ? w(rig.J.neck || rig.head).lerp(tete, 0.3) : w(rig.J.hips).lerp(tete, ou === 'hanches' && c.plan === 'americain' ? 0.35 : 0.1);
    if (c.dist === undefined) d = hh / (frac * 2 * tan);
    if (c.haut !== undefined) { const b = new THREE.Box3().setFromObject(rig.root); T.y = b.min.y + (b.max.y - b.min.y) * c.haut; }
  } else T = V(c.vise);
  const az = THREE.MathUtils.degToRad(c.az ?? 0) + ry, el = THREE.MathUtils.degToRad(c.el ?? 0);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), P = T.clone().addScaledVector(dir, d);
  if (c.decal) { const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3(0, 1, 0);
    T.addScaledVector(right, c.decal[0] * d * tan * 9 / 16).addScaledVector(up, -(c.decal[1] || 0) * d * tan); }
  // collision : un obstacle (plancher, mur, terrain) entre le sujet et la caméra la ramène devant lui (sauf collision: false)
  if (c.collision !== false && scene) {
    const cibles = []; scene.traverse((o) => { if (o.isMesh && !['eau', 'ciel'].includes(o.name) && !o.parent?.name?.startsWith('foret') && !isActor(o)) cibles.push(o); });
    const D = P.clone().sub(T), L = D.length(); D.normalize();
    // plusieurs rayons autour de l'axe : un rayon seul passe entre deux lames de plancher ou deux barreaux
    let hmin = Infinity; const side = new THREE.Vector3().crossVectors(D, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, D);
    for (const [a, b] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const o = T.clone().addScaledVector(side, a).addScaledVector(up, b), h = new THREE.Raycaster(o, D, 0.3, L).intersectObjects(cibles, false)[0];
      if (h) hmin = Math.min(hmin, h.distance); }
    if (hmin < Infinity) P.copy(T).addScaledVector(D, Math.max(0.5, hmin - 0.35));
  }
  return [P.toArray(), T.toArray(), fov];
}
const isActor = (o) => { for (let p = o; p; p = p.parent) if (p.userData?.actor) return true; return false; };

export function buildShot(shot, { detail = 1, H = 1920 } = {}) {
  // décor : fonction de sets.js, ou fiche de données (library/decors/<nom>.json) construite par le moteur de paysage
  let set;
  if (SETS[shot.set]) set = SETS[shot.set](shot.opts || {});
  else if (LIB.decors[shot.set]) { const F = deep(LIB.decors[shot.set], shot.opts || {}), w = paysage(F);
    set = { scene: w.scene, world: w, cams: F.cams || {}, post: { ao: 0, bloom: 0.35, grain: 0.03, ...(F.post || {}) }, mood: F.ambiance || 'jour', near: 0.3, far: 4000 }; }
  else throw new Error(`décor inconnu « ${shot.set} » (sets.js ou library/decors/${shot.set}.json)`);
  const { scene } = set;
  // sol : dans un décor extérieur, un acteur placé en [x, z] se pose sur ce qui est sous lui (terrain, ponton, quai), pas à y = 0
  if (set.world) { const sol = solAt(scene); const up = (p) => (p && p.length === 2 ? [p[0], sol(p[0], p[1]), p[1]] : p);
    for (const a of shot.actors || []) { a.p = up(a.p || [0, 0]); a.to = up(a.to); } }
  const actors = (shot.actors || []).map((a, i) => makeActor(scene, a, i));
  for (const c of shot.crowds || []) {
    const pts = scatter(c.seed || 1, c.n, { x: c.x, z: c.z, minD: c.minD || 0.9, avoid: c.avoid || [] });
    const R = rng((c.seed || 1) * 7);
    pts.forEach(([x, z], k) => actors.push(makeActor(scene, { who: c.who || 'zombie', p: [x, z], face: c.face, ry: c.face ? undefined : (c.ry || 0) + (R() - 0.5) * (c.jitter ?? 0.5),
      seed: (c.seed || 1) * 100 + k, eyes: c.eyes ?? 1.6, fiche: c.fiches ? c.fiches[k % c.fiches.length] : c.fiche, pose: c.pose, walk: c.walk && { ...c.walk, cadence: c.walk.cadence * (0.85 + R() * 0.3) }, to: c.move && [x + c.move[0], z + c.move[1]],
      keys: c.keys, headTurn: c.headTurn, go: c.go && [c.go[0] + (R() - 0.5) * (c.goJitter ?? 0.1), c.go[1]], gaze: c.gaze, mood: c.mood, still: c.still,
      scale: 0.94 + R() * 0.12 }, k)));
  }
  // caméra
  let cs = typeof shot.cam === 'string' ? set.cams[shot.cam] : shot.cam;
  if (cs && !Array.isArray(cs)) { scene.updateMatrixWorld(true); cs = autoCam(cs, actors, scene); }
  if (!cs) throw new Error(`plan ${shot.id} : caméra inconnue « ${shot.cam} » (décor ${shot.set} : ${Object.keys(set.cams).join(', ')})`);
  const camera = new THREE.PerspectiveCamera(cs[2] || 50, 1080 / 1920, set.near ?? 0.05, set.far ?? 400);
  let P0, T0;
  if (cs[4]) { P0 = cs[4].position.clone(); T0 = P0.clone().add(new THREE.Vector3(0, 0, -6).applyQuaternion(cs[4].quaternion)); if (cs[4].up) camera.up.copy(cs[4].up); }
  else { P0 = V(cs[0]); T0 = V(cs[1]); if (cs[3]) camera.up.set(...cs[3]); }
  const mv = shot.move || { type: 'push', k: 0.08 };
  const dur = shot.dur;

  // Position d'un acteur à u (pure) : trajet to (avec rampes), ou accroché à un autre acteur (follow : saisie, traîné).
  const L = (a, b, w) => a.map((v, i) => v + (b[i] - v) * w);
  for (const A of actors) if (A.spec.to) { A.to = XZ(A.spec.to); A.win = A.spec.go || [0, 1]; A.stride = 1.74 * A.rig.body?.legLen * (A.spec.walk?.amp ?? 1) * (A.spec.scale || 1) || 0.6; }
  function posAt(A, u) {
    u = Math.min(1, Math.max(0, u));
    let p = A.p0;
    if (A.to) { const [w0, w1] = A.win, [d] = travel((u - w0) / (w1 - w0), A.spec.ramp ?? 0.18); p = L(A.p0, A.to, d); }
    const f = A.spec.follow;
    if (f && u >= f.at - 0.0001) {
      const lead = posAt(actors[f.actor], u), off = XZ(f.off || [0, 0]), tgt = [lead[0] + off[0], lead[1] + off[1], lead[2] + off[2]];
      const pAt = A.to ? L(A.p0, A.to, travel((f.at - A.win[0]) / (A.win[1] - A.win[0]), A.spec.ramp ?? 0.18)[0]) : A.p0;
      p = L(pAt, tgt, sm01((u - f.at) * dur / (f.blend || 0.25)));
    }
    return p;
  }
  function distAt(A, u) {
    const [w0, w1] = A.win, [d] = travel((u - w0) / (w1 - w0), A.spec.ramp ?? 0.18);
    return d * Math.hypot(A.to[0] - A.p0[0], A.to[2] - A.p0[2]);
  }
  // Cible du regard : 'cam' (la caméra), un indice d'acteur (sa tête), ou un point [x, z] / [x, y, z].
  function gazePoint(g, tt) {
    if (g === 'cam') return camera.position.clone();
    if (typeof g === 'number') { const B = actors[g], p = posAt(B, tt / dur); return new THREE.Vector3(p[0], p[1] + 1.5 * (B.spec.scale || 1), p[2]); }
    const q = g.length === 2 ? [g[0], 1.5, g[1]] : g; return new THREE.Vector3(...q);
  }

  function update(t) {
    const u = Math.min(1, Math.max(0, t / dur)), e = ease(u);
    const P = P0.clone(), T = T0.clone(), d = T0.clone().sub(P0), right = d.clone().cross(camera.up).normalize();
    const k = mv.k ?? 0.1;
    switch (mv.type) {
      case 'push': P.addScaledVector(d, k * e); break;
      case 'pull': P.addScaledVector(d, k * (1 - e)); break;
      case 'rise': P.y += k * e; T.y += k * e * 0.5; break;
      case 'fall': P.y += k * (1 - e); T.y += k * (1 - e) * 0.5; break;
      case 'descend': P.y -= k * e; T.y -= k * e; break;
      case 'truck': P.addScaledVector(right, k * (e - 0.5)); T.addScaledVector(right, k * (e - 0.5)); break;
      case 'orbit': { const a = k * (e - 0.5), o = P.clone().sub(T); o.applyAxisAngle(camera.up, a); P.copy(T).add(o); break; }
      case 'tilt': T.y += k * (e - 0.5) * d.length(); break;
      case 'roll': break;
      case 'follow': { const A = actors[mv.actor ?? 0], a = posAt(A, 0), b = posAt(A, Math.max(0, u - (mv.lag ?? 0.03))), w = mv.k ?? 1;
        const dlt = new THREE.Vector3(b[0] - a[0], (b[1] - a[1]) * 0.3, b[2] - a[2]).multiplyScalar(w); P.add(dlt); T.add(dlt);
        if (mv.push) P.addScaledVector(d, mv.push * e); break; }
      default: break;
    }
    if (shot.shake) { const a = shot.shake; P.x += a * Math.sin(t * 13.1) * 0.6; P.y += a * Math.sin(t * 17.3 + 1); T.x += a * Math.sin(t * 11.7 + 2) * 0.5; }
    camera.position.copy(P); camera.lookAt(T);
    if (mv.type === 'roll') camera.rotateZ(k * (e - 0.5));
    if (shot.fov) camera.fov = shot.fov; camera.updateProjectionMatrix(); regleTrait(camera, H);
    for (const A of actors) {
      const st = stateAt(A.spec, u, dur);
      const p = posAt(A, u), pp = posAt(A, Math.max(0, u - 0.02)), pn = posAt(A, Math.min(1, u + 0.02));
      A.rig.root.position.set(...p);
      const vx = pn[0] - pp[0], vz = pn[2] - pp[2], vel = Math.hypot(vx, vz) / (0.04 * dur);
      if (A.spec.to || A.spec.follow) {  // marche : vitesse et phase tirées du déplacement réel (les pieds ne glissent plus)
        const vmax = A.vmax || (A.vmax = Math.max(...Array.from({ length: 21 }, (_, i) => { const a = posAt(A, i / 20 - 0.01), b = posAt(A, i / 20 + 0.01); return Math.hypot(b[0] - a[0], b[2] - a[2]) / (0.02 * dur); })) || 1);
        st.speedK = vel / vmax;
        if (st.walk && A.spec.to) st.walkPhase = distAt(A, u) / (A.stride || 1) + (A.spec.seed || 0) * 0.37;
      }
      if (st.turnTo) { const target = st.turnTo, cur = [p[0], p[2]]; const goal = faceTo(cur, target);
        const kk = Math.min(1, Math.max(0, (u - (st.turnAt ?? 0)) / 0.25)); A.rig.root.rotation.y = A.ry0 + angDiff(A.ry0, goal) * kk * kk * (3 - 2 * kk); }
      else if (st.ry !== undefined && !A.spec.to) A.rig.root.rotation.y = st.ry;
      else if (A.spec.to && A.spec.faceMove !== false) {  // le corps s'oriente dans le sens de la marche, en tournant (pas de pivot instantané)
        const dir = Math.atan2(A.to[0] - A.p0[0], A.to[2] - A.p0[2]);
        A.rig.root.rotation.y = A.ry0 + angDiff(A.ry0, dir) * sm01((u - A.win[0]) * dur / 0.45 + 0.15);
      }
      if (st.gaze !== undefined && st.gaze !== null) st.gazeAt = (dt) => gazePoint(st.gaze, t + dt);
      if (st.gazePrev !== undefined && st.gazePrev !== null) st.gazePrevAt = (dt) => gazePoint(st.gazePrev, t + dt);
      A.rig.update(t, st);
    }
    set.update && set.update(t, u, shot);
  }
  simplify(scene, detail);
  update(0);
  // ambiance par décor : cible d'exposition (nuit : sujets lisibles, fond sombre) et liseré de contre-jour
  const mood = shot.mood || set.mood || MOOD[shot.set] || 'int';
  const post = { key: { nuit: 0.2, int: 0.4, jour: 0.45 }[mood], rim: { nuit: 0.28, int: 0.12, jour: 0.08 }[mood], ...set.post, ...(shot.post || {}) };
  applyRim(actors.map((A) => A.rig.root), post);
  return { scene, camera, post, update };
}

// Post-traitement de la charte (repris d'index.html) : AO, bloom, étalonnage, grain, vignette ; « souvenir » = sépia doux.
// Liseré de contre-jour (rim) sur les personnages : détache les silhouettes du fond, surtout la nuit.
// Bande nette (style toon) sur les bords tournés à l'opposé de la caméra ; matériaux clonés pour ne pas toucher le décor.
const RIM = { rimC: { value: new THREE.Color(0xbfd8ff) }, rimK: { value: 0 } };
const RIM_CACHE = new Map();
function rimMat(m) {
  if (!(m.isMeshToonMaterial || m.isMeshStandardMaterial)) return m;
  if (RIM_CACHE.has(m)) return RIM_CACHE.get(m);
  const c = m.clone();
  c.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, RIM);
    sh.fragmentShader = 'uniform vec3 rimC; uniform float rimK;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      'float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);\n outgoingLight += rimC * rimK * smoothstep(0.66, 0.8, fr) * (0.35 + 0.65 * diffuseColor.rgb);\n#include <opaque_fragment>');
  };
  c.customProgramCacheKey = () => 'rim';
  RIM_CACHE.set(m, c); return c;
}
export function applyRim(roots, post) {
  RIM.rimK.value = post.rim ?? 0.12; if (post.rimColor) RIM.rimC.value.set(post.rimColor);
  if (!RIM.rimK.value) return;
  for (const r of roots) r.traverse((o) => { if (o.isMesh && o.material && !o.userData.noRim && o.material.side !== THREE.BackSide) o.material = rimMat(o.material); });
}

// Exposition mesurée, fixée une fois par plan (pas de pompage). On rend une image test et on lit l'histogramme :
// - jour / intérieur (post.key ≥ 0,3) : la médiane vise post.key ;
// - nuit (post.key < 0,3) : on règle sur les sujets (90e centile ≈ 0,62), le fond reste sombre ;
// - partout : moins de 1,5 % de pixels brûlés. Bornée à [0,6 ; 1,45] × l'exposition du décor : la mesure corrige, elle ne réinvente pas l'ambiance.
export function meterExposure(renderer, comp, gl, post, render) {
  if (post.meter === false) return { exposure: renderer.toneMappingExposure };
  const key = post.key ?? 0.4, night = key < 0.3, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
  const measure = () => {
    render(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const h = new Uint32Array(256); let n = 0;
    for (let i = 0; i < px.length; i += 4 * 7) { h[Math.round(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2])]++; n++; }
    const pc = (q) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += h[v]; if (acc >= q * n) return v / 255; } return 1; };
    let clip = 0; for (let v = 247; v < 256; v++) clip += h[v];
    return { med: pc(0.5), p90: pc(0.9), clip: clip / n };
  };
  const base = renderer.toneMappingExposure, lo = base * (post.meterMin ?? 0.6), hi = base * (post.meterMax ?? 1.45);
  let e = base, M; const log = [];
  for (let it = 0; it < 5; it++) {
    M = measure(); log.push([+e.toFixed(3), +M.med.toFixed(3), +M.p90.toFixed(3), +M.clip.toFixed(4)]);
    const [cur, tgt] = night ? [M.p90, 0.62] : [M.med, key];
    let f = Math.abs(Math.log(cur / tgt)) > 0.1 ? Math.pow(tgt / Math.max(cur, 0.01), 0.85) : 1;
    if (M.clip > 0.015) f = Math.min(f, 0.88);
    const e2 = Math.min(hi, Math.max(lo, e * Math.min(1.8, Math.max(0.55, f))));
    if (Math.abs(e2 - e) < 0.01) break;
    e = e2; renderer.toneMappingExposure = e;
  }
  return { exposure: e, ...M, log };
}

export async function makePost(renderer, scene, camera, post, W, H) {
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
  const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
  const { ShaderPass } = await import('three/addons/postprocessing/ShaderPass.js');
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: post.msaa ?? 4 });
  const c = new EffectComposer(renderer, rt);
  c.addPass(new RenderPass(scene, camera));
  if (post.ao) { const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1, samples: 12 }); ao.blendIntensity = post.ao; c.addPass(ao); }
  // seuil haut : seules les vraies sources (yeux, lampes, écrans) diffusent ; les murs très éclairés ne « bavent » plus
  if (post.bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), post.bloom * 0.8, 0.35, post.bloomT ?? 1.6));
  c.addPass(new OutputPass());
  c.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, grain: { value: post.grain || 0 }, sepia: { value: post.grade === 'souvenir' ? 1 : 0 }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float grain; uniform float sepia; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 0.86);
        c *= vec3(1.02, 1.0, 0.96);
        c = mix(c, vec3(l) * vec3(1.18, 1.0, 0.78) + 0.04, sepia * 0.8);
        c += (h(floor(vUv * res)) - 0.5) * grain;
        vec2 d = vUv - 0.5; c *= 1.0 - (0.35 + 0.25 * sepia) * smoothstep(0.35, 0.85, length(d * vec2(1.0, 0.8)));
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  return c;
}
