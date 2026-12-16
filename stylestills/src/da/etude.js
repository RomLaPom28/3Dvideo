// ÉTUDE DE DIRECTION ARTISTIQUE (banc d'essai, ne modifie pas la charte).
// Trois approches de rendu × trois situations, avec la même distribution et la même mise en scène :
//   A : 2,5D. Personnages dessinés en 2D (vectoriel sur canevas) posés en cartes dans le décor ; décor en aplats toon et traits nets.
//   B : 3D cartoon simplifiée. Même squelette 3D (rig.js), proportions et visage de l'étude, personnages en aplats non éclairés
//       à contour noir, décor 3D à lumière douce (AO, ombres floues). C'est la recette supposée de la référence.
//   C : moteur HISTORIA actuel (personnages toon éclairés, visage de la charte, liseré, AO, bloom, ACES, exposition mesurée).
import * as THREE from 'three';
import { part, limb, soft, flat, rng, STYLE, makeGrad, INK } from '../lib.js';
import { character, setPose } from '../rig.js';
import { rbox, canvasTex } from '../build.js';
import { wallpaper, checker, softLight, mat as texMat, townHouse, bareTree } from '../scenes2.js';
import { EXTRA_POSES } from '../historia/actors.js';
import { applyRim, meterExposure } from '../historia/director.js';

// ---------- Distribution : les mêmes trois personnages HISTORIA dans les trois approches ----------
export const CAST = {
  malo: { skin: '#e9c9a6', top: '#ec7426', bottom: '#26324f', shoes: '#2a2320', hair: 'spiky', hairColor: '#1b1714', bands: '#d9dde0', bodyC: 'base', h: 1.75 },
  ines: { skin: '#d9a77e', top: '#1f9e8f', bottom: '#2a2a35', shoes: '#3a2a22', hair: 'bun', hairColor: '#5a3a24', bodyC: 'base', h: 1.72 },
  gerard: { skin: '#f3dcc8', top: '#55704a', bottom: '#4a4038', shoes: '#3a2a22', hair: 'bald', hairColor: '#b9b4ac', glasses: true, bodyC: 'age', elder: true, h: 1.68 },
};
const hex = (h) => parseInt(h.slice(1), 16);

// ---------- Situations : même décor, mêmes places, même caméra pour A, B et C ----------
// p [x, z] ; ry : orientation (0 = vers la caméra) ; pose : debout | assis | table ; geste : bras qui parle (+1 droite, -1 gauche).
export const SITUATIONS = {
  gros_plan: { set: 'cuisine', blur: true, cam: { closeup: 0 },
    actors: [{ who: 'malo', p: [0.35, 1.1], ry: -0.22, pose: 'debout', mood: 'sad', look: [-0.35, -0.15], tear: true }] },
  table: { set: 'cuisine', cam: { pos: [0, 2.25, 4.9], look: [0, 1.15, -0.8], fov: 46 },
    actors: [
      { who: 'gerard', p: [-1.02, -0.55], ry: 0.75, pose: 'table', seat: 0.53, mood: 'calm', look: [0.8, 0] },
      { who: 'ines', p: [0, -1.32], ry: 0, pose: 'table', seat: 0.53, mood: 'happy' },
      { who: 'malo', p: [1.02, -0.55], ry: -0.75, pose: 'table', seat: 0.53, mood: 'talk', look: [-0.8, 0] }] },
  dehors: { set: 'rue', cam: { pos: [0.3, 1.4, 5.1], look: [0.3, 1.32, -1.2], fov: 46 },
    actors: [
      { who: 'gerard', p: [-0.42, -0.9], ry: 0.4, pose: 'assis', seat: 0.48, mood: 'talk', look: [0.8, 0], geste: 1 },
      { who: 'ines', p: [0.42, -0.9], ry: -0.4, pose: 'assis', seat: 0.48, mood: 'surprised', look: [-0.8, 0] },
      { who: 'malo', p: [1.08, 0.05], ry: -0.6, pose: 'debout', mood: 'calm', look: [-0.8, -0.1] }] },
};

