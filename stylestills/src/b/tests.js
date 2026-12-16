// CATALOGUE DES TESTS D'IMAGES FIXES (phases 1 à 5). Chaque test est une donnée : décor, ambiance, personnages (fiches),
// poses, cadrage. tests[id].build(renderer) → { scene, camera, persos, post, blur, attendu, params } ; rendu par b.html.
import * as THREE from 'three';
import { personnage, asseoir, atteindre, visageVersCamera, reperes, regleTrait, objetEnMain, PLANCHE_EXPR, COIFFURES } from './perso.js';
import { DECORS, AMBIANCES, environnement, teinteLocale, ECHELLE } from './decors.js';

// ---------- Distribution de test (aucun personnage de la référence : silhouettes, couleurs et coiffures propres) ----------
export const FICHES = {
  lea: { nom: 'Léa', morpho: 'enfant', peau: 0xf3dcc8, coiffure: 'queue', cheveux: 0xc4552a, cheveux2: 0x2f6fd6, haut: { type: 'salopette', couleur: 0xf2ece0, couleur2: 0x4f6fa0 }, bas: 0x4f6fa0, chaussures: 0xb8392b, taches: true },
  hugo: { nom: 'Hugo', morpho: 'mince', peau: 0xd9a77e, coiffure: 'raie', cheveux: 0x2a1e18, haut: { type: 'costume', couleur: 0x5a6878, cravate: 0x8e2a2a }, bas: 0x4a5664, chaussures: 0x2a2320 },
  bernard: { nom: 'Bernard', morpho: 'corpulent', peau: 0xe9c9a6, coiffure: 'boucles', cheveux: 0x6a4a32, haut: { type: 'pull', couleur: 0x8e3b3b, couleur2: 0xe6dcc6, rayures: true }, bas: 0x4a4038, chaussures: 0x3a2a22, moustache: true },
  odette: { nom: 'Odette', morpho: 'age', peau: 0xf1dfcf, coiffure: 'chignon', cheveux: 0xb9b6b0, cheveux2: 0x8a4fc2, haut: { type: 'manteau', couleur: 0x7a4f7a, boutons: '#e6dcc6' }, bas: 0x4a4038, chaussures: 0x3a2a22, lunettes: true, echarpe: { couleur: 0xd9b84a }, objet: { main: 'R', type: 'canne' } },
  gaspard: { nom: 'Gaspard', morpho: 'colosse', peau: 0xb07a52, coiffure: 'bonnet', cheveux: 0x1b1714, cheveux2: 0xc0473a, haut: { type: 'gilet', couleur: 0xe07a2e, couleur2: 0xd9dde0 }, bas: 0x2e3a4f, chaussures: 0x3a2a22, manches: 0x3d4a5c },
  malo: { nom: 'Malo', morpho: 'adulte', peau: 0xe9c9a6, coiffure: 'piques', cheveux: 0x241a14, haut: { type: 'manteau', couleur: 0x5d7a5a, boutons: '#2b2420' }, bas: 0x2e2a2a, chaussures: 0x3a2a22, echarpe: { couleur: 0xc9a24f } },
  ines: { nom: 'Inès', morpho: 'adulte', peau: 0xb07a52, coiffure: 'longs', cheveux: 0x1b1714, haut: { type: 'robe', couleur: 0x2a8a80, couleur2: 0x1f6a62 }, collants: 0x2a2a35, chaussures: 0x2a2320 },
  // personnage supplémentaire (mesure du coût d'ajout) : adolescente, morphologie dérivée de « mince » par ajustement
  yasmine: { nom: 'Yasmine', morpho: 'mince', ajuste: { R: 0.27, jambe: 2.15, tronc: 2.2, taille: 0.5, poitrine: 0.52, epaule: 0.52 }, peau: 0x8a5a3c, coiffure: 'boucles', cheveux: 0x2a1e18,
    haut: { type: 'pull', couleur: 0xe0b54a, couleur2: 0x2f6fd6, rayures: true }, bas: 0x3a4a6a, chaussures: 0xe9e4d6, taches: false },
};
export const MORPHOS = ['lea', 'hugo', 'bernard', 'odette', 'gaspard'];
const VUES = { face: 0, trois_quarts: -Math.PI / 4, profil: -Math.PI / 2, dos: Math.PI };
const NOMS_VUES = { face: 'Face', trois_quarts: 'Trois-quarts', profil: 'Profil', dos: 'Dos' };

