// Registre « MENACE » : même grammaire (contour, lumière, étalonnage), dessin opposé aux personnages.
// Yeux petits, fendus ou lumineux ; dents en 3D ; silhouette pointue ; ombrage dur ; contre-jour et lumière par en dessous.
import * as THREE from 'three';
import { part, limb, tube, soft, flat, rng, setShading, makeGrad } from './lib.js';
import { human, canvasTex, skyTex } from './build.js';
import { townHouse, softLight } from './scenes2.js';
import { face } from './charte.js';
import { boat } from './scenes3.js';

const HARD = makeGrad([70, 150, 235]);
const hard = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: HARD, ...o });
const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) });
const cam = (pos, look, fov) => { const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 400); c.position.set(...pos); c.lookAt(...look); return c; };
const V = (a) => new THREE.Vector3(...a);
function orient(obj, dir) { obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); return obj; }
// dent / épine / griffe : cône orienté selon une direction
function spike(parent, p, dir, len, rad, mat, o = 0.012) { const g = part(parent, new THREE.ConeGeometry(rad, len, 8), mat, { p, o }); return orient(g, V(dir)); }
// chaîne de sphères le long d'une courbe (cou, queue) : silhouette écailleuse
function chain(parent, pts, r0, r1, mat, n = 14, o = 0.035) {
  const c = new THREE.CatmullRomCurve3(pts.map(V));
  for (let i = 0; i < n; i++) { const t = i / (n - 1); part(parent, new THREE.SphereGeometry(r0 + (r1 - r0) * t, 20, 14), mat, { p: c.getPointAt(t).toArray(), o }); }
  return c;
}