// ======================= Visage de l'étude (A et B) =======================
// Repère : centre de la tête, rayon 1, y vers le haut. Mesuré sur la référence : yeux grands (≈ 0,2 R) et bas (sous le centre),
// grosse pupille à deux reflets, sourcils courts et épais bien au-dessus, petite bouche basse, joues roses floues.
export function drawRefFace(g, mood = 'calm', { turn = 0, look = [0, 0], glasses = false, tear = false } = {}) {
  const sx = turn * 0.3, ey = -0.02, LW = 0.055;
  const stroke = (lw = LW) => { g.lineWidth = lw; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const ell = (x, y, rx, ry, fill, lw) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) stroke(lw); };
  // joues
  for (const s of [-1, 1]) {
    const x = sx + s * 0.6 * (1 - 0.25 * Math.max(0, s * turn)), y = -0.3;
    const gr = g.createRadialGradient(x, y, 0, x, y, 0.19);
    gr.addColorStop(0, 'rgba(238,128,138,0.62)'); gr.addColorStop(0.55, 'rgba(238,128,138,0.35)'); gr.addColorStop(1, 'rgba(238,128,138,0)');
    g.save(); g.translate(x, y); g.scale(1, 0.62); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 0.19, 0, 7); g.fill(); g.restore();
  }
  const eyes = [-1, 1].map((s) => { const far = Math.max(0, s * turn); return { s, x: sx + s * 0.34 * (1 - 0.18 * Math.abs(turn)), k: 1 - 0.22 * far }; });
  for (const { s, x, k } of eyes) {
    const rx = (mood === 'surprised' ? 0.215 : 0.2) * k, ry = mood === 'surprised' ? 0.27 : 0.25;
    if (mood === 'happy') { g.beginPath(); g.moveTo(x - 0.17 * k, ey - 0.03); g.quadraticCurveTo(x, ey + 0.17, x + 0.17 * k, ey - 0.03); stroke(0.062); }
    else {
      ell(x, ey, rx, ry, '#ffffff', LW);
      const pr = mood === 'surprised' ? 0.115 : mood === 'sad' ? 0.15 : 0.135;
      const px = x + look[0] * (rx - pr) * 0.75, py = ey + look[1] * (ry - pr) * 0.75;
      ell(px, py, pr * k, pr, INK);
      ell(px - 0.045, py + 0.055, mood === 'sad' ? 0.058 : 0.045, mood === 'sad' ? 0.058 : 0.045, '#ffffff');
      ell(px + 0.05, py - 0.05, 0.022, 0.022, '#ffffff');
    }
    // sourcils : l'extrémité intérieure monte (tristesse, surprise) ou descend (colère)
    const xi = x - s * 0.14 * k, xo = x + s * 0.15 * k, base = 0.39 + (mood === 'surprised' ? 0.06 : 0);
    const yi = base + (mood === 'sad' ? 0.07 : mood === 'angry' ? -0.07 : 0), yo = base - (mood === 'sad' ? 0.04 : 0);
    g.beginPath(); g.moveTo(xi, yi); g.quadraticCurveTo((xi + xo) / 2, Math.max(yi, yo) + (mood === 'sad' ? 0.0 : 0.045), xo, yo); stroke(0.058);
    if (glasses) { ell(x, ey, 0.29 * k, 0.29, null, 0.06); }
  }
  if (glasses) { g.beginPath(); g.moveTo(eyes[0].x + 0.29 * eyes[0].k, ey + 0.04); g.quadraticCurveTo(sx, ey + 0.1, eyes[1].x - 0.29 * eyes[1].k, ey + 0.04); stroke(0.05); }
  // bouche
  const my = -0.47;
  g.beginPath();
  if (mood === 'talk') { ell(sx, my - 0.02, 0.085, 0.1, '#6b2a2a', 0.045); }
  else if (mood === 'surprised') { ell(sx, my - 0.02, 0.055, 0.07, '#4a2020', 0.04); }
  else if (mood === 'sad') { g.moveTo(sx - 0.12, my); for (let i = 1; i <= 6; i++) g.lineTo(sx - 0.12 + i * 0.04, my + (i % 2 ? 0.028 : -0.005)); stroke(0.042); }
  else if (mood === 'happy') { g.moveTo(sx - 0.15, my + 0.04); g.quadraticCurveTo(sx, my - 0.12, sx + 0.15, my + 0.04); stroke(0.05); }
  else { g.moveTo(sx - 0.09, my + 0.02); g.quadraticCurveTo(sx, my - 0.06, sx + 0.09, my + 0.02); stroke(0.045); }
  if (tear) { // larme bleue cernée, sous l'œil côté caméra
    const x = eyes[1].x + 0.1, y = ey - 0.3;
    g.beginPath(); g.moveTo(x, y + 0.13); g.quadraticCurveTo(x + 0.075, y - 0.0, x, y - 0.06); g.quadraticCurveTo(x - 0.075, y - 0.0, x, y + 0.13);
    g.fillStyle = '#7cc3ef'; g.fill(); stroke(0.028);
  }
}

