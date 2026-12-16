// Constructeurs réutilisables : humain, décors, accessoires.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, limb, toon, soft, flat, head, eye, rng } from './lib.js';

export const INK = '#15110f';

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));

// ---------- Humain (pieds à l'origine, regard vers +z) ----------
export function human(parent, o) {
  const {
    p = [0, 0, 0], ry = 0, scale = 1,
    skin = 0xe9c9a6, coat = 0x2f6fd6, pants = 0x22305a, shoes = 0x3a2a22,
    scarf, hair = 0x1b1714, hairStyle = 'curly', face, armL, armR, buttons = true, seed = 1, neck = 0,
  } = o;
  const g = new THREE.Group();
  g.position.set(...p); g.rotation.y = ry; g.scale.setScalar(scale);
  g.userData.actor = o.name || 'personnage';
  parent.add(g);
  // jambes et chaussures
  for (const sx of [-1, 1]) {
    limb(g, [sx * 0.13, 0.12, 0], [sx * 0.13, 0.42, 0], 0.075, toon(pants));
    part(g, new THREE.SphereGeometry(0.12, 24, 16), toon(shoes), { p: [sx * 0.14, 0.07, 0.05], s: [0.85, 0.55, 1.25] });
  }
  // manteau en cloche
  const prof = [[0.001, 0.33], [0.36, 0.33], [0.42, 0.36], [0.41, 0.42], [0.35, 0.72], [0.3, 0.98], [0.2, 1.1], [0.001, 1.13]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  part(g, new THREE.LatheGeometry(prof, 48), toon(coat), { o: 0.03 });
  if (buttons) for (let i = 0; i < 3; i++) {
    const y = 0.5 + i * 0.17, z = 0.395 - (y - 0.4) * 0.17;
    part(g, new THREE.SphereGeometry(0.032, 12, 8), toon(0x1b1714), { p: [0, y, z], o: 0 });
  }
  // bras
  const shL = [-0.27, 0.98, 0], shR = [0.27, 0.98, 0];
  const hL = armL || [-0.42, 0.52, 0.08], hR = armR || [0.42, 0.52, 0.08];
  limb(g, shL, hL, 0.085, toon(coat));
  limb(g, shR, hR, 0.085, toon(coat));
  for (const h of [hL, hR]) part(g, new THREE.SphereGeometry(0.1, 20, 14), toon(skin), { p: h });
  // écharpe
  if (scarf) {
    part(g, new THREE.TorusGeometry(0.21, 0.075, 14, 32), toon(scarf), { p: [0, 1.1, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1] });
    limb(g, [0.12, 1.05, 0.2], [0.17, 0.72, 0.3], 0.06, toon(scarf));
  }
  // tête
  const r = 0.52;
  if (neck) limb(g, [0, 1.05, 0], [0, 1.1 + neck, 0], 0.11, toon(skin), 0.02);
  const hd = head(g, { r, skin, p: [0, 1.1 + neck + r * 0.86, 0], face });
  // cheveux
  const R = rng(seed);
  const hm = toon(hair);
  if (hairStyle === 'curly') {
    part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), hm, { r: [-0.3, 0, 0], o: 0.03 });
    for (let i = 0; i < 14; i++) {
      const th = R() * Math.PI * 2, ph = 0.1 + R() * 0.6;
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      dir.applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.3);
      if (dir.z > 0.3 && dir.y < 0.8) continue; // dégager le front
      part(hd, new THREE.SphereGeometry(r * (0.2 + R() * 0.12), 16, 12), hm, { p: dir.multiplyScalar(r * 0.95).toArray(), o: 0.025 });
    }
  } else if (hairStyle === 'spiky') {
    // mèches : cônes aplatis qui partent du crâne et retombent (frange, côtés, nuque)
    part(hd, new THREE.SphereGeometry(r * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.45), hm, { r: [-0.2, 0, 0], o: 0.025 });
    const locks = [];
    for (let i = 0; i < 7; i++) locks.push([-0.75 + i * 0.25, 0.82, 0.32]);         // frange courte, au-dessus des sourcils
    for (let i = 0; i < 9; i++) locks.push([Math.PI * (0.45 + i * 0.14), 0.3, 1.0]);  // côtés et nuque
    for (const [a, el, len] of locks) {
      const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const base = dir.clone().multiplyScalar(r * 0.78).add(new THREE.Vector3(0, r * el, 0));
      const tip = dir.clone().multiplyScalar(r * 1.02).add(new THREE.Vector3(0, r * (el - 0.55 * len) + (R() - 0.5) * 0.06, 0));
      tip.x += (R() - 0.5) * 0.08;
      const m = part(hd, new THREE.ConeGeometry(r * 0.2, base.distanceTo(tip) + 0.12, 10), hm, { p: base.clone().add(tip).multiplyScalar(0.5).toArray(), s: [1, 1, 0.45], o: 0.02 });
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tip.clone().sub(base).normalize());
      m.rotateY(a);
    }
  } else if (hairStyle === 'bowl') {
    part(hd, new THREE.SphereGeometry(r * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), hm, { r: [-0.35, 0, 0], o: 0.03 });
  } else if (hairStyle === 'bun') {
    part(hd, new THREE.SphereGeometry(r * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), hm, { r: [-0.3, 0, 0], o: 0.03 });
    part(hd, new THREE.SphereGeometry(r * 0.32, 24, 16), hm, { p: [0, r * 1.02, -r * 0.25] });
  }
  return { g, head: hd };
}

