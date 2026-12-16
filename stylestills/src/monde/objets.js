// MONDE : recettes d'objets paramétriques (décor, sans contour). Une recette = fonction (paramètres) → THREE.Group, origine au sol.
// Ajouter un objet = ajouter une recette ici ; il devient utilisable dans toutes les fiches de décor : { type, p, ry, ...paramètres }.
import * as THREE from 'three';
import { rng } from '../lib.js';

const MAT = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MAT.has(k)) MAT.set(k, new THREE.MeshLambertMaterial({ color: c, ...o })); return MAT.get(k); };
function box(g, w, h, d, c, p, r = [0, 0, 0]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function cyl(g, r0, r1, h, c, p, seg = 10, r = [0, 0, 0]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat(c)); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
const BOIS = 0xc79a64, BOIS2 = 0x9c7347, PIEU = 0x6b4f35;

// Plancher sur pieux (ponton, plateforme). long (z), larg (x), haut (au-dessus de l'eau), pas des pieux, profondeur des pieux.
function plancher(g, long, larg, haut, o = {}) {
  const R = rng(o.graine ?? 3), lame = o.lame ?? 0.32, n = Math.floor(long / lame);
  const geo = new THREE.BoxGeometry(larg, 0.08, lame * 0.9), lames = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), n), m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { m4.makeTranslation(0, haut, -long / 2 + (i + 0.5) * lame); lames.setMatrixAt(i, m4); lames.setColorAt(i, c.set(o.bois ?? BOIS).offsetHSL(0, 0, (R() - 0.5) * 0.08)); }
  lames.castShadow = lames.receiveShadow = true; g.add(lames);
  for (const s of [-1, 1]) box(g, 0.2, 0.25, long, o.bois2 ?? BOIS2, [s * (larg / 2 - 0.1), haut - 0.15, 0]);
  const pas = o.pas ?? 3, prof = o.prof ?? 3;
  for (let z = -long / 2 + 0.3; z <= long / 2 - 0.2; z += pas) for (const s of [-1, 1]) cyl(g, 0.16, 0.18, haut + prof, o.pieu ?? PIEU, [s * (larg / 2 - 0.15), (haut - prof) / 2, z], 8);
  if (o.garde) for (const s of [-1, 1]) { box(g, 0.08, 0.08, long, o.bois2 ?? BOIS2, [s * (larg / 2 - 0.05), haut + 1.0, 0]);
    for (let z = -long / 2 + 0.2; z <= long / 2; z += 2) box(g, 0.1, 1.0, 0.1, o.bois2 ?? BOIS2, [s * (larg / 2 - 0.05), haut + 0.5, z]); }
}