// ======================= A : personnage 2D (canevas) =======================
// Repère : R = rayon de tête, pieds en (0, 0), y vers le haut. Proportions relevées sur la référence : 2,8 têtes de haut,
// tronc en trapèze évasé (manteau), jambes fines, bras tubes à main ronde, aucun cou, tête parfaitement ronde.
function drawHair2D(g, c, turn, front) {
  const t = turn * 0.18;
  const strokeFill = (fill) => { g.fillStyle = fill; g.fill(); g.lineWidth = 0.06; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); };
  if (c.hair === 'bald' && !front) {
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.93 + t, 0.08, 0.2, 0.33, s * 0.2, 0, 7); strokeFill(c.hairColor); }
  }
  if (c.hair === 'bun') {
    if (!front) { g.beginPath(); g.arc(t * 0.5, 1.1, 0.36, 0, 7); strokeFill(c.hairColor); return; }
    g.beginPath(); g.moveTo(1.07, -0.32);
    g.arc(0, 0, 1.07, -0.3, Math.PI + 0.3, false);
    g.quadraticCurveTo(-0.95, 0.1, -0.78, 0.4); g.quadraticCurveTo(-0.4 + t, 0.72, 0.02 + t, 0.5); g.quadraticCurveTo(0.4 + t, 0.72, 0.78, 0.4); g.quadraticCurveTo(0.95, 0.1, 1.07, -0.32);
    strokeFill(c.hairColor);
  }
  if (c.hair === 'spiky' && front) {
    g.beginPath();
    const a0 = 0.12, a1 = Math.PI - 0.12, n = 12;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n), r = i % 2 ? 1.2 : 1.05; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    const fr = [[-0.82, 0.42], [-0.62, 0.28], [-0.4, 0.5], [-0.15, 0.3], [0.1, 0.5], [0.35, 0.3], [0.6, 0.48], [0.82, 0.3]];
    for (const [x, y] of fr) g.lineTo(x + t, y);
    g.closePath(); strokeFill(c.hairColor);
  }
}
function tubeStroke(g, pts, w, fill) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = w + 0.12; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = fill; g.stroke();
}
function drawChar2D(g, c, A, { k, ox, oy, R, turn, tableTop }) {
  g.setTransform(k, 0, 0, -k, ox, oy);
  const seated = A.pose !== 'debout', dy = seated ? A.seat / R - 1.5 : 0;
  const hem = 1.5 + dy, top = 3.78 + dy, hy = 4.62 + dy, bx = turn * 0.28;
  const ol = (fill, lw = 0.06) => { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); };
  // jambes et chaussures
  for (const s of [-1, 1]) {
    g.beginPath(); g.roundRect(s * 0.33 - 0.13 + bx * 0.3, 0.1, 0.26, hem, 0.1); ol(c.bottom);
    g.beginPath(); g.ellipse(s * 0.36 + bx * 0.3 + s * 0.05, 0.11, 0.24, 0.13, 0, 0, 7); ol(c.shoes);
  }
  // tronc (manteau en trapèze)
  const torso = () => { g.beginPath(); g.moveTo(-0.5, top); g.quadraticCurveTo(-0.67, top - 0.04, -0.67, top - 0.32); g.lineTo(-0.96, hem + 0.12);
    g.quadraticCurveTo(0, hem - 0.1, 0.96, hem + 0.12); g.lineTo(0.67, top - 0.32); g.quadraticCurveTo(0.67, top - 0.04, 0.5, top); g.closePath(); };
  torso(); ol(c.top, 0.065);
  if (c.bands) { g.save(); torso(); g.clip(); g.fillStyle = c.bands; for (const y of [hem + 0.6, hem + 1.3]) g.fillRect(-1.2, y, 2.4, 0.13); g.restore(); torso(); g.lineWidth = 0.065; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(bx, top - 0.05); g.lineTo(bx, hem + 0.02); g.lineWidth = 0.04; g.stroke(); }
  else for (const y of [top - 0.55, top - 1.15, top - 1.75]) { g.beginPath(); g.arc(bx, y, 0.065, 0, 7); g.fillStyle = '#2b2420'; g.fill(); }
  if (seated) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.34 + bx * 0.3, hem + 0.02, 0.21, 0.2, 0, 0, 7); ol(c.bottom); }
  // bras
  const arm = (s) => {
    const sh = [s * 0.6, top - 0.4];
    let el = [s * 0.8, top - 1.2], ha = [s * 0.82, top - 1.95];
    if (A.pose === 'table') { const hY = tableTop / R + 0.12; el = [s * 0.92, hY - 0.25]; ha = [s * 0.42 + bx, hY]; }
    if (A.geste === s) { el = [s * 1.0, top - 0.95]; ha = [s * 0.95, top - 0.2]; }
    tubeStroke(g, [sh, el, ha], 0.25, c.top);
    g.beginPath(); g.arc(ha[0], ha[1], 0.17, 0, 7); ol(c.skin);
  };
  arm(-1); arm(1);
  // tête
  g.save(); g.translate(bx * 0.4, hy);
  drawHair2D(g, c, turn, false);
  g.beginPath(); g.arc(0, 0, 1, 0, 7); ol(c.skin, 0.068);
  drawHair2D(g, c, turn, true);
  drawRefFace(g, A.mood, { turn, look: A.look || [0, 0], glasses: c.glasses, tear: A.tear });
  g.restore();
  return { headY: hy };
}
function actor2D(scene, A, camera, ctx) {
  const c = CAST[A.who], R = c.h / 5.8, Wr = 4.6, Hr = 7.4, k = 2048 / Wr;
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round(Hr * k);
  const g = cv.getContext('2d');
  const yaw = Math.atan2(camera.position.x - A.p[0], camera.position.z - A.p[1]);
  const turn = Math.max(-1, Math.min(1, Math.sin(A.ry - yaw)));
  const { headY } = drawChar2D(g, c, A, { k, ox: 1024, oy: cv.height - 0.05 * k, R, turn, tableTop: ctx.tableTop });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const root = new THREE.Group(); root.userData.actor = A.who;
  const fwd = A.pose === 'assis' ? 0.12 : 0;
  root.position.set(A.p[0] + Math.sin(A.ry) * fwd, 0, A.p[1] + Math.cos(A.ry) * fwd);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(Wr * R, Hr * R), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04 }));
  m.position.y = Hr * R / 2 - 0.05 * R; root.add(m);
  scene.add(root);
  root.lookAt(camera.position.x, 0, camera.position.z);
  // ombre de contact (pastille floue au sol)
  if (A.pose !== 'table') {
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.scale.set(R * 1.6, R * 1.0, 1); sh.position.set(root.position.x, 0.012, root.position.z); sh.userData.decor = false; scene.add(sh);
  }
  return { root, head: new THREE.Vector3(root.position.x, headY * R, root.position.z), headR: R };
}
let _blob;
function blobTex() {
  return _blob || (_blob = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(20,14,10,0.45)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }));
}