// Visage humain standard.
export function humanFace({ look = [0, 0], mood = 'smile', brows = 'up', lidColor } = {}) {
  return (f) => {
    f.lidColor = lidColor;
    const ex = 0.33, ey = 0.02, er = 0.25;
    const scared = mood === 'scared', cool = mood === 'cool';
    const lid = cool ? 0.5 : 0;
    eye(f, -ex, ey, { r: er, look, pupil: scared ? 0.3 : 0.52, lid });
    eye(f, ex, ey, { r: er, look, pupil: scared ? 0.3 : 0.52, lid });
    if (cool) {
      const by2 = ey + er * 0.35;
      f.path([[-ex - 0.2, by2 + 0.02], [-ex + 0.14, by2 + 0.06]], { lw: 0.055 });
      f.path([[ex - 0.14, by2 + 0.1], [ex + 0.2, by2 + 0.16]], { lw: 0.055 });
      f.path([[-0.1, -0.31], [0.05, -0.3], [0.13, -0.26]], { lw: 0.035 });
      f.ell(0, -0.12, 0.05, 0.045, null, 'rgba(60,30,20,0.5)', 0.02);
    }
    // sourcils
    const by = ey + er + 0.12;
    if (cool) {} else if (brows === 'up') {
      f.arc([-ex - 0.13, by - 0.02], [-ex, by + 0.06], [-ex + 0.12, by], { lw: 0.045 });
      f.arc([ex - 0.12, by], [ex, by + 0.06], [ex + 0.13, by - 0.02], { lw: 0.045 });
    } else if (brows === 'worried') {
      f.path([[-ex - 0.13, by - 0.03], [-ex + 0.1, by + 0.06]], { lw: 0.05 });
      f.path([[ex - 0.1, by + 0.06], [ex + 0.13, by - 0.03]], { lw: 0.05 });
    }
    if (!cool) { f.blush(-0.56, -0.2, 0.1); f.blush(0.56, -0.2, 0.1); }
    if (mood === 'smile') f.arc([-0.14, -0.27], [0, -0.42], [0.14, -0.27], { lw: 0.04 });
    if (scared) {
      f.path([[-0.12, -0.34], [-0.06, -0.3], [0, -0.34], [0.06, -0.3], [0.12, -0.34]], { lw: 0.035 });
      // goutte de sueur
      const [x, y] = f.P(0.62, 0.32);
      const g = f.g, k = f.K;
      g.beginPath(); g.moveTo(x, y - 0.1 * k);
      g.quadraticCurveTo(x + 0.07 * k, y + 0.02 * k, x, y + 0.06 * k);
      g.quadraticCurveTo(x - 0.07 * k, y + 0.02 * k, x, y - 0.1 * k);
      g.fillStyle = '#9fd8ff'; g.fill(); g.lineWidth = 0.022 * k; g.strokeStyle = INK; g.stroke();
    }
  };
}

// ---------- Décor ----------
export function woodFloor(w, d, base = '#8a5a36') {
  return canvasTex(1024, 1024, (g, W, H) => {
    const R = rng(7);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const l = 0.85 + R() * 0.25;
      g.fillStyle = shade(base, l);
      g.fillRect((i * W) / n, 0, W / n, H);
      g.fillStyle = 'rgba(40,20,10,0.55)';
      g.fillRect((i * W) / n, 0, 4, H);
      const cut = R() * H;
      g.fillRect((i * W) / n, cut, W / n, 4);
    }
  }, [w / 3, d / 3]);
}

export function shade(hex, l) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(l);
  return '#' + c.getHexString();
}

export function room(parent, { w = 8, d = 8, h = 4.2, wall = 0xd9b77e, trim = 0x7a4f2e, floor = '#8a5a36', floorTex = true }) {
  const fm = floorTex ? new THREE.MeshStandardMaterial({ map: woodFloor(w, d, floor), roughness: 0.9 }) : soft(floor);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; parent.add(fl);
  const wm = soft(wall);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm);
  back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; parent.add(back);
  for (const sx of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm);
    s.position.set(sx * w / 2, h / 2, 0); s.rotation.y = -sx * Math.PI / 2; s.receiveShadow = true; parent.add(s);
  }
  // plinthe
  part(parent, rbox(w, 0.22, 0.06, 0.02), soft(trim), { p: [0, 0.11, -d / 2 + 0.03], o: 0 });
  return { back };
}

