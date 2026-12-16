// Planches de la charte (expressions, personnages) et scènes mixtes « @novembreville + lumière cinéma ».
import * as THREE from 'three';
import { part, limb, tube, toon, soft, flat, head, eye, rng, setShading, glow } from './lib.js';
import { human, canvasTex, rbox, skyTex, INK } from './build.js';
import { cat, dragon } from './scenes.js';
import { wallpaper, planks, mat, softLight, townHouse, bareTree } from './scenes2.js';
import { face, hair, expr, mixFace, updateFace } from './charte.js';

const cam = (pos, look, fov) => { const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 400); c.position.set(...pos); c.lookAt(...look); return c; };
function label(parent, text, p, size = 0.22, color = '#3a3028') {
  const t = canvasTex(512, 96, (g, W, H) => { g.fillStyle = color; g.font = '800 64px Fraunces'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2); });
  part(parent, new THREE.PlaneGeometry(size * 512 / 96, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), { p, o: 0, shadow: false });
}
function studio(s, top = '#efe6d6', bottom = '#d9c9ae') {
  s.background = skyTex(top, bottom);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), soft(0xd8c8ac)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const L = softLight(new THREE.DirectionalLight(0xfff1dc, 1.6), 2048, 8); L.position.set(3, 8, 7);
  Object.assign(L.shadow.camera, { left: -6, right: 6, top: 8, bottom: -4 }); s.add(L);
  s.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a70, 1.5));
}

// ============ Planche 1 : 12 expressions ============
export function sheetExpressions() {
  setShading('flat');
  const s = new THREE.Scene(); studio(s, '#f3ece0', '#e6dac6');
  const moods = [['calm', 'calme'], ['happy', 'joie'], ['laugh', 'rire'], ['love', 'amoureux'], ['sad', 'tristesse'], ['cry', 'pleurs'],
    ['scared', 'peur'], ['angry', 'colère'], ['surprised', 'surprise'], ['blase', 'blasé'], ['shy', 'gêné'], ['smug', 'malicieux']];
  const skins = ['#e9c9a6', '#f3dcc8', '#d9a77e', '#ffffff'];
  moods.forEach(([m, name], i) => {
    const x = (i % 3 - 1) * 1.5, y = 6.2 - Math.floor(i / 3) * 1.75;
    const sk = skins[i % 4];
    const hd = head(s, { r: 0.6, skin: new THREE.Color(sk).getHex(), p: [x, y, 0], face: face({ mood: m, skin: sk, look: [0.2, 0] }) });
    hair(hd, 'bob', [0x5a3a24, 0x1b1714, 0xc4552a, 0xe0b54a][i % 4], 0.6, i);
    label(s, name, [x, y - 0.8, 0.4], 0.22);
  });
  const c = new THREE.OrthographicCamera(-2.3, 2.3, 4.09, -4.09, 0.1, 50); c.position.set(0, 3.45, 12); c.lookAt(0, 3.45, 0);
  return { scene: s, camera: c, sub: '', post: { ao: 0.6, bloom: 0, grain: 0.02 } };
}

// ============ Planche 1 bis : visage paramétrique (mélanges, clignement, parole, registres) ============
// Toutes les têtes passent par updateFace() : même chemin que l'animation vidéo.
export function sheetFaceMix() {
  setShading('flat');
  const s = new THREE.Scene(); studio(s, '#f3ece0', '#e6dac6');
  const E = (m, o) => expr(m, { lookX: 0.2, ...o });
  const cells = [
    [E('calm'), 'calme'], [mixFace(E('calm'), E('scared'), 0.5), 'calme→peur'], [E('scared'), 'peur'],
    [E('happy'), 'joie'], [mixFace(E('happy'), E('angry'), 0.5), 'joie→colère'], [E('angry'), 'colère'],
    [E('calm', { eyeOpen: 0.55 }), 'clignement 1'], [E('calm', { eyeOpen: 0.2 }), 'clignement 2'], [E('calm', { eyeOpen: 0, closeDir: 0 }), 'clignement 3'],
    [E('talk', { mouthOpen: 0, mouthW: 0.06 }), 'parole « m »'], [E('talk', { mouthOpen: 0.09, mouthW: 0.09, round: 0.6 }), 'parole « a »'], [E('talk', { mouthW: 0.05, mouthOpen: 0.06 }), 'parole « o »'],
    [E('angry', { slit: 0.85, blush: 0 }), 'menace'], [E('calm', { eyeShape: 'glow', blush: 0, mouthW: 0.05, smile: 0.02 }), 'merveilleux'], [mixFace(E('sad'), E('cry'), 0.3), 'triste→pleurs'],
  ];
  const skins = ['#e9c9a6', '#f3dcc8', '#d9a77e', '#ffffff'];
  cells.forEach(([P, name], i) => {
    const x = (i % 3 - 1) * 1.5, y = 6.75 - Math.floor(i / 3) * 1.6, sk = skins[i % 4];
    const hd = head(s, { r: 0.6, skin: new THREE.Color(sk).getHex(), p: [x, y, 0], face: face({ skin: sk }) });
    updateFace(hd, P, { skin: sk });
    hair(hd, 'bob', [0x5a3a24, 0x1b1714, 0xc4552a, 0xe0b54a][i % 4], 0.6, i);
    label(s, name, [x, y - 0.76, 0.4], 0.19);
  });
  const c = new THREE.OrthographicCamera(-2.3, 2.3, 4.09, -4.09, 0.1, 50); c.position.set(0, 3.55, 12); c.lookAt(0, 3.55, 0);
  return { scene: s, camera: c, sub: '', post: { ao: 0.6, bloom: 0, grain: 0.02 } };
}