// ======================= B et C : personnage 3D (rig.js) =======================
const REF_BODY = { headR: 0.5, neck: 0, torsoH: 1.15, hip: 0.47, belly: 0.4, chest: 0.33, shoulder: 0.27, depth: 0.72,
  legLen: 0.75, legR: 0.072, footL: 0.15, armLen: 0.95, armR: 0.066, handR: 0.1, hunch: 0, crouch: 0 };
const REF_ELDER = { ...REF_BODY, torsoH: 1.1, hunch: 0.1 };
function faceDecal(hd, r, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d');
  g.setTransform(500, 0, 0, -500, 512, 512); draw(g);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const rr = r * 1.006, geo = new THREE.SphereGeometry(rr, 96, 64), P = geo.attributes.position, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) { // projection plane le long de l'axe du regard : le dessin 2D est reproduit tel quel
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (z > 0) U.setXY(i, 0.5 + 0.5 * (x / rr) * (500 / 512), 0.5 + 0.5 * (y / rr) * (500 / 512)); else U.setXY(i, 0.002, 0.002);
  }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.renderOrder = 2; hd.add(m); return m;
}
function actor3D(scene, A, mode) {
  const c = CAST[A.who];
  STYLE.litFace = mode === 'C';
  const body = mode === 'B' ? (c.elder ? REF_ELDER : REF_BODY) : c.bodyC;
  const rig = character(scene, { body, skin: hex(c.skin), top: hex(c.top), bottom: hex(c.bottom), shoes: hex(c.shoes), hairStyle: c.hair, hairColor: hex(c.hairColor), seed: 3,
    face: { mood: A.mood, look: A.look || [0, 0], glasses: !!c.glasses, ...(A.tear ? { tears: 1 } : {}) } });
  const b = rig.body, hd = rig.head;
  if (c.bands) for (const [u, rad] of mode === 'B' ? [[0.3, b.belly * 1.04], [0.62, b.chest * 1.06]] : [[0.3, 0.37], [0.6, 0.33]])
    part(rig.J.spine, new THREE.TorusGeometry(rad, 0.028, 8, 48), soft(hex(c.bands)), { p: [0, u * b.torsoH, 0], r: [Math.PI / 2, 0, 0], s: [1, mode === 'B' ? b.depth : 1, 1], o: 0 });
  if (mode === 'B') {
    // visage de l'étude en décalque plan, oreilles retirées, cheveux remontés (front dégagé comme la référence)
    hd.children.forEach((ch, i) => {  // enfants de la tête : peau, visage, 2 oreilles, puis les cheveux
      const m = ch.children?.[0];
      if (m?.geometry?.parameters?.radius && Math.abs(m.geometry.parameters.radius - b.headR * 0.17) < 1e-6) ch.visible = false;
      if (i >= 4) ch.position.y += b.headR * 0.1;
    });
    hd.remove(hd.userData.faceMesh);
    faceDecal(hd, b.headR, (g) => drawRefFace(g, A.mood, { look: A.look || [0, 0], glasses: c.glasses, tear: A.tear }));
    rig.root.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || o.renderOrder === 2) return;
      const col = o.material.userData?.hair ? hex(c.hairColor) : o.material.color;
      o.material = new THREE.MeshBasicMaterial({ color: col });
    });
  }
  // taille commune (même hauteur debout dans les trois approches)
  const box = new THREE.Box3().setFromObject(rig.root), s = c.h / (box.max.y - box.min.y);
  rig.root.scale.setScalar(s);
  rig.root.position.set(A.p[0], 0, A.p[1]); rig.root.rotation.y = A.ry;
  let P = {};
  if (A.pose !== 'debout') {
    P = { ...EXTRA_POSES.assis, lift: 0 };
    if (A.pose === 'table') Object.assign(P, { shL: [-0.85, 0, -0.12], shR: [-0.85, 0, 0.12], elL: [-0.75, 0, 0], elR: [-0.75, 0, 0] });
  }
  if (A.geste) Object.assign(P, A.geste > 0 ? { shR: [-0.75, 0, 0.45], elR: [-1.5, 0, 0] } : { shL: [-0.75, 0, -0.45], elL: [-1.5, 0, 0] });
  setPose(rig, P);
  if (A.pose !== 'debout') rig.root.position.y = A.seat + 0.03 - rig.J.hips.position.y * s;
  rig.root.userData.actor = A.who;
  rig.root.updateMatrixWorld(true);
  return { root: rig.root, head: hd.getWorldPosition(new THREE.Vector3()), headR: b.headR * s };
}