// ---------- Post-traitement de la direction B (repris de l'étude DA) ----------
const POST = {
  jour: { tone: THREE.NeutralToneMapping, exposure: 1.0, ao: 1, bloom: 0, overlay: true, sat: 0.92, warm: 1.0, grain: 0.02, vig: 0.22 },
  interieur: { tone: THREE.NeutralToneMapping, exposure: 1.0, ao: 1, bloom: 0, overlay: true, sat: 0.92, warm: 1.02, grain: 0.02, vig: 0.28 },
  soir: { tone: THREE.NeutralToneMapping, exposure: 1.05, ao: 1, bloom: 0.25, bloomT: 1.2, overlay: true, sat: 0.92, warm: 1.03, grain: 0.02, vig: 0.3 },
  nuit: { tone: THREE.NeutralToneMapping, exposure: 1.15, ao: 0.8, bloom: 0.35, bloomT: 1.1, overlay: true, sat: 0.95, warm: 0.98, grain: 0.02, vig: 0.32 },
};

// ---------- Cadrage automatique (caméra frontale à hauteur du sujet, horizon droit, comme la référence) ----------
// type : TGP très gros plan (yeux-bouche), GP gros plan (tête), PR plan rapproché (poitrine), PM plan moyen (mi-cuisse),
//        PL plan en pied, PE plan d'ensemble. azimut : rotation de la caméra autour du sujet (0 = de face).
export const PLANS = { TGP: 'Très gros plan', GP: 'Gros plan', PR: 'Plan rapproché', PM: 'Plan moyen', PL: 'Plan en pied', PE: "Plan d'ensemble" };
export function cadrer(cam, reps, type, { W = 1080, H = 1920, azimut = 0, ry = 0, decal = [0, 0], fov } = {}) {
  const L = Array.isArray(reps) ? reps : [reps], A = W / H;
  const box = new THREE.Box3(); L.forEach((r) => box.union(r.boite));
  const c = box.getCenter(new THREE.Vector3()), r0 = L[0], R = r0.R, top = box.max.y, bot = box.min.y, h = top - bot;
  const tete = L.reduce((a, r) => a.add(r.tete), new THREE.Vector3()).multiplyScalar(1 / L.length);
  let f = fov, Hf, cy, cx = c.x, cz = c.z;
  const largeur = box.max.x - box.min.x;
  if (type === 'TGP') { f = f || 24; Hf = (2 * R / 1.35) / A; cy = tete.y - 0.06 * R; cx = tete.x; cz = tete.z; }
  else if (type === 'GP') { f = f || 28; Hf = (2 * R / 0.8) / A; cy = tete.y - (0.5 - 0.4) * Hf; cx = tete.x; cz = tete.z; }
  else if (type === 'PR') { f = f || 32; const yb = tete.y - 2.7 * R; Hf = Math.max((top - yb) / 0.94, (largeur * 1.15) / A); cy = yb + Hf / 2; }
  else if (type === 'PM') { const yb = L[0].hanches.y - 0.55 * (L[0].hanches.y - bot); f = f || 36; Hf = Math.max((top - yb) / 0.88, (largeur * 1.2) / A); cy = yb + Hf * 0.47; }
  else if (type === 'PL') { f = f || 38; Hf = Math.max(h / 0.6, (largeur * 1.25) / A); cy = bot + Hf * 0.36; }
  else { f = f || 42; Hf = Math.max(h / 0.3, (largeur * 1.6) / A); cy = bot + Hf * 0.3; }
  const D = Hf / (2 * Math.tan(THREE.MathUtils.degToRad(f / 2))), a = ry + azimut;
  cam.fov = f; cam.aspect = A; cam.position.set(cx + Math.sin(a) * D + decal[0], cy + decal[1], cz + Math.cos(a) * D); cam.lookAt(cx + decal[0], cy + decal[1], cz);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam;
}

