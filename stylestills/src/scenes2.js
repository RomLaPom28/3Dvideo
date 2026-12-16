// Version 2 « style @novembreville » : personnages quasi plats + décors à lumière douce (AO, ombres floues, bloom, grain).
import * as THREE from 'three';
import { part, limb, tube, toon, soft, flat, eye, rng, setShading } from './lib.js';
import { human, canvasTex, rbox, shade, INK } from './build.js';

const cam = (pos, look, fov) => {
  const c = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 200);
  c.position.set(...pos); c.lookAt(...look); return c;
};

// Visage aux proportions @novembreville : yeux plus petits, petite bouche, sourcils fins.
export function nvFace({ look = [0, 0], mood = 'calm', skin = '#e9c9a6' } = {}) {
  return (f) => {
    f.lidColor = skin;
    const ex = 0.27, ey = 0.0, er = 0.17;
    if (mood === 'happy') { // yeux fermés en arc « ^^ »
      for (const sx of [-1, 1]) f.arc([sx * ex - 0.11, ey - 0.02], [sx * ex, ey + 0.1], [sx * ex + 0.11, ey - 0.02], { lw: 0.035 });
    } else {
      eye(f, -ex, ey, { r: er, look, pupil: 0.62 });
      eye(f, ex, ey, { r: er, look, pupil: 0.62 });
    }
    const by = ey + er + 0.1;
    if (mood === 'sad') {
      f.path([[-ex - 0.1, by - 0.01], [-ex + 0.08, by + 0.04]], { lw: 0.03 });
      f.path([[ex - 0.08, by + 0.04], [ex + 0.1, by - 0.01]], { lw: 0.03 });
      f.arc([-0.08, -0.3], [0, -0.25], [0.08, -0.3], { lw: 0.028 });
      f.path([[ex + 0.02, ey - er - 0.01], [ex + 0.03, ey - er - 0.12]], { stroke: '#7cc6f2', lw: 0.04 });
    } else {
      f.arc([-ex - 0.09, by], [-ex, by + 0.04], [-ex + 0.09, by], { lw: 0.03 });
      f.arc([ex - 0.09, by], [ex, by + 0.04], [ex + 0.09, by], { lw: 0.03 });
      if (mood === 'talk') f.ell(0, -0.29, 0.07, 0.06, '#6b2a2a', INK, 0.022);
      else f.arc([-0.09, -0.26], [0, -0.33], [0.09, -0.26], { lw: 0.028 });
    }
    f.blush(-0.45, -0.17, 0.08); f.blush(0.45, -0.17, 0.08);
  };
}

export function wallpaper(base, dot, w, h) {
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    g.fillStyle = dot;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 16, 5, 0, 7); g.fill(); }
  }, [w * 1.2, h * 1.2]);
}
export function checker(a, b, w, d) {
  return canvasTex(256, 256, (g, W) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * W / 2, y * W / 2, W / 2, W / 2); }
  }, [w / 1.2, d / 1.2]);
}
export function planks(base, w, d) {
  return canvasTex(512, 512, (g, W, H) => {
    const R = rng(3);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = shade(base, 0.9 + R() * 0.18); g.fillRect(i * W / 6, 0, W / 6, H);
      g.fillStyle = 'rgba(30,15,5,0.45)'; g.fillRect(i * W / 6, 0, 3, H);
      g.fillRect(i * W / 6, R() * H, W / 6, 3);
    }
  }, [w / 2.5, d / 2.5]);
}
export const mat = (map, rough = 0.95) => new THREE.MeshStandardMaterial({ map, roughness: rough });

export function softLight(L, size = 1024, radius = 6) {
  L.castShadow = true; L.shadow.mapSize.set(size, size); L.shadow.radius = radius; L.shadow.blurSamples = 16; L.shadow.bias = -0.0005;
  return L;
}