// ============ Le dragon ============
function scaryDragon(parent, p, ry) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const skin = hard(0x2b2a33), belly = hard(0x5b4a44), memb = hard(0x6e1820, { side: THREE.DoubleSide }), bone = hard(0xd9ccb0), horn = hard(0x1a181d);
  part(g, new THREE.SphereGeometry(1, 40, 28), skin, { p: [0, 1.3, 0], s: [1.3, 1.05, 1.9], o: 0.05 });
  part(g, new THREE.SphereGeometry(1, 32, 20), belly, { p: [0, 1.05, 0.55], s: [0.95, 0.75, 1.3], o: 0 });
  // cou en S, tête qui plonge vers la rue
  const neck = chain(g, [[0, 2.0, 1.3], [0, 3.1, 1.7], [0, 3.7, 2.5], [0, 3.4, 3.3]], 0.62, 0.32, skin, 14, 0.04);
  for (let i = 1; i < 12; i++) { const q = neck.getPointAt(i / 12), tg = neck.getTangentAt(i / 12); spike(g, [q.x, q.y + 0.42 - i * 0.015, q.z - 0.05], [0, 1, -0.4 + tg.z * 0.2], 0.4 - i * 0.015, 0.09, horn); }
  const hd = new THREE.Group(); hd.position.set(0, 3.25, 3.55); hd.rotation.x = 0.55; hd.scale.setScalar(1.35); g.add(hd);
  part(hd, new THREE.SphereGeometry(0.5, 32, 24), skin, { s: [1, 0.78, 1.15], o: 0.035 });
  limb(hd, [0, -0.02, 0.35], [0, -0.12, 1.25], 0.27, skin, 0.035);
  for (const sx of [-1, 1]) {
    part(hd, new THREE.SphereGeometry(0.22, 18, 12), skin, { p: [sx * 0.26, 0.22, 0.38], r: [0.2, 0, -sx * 0.5], s: [1.2, 0.55, 1.4], o: 0.025 });
    // œil fendu lumineux, enfoncé sous l'arcade
    const e = part(hd, new THREE.SphereGeometry(0.1, 16, 12), glow(0xffb42a, 4), { p: [sx * 0.3, 0.09, 0.52], r: [0, 0, sx * 0.4], s: [1.3, 0.55, 0.6], o: 0.015, shadow: false });
    part(e, new THREE.BoxGeometry(0.03, 0.17, 0.05), flat(0x050505), { p: [0, 0, 0.05], o: 0, shadow: false });
    // cornes recourbées vers l'arrière
    tube(hd, [[sx * 0.25, 0.3, -0.05], [sx * 0.5, 0.55, -0.55], [sx * 0.55, 0.95, -1.0], [sx * 0.42, 1.35, -1.2]], 0.11, horn, 0.025);
    part(hd, new THREE.SphereGeometry(0.05, 10, 8), flat(0x080606), { p: [sx * 0.12, 0.08, 1.38], o: 0, shadow: false });
  }
  for (let i = 0; i < 5; i++) spike(hd, [0, 0.36 - i * 0.02, -0.15 - i * 0.18], [0, 1, -0.7], 0.3, 0.07, horn);
  // mâchoire ouverte, gueule rougeoyante, dents en 3D
  const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.25); jaw.rotation.x = 0.6; hd.add(jaw);
  limb(jaw, [0, 0, 0], [0, -0.02, 0.95], 0.19, skin, 0.03);
  part(hd, new THREE.SphereGeometry(0.3, 20, 14), glow(0xff5a1a, 2.2), { p: [0, -0.42, 0.75], s: [0.75, 0.55, 1.3], o: 0, shadow: false });
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) {
    const z = 0.45 + i * 0.12;
    spike(hd, [sx * (0.2 - i * 0.008), -0.3, z], [0, -1, 0.1], 0.16 - (i === 1 ? -0.08 : 0), 0.035, bone);
    spike(jaw, [sx * (0.16 - i * 0.006), 0.12, 0.15 + i * 0.11], [0, 1, 0.1], 0.13, 0.03, bone);
  }
  // ailes : os + membrane tendue
  for (const sx of [-1, 1]) {
    const sh = [sx * 0.9, 2.1, 0.5], el = [sx * 2.4, 3.9, 0.1], wr = [sx * 3.7, 4.9, -0.5];
    const tips = [[sx * 5.6, 3.9, -0.7], [sx * 5.3, 2.0, -0.5], [sx * 4.1, 0.6, -0.2]];
    limb(g, sh, el, 0.12, skin, 0.03); limb(g, el, wr, 0.09, skin, 0.03);
    tips.forEach((t) => limb(g, wr, t, 0.045, skin, 0.02));
    spike(g, [wr[0], wr[1] + 0.25, wr[2]], [sx * 0.3, 1, 0], 0.45, 0.07, horn);
    const ring = [sh, el, wr, tips[0], [sx * 4.9, 3.1, -0.55], tips[1], [sx * 4.2, 1.5, -0.4], tips[2], [sx * 2.6, 0.9, -0.5], [sx * 0.9, 1.0, -1.0]].map(V);
    const cen = ring.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / ring.length).add(new THREE.Vector3(0, 0, -0.35));
    const pos = [];
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; pos.push(cen.x, cen.y, cen.z, a.x, a.y, a.z, b.x, b.y, b.z); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.computeVertexNormals();
    const m = new THREE.Mesh(mg, memb); m.castShadow = true; g.add(m);
  }
  // pattes agrippées au toit, griffes
  for (const sx of [-1, 1]) {
    limb(g, [sx * 0.8, 1.0, 1.0], [sx * 1.0, 0.35, 1.55], 0.24, skin, 0.035);
    limb(g, [sx * 1.0, 0.35, 1.55], [sx * 1.05, -0.05, 1.85], 0.16, skin, 0.03);
    for (let k = -1; k <= 1; k++) spike(g, [sx * 1.05 + k * 0.12, -0.1, 2.0], [k * 0.2, -0.8, 1], 0.28, 0.05, bone);
    limb(g, [sx * 1.0, 0.8, -1.0], [sx * 1.2, 0.0, -0.7], 0.3, skin, 0.035);
  }
  // queue qui pend du toit
  const tail = chain(g, [[0, 0.9, -1.8], [0.6, 0.3, -2.6], [1.6, -0.6, -2.4], [2.3, -1.8, -1.6], [2.4, -2.8, -0.8]], 0.5, 0.12, skin, 16, 0.035);
  for (let i = 0; i < 9; i++) { const q = tail.getPointAt(i / 9); spike(g, [q.x, q.y + 0.35 - i * 0.03, q.z], [0.2, 1, 0], 0.3 - i * 0.02, 0.07, horn); }
  for (let i = 0; i < 9; i++) spike(g, [0, 2.35 - Math.abs(i - 4) * 0.05, 1.0 - i * 0.32], [0, 1, -0.3], 0.42, 0.09, horn);
  return g;
}
export function sceneDragonNight() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = skyTex('#05070f', '#3a2030', '#141a33');
  s.fog = new THREE.FogExp2(0x2a1c2a, 0.032);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), soft(0x3a3438)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  // lune derrière le dragon : silhouette
  part(s, new THREE.CircleGeometry(3.2, 48), glow(0xf3ead2, 1.6), { p: [-0.8, 19, -22], o: 0, shadow: false });
  part(s, new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ color: 0x8a7a90, transparent: true, opacity: 0.18 }), { p: [-0.8, 19, -22.1], o: 0, shadow: false });
  const walls = [0x6d6a78, 0x7a7068, 0x5f6a74, 0x746a6a];
  // rue en perspective : maisons des deux côtés + maison du fond où il est perché
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) townHouse(s, sx * 4.4, 1 - i * 3.2, { w: 3, floors: 3 + ((i + (sx > 0)) % 2), wall: walls[(i + (sx > 0)) % 4], seed: i * 7 + (sx > 0) + 40, ry: -sx * Math.PI / 2 });
  townHouse(s, 0, -10, { w: 4.6, floors: 4, wall: 0x6a6470, seed: 77 });
  scaryDragon(s, [0, 7.0, -10.3], 0.08).scale.setScalar(1.35);
  // incendie : fenêtres embrasées, lumières orange au sol, fumée, braises
  const R = rng(21);
  for (let i = 0; i < 6; i++) { const L = new THREE.PointLight(0xff6a20, 5, 8, 1.8); L.position.set((R() - 0.5) * 7, 0.8 + R() * 1.5, -2 - R() * 9); s.add(L); }
  const under = new THREE.PointLight(0xff7a30, 45, 14, 1.4); under.position.set(0, 5.5, -3.5); s.add(under);
  for (let i = 0; i < 26; i++) part(s, new THREE.SphereGeometry(0.6 + R() * 1.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0x1c1618, transparent: true, opacity: 0.5, roughness: 1 }), { p: [(R() - 0.5) * 12, 6 + R() * 7, -12 - R() * 6], o: 0, shadow: false });
  for (let i = 0; i < 70; i++) part(s, new THREE.SphereGeometry(0.01 + R() * 0.018, 6, 4), glow(0xffa040, 4), { p: [(R() - 0.5) * 9, R() * 9, -1 - R() * 11], o: 0, shadow: false });
  // Jules, minuscule, qui ne l'a pas encore vu
  human(s, { p: [-0.7, 0, -0.6], ry: 0.2, scale: 0.85, coat: 0xf2b928, pants: 0x2d3b6e, scarf: 0x1f9e8f, hair: 0xc4552a, hairStyle: 'curly', seed: 11, face: face({ mood: 'scared', look: [0.3, 0.9] }) });
  const moon = softLight(new THREE.DirectionalLight(0x9fb4ff, 1.4), 2048, 4); moon.position.set(-2, 14, -24); moon.target.position.set(0, 4, -8);
  Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); s.add(moon, moon.target);
  const face2 = new THREE.PointLight(0xffd0a0, 4, 4, 2); face2.position.set(-0.4, 2.0, 1.4); s.add(face2);
  s.add(new THREE.HemisphereLight(0x3a4a7a, 0x2a1810, 0.7));
  return { scene: s, camera: cam([0.7, 1.3, 5.0], [0, 7.6, -8], 64), sub: 'Il ne <b>dormait</b> plus.', post: { ao: 0.8, bloom: 0.7, grain: 0.04 } };
}