// ============ Planche 2 : la troupe (personnages variés) ============
export function sheetCast() {
  setShading('flat');
  const s = new THREE.Scene(); studio(s);
  const who = [
    { p: [-1.25, 0, -1.4], name: 'Mamie Rose', o: { coat: 0x55704a, hair: 0x9a9a9a, hairStyle: 'bun', skin: 0xf3dcc8 }, f: { mood: 'happy', glasses: true, skin: '#f3dcc8' } },
    { p: [0, 0, -1.9], name: 'M. Girard', o: { coat: 0x2f4f7a, hair: 0x5a3a24, hairStyle: 'none', skin: 0xe9c9a6, scale: 1.08 }, f: { mood: 'blase', mustache: true }, h: 'bald' },
    { p: [1.25, 0, -1.4], name: 'Inès', o: { coat: 0x8a4fc2, hair: 0x1b1714, hairStyle: 'none', skin: 0x7a4e32 }, f: { mood: 'smug', skin: '#7a4e32' }, h: 'afro' },
    { p: [-1.2, 0, 0.6], name: 'Lou', o: { coat: 0xe8735a, hair: 0xe0b54a, hairStyle: 'none', skin: 0xf3dcc8, scale: 0.85 }, f: { mood: 'laugh', freckles: true, skin: '#f3dcc8' }, h: 'ponytail' },
    { p: [0, 0, 0.9], name: 'Jules', o: { coat: 0xf2b928, scarf: 0x1f9e8f, hair: 0xc4552a, hairStyle: 'curly' }, f: { mood: 'calm', look: [0, 0.1] } },
    { p: [1.2, 0, 0.6], name: 'Sami', o: { coat: 0x55704a, hair: 0x1b1714, hairStyle: 'none', skin: 0xd9a77e, scale: 0.9 }, f: { mood: 'surprised', skin: '#d9a77e' }, h: 'cap' },
  ];
  who.forEach((w, i) => {
    const sk = '#' + new THREE.Color(w.o.skin || 0xe9c9a6).getHexString();
    const { head: hd } = human(s, { p: w.p, ry: -w.p[0] * 0.15, seed: i + 3, pants: 0x2d3b6e, ...w.o, face: face({ ...w.f, skin: w.f.skin || sk }) });
    if (w.h) hair(hd, w.h, w.o.hair, 0.52, i);
    label(s, w.name, [w.p[0], 0.12, w.p[2] + 0.6], 0.17);
  });
  return { scene: s, camera: cam([0, 3.6, 10.5], [0, 1.25, -0.4], 36), sub: '', post: { ao: 1, bloom: 0, grain: 0.025 } };
}

