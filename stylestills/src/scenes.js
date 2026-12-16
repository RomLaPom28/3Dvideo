import * as THREE from 'three';
import { part, limb, tube, toon, soft, flat, head, eye, rng } from './lib.js';
import {
  INK, human, humanFace, room, windowFrame, wallClock, calendar, pendantLamp, tree, skyTex, cloud, canvasTex, rbox, shade,
} from './build.js';

const cam = (pos, look, fov = 42) => {
  const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 200);
  c.position.set(...pos); c.lookAt(...look); return c;
};
function sun(scene, pos, color = 0xfff0d8, intensity = 2.2, target = [0, 0, 0], size = 8) {
  const d = new THREE.DirectionalLight(color, intensity);
  d.position.set(...pos); d.target.position.set(...target);
  d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 60 });
  d.shadow.bias = -0.0015; d.shadow.normalBias = 0.05;
  scene.add(d, d.target); return d;
}

// ============ 1. Personnage : Jules dans sa cuisine ============
export function sceneHero() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x2a2018);
  room(s, { w: 7, d: 8, wall: 0xd8ae6a, floor: '#9a6438' });
  // lambris bas
  part(s, rbox(7, 1.1, 0.08, 0.02), soft(0xa8763f), { p: [0, 0.55, -3.96], o: 0 });
  part(s, rbox(7, 0.08, 0.14, 0.02), soft(0x6e4523), { p: [0, 1.12, -3.94], o: 0 });
  windowFrame(s, { p: [-1.5, 2.35, -3.95], w: 1.3, h: 1.5, glass: 0x23356a, curtains: 0xc0473a });
  // lune et étoiles dans la vitre
  part(s, new THREE.CircleGeometry(0.16, 32), flat(0xfff3c4), { p: [-1.85, 2.75, -3.92], o: 0, shadow: false });
  wallClock(s, [0.9, 3.05, -3.93], [7, 35]);
  calendar(s, [1.95, 2.3, -3.94], 'DÉC.', '16');
  // cadre photo
  part(s, rbox(0.62, 0.78, 0.05, 0.02), toon(0x5a3a22), { p: [0.15, 2.15, -3.95], o: 0.02 });
  part(s, new THREE.PlaneGeometry(0.48, 0.62), soft(0x8fb3c9), { p: [0.15, 2.15, -3.92], o: 0 });
  // table, chaises, bols
  const wood = toon(0xb98250);
  part(s, rbox(2.2, 0.12, 1.2, 0.04), wood, { p: [1.6, 1.05, -1.4], o: 0.025 });
  for (const [x, z] of [[0.6, -0.9], [2.6, -0.9], [0.6, -1.9], [2.6, -1.9]]) limb(s, [x, 0, z], [x, 1.0, z], 0.06, wood, 0.02);
  part(s, rbox(2.25, 0.05, 1.25, 0.02), toon(0xe8735a), { p: [1.6, 1.13, -1.4], o: 0 });
  for (const x of [1.1, 2.1]) {
    part(s, new THREE.SphereGeometry(0.22, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(0xf08a3c, { side: THREE.DoubleSide }), { p: [x, 1.36, -1.3], o: 0.02 });
  }
  part(s, rbox(0.9, 1.0, 0.9, 0.05), wood, { p: [2.6, 0.5, -2.6], o: 0.02 });
  pendantLamp(s, [1.4, 3.1, -1.3], 0xffc27a, 22);
  // héros
  human(s, {
    p: [0, 0, 0.3], ry: 0.15, coat: 0xf2b928, pants: 0x2d3b6e, scarf: 0x1f9e8f, hair: 0xd4622a, hairStyle: 'curly', seed: 11,
    armR: [0.55, 1.55, 0.25], armL: [-0.42, 0.55, 0.12],
    face: humanFace({ look: [0.15, 0.1], mood: 'smile' }),
  });
  s.add(new THREE.HemisphereLight(0xffe2b8, 0x5a3a24, 1.4));
  sun(s, [3, 6, 6], 0xffe8c8, 1.8, [0, 1, -1], 6);
  return { scene: s, camera: cam([0.1, 1.55, 4.9], [0.05, 1.3, 0], 44), sub: 'Moi, c’est Jules.' };
}