export const OBJETS = {
  // ponton : passerelle droite qui part du point p dans la direction ry (vers +z local)
  ponton(o) { const g = new THREE.Group(), L = o.long ?? 30; const k = new THREE.Group(); k.position.z = L / 2; g.add(k); plancher(k, L, o.larg ?? 2.4, o.haut ?? 1.0, o); return g; },
  // plateforme carrée sur pieux (ou flottante si flotte : sur caissons)
  plateforme(o) { const g = new THREE.Group(), L = o.long ?? 12, W = o.larg ?? 12, h = o.haut ?? 0.8;
    plancher(g, L, W, h, { ...o, pas: o.pas ?? 2.5 });
    if (o.flotte) for (const s of [-1, 1]) cyl(g, 0.5, 0.5, L * 0.95, 0x8a8f96, [s * (W / 2 - 0.8), 0.15, 0], 14, [Math.PI / 2, 0, 0]);
    return g; },
  // quai : bande de quai maçonnée le long du rivage (long x, larg z vers l'eau)
  quai(o) { const g = new THREE.Group(), L = o.long ?? 60, W = o.larg ?? 6, h = o.haut ?? 1.2;
    box(g, L, h + 2, W, o.couleur ?? 0xd9d2c4, [0, (h - 2) / 2, 0]); box(g, L, 0.25, 0.5, 0xbab2a2, [0, h + 0.12, W / 2 - 0.25]);
    return g; },
  // voilier : coque, mât, voile triangulaire (blanche ou couleur)
  voilier(o) { const g = new THREE.Group(), L = o.long ?? 6, sc = L / 6;
    const s = new THREE.Shape(); s.moveTo(-3 * sc, 0.6 * sc); s.quadraticCurveTo(-2.4 * sc, -0.5 * sc, 0, -0.55 * sc); s.quadraticCurveTo(2.6 * sc, -0.4 * sc, 3.2 * sc, 0.7 * sc); s.lineTo(-3 * sc, 0.6 * sc);
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.8 * sc, bevelEnabled: true, bevelSize: 0.25 * sc, bevelThickness: 0.3 * sc, bevelSegments: 2 }), mat(o.coque ?? 0xf4f1ea));
    hull.geometry.translate(0, 0, -0.9 * sc); hull.rotation.y = Math.PI / 2; hull.castShadow = true; g.add(hull);
    box(g, 1.9 * sc, 0.12 * sc, 5.6 * sc, o.liseret ?? 0x2f6fd6, [0, 0.62 * sc, 0]);
    cyl(g, 0.07 * sc, 0.09 * sc, 7 * sc, 0xe8e4dc, [0, 4.1 * sc, -0.3 * sc], 6);
    const v = new THREE.Shape(); v.moveTo(0, 0); v.lineTo(0, 6.2); v.lineTo(-2.8, 0.2); v.lineTo(0, 0);
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(v), new THREE.MeshLambertMaterial({ color: o.voile ?? 0xffffff, side: THREE.DoubleSide }));
    sail.scale.setScalar(sc); sail.position.set(0, 0.9 * sc, -0.3 * sc); sail.rotation.y = Math.PI / 2 + (o.voileAngle ?? 0.25); sail.castShadow = true; g.add(sail);
    return g; },
  // phare : tour rayée, lanterne
  phare(o) { const g = new THREE.Group(), h = o.haut ?? 14, n = o.bandes ?? 5;
    for (let i = 0; i < n; i++) cyl(g, 1.6 - (i + 1) * 0.5 / n, 1.6 - i * 0.5 / n, h / n, i % 2 ? (o.couleur2 ?? 0xffffff) : (o.couleur ?? 0xd8433a), [0, (i + 0.5) * h / n, 0], 18);
    cyl(g, 1.5, 1.5, 0.3, 0x333a40, [0, h + 0.15, 0], 18); cyl(g, 0.9, 0.9, 1.6, 0xfff2c0, [0, h + 1.1, 0], 14); cyl(g, 0.2, 1.2, 1.2, 0x333a40, [0, h + 2.5, 0], 14);
    return g; },
  // banc public
  banc(o) { const g = new THREE.Group(), L = o.long ?? 1.8, c = o.couleur ?? 0x2f6fd6;
    for (let i = 0; i < 3; i++) box(g, L, 0.06, 0.12, c, [0, 0.45, -0.18 + i * 0.15]);
    for (let i = 0; i < 2; i++) box(g, L, 0.12, 0.05, c, [0, 0.65 + i * 0.17, -0.3, ], [-0.15, 0, 0]);
    for (const s of [-1, 1]) { box(g, 0.06, 0.45, 0.5, 0x2a2c30, [s * (L / 2 - 0.15), 0.22, -0.05]); box(g, 0.06, 0.5, 0.06, 0x2a2c30, [s * (L / 2 - 0.15), 0.7, -0.33]); }
    return g; },
  // lampadaire
  lampadaire(o) { const g = new THREE.Group(), h = o.haut ?? 4; cyl(g, 0.06, 0.09, h, 0x2a2c30, [0, h / 2, 0], 8); box(g, 0.5, 0.12, 0.25, 0x2a2c30, [0.2, h, 0]); return g; },
};