// ============ A. Dîner de famille (intérieur) ============
export function sceneDinner() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x1d1812);
  const W = 5.6, D = 6, H = 3.6, zb = -2.6;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(checker('#c9b48f', '#8f7656', W, D)));
  fl.rotation.x = -Math.PI / 2; fl.position.z = zb + D / 2; fl.receiveShadow = true; s.add(fl);
  const wp = wallpaper('#9aa58a', '#b3bc9f', W, H);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat(wp)); back.position.set(0, H / 2, zb); back.receiveShadow = true; s.add(back);
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(D, H), mat(wallpaper('#9aa58a', '#b3bc9f', D, H)));
    m.position.set(sx * W / 2, H / 2, zb + D / 2); m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; s.add(m);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), soft(0xd8d2c0)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zb + D / 2); s.add(ceil);
  // plinthe, poutre
  part(s, rbox(W, 0.16, 0.05, 0.02), soft(0x6e5a3e), { p: [0, 0.08, zb + 0.03], o: 0 });
  part(s, rbox(0.4, H, 0.18, 0.03), soft(0xb89a72), { p: [-0.55, H / 2, zb + 0.09], o: 0 });
  // fenêtre de nuit
  const win = new THREE.Group(); win.position.set(-1.75, 2.05, zb + 0.01); s.add(win);
  part(win, new THREE.PlaneGeometry(1.2, 1.3), flat(0x27375e), { o: 0, shadow: false });
  for (const [w, h, x, y] of [[1.36, 0.08, 0, 0.69], [1.36, 0.1, 0, -0.69], [0.08, 1.4, -0.64, 0], [0.08, 1.4, 0.64, 0], [0.05, 1.3, 0, 0], [1.2, 0.05, 0, 0.1]])
    part(win, rbox(w, h, 0.08, 0.02), soft(0xe9e1cf), { p: [x, y, 0.04], o: 0 });
  // cadre : dessin de famille
  const drawing = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);
    const fig = (x, y, r, c) => { g.fillStyle = c; g.fillRect(x - r * 0.8, y + r * 0.8, r * 1.6, r * 2); g.fillStyle = '#e9c9a6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); };
    fig(80, 110, 34, '#5d7f4d'); fig(176, 110, 34, '#8a5a3c'); fig(128, 210, 26, '#2f6fd6');
  });
  part(s, rbox(0.62, 0.76, 0.04, 0.02), soft(0x5a3a22), { p: [0.25, 2.25, zb + 0.03], o: 0 });
  part(s, new THREE.PlaneGeometry(0.5, 0.64), mat(drawing), { p: [0.25, 2.25, zb + 0.055], o: 0 });
  // calendrier
  const cal = canvasTex(320, 400, (g, w, h) => {
    g.fillStyle = '#f5efe2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8392b'; g.fillRect(0, 0, w, 100);
    g.fillStyle = '#fff'; g.font = '800 54px Fraunces'; g.textAlign = 'center'; g.fillText('DÉCEMBRE', w / 2, 70);
    g.fillStyle = '#2a2420'; g.font = '900 220px Fraunces'; g.fillText('24', w / 2, 330);
  });
  part(s, new THREE.PlaneGeometry(0.5, 0.62), mat(cal), { p: [1.15, 2.3, zb + 0.02], o: 0 });
  // porte
  part(s, rbox(1.0, 2.15, 0.06, 0.02), soft(0x8a5a36), { p: [2.05, 1.08, zb + 0.03], o: 0 });
  part(s, new THREE.SphereGeometry(0.04, 12, 8), soft(0xc9a24f, { metalness: 0.5, roughness: 0.4 }), { p: [1.7, 1.05, zb + 0.08], o: 0 });
  // table et chaises
  const wood = soft(0x9a7048);
  const tz = -0.55;
  part(s, rbox(2.1, 0.1, 1.05, 0.03), wood, { p: [0, 0.92, tz], o: 0 });
  for (const [x, z] of [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]]) part(s, rbox(0.08, 0.88, 0.08, 0.02), wood, { p: [x, 0.44, tz + z], o: 0 });
  for (const [x, z, ry] of [[-1.25, tz, Math.PI / 2], [0, tz - 0.75, 0], [1.25, tz, -Math.PI / 2]]) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; s.add(c);
    part(c, rbox(0.5, 0.06, 0.5, 0.02), wood, { p: [0, 0.5, 0], o: 0 });
    part(c, rbox(0.5, 0.7, 0.05, 0.02), wood, { p: [0, 0.88, -0.23], o: 0 });
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) part(c, rbox(0.05, 0.5, 0.05, 0.01), wood, { p: [a, 0.25, b], o: 0 });
  }
  // bols de soupe
  for (const [x, z] of [[-0.55, tz], [0, tz - 0.25], [0.55, tz]]) {
    const b = new THREE.Group(); b.position.set(x, 0.97, z); s.add(b);
    part(b, new THREE.SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), soft(0xd9cdb5, { side: THREE.DoubleSide }), { p: [0, 0.17, 0], o: 0.012 });
    part(b, new THREE.CircleGeometry(0.17, 32), soft(0xe0783c), { p: [0, 0.155, 0], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
  }
  // famille (assise : le bas du corps est caché par la table)
  human(s, { scale: 0.74, p: [-1.15, 0.36, tz], ry: Math.PI / 2 - 0.35, coat: 0x55704a, pants: 0x3a3a3a, hair: 0x5a3a24, hairStyle: 'bowl', buttons: false, seed: 2,
    armL: [-0.3, 0.75, 0.3], armR: [0.32, 0.78, 0.38], face: nvFace({ look: [0.6, 0.1], mood: 'talk' }) });
  human(s, { scale: 0.74, p: [0, 0.36, tz - 0.72], coat: 0x8a5a3c, pants: 0x3a3a3a, hair: 0x7a4a2a, hairStyle: 'bun', buttons: false, seed: 4,
    armL: [-0.32, 0.78, 0.35], armR: [0.32, 0.78, 0.35], face: nvFace({ mood: 'happy' }) });
  human(s, { scale: 0.74, p: [1.15, 0.36, tz], ry: -Math.PI / 2 + 0.35, coat: 0xf2b928, pants: 0x2d3b6e, scarf: 0x1f9e8f, hair: 0xc4552a, hairStyle: 'curly', seed: 11,
    armL: [-0.32, 0.78, 0.38], armR: [0.3, 0.75, 0.3], face: nvFace({ look: [-0.6, 0.1], mood: 'calm' }) });
  // lumière : suspension chaude + lueur bleue de la fenêtre
  const lx = 0, ly = 3.0, lz = tz + 0.15;
  limb(s, [lx, H, lz], [lx, ly + 0.15, lz], 0.01, soft(0x222222), 0);
  part(s, new THREE.ConeGeometry(0.42, 0.3, 40, 1, true), soft(0x8f8f86, { side: THREE.DoubleSide }), { p: [lx, ly + 0.08, lz], o: 0 });
  part(s, new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2cc).multiplyScalar(6) }), { p: [lx, ly - 0.03, lz], o: 0, shadow: false });
  const lamp = softLight(new THREE.PointLight(0xffc98a, 5, 9, 1.4), 1024, 8); lamp.position.set(lx, ly - 0.15, lz); s.add(lamp);
  const winL = softLight(new THREE.DirectionalLight(0x8fa6d8, 0.7), 1024, 10); winL.position.set(-3, 4, 4); winL.target.position.set(0, 1, -1);
  Object.assign(winL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); s.add(winL, winL.target);
  s.add(new THREE.HemisphereLight(0xe6dcc4, 0x4a3b2a, 0.9));
  return { scene: s, camera: cam([0.15, 1.8, 5.6], [0, 1.6, -2.6], 44), sub: 'Et chez nous,', post: { ao: 1, bloom: 0.6, grain: 0.035 } };
}