// ============ Le requin (vue sous-marine, affiche) ============
function scaryShark(parent, p, rot) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...rot); parent.add(g);
  const prof = [[0.001, -3.3], [0.08, -3.1], [0.3, -2.4], [0.62, -1.4], [0.86, -0.3], [0.88, 0.6], [0.72, 1.35], [0.42, 1.85], [0.14, 2.12], [0.001, 2.18]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(prof, 56); geo.rotateX(Math.PI / 2); geo.scale(1, 0.85, 1);
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = [];
  for (let i = 0; i < pos.count; i++) { const ny = nor.getY(i), t = THREE.MathUtils.smoothstep(ny, -0.35, 0.05); const c = new THREE.Color(0xe9ece8).lerp(new THREE.Color(0x34495a), t); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  part(g, geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: HARD }), { o: 0.045 });
  const top = hard(0x34495a), white = hard(0xe9ece8), tooth = hard(0xf4efe2), gum = hard(0xb03848), throat = flat(0x1a0408);
  // gueule : intérieur sombre, gencives, deux rangées de dents
  part(g, new THREE.SphereGeometry(0.5, 24, 16), throat, { p: [0, -0.42, 1.2], s: [1.0, 0.75, 0.7], o: 0, shadow: false });
  part(g, new THREE.TorusGeometry(0.5, 0.07, 10, 32, Math.PI), gum, { p: [0, -0.3, 1.05], r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1], o: 0.015 });
  const jaw = new THREE.Group(); jaw.position.set(0, -0.45, 0.55); jaw.rotation.x = 0.75; g.add(jaw);
  part(jaw, new THREE.SphereGeometry(0.62, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white, { p: [0, 0.05, 0.55], s: [0.95, 0.45, 1.05], o: 0.035 });
  part(jaw, new THREE.TorusGeometry(0.48, 0.07, 10, 32, Math.PI), gum, { p: [0, 0.08, 0.5], r: [Math.PI / 2, 0, 0], o: 0.015 });
  for (let row = 0; row < 2; row++) for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI, rr = 0.5 - row * 0.1;
    const x = Math.cos(a) * rr, z = 1.05 + Math.sin(a) * rr * 0.95 - 0.02;
    spike(g, [x, -0.38 + row * 0.02, z - row * 0.08], [0, -1, 0.15], 0.22 - row * 0.06 - Math.abs(Math.cos(a)) * 0.05, 0.05 - row * 0.01, tooth, 0.01);
    spike(jaw, [x * 0.96, 0.16, 0.5 + Math.sin(a) * rr * 0.9], [0, 1, 0.1], 0.18 - row * 0.05 - Math.abs(Math.cos(a)) * 0.04, 0.045 - row * 0.01, tooth, 0.01);
  }
  // yeux noirs, morts
  for (const sx of [-1, 1]) {
    part(g, new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.15 }), { p: [sx * 0.52, 0.12, 1.3], o: 0.012 });
    for (let k = 0; k < 5; k++) part(g, new THREE.BoxGeometry(0.02, 0.32, 0.04), flat(0x1c2630), { p: [sx * 0.84, -0.05, 0.4 - k * 0.13], r: [0, sx * 0.3, 0.1], o: 0 });
  }
  // nageoires tranchantes
  const fin = (pts, pp, rr, d = 0.1) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); pts.slice(1).forEach((q) => sh.lineTo(...q)); sh.closePath();
    const ge = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 }); ge.translate(0, 0, -d / 2); part(g, ge, top, { p: pp, r: rr, o: 0.03 }); };
  fin([[0, 0], [1.1, -0.15], [0.55, 0.4], [-0.05, 1.5]], [0, 0.6, -0.1], [0, -Math.PI / 2, 0]);
  fin([[0, 0], [0.9, 1.6], [0.25, 0.05], [0.65, -1.2]], [0, 0, -3.2], [0, -Math.PI / 2, 0]);
  for (const sx of [-1, 1]) fin([[0, 0], [1.6, -0.75], [0.35, 0.2]], [sx * 0.7, -0.35, 0.3], [0.35, sx > 0 ? 0.2 : Math.PI - 0.2, -0.35], 0.07);
  return g;
}
export function sceneSharkBelow() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = skyTex('#7fd6e8', '#020b1c', '#0d4a6e');
  s.fog = new THREE.FogExp2(0x0c3a58, 0.045);
  // surface vue de dessous
  const rip = canvasTex(512, 512, (g, W) => { g.fillStyle = '#9be6f0'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 4; const R = rng(4);
    for (let i = 0; i < 40; i++) { g.beginPath(); const x = R() * W, y = R() * W; g.ellipse(x, y, 20 + R() * 40, 8 + R() * 14, R() * 3, 0, 5); g.stroke(); } }, [6, 6]);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: rip, side: THREE.DoubleSide, fog: true, color: new THREE.Color(1.15, 1.15, 1.15) }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 0; s.add(surf);
  // la barque vue de dessous + jambes qui pendent
  const b = boat(s, [0.4, -0.45, -6], 0.9); b.rotation.z = 0.04;
  for (const sx of [-1, 1]) {
    limb(s, [0.75 + sx * 0.14, 0.1, -5.2], [0.8 + sx * 0.16, -0.85, -5.05 + sx * 0.08], 0.075, soft(0x2d3b6e), 0.02);
    part(s, new THREE.SphereGeometry(0.1, 14, 10), soft(0x3a2a22), { p: [0.8 + sx * 0.16, -0.95, -4.98 + sx * 0.08], s: [0.9, 0.6, 1.3], o: 0.015 });
  }
  // rayons de lumière
  const R = rng(9);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.2 + R(), 22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(-6 + i * 1.5 + R(), -10, -8 + R() * 6); m.rotation.z = 0.25; s.add(m);
  }
  for (let i = 0; i < 160; i++) part(s, new THREE.SphereGeometry(0.015 + R() * 0.025, 6, 4), glow(0xd8f6ff, 1.2), { p: [(R() - 0.5) * 12, -R() * 12, -R() * 12 + 2], o: 0, shadow: false });
  scaryShark(s, [0.2, -4.4, -1.4], [-0.3, 0.8, 0.12]);
  const sun = softLight(new THREE.DirectionalLight(0xcff6ff, 2.4), 2048, 6); sun.position.set(2, 20, -4); sun.target.position.set(0, -5, -2);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(0x8fdcef, 0x02060e, 1.0));
  const kick = new THREE.PointLight(0x9fe4ff, 28, 9, 1.8); kick.position.set(2.5, -5.5, 2.5); s.add(kick);
  return { scene: s, camera: cam([0.8, -6.2, 5.8], [0.1, -3.2, -2.5], 58), sub: 'Il n’aurait <b>jamais</b> dû se baigner.', post: { ao: 0, bloom: 0.45, grain: 0.04 } };
}