// ======================= Décors (géométrie commune, reprise de scenes2.js) =======================
function kitchen(s) {
  s.background = new THREE.Color(0x1d1812);
  const W = 5.6, D = 6, H = 3.6, zb = -2.6;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 3), texMat(checker('#c9b48f', '#8f7656', W, D + 3)));
  fl.rotation.x = -Math.PI / 2; fl.position.z = zb + (D + 3) / 2; fl.receiveShadow = true; s.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), texMat(wallpaper('#9aa58a', '#b3bc9f', W, H))); back.position.set(0, H / 2, zb); back.receiveShadow = true; s.add(back);
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(D + 3, H), texMat(wallpaper('#9aa58a', '#b3bc9f', D + 3, H)));
    m.position.set(sx * W / 2, H / 2, zb + (D + 3) / 2); m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; s.add(m);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 3), soft(0xd8d2c0)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zb + (D + 3) / 2); s.add(ceil);
  part(s, rbox(W, 0.16, 0.05, 0.02), soft(0x6e5a3e), { p: [0, 0.08, zb + 0.03], o: 0 });
  part(s, rbox(0.4, H, 0.18, 0.03), soft(0xb89a72), { p: [-0.55, H / 2, zb + 0.09], o: 0 });
  const win = new THREE.Group(); win.position.set(-1.75, 2.05, zb + 0.01); s.add(win);
  part(win, new THREE.PlaneGeometry(1.2, 1.3), flat(0x27375e), { o: 0, shadow: false });
  for (const [w, h, x, y] of [[1.36, 0.08, 0, 0.69], [1.36, 0.1, 0, -0.69], [0.08, 1.4, -0.64, 0], [0.08, 1.4, 0.64, 0], [0.05, 1.3, 0, 0], [1.2, 0.05, 0, 0.1]])
    part(win, rbox(w, h, 0.08, 0.02), soft(0xe9e1cf), { p: [x, y, 0.04], o: 0 });
  const drawing = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);
    const fig = (x, y, r, col) => { g.fillStyle = col; g.fillRect(x - r * 0.8, y + r * 0.8, r * 1.6, r * 2); g.fillStyle = '#e9c9a6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); };
    fig(80, 110, 34, '#55704a'); fig(176, 110, 34, '#1f9e8f'); fig(128, 210, 26, '#ec7426');
  });
  part(s, rbox(0.62, 0.76, 0.04, 0.02), soft(0x5a3a22), { p: [0.25, 2.25, zb + 0.03], o: 0 });
  part(s, new THREE.PlaneGeometry(0.5, 0.64), texMat(drawing), { p: [0.25, 2.25, zb + 0.055], o: 0 });
  const cal = canvasTex(320, 400, (g, w, h) => {
    g.fillStyle = '#f5efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8392b'; g.fillRect(0, 0, w, 100);
    g.fillStyle = '#fff'; g.font = '800 54px Fraunces'; g.textAlign = 'center'; g.fillText('DÉCEMBRE', w / 2, 70);
    g.fillStyle = '#2a2420'; g.font = '900 220px Fraunces'; g.fillText('24', w / 2, 330);
  });
  part(s, new THREE.PlaneGeometry(0.5, 0.62), texMat(cal), { p: [1.15, 2.3, zb + 0.02], o: 0 });
  part(s, rbox(1.0, 2.15, 0.06, 0.02), soft(0x8a5a36), { p: [2.05, 1.08, zb + 0.03], o: 0 });
  part(s, new THREE.SphereGeometry(0.04, 12, 8), soft(0xc9a24f, { metalness: 0.5, roughness: 0.4 }), { p: [1.7, 1.05, zb + 0.08], o: 0 });
  const wood = soft(0x9a7048), tz = -0.55;
  part(s, rbox(1.55, 0.1, 1.05, 0.03), wood, { p: [0, 0.92, tz], o: 0 });
  for (const [x, z] of [[-0.68, -0.4], [0.68, -0.4], [-0.68, 0.4], [0.68, 0.4]]) part(s, rbox(0.08, 0.88, 0.08, 0.02), wood, { p: [x, 0.44, tz + z], o: 0 });
  for (const [x, z, ry] of [[-1.02, tz, Math.PI / 2], [0, tz - 0.77, 0], [1.02, tz, -Math.PI / 2]]) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; s.add(c);
    part(c, rbox(0.5, 0.06, 0.5, 0.02), wood, { p: [0, 0.5, 0], o: 0 });
    part(c, rbox(0.5, 0.7, 0.05, 0.02), wood, { p: [0, 0.88, -0.23], o: 0 });
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) part(c, rbox(0.05, 0.5, 0.05, 0.01), wood, { p: [a, 0.25, b], o: 0 });
  }
  for (const [x, z] of [[-0.45, tz + 0.05], [0, tz - 0.22], [0.45, tz + 0.05]]) {
    const b = new THREE.Group(); b.position.set(x, 0.97, z); s.add(b);
    part(b, new THREE.SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), soft(0xd9cdb5, { side: THREE.DoubleSide }), { p: [0, 0.17, 0], o: 0 });
    part(b, new THREE.CircleGeometry(0.17, 32), soft(0xe0783c), { p: [0, 0.155, 0], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
  }
  const lx = 0, ly = 3.0, lz = tz + 0.15;
  limb(s, [lx, H, lz], [lx, ly + 0.15, lz], 0.01, soft(0x222222), 0);
  part(s, new THREE.ConeGeometry(0.42, 0.3, 40, 1, true), soft(0x8f8f86, { side: THREE.DoubleSide }), { p: [lx, ly + 0.08, lz], o: 0 });
  part(s, new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2cc).multiplyScalar(6) }), { p: [lx, ly - 0.03, lz], o: 0, shadow: false });
  const lamp = softLight(new THREE.PointLight(0xffc98a, 5, 9, 1.4), 1024, 8); lamp.position.set(lx, ly - 0.15, lz); s.add(lamp);
  const winL = softLight(new THREE.DirectionalLight(0x8fa6d8, 0.7), 1024, 10); winL.position.set(-3, 4, 4); winL.target.position.set(0, 1, -1);
  Object.assign(winL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); s.add(winL, winL.target);
  s.add(new THREE.HemisphereLight(0xe6dcc4, 0x4a3b2a, 0.9));
  return { tableTop: 0.97 };
}
function street(s) {
  s.background = new THREE.Color(0xb8bcc0); s.fog = new THREE.Fog(0xb4b8bd, 9, 34);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), soft(0x8f8a80)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), soft(0x5d6b4c)); grass.rotation.x = -Math.PI / 2; grass.position.set(-3.5, 0.005, -4); grass.receiveShadow = true; s.add(grass);
  const walls = [0x9aa3ad, 0xb7b3a8, 0x8f9a9a, 0xa9a49a, 0x9ca7b4];
  let x = -7;
  for (let i = 0; i < 6; i++) { const w = 2.2 + (i % 3) * 0.6; townHouse(s, x + w / 2, -9, { w, floors: 3 + (i % 2), wall: walls[i % 5], seed: i + 3 }); x += w + 0.05; }
  part(s, rbox(1.6, 6.5, 1.6, 0.03), soft(0xa9a49a), { p: [2.2, 3.25, -13], o: 0 });
  part(s, new THREE.ConeGeometry(1.25, 2.6, 4), soft(0x4f5763), { p: [2.2, 7.8, -13], r: [0, Math.PI / 4, 0], o: 0 });
  for (let i = 0; i < 26; i++) part(s, rbox(0.04, 0.9, 0.04, 0.01), soft(0x2e2e30), { p: [-7 + i * 0.4, 0.45, -6.5], o: 0 });
  part(s, rbox(10.4, 0.05, 0.05, 0.01), soft(0x2e2e30), { p: [-2, 0.82, -6.5], o: 0 });
  bareTree(s, [-3.4, 0, -3.2], 5, 1.1);
  bareTree(s, [3.6, 0, -5.5], 8, 0.9);
  const R = rng(12), leaf = new THREE.CircleGeometry(0.07, 5);
  for (let i = 0; i < 120; i++) part(s, leaf, soft([0xd9822b, 0xc45a2a, 0xe8a83a][i % 3]), { p: [-4 + R() * 8, 0.01, 2.5 - R() * 9], r: [-Math.PI / 2, 0, R() * 6], s: [1, 0.6 + R() * 0.5, 1], o: 0, shadow: false });
  // banc au centre
  const bz = -0.9;
  part(s, rbox(1.7, 0.08, 0.45, 0.02), soft(0x6e4a2e), { p: [0, 0.44, bz], o: 0 });
  part(s, rbox(1.7, 0.35, 0.06, 0.02), soft(0x6e4a2e), { p: [0, 0.78, bz - 0.27], o: 0 });
  for (const sx of [-1, 1]) part(s, rbox(0.06, 0.48, 0.45, 0.01), soft(0x2e2e30), { p: [sx * 0.75, 0.22, bz], o: 0 });
  const sun = softLight(new THREE.DirectionalLight(0xfff1dc, 1.3), 2048, 10); sun.position.set(4, 9, 6); sun.target.position.set(0, 0, -3);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(0xdfe4ea, 0x6a6458, 1.6));
  return { tableTop: 0 };
}