// ============ Scène : le dragon sur la place au coucher du soleil ============
export function sceneDragonSquare() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = skyTex('#3b4f86', '#ffb27a', '#e88a7a');
  s.fog = new THREE.Fog(0xe0a08a, 12, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), soft(0x9a8f84)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const walls = [0x9aa3ad, 0xb7b3a8, 0x8f9a9a, 0xa9a49a, 0x9ca7b4];
  let x = -7.5;
  for (let i = 0; i < 6; i++) { const w = 2.3 + (i % 3) * 0.6; townHouse(s, x + w / 2, -8, { w, floors: 3 + (i % 2), wall: walls[i % 5], seed: i + 30 }); x += w + 0.05; }
  bareTree(s, [-3.6, 0, -3], 5, 1.0);
  const R = rng(3);
  for (let i = 0; i < 70; i++) part(s, new THREE.CircleGeometry(0.07, 5), soft([0xd9822b, 0xc45a2a, 0xe8a83a][i % 3]), { p: [-4 + R() * 8, 0.01, 3 - R() * 9], r: [-Math.PI / 2, 0, R() * 6], o: 0, shadow: false });
  const d = dragon(s, [0.6, 0.62, -3.2], -0.35); d.scale.setScalar(1.35);
  const { head: hd } = human(s, { p: [-1.4, 0, -0.2], scale: 0.85, ry: Math.PI * 0.8, coat: 0xf2b928, pants: 0x2d3b6e, scarf: 0x1f9e8f, hair: 0xc4552a, hairStyle: 'curly', seed: 11,
    armR: [0.4, 1.35, -0.2], face: face({ mood: 'surprised' }) });
  hd.rotation.x = -0.35;
  const sun = softLight(new THREE.DirectionalLight(0xffb070, 2.4), 2048, 6); sun.position.set(-8, 4, -4); sun.target.position.set(0, 0, -2);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); s.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffe0c8, 1.4); fill.position.set(4, 4, 9); s.add(fill);
  s.add(new THREE.HemisphereLight(0xffc9a8, 0x5a4a5a, 1.2));
  return { scene: s, camera: cam([0.6, 1.3, 8.2], [0, 2.4, -3], 50), sub: 'Il s’était posé <b>sur la place</b>.', post: { ao: 1, bloom: 0.4, grain: 0.03 } };
}