// ============ 2. Chat : sur le rebord de la fenêtre ============
export function cat(parent, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const fur = toon(0xec8a3a), cream = toon(0xf7e6c8), pink = toon(0xf2a0a8);
  part(g, new THREE.SphereGeometry(0.5, 40, 28), fur, { p: [0, 0.5, -0.05], s: [1, 1.08, 0.95] });
  part(g, new THREE.SphereGeometry(0.33, 32, 20), cream, { p: [0, 0.55, 0.3], s: [1, 1.2, 0.6], o: 0.02 });
  // pattes avant
  for (const sx of [-1, 1]) {
    limb(g, [sx * 0.17, 0.6, 0.22], [sx * 0.17, 0.1, 0.36], 0.09, fur, 0.025);
    part(g, new THREE.SphereGeometry(0.12, 20, 14), cream, { p: [sx * 0.18, 0.06, 0.42], s: [1, 0.6, 1.2], o: 0.02 });
    part(g, new THREE.SphereGeometry(0.2, 24, 16), fur, { p: [sx * 0.33, 0.14, 0.05], s: [0.9, 0.7, 1.4], o: 0.025 });
  }
  // queue enroulée
  tube(g, [[0.25, 0.12, -0.4], [0.62, 0.1, -0.15], [0.66, 0.12, 0.25], [0.35, 0.1, 0.5], [0.0, 0.1, 0.55]], 0.09, fur, 0.025);
  // tête
  const r = 0.46;
  const hd = head(g, {
    r, skin: 0xec8a3a, p: [0, 1.25, 0.08], ears: false,
    face: (f) => {
      // rayures du front
      for (const [lo, w] of [[-0.2, 0.06], [0, 0.07], [0.2, 0.06]]) f.path([[lo, 0.95], [lo * 0.8, 0.55]], { stroke: '#b85d1e', lw: w });
      // museau crème
      f.ell(0, -0.25, 0.42, 0.26, '#f7e6c8');
      eye(f, -0.34, 0.1, { r: 0.26, look: [0.25, 0.15], pupil: 0.62 });
      eye(f, 0.34, 0.1, { r: 0.26, look: [0.25, 0.15], pupil: 0.62 });
      f.path([[-0.09, -0.12], [0.09, -0.12], [0, -0.2]], { fill: '#e86f86', lw: 0.025, close: true });
      f.arc([0, -0.2], [-0.05, -0.32], [-0.13, -0.27], { lw: 0.028 });
      f.arc([0, -0.2], [0.05, -0.32], [0.13, -0.27], { lw: 0.028 });
      for (const sx of [-1, 1]) for (const dy of [-0.02, -0.12]) f.path([[sx * 0.4, -0.2 + dy * 0.5], [sx * 0.85, -0.12 + dy]], { lw: 0.014 });
      f.blush(-0.55, -0.16, 0.09); f.blush(0.55, -0.16, 0.09);
    },
  });
  for (const sx of [-1, 1]) {
    const e = part(hd, new THREE.ConeGeometry(0.17, 0.32, 24), toon(0xec8a3a), { p: [sx * 0.27, 0.37, -0.02], r: [0, 0, -sx * 0.45], o: 0.025 });
    part(e, new THREE.ConeGeometry(0.09, 0.2, 16), pink, { p: [0, -0.02, 0.07], o: 0 });
  }
  return g;
}
export function sceneCat() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x3b2d22);
  room(s, { w: 6, d: 6, wall: 0x7f9c8c, floor: '#93613a' });
  // grande fenêtre ensoleillée
  windowFrame(s, { p: [0, 2.2, -2.95], w: 2.2, h: 2.2, glass: 0xa9d6ee, curtains: 0xe7c35a });
  // vue extérieure : toits
  for (let i = 0; i < 4; i++) part(s, new THREE.PlaneGeometry(0.5, 0.5 + (i % 2) * 0.3), soft(0x9aa6b3), { p: [-0.8 + i * 0.55, 1.4 + (i % 2) * 0.15, -2.97], o: 0 });
  // rebord / banquette
  part(s, rbox(2.8, 0.9, 1.0, 0.06), toon(0xc98f5a), { p: [0, 0.45, -2.4], o: 0.025 });
  part(s, rbox(2.6, 0.22, 0.95, 0.1), toon(0xc0473a), { p: [0, 1.0, -2.35], o: 0.025 });
  part(s, rbox(0.7, 0.55, 0.25, 0.12), toon(0xf1d9a8), { p: [-0.95, 1.38, -2.6], r: [0, 0.2, 0.1], o: 0.02 });
  // plante
  part(s, new THREE.CylinderGeometry(0.2, 0.15, 0.35, 24), toon(0xd2693c), { p: [1.05, 1.28, -2.45], o: 0.02 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    limb(s, [1.05, 1.4, -2.45], [1.05 + Math.cos(a) * 0.28, 1.85 + (i % 3) * 0.08, -2.45 + Math.sin(a) * 0.2], 0.06, toon(0x3f9a4a), 0.02);
  }
  // pelote de laine
  part(s, new THREE.SphereGeometry(0.14, 24, 16), toon(0x4f7fd1), { p: [0.75, 1.25, -2.1], o: 0.02 });
  cat(s, [-0.05, 1.11, -2.35], 0.15);
  s.add(new THREE.HemisphereLight(0xdff2ff, 0x6a4a30, 1.2));
  sun(s, [-1.2, 5, -8], 0xffe0a8, 3.2, [0, 1, -2], 4); // contre-jour par la fenêtre
  sun(s, [2, 3, 5], 0xfff2dd, 1.2, [0, 1, -2], 4);
  return { scene: s, camera: cam([0.25, 1.95, 1.7], [0, 1.65, -2.4], 46), sub: 'Le chat savait tout.' };
}