// A : le décor passe en aplats toon (3 tons nets), couleurs plus franches, lumière d'ambiance plus forte.
function toA(scene) {
  const ramp = makeGrad([168, 218, 255]), done = new Map();
  scene.traverse((o) => {
    if (o.isLight && o.isHemisphereLight) o.intensity *= 1.35;
    if (!o.isMesh || !o.material?.isMeshStandardMaterial) return;
    if (!done.has(o.material)) {
      const m = o.material, col = m.color.clone(), hsl = {}; col.getHSL(hsl); col.setHSL(hsl.h, Math.min(1, hsl.s * 1.25), hsl.l);
      done.set(m, new THREE.MeshToonMaterial({ color: col, map: m.map, gradientMap: ramp, side: m.side }));
    }
    o.material = done.get(o.material);
  });
}

// ======================= Construction d'une image =======================
export function buildDA(sitName, mode) {
  const sit = SITUATIONS[sitName], scene = new THREE.Scene();
  const ctx = sit.set === 'cuisine' ? kitchen(scene) : street(scene);
  const decor = [...scene.children];
  if (mode === 'A') toA(scene);
  // caméra de plan large d'abord (A en a besoin pour orienter ses cartes)
  const camera = new THREE.PerspectiveCamera(sit.cam.fov || 30, 1080 / 1920, 0.05, 400);
  if (sit.cam.closeup !== undefined) { const a = sit.actors[sit.cam.closeup]; camera.position.set(a.p[0], 1.4, a.p[1] + 3); }
  else { camera.position.set(...sit.cam.pos); camera.lookAt(...sit.cam.look); }
  const actors = sit.actors.map((A) => (mode === 'A' ? actor2D(scene, A, camera, ctx) : actor3D(scene, A, mode)));
  if (sit.cam.closeup !== undefined) { // gros plan : la tête occupe ~82 % de la largeur, centre de la tête à 39 % du haut
    const a = actors[sit.cam.closeup], fov = 30, hf = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * 9 / 16);
    const fw = (2 * a.headR) / 0.82, D = fw / (2 * Math.tan(hf / 2)), fh = fw * 16 / 9;
    camera.fov = fov; camera.position.set(a.head.x + 0.04, a.head.y + 0.02, a.head.z + D); camera.lookAt(a.head.x, a.head.y - 0.11 * fh, a.head.z);
    camera.updateProjectionMatrix();
    if (mode === 'A') for (const ac of actors) ac.root.lookAt(camera.position.x, 0, camera.position.z);
  }
  const roots = actors.map((a) => a.root);
  const post = {
    A: { tone: THREE.NeutralToneMapping, exposure: 1.0, ao: 0, bloom: 0, edges: true, overlay: true, sat: 1.06, warm: 1.0, grain: 0, vig: 0.12 },
    B: { tone: THREE.NeutralToneMapping, exposure: 1.0, ao: 1, bloom: 0, overlay: true, sat: 0.9, warm: 1.02, grain: 0.03, vig: 0.28 },
    C: { tone: THREE.ACESFilmicToneMapping, exposure: 1.0, ao: 1, bloom: 0.5, bloomT: 1.6, sat: 0.86, warm: 1.02, grain: 0.035, vig: 0.35, rim: 0.12, meter: true, key: sit.set === 'cuisine' ? 0.36 : 0.42 },
  }[mode];
  if (mode === 'C') applyRim(roots, post);
  return { scene, camera, roots, decor, post, blur: !!sit.blur };
}