// ============ Scène : le chat et le chien ============
function dog(parent, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const fur = toon(0xd9a066), cream = toon(0xf4e2c4), brown = toon(0x8a5a36);
  part(g, new THREE.SphereGeometry(0.45, 32, 24), fur, { p: [0, 0.55, -0.15], s: [0.95, 1.05, 1.2] });
  part(g, new THREE.SphereGeometry(0.3, 24, 16), cream, { p: [0, 0.6, 0.22], s: [1, 1.3, 0.6], o: 0.02 });
  for (const sx of [-1, 1]) {
    limb(g, [sx * 0.18, 0.55, 0.2], [sx * 0.2, 0.1, 0.32], 0.09, fur, 0.025);
    part(g, new THREE.SphereGeometry(0.12, 16, 12), cream, { p: [sx * 0.2, 0.07, 0.38], s: [1, 0.6, 1.3], o: 0.02 });
    part(g, new THREE.SphereGeometry(0.2, 20, 14), fur, { p: [sx * 0.32, 0.17, -0.25], s: [0.9, 0.75, 1.4], o: 0.025 });
  }
  tube(g, [[0, 0.4, -0.65], [0, 0.6, -0.9], [0.05, 0.95, -0.95]], 0.07, fur, 0.022);
  part(g, new THREE.TorusGeometry(0.24, 0.045, 10, 28), toon(0xc0473a), { p: [0, 1.02, 0.02], r: [Math.PI / 2 - 0.2, 0, 0], o: 0.015 });
  part(g, new THREE.SphereGeometry(0.06, 14, 10), toon(0xe8c24a), { p: [0, 0.94, 0.24], o: 0.012 });
  const hd = head(g, { r: 0.42, skin: 0xd9a066, p: [0, 1.38, 0.05], ears: false,
    face: (f) => { eye(f, -0.3, 0.12, { r: 0.18, look: [0.4, 0.5], pupil: 0.68 }); eye(f, 0.3, 0.12, { r: 0.18, look: [0.4, 0.5], pupil: 0.68 });
      f.arc([-0.38, 0.4], [-0.3, 0.46], [-0.2, 0.4]); f.arc([0.2, 0.4], [0.3, 0.46], [0.38, 0.4]); f.blush(-0.5, -0.12, 0.09); f.blush(0.5, -0.12, 0.09); } });
  hd.rotation.x = -0.3;
  const sn = head(hd, { r: 0.24, skin: 0xf4e2c4, p: [0, -0.16, 0.34], ears: false, o: 0.025,
    face: (f) => { f.ell(0, 0.28, 0.2, 0.13, '#2a1e18'); f.ell(-0.05, 0.33, 0.05, 0.03, '#8a7a70');
      f.path([[0, 0.15], [0, 0.02]], { lw: 0.03 }); f.arc([-0.3, 0.02], [-0.15, -0.12], [0, 0.02], { lw: 0.03 }); f.arc([0, 0.02], [0.15, -0.12], [0.3, 0.02], { lw: 0.03 });
      f.path([[-0.1, -0.05], [0.1, -0.05], [0.12, -0.3], [0, -0.38], [-0.12, -0.3]], { fill: '#f07a8a', lw: 0.025, close: true }); f.path([[0, -0.08], [0, -0.28]], { stroke: '#c0566a', lw: 0.02 }); } });
  sn.scale.set(1.2, 0.85, 1);
  for (const sx of [-1, 1]) part(hd, new THREE.SphereGeometry(0.2, 20, 14), brown, { p: [sx * 0.42, -0.02, -0.05], r: [0, 0, sx * 0.25], s: [0.45, 1.25, 0.8], o: 0.022 });
  return g;
}
export function scenePets() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x2a2018);
  const W = 6, D = 6, H = 3.6, zb = -2.6;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(planks('#9a6a42', W, D))); fl.rotation.x = -Math.PI / 2; fl.position.z = zb + D / 2; fl.receiveShadow = true; s.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat(wallpaper('#c9a86e', '#d8bd88', W, H))); back.position.set(0, H / 2, zb); back.receiveShadow = true; s.add(back);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(D, H), mat(wallpaper('#c9a86e', '#d8bd88', D, H))); m.position.set(sx * W / 2, H / 2, zb + D / 2); m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; s.add(m); }
  part(s, rbox(W, 1.0, 0.05, 0.02), soft(0x8f6a46), { p: [0, 0.5, zb + 0.03], o: 0 });
  // fenêtre ensoleillée
  part(s, new THREE.PlaneGeometry(1.3, 1.5), glow(0xcfe8ff, 1.3), { p: [-1.6, 2.2, zb + 0.01], o: 0, shadow: false });
  for (const [w, h, x, y] of [[1.45, 0.08, 0, 0.78], [1.45, 0.1, 0, -0.78], [0.08, 1.6, -0.69, 0], [0.08, 1.6, 0.69, 0], [0.05, 1.5, 0, 0], [1.3, 0.05, 0, 0.15]])
    part(s, rbox(w, h, 0.08, 0.02), soft(0xf3ede0), { p: [-1.6 + x, 2.2 + y, zb + 0.04], o: 0 });
  // canapé
  const sofa = soft(0x3f6f8f);
  part(s, rbox(2.6, 0.45, 0.95, 0.12), sofa, { p: [0.7, 0.42, zb + 0.6], o: 0 });
  part(s, rbox(2.6, 0.75, 0.28, 0.12), sofa, { p: [0.7, 0.85, zb + 0.2], o: 0 });
  for (const sx of [-1, 1]) part(s, rbox(0.3, 0.75, 0.95, 0.12), sofa, { p: [0.7 + sx * 1.3, 0.6, zb + 0.6], o: 0 });
  part(s, rbox(0.6, 0.45, 0.18, 0.1), soft(0xe8b94a), { p: [1.4, 0.85, zb + 0.42], r: [0.1, -0.2, 0.15], o: 0 });
  // tapis rond
  const rug = canvasTex(512, 512, (g, W2) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#b8463a', '#e8b94a', '#b8463a', '#f1e2c4', '#b8463a', '#e8b94a'][i]; g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2 - i * 36, 0, 7); g.fill(); } });
  part(s, new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }), { p: [0, 0.01, 0.2], r: [-Math.PI / 2, 0, 0], o: 0 });
  // plante, cadre
  part(s, new THREE.CylinderGeometry(0.25, 0.2, 0.45, 24), soft(0xd2693c), { p: [-2.5, 0.23, zb + 0.5], o: 0 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; limb(s, [-2.5, 0.4, zb + 0.5], [-2.5 + Math.cos(a) * 0.35, 1.1 + (i % 3) * 0.12, zb + 0.5 + Math.sin(a) * 0.25], 0.07, soft(0x3f9a4a), 0); }
  part(s, rbox(0.8, 0.6, 0.04, 0.02), soft(0x5a3a22), { p: [0.8, 2.3, zb + 0.03], o: 0 });
  part(s, new THREE.PlaneGeometry(0.68, 0.48), soft(0x9cc2a8), { p: [0.8, 2.3, zb + 0.055], o: 0 });
  const c = cat(s, [1.45, 0.98, zb + 0.6], -0.5); c.scale.setScalar(0.62);
  dog(s, [-0.2, 0, 0.3], 0.55);
  // balle
  part(s, new THREE.SphereGeometry(0.14, 20, 14), toon(0x4fa8d1), { p: [0.7, 0.14, 0.9], o: 0.02 });
  const sun = softLight(new THREE.DirectionalLight(0xffe2b0, 2.6), 2048, 8); sun.position.set(-4, 5, -6); sun.target.position.set(0, 0, 0);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); s.add(sun, sun.target);
  const key = new THREE.DirectionalLight(0xfff0dc, 1.0); key.position.set(3, 4, 6); s.add(key);
  s.add(new THREE.HemisphereLight(0xfff0d8, 0x6a4a30, 1.3));
  return { scene: s, camera: cam([0.4, 1.6, 5.2], [0.3, 1.0, -1.5], 46), sub: 'Le chat ne l’avait <b>jamais</b> aimé.', post: { ao: 1, bloom: 0.35, grain: 0.03 } };
}