// ============ 3. Dragon : sur la colline au-dessus du village ============
export function dragon(parent, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const sk = toon(0x58b05a), belly = toon(0xf3dc8e), horn = toon(0xf6ecd2), wing = toon(0x8a4fc2, { side: THREE.DoubleSide });
  part(g, new THREE.SphereGeometry(0.9, 40, 28), sk, { p: [0, 0.95, 0], s: [1, 1.05, 0.9] });
  part(g, new THREE.SphereGeometry(0.62, 32, 20), belly, { p: [0, 0.9, 0.42], s: [1, 1.2, 0.55], o: 0.025 });
  for (const sx of [-1, 1]) {
    part(g, new THREE.SphereGeometry(0.34, 24, 16), sk, { p: [sx * 0.55, 0.25, 0.25], s: [0.9, 0.7, 1.3] });
    for (let k = -1; k <= 1; k++) part(g, new THREE.ConeGeometry(0.05, 0.12, 10), horn, { p: [sx * 0.55 + k * 0.1, 0.12, 0.66], r: [Math.PI / 2, 0, 0], o: 0.012 });
    limb(g, [sx * 0.6, 1.25, 0.3], [sx * 0.62, 0.95, 0.75], 0.12, sk);
    // ailes
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(1.25, 0.95); sh.quadraticCurveTo(1.15, 0.45, 1.3, 0.1);
    sh.quadraticCurveTo(1.0, 0.05, 0.95, -0.25); sh.quadraticCurveTo(0.7, -0.1, 0.55, -0.45); sh.quadraticCurveTo(0.35, -0.2, 0, 0);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    part(g, wg, wing, { p: [sx * 0.35, 1.45, -0.4], r: [0.25, sx > 0 ? 0.35 : Math.PI - 0.35, 0], s: [1.5, 1.5, 1], o: 0.03 });
  }
  // queue et piques
  tube(g, [[0, 0.4, -0.6], [0.5, 0.2, -1.2], [1.3, 0.15, -1.1], [1.8, 0.35, -0.5]], 0.32, sk, 0.035);
  for (let i = 0; i < 6; i++) {
    const a = 1.1 - i * 0.38;
    part(g, new THREE.ConeGeometry(0.11, 0.26, 4), toon(0x8a4fc2), { p: [0, 0.95 + Math.sin(a) * 0.95, Math.cos(a) * -0.86], r: [-Math.cos(a) * 0.9 - 0.5, 0, 0], o: 0.02 });
  }
  // tête
  const hd = head(g, {
    r: 0.66, skin: 0x58b05a, p: [0, 2.35, 0.15], ears: false,
    face: (f) => {
      eye(f, -0.36, 0.12, { r: 0.24, look: [0.2, 0.1], pupil: 0.55 });
      eye(f, 0.36, 0.12, { r: 0.24, look: [0.2, 0.1], pupil: 0.55 });
      f.path([[-0.58, 0.48], [-0.2, 0.42]], { lw: 0.05 });
      f.path([[0.2, 0.42], [0.58, 0.5]], { lw: 0.05 });
      f.blush(-0.62, -0.18, 0.1); f.blush(0.62, -0.18, 0.1);
      for (let i = 0; i < 5; i++) f.ell(-0.5 + i * 0.25, 0.85, 0.07, 0.05, '#4a9a4c');
    },
  });
  const sn = head(hd, {
    r: 0.36, skin: 0x6cc06a, p: [0, -0.28, 0.5], ears: false, o: 0.03,
    face: (f) => {
      f.ell(-0.22, 0.3, 0.06, 0.09, INK); f.ell(0.22, 0.3, 0.06, 0.09, INK);
      f.arc([-0.55, -0.12], [0, -0.45], [0.55, -0.12], { lw: 0.045 });
      f.path([[0.22, -0.3], [0.3, -0.3], [0.26, -0.46]], { fill: '#ffffff', lw: 0.02, close: true });
    },
  });
  sn.scale.set(1.25, 0.8, 1);
  for (const sx of [-1, 1]) {
    part(hd, new THREE.ConeGeometry(0.11, 0.42, 20), horn, { p: [sx * 0.32, 0.6, -0.15], r: [-0.4, 0, -sx * 0.35], o: 0.025 });
    part(hd, new THREE.ConeGeometry(0.14, 0.3, 20), sk, { p: [sx * 0.66, 0.15, -0.05], r: [0, 0, -sx * 1.25], s: [1, 1, 0.4], o: 0.025 });
  }
  return g;
}
function house(parent, p, { w = 1.4, h = 1.3, d = 1.2, wall = 0xf2e6cf, roof = 0xb8463a, ry = 0, o = 0.025 }) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  part(g, rbox(w, h, d, 0.05), toon(wall), { p: [0, h / 2, 0], o });
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.12, 0); sh.lineTo(0, h * 0.6); sh.lineTo(w / 2 + 0.12, 0); sh.closePath();
  part(g, new THREE.ExtrudeGeometry(sh, { depth: d + 0.2, bevelEnabled: false }), toon(roof), { p: [0, h, -d / 2 - 0.1], o });
  part(g, rbox(0.28, 0.42, 0.04, 0.02), toon(0x6b4426), { p: [0, 0.21, d / 2 + 0.01], o: 0 });
  for (const sx of [-1, 1]) part(g, rbox(0.26, 0.26, 0.04, 0.02), flat(0xffd98a), { p: [sx * w * 0.28, h * 0.62, d / 2 + 0.01], o: 0.01 });
  return g;
}
export function sceneDragon() {
  const s = new THREE.Scene();
  s.background = skyTex('#5fa8e0', '#ffe2b0', '#a9d4ef');
  s.fog = new THREE.Fog(0xcfe3ee, 18, 60);
  // colline
  const hill = new THREE.Mesh(new THREE.SphereGeometry(14, 64, 32), soft(0x7cbf5a));
  hill.position.set(0, -13.2, 0); hill.receiveShadow = true; s.add(hill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), soft(0x8ccb64));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -3; ground.receiveShadow = true; s.add(ground);
  // village en contrebas
  const R = rng(5);
  const roofs = [0xb8463a, 0x3f5f8f, 0xb8463a, 0x6b4f8f, 0xc47a2c];
  for (let i = 0; i < 14; i++) {
    const x = -9 + (i % 7) * 3 + R() * 1.2, z = -16 - Math.floor(i / 7) * 4 - R() * 2;
    house(s, [x, -3, z], { w: 1.6 + R(), h: 1.4 + R() * 1.6, roof: roofs[i % 5], ry: R() - 0.5 });
  }
  part(s, new THREE.ConeGeometry(0.6, 3, 8), toon(0x3f5f8f), { p: [1.5, 2.2, -22], o: 0.03 });
  part(s, rbox(1.2, 3.4, 1.2, 0.05), toon(0xe9dcc2), { p: [1.5, -1.3, -22], o: 0.03 });
  for (let i = 0; i < 8; i++) tree(s, [-12 + i * 3.4 + R() * 1.5, -3, -12 - R() * 4], { h: 1.6, crown: 0.9, color: [0x4e9a46, 0x66ad4a][i % 2], seed: 20 + i });
  tree(s, [-2.4, 0.15, -2.6], { h: 1.6, crown: 0.75, seed: 4, color: 0x4f9e48 });
  cloud(s, [-3.5, 8.5, -14], 1.3, 2); cloud(s, [4, 10.5, -20], 1.6, 3);
  dragon(s, [0.2, 0.62, 0], -0.25);
  // fleurs
  for (let i = 0; i < 14; i++) {
    const a = R() * 6.28, d = 1.6 + R() * 1.8;
    part(s, new THREE.SphereGeometry(0.06, 10, 8), toon([0xffffff, 0xf2c94c, 0xe86f86][i % 3]), { p: [Math.cos(a) * d, 0.8 - d * d * 0.035, Math.sin(a) * d + 0.5], o: 0.01 });
  }
  s.add(new THREE.HemisphereLight(0xcfe8ff, 0x5d8a3a, 1.3));
  sun(s, [5, 9, 6], 0xfff0d0, 2.6, [0, 1, 0], 5);
  return { scene: s, camera: cam([0.3, 2.3, 6.4], [0, 1.9, -2], 46), sub: 'Il gardait la colline.' };
}