// ============ B. Place du village, automne (extérieur) ============
export function bareTree(parent, p, seed, scale = 1) {
  const R = rng(seed), m = soft(0x3e3229);
  const grow = (a, dir, len, rad, depth) => {
    const b = a.clone().add(dir.clone().multiplyScalar(len));
    tube(parent, [a.toArray(), a.clone().lerp(b, 0.5).add(new THREE.Vector3((R() - 0.5) * 0.1, 0, (R() - 0.5) * 0.1)).toArray(), b.toArray()], rad, m, 0, true);
    if (depth > 0) for (let i = 0; i < 2 + (R() < 0.4); i++) {
      const d = dir.clone().add(new THREE.Vector3((R() - 0.5) * 1.3, 0.2 + R() * 0.3, (R() - 0.5) * 0.6)).normalize();
      grow(b, d, len * 0.68, rad * 0.62, depth - 1);
    }
  };
  grow(new THREE.Vector3(...p), new THREE.Vector3(0, 1, 0), 2.0 * scale, 0.16 * scale, 4);
}
export function townHouse(parent, x, z, { w, floors, wall, seed, ry = 0 }) {
  const R = rng(seed), fh = 1.35, h = floors * fh + 0.4, d = 2.6;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  part(g, rbox(w, h, d, 0.03), soft(wall), { p: [0, h / 2, 0], o: 0 });
  // toit en ardoise à deux pans + cheminées
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.15, 0); sh.lineTo(0, 1.2); sh.lineTo(d / 2 + 0.15, 0); sh.closePath();
  part(g, new THREE.ExtrudeGeometry(sh, { depth: w + 0.1, bevelEnabled: false }), soft(0x4f5763), { p: [w / 2 + 0.05, h, 0], r: [0, -Math.PI / 2, 0], o: 0 });
  for (const cx of [-w * 0.3, w * 0.32]) part(g, rbox(0.3, 0.8, 0.3, 0.02), soft(0x8a5a46), { p: [cx, h + 0.9, -0.3], o: 0 });
  part(g, rbox(w + 0.06, 0.1, 0.12, 0.02), soft(0xe7e2d6), { p: [0, h - 0.02, d / 2 + 0.04], o: 0 });
  const n = Math.max(2, Math.round(w / 1.1));
  for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
    const wx = -w / 2 + (w / n) * (i + 0.5), wy = 0.75 + fl * fh;
    const door = fl === 0 && i === Math.floor(n / 2);
    if (door) { part(g, rbox(0.62, 1.15, 0.06, 0.02), soft(0x5b3f2c), { p: [wx, 0.58, d / 2 + 0.02], o: 0 }); continue; }
    const lit = R() < 0.3;
    part(g, new THREE.PlaneGeometry(0.46, 0.7), lit ? flat(0xffd27e) : soft(0x3b4656), { p: [wx, wy, d / 2 + 0.006], o: 0, shadow: false });
    part(g, rbox(0.56, 0.8, 0.04, 0.01), soft(0xeeeae0), { p: [wx, wy, d / 2 + 0.003], o: 0 });
    part(g, new THREE.PlaneGeometry(0.46, 0.7), lit ? flat(0xffd27e) : soft(0x3b4656), { p: [wx, wy, d / 2 + 0.026], o: 0, shadow: false });
    part(g, rbox(0.03, 0.7, 0.02, 0.005), soft(0xeeeae0), { p: [wx, wy, d / 2 + 0.035], o: 0 });
    part(g, rbox(0.46, 0.03, 0.02, 0.005), soft(0xeeeae0), { p: [wx, wy + 0.08, d / 2 + 0.035], o: 0 });
    for (const sx of [-1, 1]) part(g, rbox(0.2, 0.78, 0.04, 0.01), soft(0x5e6a5c), { p: [wx + sx * 0.37, wy, d / 2 + 0.03], o: 0 });
  }
}
export function sceneSquare() {
  setShading('flat');
  const s = new THREE.Scene();
  s.background = new THREE.Color(0xb8bcc0);
  s.fog = new THREE.Fog(0xb4b8bd, 9, 34);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), soft(0x8f8a80)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), soft(0x5d6b4c)); grass.rotation.x = -Math.PI / 2; grass.position.set(-3.5, 0.005, -4); grass.receiveShadow = true; s.add(grass);
  const walls = [0x9aa3ad, 0xb7b3a8, 0x8f9a9a, 0xa9a49a, 0x9ca7b4];
  let x = -7;
  for (let i = 0; i < 6; i++) { const w = 2.2 + (i % 3) * 0.6; townHouse(s, x + w / 2, -9, { w, floors: 3 + (i % 2), wall: walls[i % 5], seed: i + 3 }); x += w + 0.05; }
  // clocher
  part(s, rbox(1.6, 6.5, 1.6, 0.03), soft(0xa9a49a), { p: [2.2, 3.25, -13], o: 0 });
  part(s, new THREE.ConeGeometry(1.25, 2.6, 4), soft(0x4f5763), { p: [2.2, 7.8, -13], r: [0, Math.PI / 4, 0], o: 0 });
  const clk = canvasTex(256, 256, (g, W) => { g.fillStyle = '#f2eee4'; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 4, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2, 50); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + 60, W / 2 + 20); g.stroke(); });
  part(s, new THREE.CircleGeometry(0.5, 32), mat(clk), { p: [2.2, 5.4, -12.19], o: 0 });
  // grille, arbres nus, feuilles mortes
  for (let i = 0; i < 26; i++) part(s, rbox(0.04, 0.9, 0.04, 0.01), soft(0x2e2e30), { p: [-7 + i * 0.4, 0.45, -6.5], o: 0 });
  part(s, rbox(10.4, 0.05, 0.05, 0.01), soft(0x2e2e30), { p: [-2, 0.82, -6.5], o: 0 });
  bareTree(s, [-3.4, 0, -3.2], 5, 1.1);
  bareTree(s, [3.6, 0, -5.5], 8, 0.9);
  const R = rng(12);
  const leaf = new THREE.CircleGeometry(0.07, 5);
  for (let i = 0; i < 120; i++) part(s, leaf, soft([0xd9822b, 0xc45a2a, 0xe8a83a][i % 3]), { p: [-4 + R() * 8, 0.01, 2.5 - R() * 9], r: [-Math.PI / 2, 0, R() * 6], s: [1, 0.6 + R() * 0.5, 1], o: 0, shadow: false });
  // banc
  part(s, rbox(1.6, 0.08, 0.45, 0.02), soft(0x6e4a2e), { p: [2.3, 0.48, -2.6], o: 0 });
  part(s, rbox(1.6, 0.35, 0.06, 0.02), soft(0x6e4a2e), { p: [2.3, 0.78, -2.85], o: 0 });
  for (const sx of [-1, 1]) part(s, rbox(0.06, 0.48, 0.45, 0.01), soft(0x2e2e30), { p: [2.3 + sx * 0.7, 0.24, -2.6], o: 0 });
  // personnages
  human(s, { p: [-0.55, 0, 0.2], ry: 0.35, coat: 0xf2b928, pants: 0x2d3b6e, scarf: 0x1f9e8f, hair: 0xc4552a, hairStyle: 'curly', seed: 11,
    armR: [0.45, 0.6, 0.15], face: nvFace({ look: [0.7, 0.05], mood: 'talk' }) });
  human(s, { p: [0.7, 0, -0.2], ry: -0.45, coat: 0x8a6a4a, pants: 0x3a3a3a, scarf: 0xb8392b, hair: 0x4a2e1c, hairStyle: 'bun', seed: 6,
    face: nvFace({ look: [-0.7, 0.05], mood: 'calm' }) });
  // lumière grise d'automne, douce
  const sun = softLight(new THREE.DirectionalLight(0xfff1dc, 1.3), 2048, 10); sun.position.set(4, 9, 6); sun.target.position.set(0, 0, -3);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(sun, sun.target);
  s.add(new THREE.HemisphereLight(0xdfe4ea, 0x6a6458, 1.6));
  return { scene: s, camera: cam([0.1, 1.55, 5.2], [0.05, 1.9, -6], 50), sub: 'Ici, tout le monde se connaît.', post: { ao: 1, bloom: 0.25, grain: 0.035 } };
}