// ============ Scène : la vague, le bateau et le requin ============
export function boat(parent, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const sh = new THREE.Shape();
  sh.moveTo(-1.5, 0.75); sh.lineTo(1.7, 0.95); sh.quadraticCurveTo(1.3, 0.1, 0.6, 0.0); sh.lineTo(-1.2, 0.05); sh.quadraticCurveTo(-1.5, 0.2, -1.5, 0.75);
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 });
  hull.translate(0, 0, -0.55); hull.computeVertexNormals();
  part(g, hull, toon(0xc0473a), { r: [0, Math.PI / 2, 0], o: 0.03 });
  part(g, rbox(1.25, 0.08, 3.3, 0.03), toon(0xf3ede0), { p: [0, 0.78, 0.1], o: 0.02 });
  part(g, rbox(0.9, 0.75, 0.9, 0.06), toon(0xf3ede0), { p: [0, 1.2, -0.55], o: 0.025 });
  part(g, rbox(1.0, 0.1, 1.0, 0.03), toon(0x2f6fd6), { p: [0, 1.62, -0.55], o: 0.02 });
  part(g, new THREE.PlaneGeometry(0.5, 0.3), soft(0x9cc8e8), { p: [0, 1.3, -0.09], o: 0 });
  limb(g, [0, 1.6, -0.55], [0, 2.7, -0.55], 0.035, toon(0x6b4426), 0.015);
  part(g, new THREE.PlaneGeometry(0.4, 0.25), toon(0xf2b928, { side: THREE.DoubleSide }), { p: [0.2, 2.58, -0.55], o: 0.01 });
  for (const sx of [-1, 1]) part(g, new THREE.TorusGeometry(0.16, 0.05, 10, 20), toon(0xf3ede0), { p: [sx * 0.66, 0.6, 0.4], r: [0, Math.PI / 2, 0], o: 0.015 });
  return g;
}
function shark(parent, p, rot) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...rot); parent.add(g);
  const body = toon(0x6f8fa8), belly = toon(0xf1ede4);
  const prof = [[0.001, -2.0], [0.18, -1.8], [0.45, -1.2], [0.66, -0.4], [0.72, 0.2], [0.62, 0.6], [0.001, 0.75]].map(([r, y]) => new THREE.Vector2(r, y));
  part(g, new THREE.LatheGeometry(prof, 40), body, { r: [Math.PI / 2, 0, 0], o: 0.035 });
  part(g, new THREE.SphereGeometry(0.55, 28, 18), belly, { p: [0, -0.32, -0.35], s: [1, 0.55, 2.0], o: 0 });
  const hd = head(g, {
    r: 0.66, skin: 0x6f8fa8, p: [0, 0.05, 0.78], ears: false, o: 0.035,
    face: (f) => {
      for (const sx of [-1, 1]) { eye(f, sx * 0.42, 0.28, { r: 0.13, look: [-sx * 0.5, 0.2], pupil: 0.7 }); f.path([[sx * 0.58, 0.48], [sx * 0.28, 0.4]], { lw: 0.045 }); }
      const N = 26, up = [], lo = [];
      for (let i = 0; i <= N; i++) { const u = -0.7 + (1.4 * i) / N, c = Math.cos((u / 0.7) * Math.PI / 2); up.push([u, -0.02 - 0.08 * c]); lo.push([u, -0.02 - 0.55 * c]); }
      f.path([...up, ...lo.slice().reverse()], { fill: '#7a2230', lw: 0.035, close: true });
      f.ell(0, -0.42, 0.22, 0.08, '#e8737a');
      for (let i = 1; i < N - 1; i += 2) {
        f.path([up[i], up[i + 2] || up[i + 1], [(up[i][0] + (up[i + 2] || up[i + 1])[0]) / 2, up[i + 1][1] - 0.11]], { fill: '#ffffff', lw: 0.012, close: true });
        f.path([lo[i], lo[i + 2] || lo[i + 1], [(lo[i][0] + (lo[i + 2] || lo[i + 1])[0]) / 2, lo[i + 1][1] + 0.11]], { fill: '#ffffff', lw: 0.012, close: true });
      }
    },
  });
  hd.scale.set(1, 0.95, 0.75);
  const fin = (pts, mat2, pp, rr, d = 0.1) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); pts.slice(1).forEach((q) => sh.lineTo(...q)); sh.closePath();
    const ge = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); ge.translate(0, 0, -d / 2); part(g, ge, mat2, { p: pp, r: rr, o: 0.025 }); };
  fin([[0, 0], [0.75, -0.1], [0.1, 0.85]], body, [0, 0.6, -0.3], [0, -Math.PI / 2, 0]);
  fin([[0, 0], [0.5, 0.75], [0.25, 0.05], [0.55, -0.7]], body, [0, 0, -2.0], [0, -Math.PI / 2, 0]);
  for (const sx of [-1, 1]) fin([[0, 0], [0.75, -0.35], [0.2, 0.25]], body, [sx * 0.6, -0.3, 0.1], [0.3, sx > 0 ? 0 : Math.PI, -0.3], 0.07);
  return g;
}
export function sceneTsunami() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = skyTex('#2f4054', '#c9d6d6', '#6f8696');
  s.fog = new THREE.Fog(0x8fa4ae, 25, 90);
  // océan stylisé : petites vagues, couleur par hauteur
  const sea = new THREE.PlaneGeometry(160, 160, 220, 220); sea.rotateX(-Math.PI / 2);
  const pos = sea.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = 0.18 * Math.sin(x * 0.9 + z * 0.4) + 0.12 * Math.sin(z * 1.3 - x * 0.5) + 0.06 * Math.sin(x * 2.7 + z * 2.1);
    pos.setY(i, y);
    const c = new THREE.Color(0x1f6f8a).lerp(new THREE.Color(0x5fc0cc), THREE.MathUtils.clamp((y + 0.3) / 0.7, 0, 1));
    col.push(c.r, c.g, c.b);
  }
  sea.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sea.computeVertexNormals();
  const seaM = new THREE.Mesh(sea, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); seaM.receiveShadow = true; s.add(seaM);
  // la vague géante : profil enroulé balayé sur la largeur
  const prof = [[6, 0], [2, 0.8], [-1, 3], [-3, 6.5], [-3.8, 9.5], [-3.2, 11.6], [-1.8, 12.4], [-0.4, 12.0], [0.4, 11.0], [0.5, 10.2]];
  const NX = 80, NP = prof.length, wv = [], wc = [], idx = [];
  const curve = new THREE.CatmullRomCurve3(prof.map(([z, y]) => new THREE.Vector3(0, y, z)));
  const cp = curve.getPoints(60);
  for (let i = 0; i <= NX; i++) {
    const x = -40 + (80 * i) / NX, hk = 1.35 + 0.45 * Math.cos((x / 40) * Math.PI * 0.6) + 0.05 * Math.sin(x * 0.7);
    cp.forEach((q, j) => {
      wv.push(x + Math.sin(j * 0.3 + x * 0.2) * 0.15, q.y * hk, -20 + q.z * hk);
      const t = j / (cp.length - 1);
      const c = new THREE.Color(0x14566e).lerp(new THREE.Color(0x7fd8dc), Math.min(1, t * 1.25)); wc.push(c.r, c.g, c.b);
    });
  }
  const NPp = cp.length;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NPp - 1; j++) { const a = i * NPp + j, b = a + NPp; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); wg.setIndex(idx); wg.computeVertexNormals();
  const wave = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })); s.add(wave);
  // écume : grappes blanches le long de la crête et au pied
  const R = rng(17), foam = toon(0xf6fbfb);
  for (let i = 0; i < 90; i++) {
    const x = -30 + R() * 60, hk = 1.35 + 0.45 * Math.cos((x / 40) * Math.PI * 0.6);
    const crest = i % 3 !== 0;
    const q = crest ? cp[50 + Math.floor(R() * 10)] : cp[Math.floor(R() * 6)];
    part(s, new THREE.SphereGeometry(0.35 + R() * 0.6, 14, 10), foam, { p: [x, q.y * hk + (R() - 0.5) * 0.4, -20 + q.z * hk + (R() - 0.5) * 0.6], o: 0.03, shadow: false });
  }
  // embruns
  for (let i = 0; i < 40; i++) part(s, new THREE.SphereGeometry(0.06 + R() * 0.08, 8, 6), foam, { p: [-8 + R() * 16, 10 + R() * 9, -18 + R() * 4], o: 0, shadow: false });
  // bateau + pêcheur
  const b = boat(s, [0.6, -0.05, -1.2], 0.5); b.rotation.z = 0.06; b.rotation.x = -0.05;
  const { head: fh } = human(b, { p: [0.05, 0.8, 0.55], ry: Math.PI, scale: 0.7, coat: 0xf2b928, pants: 0x2d3b6e, hair: 0x5a3a24, hairStyle: 'none', seed: 4,
    armL: [-0.45, 1.25, 0.1], armR: [0.45, 1.25, 0.1], face: face({ mood: 'scared', look: [0, 0.6] }) });
  part(fh, new THREE.SphereGeometry(0.56, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), toon(0xf2b928), { r: [-0.3, 0, 0], o: 0.03 });
  fh.rotation.y = Math.PI; fh.rotation.x = 0.2;
  // le requin qui jaillit
  shark(s, [-0.7, 1.3, 2.4], [-0.7, 0.45, 0.15]).scale.setScalar(0.8);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; part(s, new THREE.SphereGeometry(0.12 + R() * 0.12, 10, 8), foam, { p: [-0.9 + Math.cos(a) * 0.9, 0.15 + R() * 0.25, 3.3 + Math.sin(a) * 0.6], o: 0.015, shadow: false }); }
  const sun = softLight(new THREE.DirectionalLight(0xfff4e0, 2.0), 2048, 6); sun.position.set(6, 10, 8); sun.target.position.set(0, 0, -2);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); s.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xbfe8ff, 1.2); rim.position.set(-4, 6, -20); s.add(rim);
  s.add(new THREE.HemisphereLight(0xd8e6ee, 0x2a4a5a, 1.4));
  return { scene: s, camera: cam([1.2, 1.4, 10.5], [0.3, 6.0, -10], 60), sub: 'Il n’était <b>pas seul</b> dans l’eau.',
    banner: ['CE JOUR-LÀ', 'LA MER A DIT NON'], post: { ao: 0, bloom: 0.3, grain: 0.03 } };
}