// ============ 4. Monstre : dans l'embrasure de la porte ============
export function sceneMonster() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x0b0d18);
  const { back } = room(s, { w: 6, d: 7, h: 4, wall: 0x3a4a78, floor: '#5a4a5c' });
  // porte ouverte : trou noir dans le mur + chambranle
  const dw = 1.5, dh = 2.9, dx = -0.9, dz = -3.5;
  part(s, new THREE.PlaneGeometry(dw, dh), flat(0x05060a), { p: [dx, dh / 2, dz + 0.005], o: 0, shadow: false });
  const fr = toon(0xdcd3c0);
  part(s, rbox(0.14, dh + 0.1, 0.16, 0.03), fr, { p: [dx - dw / 2 - 0.07, dh / 2, dz + 0.05], o: 0.02 });
  part(s, rbox(0.14, dh + 0.1, 0.16, 0.03), fr, { p: [dx + dw / 2 + 0.07, dh / 2, dz + 0.05], o: 0.02 });
  part(s, rbox(dw + 0.28, 0.14, 0.16, 0.03), fr, { p: [dx, dh + 0.04, dz + 0.05], o: 0.02 });
  // battant entrouvert
  part(s, rbox(0.08, dh - 0.05, dw * 0.9, 0.03), toon(0xcfc2a8), { p: [dx + dw / 2 + 0.05, dh / 2, dz + dw * 0.45], r: [0, 0.15, 0], o: 0.02 });
  // le monstre
  const m = new THREE.Group(); m.position.set(dx, 0, dz - 0.35); s.add(m);
  const fur = toon(0x1f1c26);
  part(m, new THREE.SphereGeometry(0.75, 32, 24), fur, { p: [0, 1.5, -0.2], s: [0.95, 1.5, 0.7], o: 0.035 });
  const R = rng(9);
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, y = 0.6 + R() * 2.1;
    part(m, new THREE.SphereGeometry(0.18 + R() * 0.14, 12, 10), fur, { p: [Math.cos(a) * 0.6, y, Math.sin(a) * 0.35 - 0.1], o: 0.03 });
  }
  // bras qui agrippent le chambranle
  for (const sx of [-1, 1]) {
    const hx = sx * (dw / 2 + 0.12);
    tube(m, [[sx * 0.45, 2.45, 0], [sx * 0.75, 2.6, 0.2], [hx, 2.35, 0.45]], 0.13, fur, 0.03, false);
    part(m, new THREE.SphereGeometry(0.15, 16, 12), fur, { p: [hx, 2.33, 0.45], o: 0.03 });
    for (let k = 0; k < 4; k++) {
      part(m, new THREE.ConeGeometry(0.035, 0.32, 8), toon(0xe9e2cf), { p: [hx + sx * 0.04, 2.45 - k * 0.1, 0.62], r: [0.3, 0, sx * (1.9 + k * 0.08)], o: 0.012 });
    }
  }
  const hd = head(m, {
    r: 0.62, skin: 0x1d1a24, p: [0, 2.2, 0.15], ears: false, o: 0.04,
    face: (f) => {
      const glow = { white: '#ffe066', pupil: '#ff9a1f' };
      // yeux en amande, lumineux
      for (const sx of [-1, 1]) {
        f.path([[sx * 0.12, 0.25], [sx * 0.32, 0.36], [sx * 0.55, 0.3], [sx * 0.5, 0.15], [sx * 0.3, 0.12]], { fill: '#ffe066', stroke: INK, lw: 0.035, close: true });
        f.ell(sx * 0.33, 0.24, 0.03, 0.1, INK);
      }
      // sourire immense plein de dents
      const pts = [];
      for (let i = 0; i <= 24; i++) { const u = -0.75 + (1.5 * i) / 24; pts.push([u, -0.12 - 0.28 * Math.cos((u / 0.75) * Math.PI / 2)]); }
      const top = pts.map(([u, v]) => [u, v + 0.03 + 0.1 * Math.cos((u / 0.75) * Math.PI / 2)]);
      f.path([...top, ...pts.slice().reverse()], { fill: '#120a10', lw: 0.035, close: true });
      for (let i = 0; i < 12; i++) {
        const u0 = -0.7 + i * 0.118, u1 = u0 + 0.118;
        const v0 = top[Math.round(((u0 + 0.75) / 1.5) * 24)][1], v1 = top[Math.min(24, Math.round(((u1 + 0.75) / 1.5) * 24))][1];
        f.path([[u0, v0], [u1, v1], [(u0 + u1) / 2, (v0 + v1) / 2 - 0.13]], { fill: '#f4ecd8', lw: 0.012, close: true });
        const b0 = pts[Math.round(((u0 + 0.75) / 1.5) * 24)][1], b1 = pts[Math.min(24, Math.round(((u1 + 0.75) / 1.5) * 24))][1];
        if (i > 1 && i < 10) f.path([[u0 + 0.03, b0], [u1 + 0.03, b1], [(u0 + u1) / 2 + 0.03, (b0 + b1) / 2 + 0.1]], { fill: '#f4ecd8', lw: 0.012, close: true });
      }
    },
  });
  hd.scale.set(0.85, 1.35, 0.85);
  hd.rotation.set(0.15, 0.1, -0.28);
  for (const sx of [-1, 1]) part(hd, new THREE.ConeGeometry(0.1, 0.8, 12), toon(0x15131a), { p: [sx * 0.4, 0.6, -0.1], r: [-0.35, 0, -sx * 0.6], o: 0.03 });
  const glow = new THREE.PointLight(0xffb030, 2.5, 2.5, 2); glow.position.set(dx, 1.6, dz + 0.9); s.add(glow);
  // lit + enfant au premier plan
  const bx = 0.75, bz = 0.6;
  part(s, rbox(1.7, 0.5, 2.8, 0.06), toon(0x7a4f2e), { p: [bx, 0.35, bz - 0.4], o: 0.025 });
  part(s, rbox(1.8, 1.4, 0.14, 0.06), toon(0x7a4f2e), { p: [bx, 0.7, bz - 1.85], o: 0.025 });
  part(s, rbox(1.3, 0.35, 0.5, 0.15), toon(0xeee6f2), { p: [bx, 0.75, bz - 1.5], o: 0.02 });
  human(s, {
    p: [bx, 0.32, bz - 1.25], coat: 0x88c3ea, pants: 0x88c3ea, hair: 0x6b3b1f, hairStyle: 'bowl', buttons: false, seed: 3,
    armL: [-0.22, 1.0, 0.42], armR: [0.22, 1.0, 0.42],
    face: humanFace({ look: [-0.9, 0.55], mood: 'scared', brows: 'worried' }),
  }).g.scale.setScalar(0.8);
  // couverture tirée jusqu'au menton
  part(s, rbox(1.75, 0.5, 2.0, 0.22), toon(0xe36a4f), { p: [bx, 0.82, bz + 0.05], r: [0.08, 0, 0], o: 0.03 });
  // table de chevet + veilleuse
  part(s, rbox(0.6, 0.7, 0.5, 0.04), toon(0x5a3a22), { p: [2.2, 0.35, bz - 1.4], o: 0.02 });
  part(s, new THREE.SphereGeometry(0.14, 20, 14), flat(0xffd98a), { p: [2.2, 0.85, bz - 1.4], o: 0.015 });
  const nl = new THREE.PointLight(0xffb060, 4, 3.5, 2); nl.position.set(2.2, 1.0, bz - 1.2); s.add(nl);
  // fenêtre au clair de lune
  windowFrame(s, { p: [1.5, 2.4, -3.48], w: 1.0, h: 1.2, glass: 0x1b2a55, curtains: 0x2f3e6e });
  part(s, new THREE.CircleGeometry(0.2, 32), flat(0xf4f0d0), { p: [1.75, 2.7, -3.45], o: 0, shadow: false });
  s.add(new THREE.HemisphereLight(0x6f86c8, 0x1a1420, 0.9));
  sun(s, [4, 5, 2], 0x9fb4ff, 1.1, [0, 1, -1], 5);
  return { scene: s, camera: cam([0.9, 1.9, 4.8], [-0.1, 1.55, -2], 48), sub: 'Il était revenu.' };
}