// Fenêtre à croisillons. sky = couleur ou texture des vitres.
export function windowFrame(parent, { p, w = 1.4, h = 1.8, frame = 0xf3ede0, glass = 0x2c3e6b, emissive = 0, ry = 0, curtains }) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g);
  const gm = new THREE.MeshBasicMaterial({ color: glass, toneMapped: emissive > 0 ? false : true });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); pane.position.z = 0.01; g.add(pane);
  const fm = toon(frame), t = 0.09;
  part(g, rbox(w + t * 2, t, 0.12, 0.03), fm, { p: [0, h / 2, 0.05], o: 0.015 });
  part(g, rbox(w + t * 2 + 0.15, t * 1.2, 0.22, 0.03), fm, { p: [0, -h / 2, 0.08], o: 0.015 });
  for (const sx of [-1, 1]) part(g, rbox(t, h, 0.12, 0.03), fm, { p: [sx * (w / 2 + t / 2), 0, 0.05], o: 0.015 });
  part(g, rbox(t * 0.6, h, 0.06, 0.02), fm, { p: [0, 0, 0.04], o: 0 });
  part(g, rbox(w, t * 0.6, 0.06, 0.02), fm, { p: [0, h * 0.1, 0.04], o: 0 });
  if (curtains) for (const sx of [-1, 1]) {
    part(g, rbox(0.4, h + 0.3, 0.1, 0.05), toon(curtains), { p: [sx * (w / 2 + 0.3), -0.05, 0.12], o: 0.02 });
  }
  return g;
}

export function wallClock(parent, p, time = [10, 10]) {
  const tex = canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, W);
    g.translate(W / 2, W / 2);
    for (let i = 0; i < 12; i++) {
      g.save(); g.rotate((i * Math.PI) / 6);
      g.fillStyle = INK; g.fillRect(-6, -W * 0.44, 12, i % 3 ? 34 : 56); g.restore();
    }
    const hand = (a, l, wd, c) => { g.save(); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-wd / 2, -l, wd, l + 20, wd / 2); g.fill(); g.restore(); };
    hand(((time[0] % 12) + time[1] / 60) * Math.PI / 6, W * 0.24, 22, INK);
    hand(time[1] * Math.PI / 30, W * 0.36, 14, INK);
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
  });
  const grp = part(parent, new THREE.CylinderGeometry(0.45, 0.45, 0.1, 48), toon(0x5a3a22), { p, r: [Math.PI / 2, 0, 0], o: 0.03 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.39, 48), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  face.position.set(p[0], p[1], p[2] + 0.056); parent.add(face);
  return grp;
}

export function calendar(parent, p, month, day) {
  const tex = canvasTex(320, 400, (g, W, H) => {
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c0392b'; g.fillRect(0, 0, W, 110);
    g.fillStyle = '#fff'; g.font = '800 64px Fraunces'; g.textAlign = 'center'; g.fillText(month, W / 2, 80);
    g.fillStyle = INK; g.font = '900 210px Fraunces'; g.fillText(day, W / 2, 330);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.position.set(...p); parent.add(m); return m;
}

export function pendantLamp(parent, p, color = 0xffd08a, intensity = 30) {
  limb(parent, [p[0], p[1] + 2, p[2]], [p[0], p[1] + 0.2, p[2]], 0.012, toon(0x222222), 0);
  part(parent, new THREE.ConeGeometry(0.45, 0.35, 40, 1, true), toon(0x2f5d50, { side: THREE.DoubleSide }), { p: [p[0], p[1] + 0.12, p[2]], o: 0.02 });
  part(parent, new THREE.SphereGeometry(0.12, 20, 14), flat(0xfff1c8), { p: [p[0], p[1] - 0.02, p[2]], o: 0, shadow: false });
  const L = new THREE.PointLight(color, intensity, 9, 1.6);
  L.position.set(p[0], p[1] - 0.15, p[2]); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.002;
  parent.add(L);
  return L;
}

export function tree(parent, p, { h = 2.6, crown = 1.1, color = 0x5a9e4b, trunk = 0x6b4426, seed = 3, o = 0.03 } = {}) {
  const R = rng(seed);
  limb(parent, [p[0], p[1], p[2]], [p[0], p[1] + h, p[2]], 0.14 * crown, toon(trunk), o);
  for (let i = 0; i < 5; i++) {
    const a = R() * Math.PI * 2, d = i ? crown * 0.55 : 0;
    part(parent, new THREE.SphereGeometry(crown * (0.6 + R() * 0.25), 24, 16), toon(color),
      { p: [p[0] + Math.cos(a) * d, p[1] + h + (i ? -0.1 + R() * 0.4 : 0.3) * crown, p[2] + Math.sin(a) * d], o });
  }
}

export function skyTex(top, bottom, mid) {
  return canvasTex(16, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); if (mid) gr.addColorStop(0.6, mid); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}

export function cloud(parent, p, s = 1, seed = 1) {
  const R = rng(seed);
  for (let i = 0; i < 6; i++) {
    part(parent, new THREE.SphereGeometry(s * (0.5 + R() * 0.4), 20, 14), toon(0xffffff),
      { p: [p[0] + (i - 2.5) * s * 0.55, p[1] + R() * s * 0.4, p[2] + R() * 0.2], s: [1, 0.8, 0.8], o: 0.03, shadow: false });
  }
}
