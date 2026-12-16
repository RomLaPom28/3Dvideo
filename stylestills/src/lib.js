// Briques du style : ombrage toon, contour par coque inversée, visages plats dessinés.
import * as THREE from 'three';

// Générateur pseudo-aléatoire à graine (jamais Math.random).
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const INK = '#15110f';

export function makeGrad(levels, smooth = false) {
  const d = new Uint8Array(levels.flatMap((v) => [v, v, v, 255]));
  const t = new THREE.DataTexture(d, levels.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}
// Rampe d'ombrage des personnages. 'toon' = 3 aplats nets ; 'flat' = quasi plat, ombre très douce (style @novembreville).
// outlineRef > 0 : contour d'épaisseur constante à l'écran, calibré à cette distance caméra (m) ; 0 = unités monde (historique).
// litFace : le calque du visage reçoit la lumière de la scène comme la peau (vidéo HISTORIA) ; false = calque non éclairé (images fixes historiques).
export const STYLE = { grad: makeGrad([165, 220, 255]), outlineRef: 0, litFace: false, faceGlow: 0.22 };
export function setShading(mode) {
  STYLE.grad = mode === 'flat' ? makeGrad([205, 228, 246, 255, 255], true) : makeGrad([165, 220, 255]);
  for (const k of [...cache.keys()]) if (k[0] === 't') cache.delete(k);
}

const cache = new Map();
// Matériau toon 3 tons (personnages, créatures).
export function toon(color, opts = {}) {
  const k = 't' + color + JSON.stringify(opts);
  if (!cache.has(k)) cache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: STYLE.grad, ...opts }));
  return cache.get(k);
}
// Registres de la charte (docs/CHARTE-GRAPHIQUE.md §0) : rampe d'ombrage explicite, indépendante de setShading().
const REG = { doux: makeGrad([205, 228, 246, 255, 255], true), merveilleux: makeGrad([175, 215, 245, 255], true), menace: makeGrad([70, 150, 235]) };
export function mat(color, register = 'doux', opts = {}) {
  const k = 'r' + register + color + JSON.stringify(opts);
  if (!cache.has(k)) cache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: REG[register], ...opts }));
  return cache.get(k);
}
// Matériau lumineux (yeux, flammes) : k > 1 dépasse le blanc et déclenche le bloom.
export const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) });
// Matériau doux pour les décors.
export function soft(color, opts = {}) {
  const k = 's' + color + JSON.stringify(opts);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, ...opts }));
  return cache.get(k);
}
export function flat(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
}

function outlineMat(thick, color = 0x15110f) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: thick }, c: { value: new THREE.Color(color) }, ref: { value: STYLE.outlineRef } },
    vertexShader: `uniform float t; uniform float ref; void main(){
      float k = 1.0;
      if (ref > 0.0) k = clamp(-(modelViewMatrix * vec4(position,1.0)).z / ref, 0.35, 1.8);
      vec3 p = position + normal * t * k;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.0); }`,
    side: THREE.BackSide,
  });
}

// Ajoute une pièce à un parent, avec contour optionnel (épaisseur en unités monde).
export function part(parent, geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o = 0.03, shadow = true, oc } = {}) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(...s);
  m.castShadow = shadow;
  m.receiveShadow = true;
  g.add(m);
  if (o > 0) {
    const avg = (s[0] + s[1] + s[2]) / 3;
    const h = new THREE.Mesh(geo, outlineMat(o / avg, oc));
    h.scale.set(...s);
    g.add(h);
  }
  parent.add(g);
  return g;
}

// Membre : capsule d'un point à un autre.
export function limb(parent, a, b, rad, mat, o = 0.03) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const geo = new THREE.CapsuleGeometry(rad, Math.max(0.001, len), 6, 16);
  const g = part(parent, geo, mat, { p: A.clone().add(B).multiplyScalar(0.5).toArray(), o });
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return g;
}