// ============ 5. Ville : rue de Saint-Brume au crépuscule ============
function facade(parent, x, z, side, { w, floors, wall, roof, seed, shop }) {
  const R = rng(seed);
  const fh = 1.5, h = floors * fh + 0.6, d = 3;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side * Math.PI / 2; parent.add(g);
  part(g, rbox(w, h, d, 0.04), soft(wall), { p: [0, h / 2, -d / 2], o: 0 });
  // toit en pente vers la rue
  const sh = new THREE.Shape(); sh.moveTo(0.15, 0); sh.lineTo(-d - 0.05, 0); sh.lineTo(-d - 0.05, 1.5); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.1, bevelEnabled: false });
  part(g, rg, soft(roof), { p: [w / 2 + 0.05, h, 0], r: [0, -Math.PI / 2, 0], o: 0 });
  part(g, rbox(0.4, 1.0, 0.4, 0.03), soft(shade('#' + new THREE.Color(wall).getHexString(), 0.8)), { p: [w * 0.25, h + 1.2, -d * 0.6], o: 0 });
  // corniche
  part(g, rbox(w + 0.1, 0.14, 0.2, 0.03), soft(0xe9e4d8), { p: [0, h - 0.05, 0.05], o: 0 });
  const nw = Math.max(2, Math.round(w / 1.2));
  for (let fl = shop ? 1 : 0; fl < floors; fl++) {
    for (let i = 0; i < nw; i++) {
      const wx = -w / 2 + (w / nw) * (i + 0.5), wy = 0.4 + fl * fh + fh * 0.5;
      const lit = R() < 0.45;
      part(g, new THREE.PlaneGeometry(0.62, 0.95), flat(lit ? 0xffcf7a : 0x334866), { p: [wx, wy, 0.012], o: 0, shadow: false });
      part(g, rbox(0.74, 0.08, 0.12, 0.02), soft(0xf1ece2), { p: [wx, wy - 0.52, 0.05], o: 0 });
      for (const sx of [-1, 1]) part(g, rbox(0.25, 1.0, 0.04, 0.01), soft(roof), { p: [wx + sx * 0.46, wy, 0.03], o: 0 });
    }
  }
  if (shop) {
    part(g, new THREE.PlaneGeometry(w * 0.75, 1.15), flat(0xffc874), { p: [0, 0.75, 0.012], o: 0, shadow: false });
    const t = canvasTex(1024, 192, (c, W, H) => {
      c.fillStyle = shop.bg; c.fillRect(0, 0, W, H);
      c.fillStyle = '#fbf3e0'; c.font = '900 112px Fraunces'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(shop.name, W / 2, H / 2 + 6);
    });
    part(g, new THREE.PlaneGeometry(w * 0.8, w * 0.8 * 192 / 1024), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), { p: [0, 1.72, 0.03], o: 0 });
    // store rayé
    const st = canvasTex(256, 64, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fbf3e0' : shop.bg; c.fillRect(i * W / 8, 0, W / 8, H); } });
    part(g, new THREE.PlaneGeometry(w * 0.85, 0.7), new THREE.MeshStandardMaterial({ map: st, roughness: 1, side: THREE.DoubleSide }), { p: [0, 1.45, 0.3], r: [-1.0, 0, 0], o: 0 });
  }
}
export function sceneTown() {
  const s = new THREE.Scene();
  s.background = skyTex('#5d6f93', '#f3c79a', '#b9a9b8');
  s.fog = new THREE.Fog(0xc9b4b2, 14, 46);
  // chaussée pavée + trottoirs
  const cob = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#6d6a70'; g.fillRect(0, 0, W, H);
    const R = rng(2);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      g.fillStyle = shade('#8c8890', 0.85 + R() * 0.25);
      g.beginPath(); g.roundRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 8); g.fill();
    }
  }, [2, 20]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6, 80), new THREE.MeshStandardMaterial({ map: cob, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.z = -30; road.receiveShadow = true; s.add(road);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 80), soft(0xb8b0a6));
    sw.position.set(sx * 3.8, 0.09, -30); sw.receiveShadow = true; s.add(sw);
  }
  const walls = [0x8fa1b5, 0xd8c7a8, 0x9aa8a0, 0xc9a58e, 0xa7b3c7, 0xe2d6bf];
  const roofs = [0x3b4458, 0x4a4250, 0x37404f];
  let z = 2;
  const R = rng(4);
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      const w = 2.6 + ((i * 7 + (side > 0 ? 3 : 0)) % 3) * 0.5;
      const shop = i === 1 && side === -1 ? { name: 'BOULANGERIE', bg: '#a8432f' } : i === 2 && side === 1 ? { name: 'MAIRIE', bg: '#2f4f7a' } : null;
      facade(s, side * 4.6, z - w / 2 - (side > 0 ? 0.4 : 0), -side, { w, floors: 3 + ((i + (side > 0)) % 2), wall: walls[(i * 2 + (side > 0)) % 6], roof: roofs[i % 3], seed: i * 10 + side + 20, shop });
    }
    z -= 3.3;
  }
  // réverbères allumés
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const lz = -1 - i * 6 - (sx > 0 ? 3 : 0), lx = sx * 3.3;
    limb(s, [lx, 0.18, lz], [lx, 3.0, lz], 0.05, toon(0x22252c), 0.015);
    part(s, rbox(0.3, 0.42, 0.3, 0.05), flat(0xffd98a), { p: [lx, 3.2, lz], o: 0.02, shadow: false });
    if (i < 3) { const L = new THREE.PointLight(0xffc27a, 6, 6, 1.8); L.position.set(lx, 3.0, lz); s.add(L); }
  }
  // arbres d'automne
  for (const [x, zz, sd] of [[-3.1, -4.5, 1], [3.2, -10, 2], [-3.2, -16, 3], [3.1, -22, 4]]) tree(s, [x, 0.18, zz], { h: 2.2, crown: 0.85, color: [0xe08a2e, 0xc9562e][sd % 2], seed: sd });
  // feuilles au sol
  for (let i = 0; i < 40; i++) part(s, new THREE.CircleGeometry(0.06, 6), soft([0xe08a2e, 0xc9562e, 0xf0b23c][i % 3]), { p: [-3 + R() * 6, 0.01, 1 - R() * 14], r: [-Math.PI / 2, 0, R() * 6], o: 0, shadow: false });
  // passants
  human(s, { p: [-0.9, 0, -1.8], ry: 0.4, scale: 0.75, coat: 0xc0473a, hair: 0x9a9a9a, hairStyle: 'bun', scarf: 0x2f4f7a, seed: 6, face: humanFace({ look: [0.4, 0], mood: 'smile' }) });
  human(s, { p: [1.3, 0, -5.5], ry: -0.5, scale: 0.75, coat: 0x3f7f4b, hair: 0x3b2618, hairStyle: 'bowl', seed: 7, face: humanFace({ look: [-0.4, 0], mood: 'smile' }) });
  human(s, { p: [-2.5, 0.18, -9], ry: 0.2, scale: 0.75, coat: 0x2f6fd6, hair: 0x1b1714, scarf: 0xd8a41f, seed: 8, face: humanFace({ mood: 'smile' }) });
  s.add(new THREE.HemisphereLight(0xb7c3e6, 0x6b5a50, 1.3));
  sun(s, [-6, 8, -20], 0xffc890, 1.8, [0, 0, -8], 16);
  return { scene: s, camera: cam([0.4, 2.6, 5.0], [0, 2.4, -12], 52), sub: 'Ici, personne ne part jamais.' };
}