// ============ Scène : la fusée, l'astéroïde et la Terre ============
function earthTex() {
  return canvasTex(2048, 1024, (g, W, H) => {
    g.fillStyle = '#2f7fd0'; g.fillRect(0, 0, W, H);
    const R = rng(8);
    const blob = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = r * (0.75 + R() * 0.45); g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); } g.fill(); };
    for (let i = 0; i < 9; i++) { const x = R() * W, y = H * 0.2 + R() * H * 0.6, r = 60 + R() * 110; blob(x, y, r, '#5fae5a'); blob(x + 20, y + 10, r * 0.55, '#8cc46a'); if (R() < 0.4) blob(x - 30, y + 20, r * 0.35, '#e0c787'); }
    g.fillStyle = '#f4f8fb'; g.fillRect(0, 0, W, H * 0.06); g.fillRect(0, H * 0.94, W, H * 0.06);
    g.globalAlpha = 0.85; for (let i = 0; i < 26; i++) blob(R() * W, H * 0.1 + R() * H * 0.8, 20 + R() * 45, '#ffffff'); g.globalAlpha = 1;
  });
}
function rocket(parent, p, rot) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...rot); parent.add(g);
  const prof = [[0.001, -1.0], [0.55, -0.95], [0.62, -0.4], [0.6, 0.4], [0.45, 1.0], [0.2, 1.4], [0.001, 1.55]].map(([r, y]) => new THREE.Vector2(r, y));
  part(g, new THREE.LatheGeometry(prof, 48), toon(0xf3efe6), { o: 0.035 });
  part(g, new THREE.SphereGeometry(0.47, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.32), toon(0xd8443a), { p: [0, 0.58, 0], s: [1, 1.35, 1], o: 0.03 });
  part(g, new THREE.CylinderGeometry(0.63, 0.63, 0.12, 40), toon(0xd8443a), { p: [0, -0.15, 0], o: 0.02 });
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.55, -0.55); sh.lineTo(0.55, -0.9); sh.lineTo(0, -0.6); sh.closePath();
    const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); ge.translate(0.5, -0.2, -0.04);
    const f = new THREE.Group(); f.rotation.y = (i / 3) * Math.PI * 2 + 0.6; g.add(f);
    part(f, ge, toon(0xd8443a), { o: 0.025 });
  }
  // hublot avec le pilote
  const port = new THREE.Group(); port.position.set(0, 0.35, 0.56); port.rotation.x = -0.12; g.add(port);
  part(port, new THREE.TorusGeometry(0.3, 0.06, 12, 32), toon(0x9aa3ad), { o: 0.02 });
  part(port, new THREE.CircleGeometry(0.3, 32), soft(0x1a2a48), { p: [0, 0, -0.03], o: 0 });
  const pilot = head(port, { r: 0.2, skin: 0xe9c9a6, p: [0, -0.02, 0.0], ears: false, o: 0.015, face: face({ mood: 'angry', look: [0.3, 0.3] }) });
  part(pilot, new THREE.SphereGeometry(0.21, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), toon(0xc4552a), { r: [-0.3, 0, 0], o: 0.01 });
  part(port, new THREE.CircleGeometry(0.3, 32), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.18, roughness: 0.1 }), { p: [0, 0, 0.05], o: 0 });
  // flamme
  part(g, new THREE.ConeGeometry(0.42, 1.4, 24), glow(0xff7a2a, 3), { p: [0, -1.65, 0], r: [Math.PI, 0, 0], o: 0, shadow: false });
  part(g, new THREE.ConeGeometry(0.24, 0.9, 20), glow(0xfff0a0, 5), { p: [0, -1.45, 0], r: [Math.PI, 0, 0], o: 0, shadow: false });
  return g;
}
function asteroid(parent, p, rad, seed) {
  const ge = new THREE.IcosahedronGeometry(rad, 5), pos = ge.attributes.position, R = rng(seed);
  const bumps = Array.from({ length: 14 }, () => [new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.2 + R() * 0.35, (R() < 0.6 ? -1 : 1) * (0.06 + R() * 0.12)]);
  const col = [];
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i), n = v.clone().normalize();
    let d = 0, dark = 0;
    for (const [c, w, a] of bumps) { const k = Math.max(0, 1 - n.distanceTo(c) / w); d += a * k * k; if (a < 0) dark += k * 0.5; }
    v.multiplyScalar(1 + d); pos.setXYZ(i, v.x, v.y, v.z);
    const cc = new THREE.Color(0x9a8672).lerp(new THREE.Color(0x5a4a3e), Math.min(1, dark)); col.push(cc.r, cc.g, cc.b);
  }
  ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.computeVertexNormals();
  return part(parent, ge, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(0xffffff).gradientMap }), { p, o: 0.05 });
}
export function sceneSpace() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = canvasTex(512, 1024, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#070a1a'); gr.addColorStop(1, '#141c3c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (const [x, y, r, c] of [[120, 300, 260, 'rgba(120,70,170,0.25)'], [420, 620, 220, 'rgba(40,110,170,0.22)']]) { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    const R = rng(5); for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const r = R() < 0.06 ? 2.2 : 0.9; g.beginPath(); g.arc(R() * W, R() * H, r, 0, 7); g.fill(); }
  });
  // la Terre
  const earth = new THREE.Group(); earth.position.set(0, -9.2, -6); s.add(earth);
  part(earth, new THREE.SphereGeometry(7, 96, 64), new THREE.MeshToonMaterial({ map: earthTex(), gradientMap: toon(0xffffff).gradientMap }), { r: [0.35, -1.2, 0.2], o: 0.06, shadow: false });
  const atm = new THREE.Mesh(new THREE.SphereGeometry(7.45, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f = pow(1.0 - abs(dot(n, v)), 2.5); gl_FragColor = vec4(vec3(0.35,0.7,1.0)*f*1.6, f); }',
  })); earth.add(atm);
  // astéroïde menaçant + débris
  const a = asteroid(s, [1.5, 4.3, -4], 1.5, 3);
  for (let i = 0; i < 5; i++) asteroid(s, [2.8 - i * 0.6, 6.4 - i * 0.2, -6 - i], 0.18 + (i % 3) * 0.08, 10 + i);
  for (let i = 0; i < 4; i++) tube(s, [[2.6 + i * 0.25, 5.4 + i * 0.3, -4.2], [3.6 + i * 0.3, 6.4 + i * 0.35, -4.4]], 0.02, glow(0xffffff, 0.6), 0, false);
  rocket(s, [-0.5, 1.1, 0], [0.15, 0.35, -0.55]).scale.setScalar(0.62);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.8); sun.position.set(-8, 4, 5); s.add(sun);
  s.add(new THREE.HemisphereLight(0x6d7fbf, 0x0a0a18, 0.9));
  return { scene: s, camera: cam([0, 1.4, 9], [0.2, 1.6, -3], 52), sub: 'Il restait <b>trois minutes</b>.', post: { ao: 0, bloom: 0.55, grain: 0.03 } };
}