// Cadrage d'un groupe sous un angle donné : la caméra vise le groupe (élévation, azimut) et recule jusqu'à ce que toutes
// les boîtes des personnages tiennent dans le cadre avec une marge (haut : place pour les têtes ; bas : marge de légende 9:16 réglable).
export function cadrerGroupe(cam, reps, { W = 1080, H = 1920, fov = 40, elev = 10, azimut = 0, marge = 0.06, bas = 0.06, haut = 0.08, vise = 0.5, plafond = Infinity } = {}) {
  const box = new THREE.Box3(); reps.forEach((r) => box.union(r.boite));
  const c = box.getCenter(new THREE.Vector3()); c.y = box.min.y + (box.max.y - box.min.y) * vise;
  const e = THREE.MathUtils.degToRad(elev), dir = new THREE.Vector3(Math.sin(azimut) * Math.cos(e), Math.sin(e), Math.cos(azimut) * Math.cos(e));
  cam.fov = fov; cam.aspect = W / H; cam.updateProjectionMatrix();
  const pts = []; reps.forEach((r) => { const b = r.boite; for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); });
  const tient = (d) => { cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld();
    return pts.every((p) => { const q = p.clone().project(cam); return q.z < 1 && Math.abs(q.x) <= 1 - 2 * marge && q.y <= 1 - 2 * haut && q.y >= -1 + 2 * bas; }); };
  let lo = 0.5, hi = 60; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (tient(m)) hi = m; else lo = m; }
  tient(hi);
  if (cam.position.y > plafond - 0.2 && elev > 0) return cadrerGroupe(cam, reps, { W, H, fov, elev: elev - 2, azimut, marge, bas, haut, vise, plafond }); // ne pas sortir au-dessus du plafond
  return cam;
}

// ---------- Construction commune ----------
function monde(nomDecor, opts, renderer) {
  const scene = new THREE.Scene(), D = DECORS[nomDecor](scene, opts || {});
  environnement(scene, renderer, AMBIANCES[D.ambiance].env); scene.updateMatrixWorld(true);
  return { scene, D };
}
function acteur(scene, D, fiche, extra = {}) {
  const base = AMBIANCES[D.ambiance].teinte, p = extra.p || [0, 0, 0];
  const pos = new THREE.Vector3(p[0], (D.sol || 0) + 1.2, p[2]);
  const teinte = D.ambiance === 'nuit' || D.ambiance === 'soir' ? teinteLocale(scene, pos, base) : base;
  const spec = { ...FICHES[fiche], ...extra, teinte, p: [p[0], (D.sol || 0) + (p[1] || 0), p[2]] };
  return personnage(scene, spec);
}
const fiches = (persos) => persos.map((p) => { const { teinte, ...s } = p.spec; return { ...s, teinte: '#' + new THREE.Color(teinte).getHexString() }; });
// triche : chaque visage glisse vers la caméra d'une fraction de l'angle (0 = collé à la tête) ; testée en phase 1, appliquée ailleurs.
export const TRICHE = 0.35;
function fin({ scene, D, camera, persos, blur = false, attendu = {}, titre, extra = {}, W, H, triche = TRICHE }) {
  regleTrait(camera, H); if (triche) persos.forEach((p) => visageVersCamera(p, camera, triche));
  return { scene, camera, persos, roots: persos.map((p) => p.root), post: POST[D.ambiance], blur, attendu: { sol: D.sol || 0, ...attendu }, W, H,
    params: { titre, ambiance: D.ambiance, triche_visage: triche, camera: { position: camera.position.toArray().map((v) => +v.toFixed(3)), fov: camera.fov }, personnages: fiches(persos), ...extra } };
}
const cam = (W, H) => new THREE.PerspectiveCamera(35, W / H, 0.05, 300);
// mains posées sur une table devant soi
function mainsSurTable(p, yTable) {
  p.root.updateMatrixWorld(true);
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const v = new THREE.Vector3(s * 0.17, 0, 0.3).applyQuaternion(p.root.quaternion).add(p.root.position); v.y = yTable + p.M.main * p.R * 0.9;
    atteindre(p, k, v.toArray(), [s * 0.8, -0.5, -0.5]);
  }
}
function mainsSurGenoux(p) {
  p.root.updateMatrixWorld(true);
  for (const [k, s] of [['L', -1], ['R', 1]]) { const kn = p.J['kn' + k].getWorldPosition(new THREE.Vector3()); const hp = p.J['hip' + k].getWorldPosition(new THREE.Vector3());
    const v = kn.clone().lerp(hp, 0.35); v.y += p.M.jambeR * p.R + p.M.main * p.R * 0.8; v.add(new THREE.Vector3(s * 0.03, 0, 0)); atteindre(p, k, v.toArray(), [s * 0.8, -0.4, -0.4]); }
}

export const TESTS = {};
const T = (id, phase, W, H, titre, build) => { TESTS[id] = { id, phase, W, H, titre, build: (r) => build(r, W, H) }; };