export const SCENES = [sceneHero, sceneCat, sceneDragon, sceneMonster, sceneTown];

// ============ 6. Nuit : le héros impassible et la créature (test « horreur ») ============
function lurker(parent, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const skin = toon(0xb9b4c2), cloth = toon(0x3a3446), dark = toon(0x0d0b10);
  // jambes interminables, torse maigre voûté
  for (const sx of [-1, 1]) {
    limb(g, [sx * 0.16, 0.08, 0], [sx * 0.2, 0.95, 0.12], 0.07, cloth, 0.025);
    limb(g, [sx * 0.2, 0.95, 0.12], [sx * 0.15, 1.75, 0], 0.08, cloth, 0.025);
    part(g, new THREE.SphereGeometry(0.1, 14, 10), dark, { p: [sx * 0.16, 0.05, 0.08], s: [0.8, 0.5, 1.6] });
  }
  limb(g, [0, 1.75, 0], [0, 2.55, 0.12], 0.15, cloth, 0.03);
  part(g, new THREE.SphereGeometry(0.3, 20, 14), cloth, { p: [0, 2.55, 0.1], s: [1.25, 0.45, 0.7], o: 0.03 });
  // bras qui pendent jusqu'aux genoux, doigts trop longs
  for (const sx of [-1, 1]) {
    const el = [sx * 0.5, 1.95, 0.2], wr = [sx * 0.52, 1.2, 0.3];
    limb(g, [sx * 0.4, 2.55, 0.08], el, 0.055, skin, 0.022);
    limb(g, el, wr, 0.045, skin, 0.022);
    for (let k = 0; k < 4; k++) {
      const a = (k - 1.5) * 0.12;
      const tip = [wr[0] + sx * Math.sin(a) * 0.1 + sx * 0.02, wr[1] - 0.42 + Math.abs(a) * 0.4, wr[2] + 0.05 + Math.cos(a) * 0.08];
      limb(g, wr, tip, 0.014, skin, 0.012);
    }
  }
  limb(g, [0, 2.6, 0.1], [0, 2.78, 0.2], 0.06, skin, 0.02);
  // tête penchée : orbites noires, sourire jusqu'aux oreilles
  const hd = head(g, {
    r: 0.36, skin: 0xc9c3d0, p: [0.05, 2.98, 0.28], ears: false, o: 0.03,
    face: (f) => {
      for (const sx of [-1, 1]) {
        const [x, y] = f.P(sx * 0.33, 0.15);
        const gr = f.g.createRadialGradient(x, y, 0, x, y, 0.42 * f.K);
        gr.addColorStop(0, 'rgba(20,10,30,0.95)'); gr.addColorStop(0.55, 'rgba(40,25,55,0.6)'); gr.addColorStop(1, 'rgba(40,25,55,0)');
        f.g.fillStyle = gr; f.g.beginPath(); f.g.arc(x, y, 0.42 * f.K, 0, 7); f.g.fill();
        f.ell(sx * 0.33, 0.15, 0.24, 0.27, '#050307', INK, 0.03);
        f.ell(sx * 0.3, 0.13, 0.045, 0.045, '#f4f0e6');
      }
      // sourire : croissant blanc + dents
      const N = 30, up = [], lo = [];
      for (let i = 0; i <= N; i++) {
        const u = -0.95 + (1.9 * i) / N, c = Math.cos((u / 0.95) * Math.PI / 2);
        up.push([u, -0.1 - 0.12 * c + 0.12 * (1 - c)]); lo.push([u, -0.1 - 0.5 * c + 0.12 * (1 - c)]);
      }
      f.path([...up, ...lo.slice().reverse()], { fill: '#f2ede2', lw: 0.035, close: true });
      f.path([...up.slice(2, N - 1), ...lo.slice(2, N - 1).reverse()].map(([u, v], i, a) => [u * 0.96, v + (i < a.length / 2 ? -0.06 : 0.06)]), { fill: '#120810', stroke: null, close: true });
      for (let i = 2; i < N - 1; i++) {
        const [u0, v0] = up[i], [u1] = up[i + 1];
        f.path([[u0, v0], [u1, up[i + 1][1]], [(u0 + u1) / 2, (v0 + up[i + 1][1]) / 2 - 0.09]], { fill: '#f2ede2', lw: 0.01, close: true });
        const [w0, z0] = lo[i], [w1, z1] = lo[i + 1];
        f.path([[w0, z0], [w1, z1], [(w0 + w1) / 2, (z0 + z1) / 2 + 0.11]], { fill: '#f2ede2', lw: 0.01, close: true });
      }
      for (let i = 0; i < 9; i++) f.path([[-0.75 + i * 0.19, -0.02 - Math.cos((-0.75 + i * 0.19) / 0.95 * 1.57) * 0.08], [-0.75 + i * 0.19, -0.3 - Math.cos((-0.75 + i * 0.19) / 0.95 * 1.57) * 0.25]], { stroke: 'rgba(90,70,80,0.5)', lw: 0.012 });
    },
  });
  hd.rotation.set(0.35, -0.2, 0.3);
  hd.scale.set(1, 1.2, 1);
  // cheveux filasses
  const R = rng(13);
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.55 + (i / 15) * 0.9) + (R() - 0.5) * 0.1;
    const x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3;
    tube(hd, [[x * 0.6, 0.33, z * 0.6], [x * 1.1, 0.15, z * 1.1], [x * 1.2, -0.25 - R() * 0.2, z * 1.15], [x * 1.25 + (R() - 0.5) * 0.1, -0.7 - R() * 0.4, z * 1.2]], 0.035, toon(0x0c0a0f), 0.012);
  }
  // chapeau à large bord
  part(hd, new THREE.CylinderGeometry(0.62, 0.66, 0.04, 40), toon(0x4a3a2c), { p: [0, 0.3, 0], o: 0.02 });
  part(hd, new THREE.CylinderGeometry(0.26, 0.32, 0.3, 32), toon(0x4a3a2c), { p: [0, 0.45, 0], o: 0.02 });
  return g;
}
export function sceneNight() {
  const s = new THREE.Scene();
  s.background = skyTex('#0d1430', '#2c3d66', '#1a2648');
  s.fog = new THREE.FogExp2(0x1c2a4a, 0.045);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), soft(0x3d4a66));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  // maisons de part et d'autre, fenêtres chaudes
  const walls = [0x6d7896, 0x8a8aa0, 0x7a6f86];
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const z = 2 - i * 4.2 - (sx > 0 ? 1.5 : 0), h = 5 + ((i + (sx > 0)) % 2) * 2.2;
    const g = new THREE.Group(); g.position.set(sx * 5, 0, z); s.add(g);
    part(g, rbox(3, h, 3.4, 0.05), toon(walls[(i + (sx > 0)) % 3]), { p: [0, h / 2, 0], o: 0.03 });
    part(g, rbox(3.5, 0.18, 3.9, 0.04), toon(0x3a3046), { p: [0, h + 0.05, 0], o: 0.02 });
    for (let k = 0; k < 2; k++) for (let fl = 0; fl < Math.floor(h / 1.7); fl++) {
      const lit = (i + k + fl) % 4 !== 0;
      part(g, new THREE.PlaneGeometry(0.7, 0.9), flat(lit ? 0xffb85a : 0x1a2238), { p: [-sx * 1.51, 1.4 + fl * 1.6, -0.7 + k * 1.4], r: [0, -sx * Math.PI / 2, 0], o: 0, shadow: false });
      if (lit && i < 3 && fl === 0) { const L = new THREE.PointLight(0xffa040, 3.5, 4, 2); L.position.set(sx * 5 - sx * 2.0, 1.5, z - 0.7 + k * 1.4); s.add(L); }
    }
    // balcon en bois
    if (h > 4) part(g, rbox(0.5, 0.6, 2.4, 0.03), toon(0x5a4030), { p: [-sx * 1.75, 3.1, 0], o: 0.02 });
  }
  // poteaux et fils électriques
  const poles = [];
  for (let i = 0; i < 5; i++) {
    const px = -3.4, pz = 1 - i * 5.5;
    limb(s, [px, 0, pz], [px, 5.5, pz], 0.08, toon(0x2a2230), 0.02);
    part(s, rbox(1.4, 0.08, 0.08, 0.02), toon(0x2a2230), { p: [px, 5.2, pz], o: 0.015 });
    poles.push([px, 5.2, pz]);
  }
  for (let i = 0; i < poles.length - 1; i++) for (const dx of [-0.6, 0.6]) {
    const a = [poles[i][0] + dx, 5.25, poles[i][2]], b = [poles[i + 1][0] + dx, 5.25, poles[i + 1][2]];
    const m = [(a[0] + b[0]) / 2, 4.85, (a[2] + b[2]) / 2];
    tube(s, [a, m, b], 0.012, toon(0x0a0a10), 0, false);
  }
  // réservoir d'eau au loin
  limb(s, [2.5, 0, -18], [2.5, 6, -18], 0.12, toon(0x3a3046), 0.02);
  part(s, new THREE.CylinderGeometry(1.2, 1.2, 1.6, 24), toon(0x56607a), { p: [2.5, 6.8, -18], o: 0.03 });
  // la créature derrière le héros
  lurker(s, [0.55, 0, -2.4], -0.15);
  // le héros, impassible, mains dans les poches
  human(s, {
    p: [-0.35, 0, 0.6], ry: 0.12, coat: 0x2b2a33, pants: 0x1d1c24, shoes: 0xe9e4da, hair: 0x15131c, hairStyle: 'spiky', seed: 21, neck: 0.1,
    skin: 0xf0d6c4, buttons: false, scarf: 0xb3332e,
    armL: [-0.33, 0.62, 0.25], armR: [0.33, 0.62, 0.25],
    face: humanFace({ look: [0.55, 0], mood: 'cool', lidColor: '#f0d6c4' }),
  });
  s.add(new THREE.HemisphereLight(0x6f88cc, 0x2a2a3e, 1.7));
  sun(s, [-4, 9, -6], 0x9fb8ff, 1.6, [0, 0, -1], 7);        // lune, en contre-jour
  const rim = new THREE.DirectionalLight(0x86a6ff, 1.2); rim.position.set(3, 3, -6); s.add(rim);
  const key = new THREE.PointLight(0xffb070, 9, 7, 2); key.position.set(-2.2, 2.4, 3); s.add(key); // lumière chaude d'une fenêtre sur le héros
  return {
    scene: s, camera: cam([0.25, 1.5, 6.3], [0.1, 2.05, -1], 48),
    sub: 'T’as <b>peur</b> ?', subStyle: 'horror',
  };
}
SCENES.push(sceneNight);