// Tube le long d'une courbe (queues, bras longs, cheveux).
export function tube(parent, pts, rad, mat, o = 0.03, taper = true) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
  const geo = new THREE.TubeGeometry(curve, 48, rad, 14, false);
  if (taper) {
    const pos = geo.attributes.position, n = geo.attributes.normal;
    const segs = 49, rs = 15;
    for (let i = 0; i < segs; i++) {
      const f = 1 - 0.85 * (i / (segs - 1));
      const c = curve.getPointAt(i / (segs - 1));
      for (let j = 0; j < rs; j++) {
        const k = i * rs + j;
        const v = new THREE.Vector3().fromBufferAttribute(pos, k).sub(c).multiplyScalar(f).add(c);
        pos.setXYZ(k, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = true;
  }
  return part(parent, geo, mat, { o });
}

// ---------- Visage plat dessiné sur une sphère ----------
// Le canevas est en équirectangulaire (2:1). lon > 0 = vers la droite de l'écran, lat > 0 = vers le haut.
export function faceTexture(draw) {
  const W = 2048, H = 1024;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const K = W / (2 * Math.PI);
  const P = (lon, lat) => [(0.25 + lon / (2 * Math.PI)) * W, (0.5 - lat / Math.PI) * H];
  const api = {
    g, K, P,
    // ellipse en coordonnées angulaires (rayons en radians), corrigée de la latitude
    ell(lon, lat, rx, ry, fill, stroke, lw = 0) {
      const [x, y] = P(lon, lat);
      g.beginPath();
      g.ellipse(x, y, (rx * K) / Math.cos(lat), ry * K, 0, 0, Math.PI * 2);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.lineWidth = lw * K; g.strokeStyle = stroke; g.stroke(); }
    },
    path(pts, { stroke = '#15110f', lw = 0.03, fill, close = false } = {}) {
      g.beginPath();
      pts.forEach(([lo, la], i) => { const [x, y] = P(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      if (close) g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.lineWidth = lw * K; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = stroke; g.stroke(); }
    },
    // courbe quadratique lon/lat
    arc(a, ctrl, b, { stroke = '#15110f', lw = 0.03, fill } = {}) {
      const [ax, ay] = P(...a), [cx, cy] = P(...ctrl), [bx, by] = P(...b);
      g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by);
      if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
      if (stroke) { g.lineWidth = lw * K; g.lineCap = 'round'; g.strokeStyle = stroke; g.stroke(); }
    },
    blush(lon, lat, r, col = 'rgba(240,120,130,') {
      const [x, y] = P(lon, lat);
      const gr = g.createRadialGradient(x, y, 0, x, y, r * K);
      gr.addColorStop(0, col + '0.75)'); gr.addColorStop(0.6, col + '0.45)'); gr.addColorStop(1, col + '0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * K * 1.3, r * K, 0, 0, Math.PI * 2); g.fill();
    },
  };
  draw(api);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  // vidéo : redessiner le même canevas (pas de nouvelle texture par image)
  t.userData.redraw = (d) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); api.lidColor = undefined; d(api); t.needsUpdate = true; };
  return t;
}

// Œil du style : grand blanc cerclé noir, pupille noire, reflets blancs.
// slit ∈ [0,1] : pupille fendue verticale (registre menace).
// sy ∈ ]0,1] : œil écrasé verticalement (clignement), pupille découpée dans le blanc.
export function eye(f, lon, lat, { r = 0.26, look = [0, 0], pupil = 0.55, lid = 0, glow, slit = 0, sy = 1 } = {}) {
  if (sy < 0.12) { f.path([[lon - r, lat], [lon + r, lat]], { lw: 0.04 }); return; }
  f.ell(lon, lat, r, r * 1.05 * sy, glow ? glow.white : '#ffffff', '#15110f', 0.045);
  if (sy < 1) { f.g.save(); const [x, y] = f.P(lon, lat); f.g.beginPath(); f.g.ellipse(x, y, (r * f.K) / Math.cos(lat), r * 1.05 * sy * f.K, 0, 0, Math.PI * 2); f.g.clip(); }
  const pr = r * pupil;
  const plon = lon + look[0] * (r - pr) * 0.8, plat = lat + look[1] * (r - pr) * 0.8;
  f.ell(plon, plat, pr * (1 - 0.8 * slit), pr * (1.08 + 0.5 * slit), glow ? glow.pupil : '#15110f');
  if (!glow && slit < 0.5) {
    f.ell(plon - pr * 0.35, plat + pr * 0.38, pr * 0.32, pr * 0.32, '#ffffff');
    f.ell(plon + pr * 0.35, plat - pr * 0.35, pr * 0.13, pr * 0.13, '#ffffff');
  }
  if (sy < 1) { f.g.restore(); f.ell(lon, lat, r, r * 1.05 * sy, null, '#15110f', 0.045); }
  if (lid > 0) { // paupière (fatigue / suspicion)
    f.g.save();
    const [x, y] = f.P(lon, lat);
    f.g.beginPath(); f.g.ellipse(x, y, r * f.K, r * 1.05 * f.K, 0, 0, Math.PI * 2); f.g.clip();
    f.g.fillStyle = lid > 0 ? f.lidColor || '#e9c9a6' : '';
    f.g.fillRect(x - r * f.K * 1.2, y - r * f.K * 1.2, r * f.K * 2.4, r * f.K * 2.4 * lid);
    const ly = y - r * f.K * 1.2 + r * f.K * 2.4 * lid;
    f.g.beginPath(); f.g.moveTo(x - r * f.K * 1.1, ly); f.g.lineTo(x + r * f.K * 1.1, ly);
    f.g.lineWidth = 0.05 * f.K; f.g.strokeStyle = '#15110f'; f.g.stroke();
    f.g.restore();
    f.ell(lon, lat, r, r * 1.05, null, '#15110f', 0.045);
  }
}

// Tête : sphère toon + calque visage non éclairé + contour.
export function head(parent, { r = 0.5, skin = 0xe9c9a6, p = [0, 0, 0], face, ears = true, o = 0.035 }) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.userData.head = { r, face: !!face };
  parent.add(g);
  part(g, new THREE.SphereGeometry(r, 64, 48), toon(skin), { o }).children[0].receiveShadow = false; // peau propre, sans ombres de mèches
  if (face) {
    const map = faceTexture(face);
    // visage éclairé : même rampe que la peau + légère émission (les yeux restent lisibles de nuit sans « flotter » sur la tête)
    const fmat = STYLE.litFace
      ? new THREE.MeshToonMaterial({ map, gradientMap: STYLE.grad, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: STYLE.faceGlow })
      : new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false });
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * 1.004, 96, 64), fmat);
    m.renderOrder = 2;
    g.add(m);
    g.userData.faceMesh = m;
  }
  if (ears) for (const sx of [-1, 1]) {
    part(g, new THREE.SphereGeometry(r * 0.17, 24, 16), toon(skin), { p: [sx * r * 0.97, -r * 0.05, 0], s: [0.6, 1, 1], o: o * 0.8 });
  }
  return g;
}

// Change le visage d'une tête existante (animation). key : si identique au précédent, rien n'est redessiné.
export function setFace(hd, draw, key) {
  const m = hd.userData.faceMesh;
  if (!m || (key !== undefined && m.userData.key === key)) return;
  m.userData.key = key;
  m.material.map.userData.redraw(draw);
}

export function lerp(a, b, t) { return a + (b - a) * t; }