// ======================= PHASE 1 : personnages sous 4 angles, coiffures, vêtements =======================
for (const f of [...MORPHOS, 'yasmine']) for (const [v, ry] of Object.entries(VUES)) T(`p1_${f}_${v}`, 1, 810, 1080, `${FICHES[f].nom} · ${NOMS_VUES[v]}`, (r, W, H) => {
  const { scene, D } = monde('studio', {}, r), p = acteur(scene, D, f, { ry, expr: 'neutre' }), c = cam(W, H);
  cadrer(c, reperes(p), 'PL', { W, H, fov: 22 }); c.position.y = reperes(p).tete.y * 0.62; c.lookAt(0, c.position.y, 0); // même cadrage pour les 4 vues
  const rp = reperes(p), Hf = (rp.sommet + 0.12) / 0.97; c.position.set(0, Hf / 2 - 0.02, Hf / (2 * Math.tan(THREE.MathUtils.degToRad(11)))); c.lookAt(0, Hf / 2 - 0.02, 0); c.updateMatrixWorld();
  return fin({ scene, D, camera: c, persos: [p], attendu: { pieds: true, dos: v !== 'face' && v !== 'trois_quarts' }, titre: `${FICHES[f].nom} (${p.M.nom}) · ${NOMS_VUES[v]}`, extra: { vue: v, hauteur_m: +rp.sommet.toFixed(2), tetes: +(rp.sommet / (2 * rp.R)).toFixed(2) }, W, H });
});
const COIF_TEINTES = { boucles: 0x1b1714, piques: 0x5a3a24, chignon: 0x8a5a3a, chauve: 0x9a9a9a, carre: 0xc4552a, longs: 0x2a1e18, queue: 0xe0b54a, bonnet: 0x3a2a22, raie: 0x6a4a32 };
for (const c0 of COIFFURES) for (const v of ['face', 'trois_quarts', 'profil', 'dos']) T(`p1_coif_${c0}_${v}`, 1, 720, 900, `${c0} · ${NOMS_VUES[v]}`, (r, W, H) => {
  const { scene, D } = monde('studio', {}, r);
  const p = personnage(scene, { nom: c0, morpho: 'adulte', peau: 0xe9c9a6, coiffure: c0, cheveux: COIF_TEINTES[c0], cheveux2: 0xc0473a, haut: { type: 'pull', couleur: 0x8f8a80 }, bas: 0x3a3a40, ry: VUES[v], teinte: 0xffffff });
  const c = cam(W, H), rp = reperes(p), Hf = 3.1 * rp.R, D2 = Hf / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
  c.fov = 24; c.position.set(0, rp.tete.y + 0.1 * rp.R, D2); c.lookAt(0, rp.tete.y + 0.1 * rp.R, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return fin({ scene, D, camera: c, persos: [p], attendu: { dos: true, gros: true }, titre: `Coiffure « ${c0} » · ${NOMS_VUES[v]}`, extra: { coiffure: c0, vue: v }, W, H });
});
const VETEMENTS = { manteau: { couleur: 0x7a4f7a, boutons: '#e6dcc6' }, pull: { couleur: 0x8e3b3b, couleur2: 0xe6dcc6, rayures: true }, robe: { couleur: 0x2a8a80, couleur2: 0x1f6a62, pois: true },
  gilet: { couleur: 0xe07a2e, couleur2: 0xd9dde0, manches: 0x3d4a5c }, costume: { couleur: 0x5a6878 }, salopette: { couleur: 0xf2ece0, couleur2: 0x4f6fa0 } };
for (const [vt, h] of Object.entries(VETEMENTS)) for (const v of ['face', 'trois_quarts', 'dos']) T(`p1_vet_${vt}_${v}`, 1, 720, 1080, `${vt} · ${NOMS_VUES[v]}`, (r, W, H) => {
  const { scene, D } = monde('studio', {}, r);
  const p = personnage(scene, { nom: vt, morpho: 'adulte', peau: 0xd9a77e, coiffure: 'raie', cheveux: 0x2a1e18, haut: { type: vt, ...h }, bas: 0x3a3a40, collants: 0x2a2a35, ry: VUES[v], teinte: 0xffffff });
  const c = cam(W, H), rp = reperes(p), Hf = (rp.sommet + 0.1) / 0.96; c.fov = 22; c.position.set(0, Hf / 2 - 0.02, Hf / (2 * Math.tan(THREE.MathUtils.degToRad(11)))); c.lookAt(0, Hf / 2 - 0.02, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return fin({ scene, D, camera: c, persos: [p], attendu: { pieds: true, dos: true }, titre: `Vêtement « ${vt} » · ${NOMS_VUES[v]}`, extra: { vetement: vt, vue: v }, W, H });
});
// Profils : visage strictement collé à la tête vs « triche » (le visage glisse de 35 % vers la caméra)
for (const [k, tr] of [['sans', 0], ['triche', 0.35]]) for (const v of ['trois_quarts', 'profil']) T(`p1_profil_${k}_${v}`, 1, 720, 900, `Visage ${k === 'sans' ? 'fixe' : 'qui suit la caméra'} · ${NOMS_VUES[v]}`, (r, W, H) => {
  const { scene, D } = monde('studio', {}, r), p = acteur(scene, D, 'malo', { ry: VUES[v], expr: 'sourire' }), c = cam(W, H), rp = reperes(p), Hf = 3.1 * rp.R;
  c.fov = 24; const D2 = Hf / (2 * Math.tan(THREE.MathUtils.degToRad(12))); c.position.set(0, rp.tete.y + 0.1 * rp.R, D2); c.lookAt(0, rp.tete.y + 0.1 * rp.R, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  if (tr) visageVersCamera(p, c, tr);
  return fin({ scene, D, camera: c, persos: [p], attendu: { gros: true, dos: true }, titre: `Malo · ${NOMS_VUES[v]} · visage ${tr ? 'qui suit la caméra (35 %)' : 'fixe'}`, extra: { triche: tr, vue: v }, W, H, triche: 0 });
});

// ======================= PHASE 2 : 12 expressions, gros plan et plan moyen ; 3 expressions × 5 morphologies =======================
for (const e of PLANCHE_EXPR) {
  T(`p2_gp_${e}`, 2, 720, 900, `${e} · gros plan`, (r, W, H) => {
    const { scene, D } = monde('studio', { fond: 0xcfc8b8 }, r), p = acteur(scene, D, 'malo', { expr: e }), c = cam(W, H), rp = reperes(p), Hf = 2.9 * rp.R;
    c.fov = 24; const D2 = Hf / (2 * Math.tan(THREE.MathUtils.degToRad(12))); c.position.set(0, rp.tete.y - 0.05 * rp.R, D2); c.lookAt(0, rp.tete.y - 0.05 * rp.R, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    return fin({ scene, D, camera: c, persos: [p], attendu: { gros: true }, titre: `Expression « ${e} » · gros plan`, extra: { expression: e, plan: 'GP' }, W, H });
  });
  T(`p2_pm_${e}`, 2, 1080, 1920, `${e} · plan moyen`, (r, W, H) => {
    const { scene, D } = monde('salon', {}, r), p = acteur(scene, D, 'malo', { expr: e, p: [0.3, 0, 0.6], ry: -0.15 }), c = cam(W, H);
    cadrer(c, reperes(p), 'PM', { W, H, ry: 0 });
    return fin({ scene, D, camera: c, persos: [p], titre: `Expression « ${e} » · plan moyen (salon)`, extra: { expression: e, plan: 'PM' }, W, H });
  });
}
for (const f of [...MORPHOS, 'yasmine']) for (const e of ['joie', 'colere', 'pleurs']) T(`p2_morph_${f}_${e}`, 2, 720, 900, `${FICHES[f].nom} · ${e}`, (r, W, H) => {
  const { scene, D } = monde('studio', { fond: 0xcfc8b8 }, r), p = acteur(scene, D, f, { expr: e }), c = cam(W, H), rp = reperes(p), Hf = 3.0 * rp.R;
  c.fov = 24; const D2 = Hf / (2 * Math.tan(THREE.MathUtils.degToRad(12))); c.position.set(0, rp.tete.y, D2); c.lookAt(0, rp.tete.y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return fin({ scene, D, camera: c, persos: [p], attendu: { gros: true }, titre: `${FICHES[f].nom} · « ${e} »`, extra: { expression: e }, W, H });
});

// ======================= PHASE 3 : scènes à plusieurs =======================
T('p3_discussion', 3, 1080, 1920, 'Deux personnages qui discutent', (r, W, H) => {
  const { scene, D } = monde('salon', {}, r);
  const a = acteur(scene, D, 'malo', { p: [-0.5, 0, 0.5], ry: 0.75, expr: 'parle', regard: [0.7, 0], pose: { shR: [-0.6, 0, 0.35], elR: [-1.3, 0, 0] } });
  const b = acteur(scene, D, 'ines', { p: [0.5, 0, 0.45], ry: -0.75, expr: 'mefiance', pose: { shL: [-0.3, 0, -0.1], elL: [-1.6, 0, 0], shR: [-0.3, 0, 0.1], elR: [-1.6, 0, 0] } });
  const c = cam(W, H); cadrer(c, [reperes(a), reperes(b)], 'PM', { W, H });
  return fin({ scene, D, camera: c, persos: [a, b], titre: 'Deux personnages qui discutent (salon)', W, H });
});
T('p3_table', 3, 1080, 1920, 'Trois personnages autour d’une table', (r, W, H) => {
  const { scene, D } = monde('cuisine', {}, r), [g, m, d] = D.places.table;
  const who = [['odette', g, 'sourire', [0.8, 0]], ['lea', m, 'joie', [0, 0]], ['bernard', d, 'parle', [-0.8, 0]]];
  const persos = who.map(([f, [x, z, ry], e, reg]) => { const sp = { ...FICHES[f], objet: null };
    const p = acteur(scene, D, f, { p: [x + Math.sin(ry) * 0.02, 0, z + Math.cos(ry) * 0.02], ry, expr: e, regard: [reg[0] * 0.7, reg[1]], assis: true, objet: undefined });
    void sp; asseoir(p, ECHELLE.assise + 0.025); mainsSurTable(p, D.places.tableY); return p; });
  const c = cam(W, H); cadrerGroupe(c, persos.map(reperes), { W, H, fov: 40, elev: 14, bas: 0.14, haut: 0.1, plafond: D.plafond });
  return fin({ scene, D, camera: c, persos, titre: 'Trois personnages autour d’une table (cuisine)', W, H });
});
T('p3_cinq', 3, 1080, 1920, 'Cinq personnages dans une pièce', (r, W, H) => {
  const { scene, D } = monde('salon', {}, r);
  const b = acteur(scene, D, 'bernard', { p: [-0.5, 0, -1.6], ry: 0, expr: 'rire', assis: true }); asseoir(b, ECHELLE.canape + 0.02); mainsSurGenoux(b);
  const o = acteur(scene, D, 'odette', { p: [0.5, 0, -1.55], ry: -0.1, expr: 'sourire', assis: true, objet: null }); asseoir(o, ECHELLE.canape + 0.02); mainsSurGenoux(o);
  const g = acteur(scene, D, 'gaspard', { p: [1.05, 0, -0.55], ry: -0.45, expr: 'surprise' });
  const h = acteur(scene, D, 'hugo', { p: [-1.0, 0, -0.35], ry: 0.4, expr: 'mefiance', pose: { shL: [-0.3, 0, -0.1], elL: [-1.7, 0, 0], shR: [-0.3, 0, 0.1], elR: [-1.7, 0, 0] } });
  const l = acteur(scene, D, 'lea', { p: [0.15, 0, 0.75], ry: -0.1, expr: 'joie', pose: { shR: [-0.2, 0, 1.4], elR: [0, 0, 0.6] } });
  const c = cam(W, H); cadrerGroupe(c, [b, o, g, h, l].map(reperes), { W, H, fov: 42, elev: 9, bas: 0.08, plafond: D.plafond });
  return fin({ scene, D, camera: c, persos: [b, o, g, h, l], titre: 'Cinq personnages dans une pièce, étagés en profondeur (salon)', W, H });
});
for (const [k, loin] of [['epaule_loin', true], ['epaule_pres', false]]) T(`p3_${k}`, 3, 1080, 1920, loin ? 'Se tenir par les épaules (main sur l’épaule opposée)' : 'Se tenir par les épaules (main sur l’épaule proche)', (r, W, H) => {
  const { scene, D } = monde('rue', {}, r);
  const a = acteur(scene, D, 'malo', { p: [-0.32, 0, 0.4], ry: 0.12, expr: 'rire' }), b = acteur(scene, D, 'hugo', { p: [0.3, 0, 0.4], ry: -0.12, expr: 'joie' });
  const ra = reperes(a), rb = reperes(b);
  // Malo (bras côté Hugo = R) vers l'épaule de Hugo ; Hugo (bras côté Malo = L) vers l'épaule de Malo
  const tA = (loin ? rb.epaules[1] : rb.epaules[0]).clone().add(new THREE.Vector3(0, 0.05, -0.02)), tB = (loin ? ra.epaules[0] : ra.epaules[1]).clone().add(new THREE.Vector3(0, 0.05, -0.02));
  const okA = atteindre(a, 'R', tA.toArray(), [0.2, 0.3, -1]), okB = atteindre(b, 'L', tB.toArray(), [-0.2, 0.3, -1]);
  const c = cam(W, H); cadrer(c, [reperes(a), reperes(b)], 'PM', { W, H });
  return fin({ scene, D, camera: c, persos: [a, b], titre: `Se tenir par les épaules, main sur l’épaule ${loin ? 'opposée' : 'proche'} (rue)`, extra: { portee: { malo: okA, hugo: okB } }, W, H });
});
T('p3_objet', 3, 1080, 1920, 'Un personnage qui tient un objet', (r, W, H) => {
  const { scene, D } = monde('chambre', {}, r);
  const p = acteur(scene, D, 'lea', { p: [-0.25, 0, 1.0], ry: 0.2, expr: 'surprise', regard: [0, -0.5] });
  const rp = reperes(p), f = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.quaternion), base = rp.tete.clone().add(f.clone().multiplyScalar(0.32)); base.y = rp.hanches.y + 0.28;
  atteindre(p, 'R', base.clone().add(new THREE.Vector3(0.09, 0, 0).applyQuaternion(p.root.quaternion)).toArray(), [0.8, -0.6, -0.3]);
  atteindre(p, 'L', base.clone().add(new THREE.Vector3(-0.09, 0, 0).applyQuaternion(p.root.quaternion)).toArray(), [-0.8, -0.6, -0.3]);
  const livre = objetEnMain(p.ctx, p.J.haR, 'livre', p.R); livre.position.set(-0.08, 0.02, 0.02); livre.rotation.set(-0.5, 0, 0);
  const b = acteur(scene, D, 'malo', { p: [0.75, 0, -0.2], ry: -0.5, expr: 'sourire', objet: { main: 'R', type: 'tasse' }, pose: { shR: [-0.45, 0, 0.15], elR: [-1.4, 0, 0] } });
  const c = cam(W, H); cadrerGroupe(c, [reperes(p), reperes(b)], { W, H, fov: 38, elev: 4, bas: 0.2, vise: 0.55 });
  return fin({ scene, D, camera: c, persos: [p, b], titre: 'Tenir un objet : livre à deux mains, tasse (chambre)', W, H });
});
T('p3_assis', 3, 1080, 1920, 'Un personnage assis sur une chaise', (r, W, H) => {
  const { scene, D } = monde('cuisine', {}, r), [x, z, ry] = D.places.table[0];
  const p = acteur(scene, D, 'odette', { p: [x + Math.sin(ry) * 0.02, 0, z + Math.cos(ry) * 0.02], ry, expr: 'tristesse', assis: true, objet: null }); asseoir(p, ECHELLE.assise + 0.025); mainsSurGenoux(p);
  const c = cam(W, H); cadrer(c, reperes(p), 'PL', { W, H, ry, azimut: -0.45, fov: 34 });
  return fin({ scene, D, camera: c, persos: [p], titre: 'Assise sur une chaise, mains sur les genoux (cuisine)', W, H });
});

// ======================= PHASE 4 : décors et matières =======================
const DEC4 = [['cuisine', 'cuisine', {}, 'Cuisine'], ['salon', 'salon', {}, 'Salon'], ['rue', 'rue', {}, 'Rue (jour)'], ['chambre', 'chambre', {}, 'Chambre'], ['nuit', 'rue', { nuit: true }, 'Rue de nuit'], ['chambre_nuit', 'chambre', { ciel: 'nuit' }, 'Chambre de nuit']];
for (const [id, dec, o, titre] of DEC4) T(`p4_${id}`, 4, 1080, 1920, titre, (r, W, H) => {
  const { scene, D } = monde(dec, o, r);
  const c = cam(W, H), [pos, look, fov] = D.cams.large; c.fov = fov; c.position.set(...pos); c.lookAt(...look); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const v = new THREE.Vector3(...look).sub(c.position).setY(0).normalize(), q = c.position.clone().addScaledVector(v, 4.9).add(new THREE.Vector3(dec === 'chambre' ? -0.55 : 0.35, 0, 0));
  const p = acteur(scene, D, dec === 'rue' ? 'malo' : 'ines', { p: [q.x, 0, q.z], ry: -0.3, expr: 'sourire' });
  return fin({ scene, D, camera: c, persos: [p], titre: `Décor : ${titre}`, extra: { decor: dec, options: o }, W, H });
});
for (const amb of ['interieur', 'jour', 'nuit']) T(`p4_matieres_${amb}`, 4, 1080, 1350, `Matières · ${amb}`, (r, W, H) => {
  const { scene, D } = monde('presentoir', { ciel: amb }, r);
  const c = cam(W, H), [pos, look, fov] = D.cams.large; c.fov = fov; c.position.set(...pos); c.lookAt(...look); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return fin({ scene, D, camera: c, persos: [], titre: `Matières : bois, métal, tissu, verre, béton, plastique · lumière ${amb}`, extra: { ambiance_test: amb }, W, H });
});

// ======================= PHASE 5 : robustesse =======================
for (const pl of ['TGP', 'GP', 'PR', 'PM', 'PL', 'PE']) T(`p5_plan_${pl}`, 5, 1080, 1920, PLANS[pl], (r, W, H) => {
  const { scene, D } = monde('rue', {}, r), p = acteur(scene, D, 'malo', { p: [0, 0, 0.6], ry: 0, expr: 'determination' }), c = cam(W, H);
  cadrer(c, reperes(p), pl, { W, H });
  return fin({ scene, D, camera: c, persos: [p], blur: pl === 'TGP' || pl === 'GP', attendu: { coupeTete: pl === 'TGP', gros: pl === 'TGP' || pl === 'GP', pieds: pl === 'PL' || pl === 'PE' }, titre: `${PLANS[pl]} (rue, jour)`, extra: { plan: pl }, W, H });
});
for (const [k, dec, o] of [['jour', 'rue', {}], ['interieur', 'salon', {}], ['nuit', 'rue', { nuit: true }], ['nuit_reverbere', 'rue', { nuit: true }]]) T(`p5_lumiere_${k}`, 5, 1080, 1920, `Éclairage ${k}`, (r, W, H) => {
  const { scene, D } = monde(dec, o, r);
  const pos = k === 'nuit_reverbere' ? [-2.6, 0, -0.2] : [0.4, 0, 0.7];
  const p = acteur(scene, D, 'ines', { p: pos, ry: k === 'nuit_reverbere' ? 0.25 : -0.2, expr: 'peur' }), c = cam(W, H);
  cadrer(c, reperes(p), 'PM', { W, H });
  return fin({ scene, D, camera: c, persos: [p], titre: `Éclairage ${{ jour: 'jour (rue)', interieur: 'intérieur (salon)', nuit: 'nuit (rue, entre deux réverbères)', nuit_reverbere: 'nuit (sous un réverbère)' }[k]}`, extra: { eclairage: k }, W, H });
});
for (const [k, o] of [['jour', {}], ['nuit', { nuit: true }]]) T(`p5_distances_${k}`, 5, 1080, 1920, `Distances (${k})`, (r, W, H) => {
  const { scene, D } = monde('rue', o, r);
  // caméra surélevée : les personnages lointains montent dans le cadre au lieu de se cacher derrière ceux de devant
  const c = cam(W, H); c.fov = 40; c.position.set(0, 2.3, 5.6); c.lookAt(0, 0.7, -2); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const tg = Math.tan(THREE.MathUtils.degToRad(20)) * W / H;
  const pl = [['lea', 0.45, 3.0, 'joie'], ['malo', -0.5, 4.2, 'surprise'], ['ines', 0.1, 6.5, 'colere'], ['bernard', -0.38, 9.5, 'rire'], ['odette', 0.42, 13, 'tristesse']];
  const persos = pl.map(([f, k, d, e]) => acteur(scene, D, f, { p: [k * d * tg, 0, c.position.z - d], ry: 0, expr: e }));
  return fin({ scene, D, camera: c, persos, titre: `Personnages de 3 à 13 m de la caméra (rue, ${k})`, W, H });
});
T('p5_foule_9x16', 5, 1080, 1920, 'Groupe serré en 9:16', (r, W, H) => {
  const { scene, D } = monde('rue', {}, r);
  const persos = [['gaspard', [0.55, 0, -0.6], 'determination'], ['hugo', [-0.5, 0, -0.5], 'mefiance'], ['bernard', [0.1, 0, 0.05], 'rire'], ['odette', [-0.75, 0, 0.55], 'sourire'], ['lea', [0.6, 0, 0.7], 'joie']]
    .map(([f, p, e]) => acteur(scene, D, f, { p, ry: 0, expr: e }));
  const c = cam(W, H); cadrer(c, persos.map(reperes), 'PL', { W, H });
  return fin({ scene, D, camera: c, persos, titre: 'Groupe de cinq, serré, plan en pied 9:16 (rue)', attendu: { pieds: true }, W, H });
});

export const ORDRE = Object.keys(TESTS);
void COIFFURES;