// ======================= Rendu (chaîne commune paramétrée) =======================
// 1. décor (+ personnages si pas de gros plan) avec AO ; 2. flou d'arrière-plan en gros plan ;
// 3. personnages superposés sans AO (B, et gros plans), masqués par la profondeur du décor ; 4. traits du décor (A) ; 5. étalonnage.
export async function renderDA(r, S, W, H) {
  const { scene, camera, roots, post, blur } = S;
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
  const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
  const { ShaderPass } = await import('three/addons/postprocessing/ShaderPass.js');
  r.toneMapping = post.tone; r.toneMappingExposure = post.exposure;
  const isChar = (o) => { for (let p = o; p; p = p.parent) if (roots.includes(p)) return true; return false; };
  const showChars = (v) => roots.forEach((x) => (x.visible = v));
  const overlay = post.overlay || blur;

  let rtC = null;
  if (overlay) { // personnages seuls, avec le décor en profondeur seulement
    rtC = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    const mats = new Set(); scene.traverse((o) => { if (o.isMesh && !isChar(o)) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); });
    mats.forEach((m) => (m.colorWrite = false));
    const bg = scene.background; scene.background = null;
    r.setRenderTarget(rtC); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera); r.setRenderTarget(null);
    scene.background = bg; mats.forEach((m) => (m.colorWrite = true));
  }
  let rtN = null;
  if (post.edges) { // normales + profondeur du décor seul, pour les traits
    rtN = new THREE.WebGLRenderTarget(W, H, { depthTexture: new THREE.DepthTexture(W, H) });
    showChars(false); const bg = scene.background; scene.background = null;
    const hide = []; scene.traverse((o) => { if (o.isMesh && o.material?.transparent && o.visible) { hide.push(o); o.visible = false; } });
    scene.overrideMaterial = new THREE.MeshNormalMaterial();
    r.setRenderTarget(rtN); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera); r.setRenderTarget(null);
    scene.overrideMaterial = null; scene.background = bg; hide.forEach((o) => (o.visible = true)); showChars(true);
  }

  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const c = new EffectComposer(r, rt);
  if (blur) showChars(false);
  c.addPass(new RenderPass(scene, camera));
  if (post.ao) { const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1, samples: 12 }); ao.blendIntensity = post.ao; c.addPass(ao); }
  let pe = null;
  if (rtN) c.addPass(pe = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2(1.6 / W, 1.6 / H) }, near: { value: camera.near }, far: { value: camera.far }, ink: { value: new THREE.Color(0x2a1d16) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `#include <packing>
      uniform sampler2D tDiffuse, tN, tD; uniform vec2 px; uniform float near, far; uniform vec3 ink; varying vec2 vUv;
      float Z(vec2 u){ return -perspectiveDepthToViewZ(texture2D(tD, u).x, near, far); }
      vec3 N(vec2 u){ return texture2D(tN, u).rgb * 2.0 - 1.0; }
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        vec2 dx = vec2(px.x, 0.0), dy = vec2(0.0, px.y);
        float z0 = Z(vUv), zl = Z(vUv - dx), zr = Z(vUv + dx), zd = Z(vUv - dy), zu = Z(vUv + dy);
        float ed = (abs(zl + zr - 2.0 * z0) + abs(zd + zu - 2.0 * z0)) / z0;
        float en = length(N(vUv + dx) - N(vUv - dx)) + length(N(vUv + dy) - N(vUv - dy));
        float a = texture2D(tN, vUv).a + texture2D(tN, vUv + dx).a + texture2D(tN, vUv - dy).a;
        float e = max(smoothstep(0.03, 0.08, ed), smoothstep(0.55, 0.9, en)) * step(0.5, a) * smoothstep(60.0, 12.0, z0);
        c.rgb = mix(c.rgb, ink * 0.25, e * 0.85); gl_FragColor = c; }`,
  }));
  if (blur) for (const d of [[1, 0], [0, 1]]) c.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(d[0] * 2.2 / W, d[1] * 2.2 / H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec4 s = vec4(0.0); float w = 0.0;
        for (int i = -12; i <= 12; i++) { float k = exp(-float(i * i) / 50.0); s += texture2D(tDiffuse, vUv + dir * float(i)) * k; w += k; }
        gl_FragColor = s / w; }`,
  }));
  let pc = null;
  if (rtC) c.addPass(pc = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tC: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse, tC; varying vec2 vUv;
      void main(){ vec4 b = texture2D(tDiffuse, vUv), p = texture2D(tC, vUv); gl_FragColor = vec4(b.rgb * (1.0 - p.a) + p.rgb, 1.0); }`,
  }));
  // les textures de rendu ne survivent pas au clonage des uniformes : on les branche après coup
  if (pe) { pe.uniforms.tN.value = rtN.texture; pe.uniforms.tD.value = rtN.depthTexture; }
  if (pc) pc.uniforms.tC.value = rtC.texture;
  if (post.bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), post.bloom * 0.8, 0.35, post.bloomT ?? 1.6));
  c.addPass(new OutputPass());
  c.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, grain: { value: post.grain }, sat: { value: post.sat }, warm: { value: post.warm }, vig: { value: post.vig }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float grain, sat, warm, vig; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(vec3(l), c, sat); c *= vec3(warm, 1.0, 2.0 - warm); c += (h(floor(vUv * res)) - 0.5) * grain;
        vec2 d = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.35, 0.85, length(d * vec2(1.0, 0.8))); gl_FragColor = vec4(c, 1.0); }`,
  }));
  if (post.meter) meterExposure(r, c, r.getContext(), post, () => c.render());
  c.render();
  showChars(true);
}
