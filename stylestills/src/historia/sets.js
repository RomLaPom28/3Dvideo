// HISTORIA : bibliothèque de décors. Un décor = fonction(opts) → { scene, cams, post, update?(t, u) }.
// cams : nom → [position, cible, fov, up?]. Les plans de story.json ne citent que ces noms (+ un mouvement).
import * as THREE from 'three';
import { part, limb, tube, soft, flat, glow, rng, setShading } from '../lib.js';
import { canvasTex, rbox, skyTex } from '../build.js';
import { townHouse, softLight } from '../scenes2.js';
import { street, scatter, bunkerRoom, concrete, zombie, zCloseup, zBunker03, zBunker09, zBunker13, zBunker47, zBunker100, zRegistre, POST, hard, camFeed } from '../scenes5.js';
import { civilActor } from './actors.js';

const PLANE = (w, h) => new THREE.PlaneGeometry(w, h);
const basic = (map, k = 1.1) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), toneMapped: true });
function lights(s, { key = 0x8fa6ff, ki = 1.3, kp = [-4, 14, -22], kt = [0, 0, -4], hemi = [0x3a4a7a, 0x1a1410, 0.9], box = 12 } = {}) {
  const L = softLight(new THREE.DirectionalLight(key, ki), 2048, 4); L.position.set(...kp); L.target.position.set(...kt);
  Object.assign(L.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far: 70 }); s.add(L, L.target);
  s.add(new THREE.HemisphereLight(...hemi));
}

// ---------- Écrans de la salle de contrôle (textes en français) ----------
export function paintScreen(g, W, H, kind, p = {}) {
  const red = /alerte|detecte|confinement|compte/.test(kind);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, red ? '#4a0608' : '#0c2236'); bg.addColorStop(1, red ? '#1a0204' : '#061420');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = red ? 'rgba(255,90,90,0.12)' : 'rgba(127,216,255,0.08)'; g.lineWidth = 2;
  for (let y = 0; y < H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const C = red ? '#ff5a5a' : '#7fd8ff', C2 = red ? '#ffd0d0' : '#cfefff';
  g.textAlign = 'center'; g.fillStyle = C;
  const big = (txt, y, px, col = C) => { g.font = `${px}px Anton`; g.fillStyle = col; g.fillText(txt, W / 2, y); };
  if (kind === 'registre' || kind === 'recherche') {
    g.textAlign = 'left'; g.font = 'bold 46px monospace'; g.fillText('REGISTRE DES HABITANTS', 48, 72); g.fillRect(48, 90, W - 96, 3);
    const rows = [['03', 'MOREAU', 4], ['09', 'GIRARD', 2], ['13', 'DUPUIS', 3], ['22', 'BONNET', 5], ['29', 'LAMBERT', 3], ['36', 'FONTAINE', 4], ['47', 'ROUSSEL', 1], ['64', 'MERCIER', 2], ['78', 'BLANC', 5]];
    g.font = 'bold 36px monospace';
    rows.slice(0, kind === 'recherche' ? 4 : 9).forEach(([b, n, h], i) => { g.fillStyle = C2; g.fillText(`BUNKER ${b}   FAM. ${n.padEnd(9)} ${h} HAB.`, 60, 146 + i * 48); });
    if (kind === 'recherche') {
      g.fillStyle = 'rgba(127,216,255,0.15)'; g.fillRect(48, 380, W - 96, 120); g.strokeStyle = C; g.lineWidth = 4; g.strokeRect(48, 380, W - 96, 120);
      g.fillStyle = C; g.font = 'bold 40px monospace'; g.fillText('RECHERCHE : ', 76, 455);
      const txt = 'MON NOM'.slice(0, Math.floor((p.u ?? 1) * 9)); g.fillStyle = '#fff'; g.fillText(txt + ((p.u ?? 1) * 6 % 1 < 0.5 ? '_' : ''), 380, 455);
    }
  } else if (kind === 'fiche' || kind === 'photo') {
    g.textAlign = 'left'; g.font = 'bold 40px monospace'; g.fillText('1 RÉSULTAT', 48, 70); g.fillRect(48, 86, W - 96, 3);
    g.fillStyle = '#e9e2cf'; g.fillRect(70, 120, 360, 440);  // photo d'identité du bébé
    g.fillStyle = '#d8cfb6'; g.fillRect(90, 140, 320, 400);
    g.fillStyle = '#f3dcc8'; g.beginPath(); g.arc(250, 330, 120, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#15110f'; g.stroke();
    g.fillStyle = '#e8d8f0'; g.beginPath(); g.arc(250, 300, 126, Math.PI * 1.05, Math.PI * 1.95); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#15110f'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(250 + sx * 42, 330, 18, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    g.strokeStyle = '#b0483a'; g.lineWidth = 8; g.beginPath(); g.ellipse(250, 255, 20, 26, 0, 0, 7); g.stroke();
    g.fillStyle = C2; g.font = 'bold 38px monospace';
    ['NOM : ———', 'BUNKER : AUCUN', 'TROUVÉ : HÔPITAL', 'SIGNE : CICATRICE 0'].forEach((l, i) => g.fillText(l, 470, 190 + i * 70));
    if (kind === 'photo') { g.strokeStyle = '#ff5a5a'; g.lineWidth = 6; g.beginPath(); g.arc(250, 255, 60, 0, 7); g.stroke(); }
  } else if (kind === 'patient') { big('PATIENT', H * 0.47, 200, '#ff5a5a'); big('ZÉRO', H * 0.86, 230, '#ff5a5a'); }
  else if (kind === 'alerte') { big('⚠ ALERTE', H * 0.62, 190); }
  else if (kind === 'detecte') { big('PATIENT ZÉRO', H * 0.45, 112); big('DÉTECTÉ', H * 0.8, 150, '#fff'); }
  else if (kind === 'confinement') { big('CONFINEMENT', H * 0.5, 125); big('DE TOUS LES BUNKERS', H * 0.76, 62, C2); }
  else if (kind === 'compte') { big(String(p.n ?? 10), H * 0.84, 520, '#ffd0d0'); }
  else if (kind === 'eteint') { g.fillStyle = '#05080c'; g.fillRect(0, 0, W, H); }
  else if (kind === 'message') { g.font = 'bold 44px monospace'; g.fillText('1 NOUVEAU MESSAGE', W / 2, 120); big('POUR TOI.', H * 0.62, 190, '#fff'); }
  else if (kind === 'signe') { big('POUR TOI.', H * 0.4, 150, '#fff'); g.font = 'bold 48px monospace'; g.fillStyle = C; g.fillText('SIGNÉ :', W / 2, H * 0.6); big('BUNKER 47', H * 0.86, 140, '#ffd23c'); }
}
function screenTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 620;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  let last = '';
  t.userData.show = (kind, p = {}) => { const k = kind + JSON.stringify(p); if (k === last) return; last = k; paintScreen(c.getContext('2d'), 1024, 620, kind, p); t.needsUpdate = true; };
  return t;
}

// ---------- Studio de contrôle (planches personnages : neutre / nuit / rouge) ----------
export function studio({ light = 'neutre' } = {}) {
  setShading('flat');
  const s = new THREE.Scene();
  const bg = { neutre: 0x9aa3ad, nuit: 0x0c1220, rouge: 0x2a0a0c }[light];
  s.background = new THREE.Color(bg);
  const fl = new THREE.Mesh(PLANE(40, 40), soft(new THREE.Color(bg).multiplyScalar(light === 'neutre' ? 1.1 : 1.6).getHex())); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  if (light === 'neutre') lights(s, { key: 0xfff2e0, ki: 2.2, kp: [5, 9, 8], kt: [0, 1, 0], hemi: [0xdfe8ff, 0x6a5a4a, 1.2] });
  if (light === 'nuit') { lights(s, { key: 0x8fa6ff, ki: 0.9, kp: [-6, 10, -6], kt: [0, 1, 0], hemi: [0x2a3a6a, 0x0a0a10, 0.6] });
    const L = new THREE.PointLight(0xffc27a, 6, 9, 1.6); L.position.set(2.5, 3.2, 3); s.add(L); }
  if (light === 'rouge') { lights(s, { key: 0xff4a3a, ki: 1.6, kp: [4, 6, 6], kt: [0, 1, 0], hemi: [0x5a1010, 0x100404, 0.7] }); }
  const night = light !== 'neutre';
  return { scene: s, post: { ...POST(0.5), key: night ? 0.2 : 0.42, rim: night ? 0.3 : 0.1, rimColor: light === 'rouge' ? 0xffb0a0 : 0xbfd8ff }, cams: {
    rang: [[0, 1.35, 7.2], [0, 1.05, 0], 40], face: [[0, 1.62, 1.9], [0, 1.55, 0], 32], buste: [[0.3, 1.5, 2.8], [0, 1.35, 0], 38] } };
}

// ---------- Rue (nuit) ----------
function noticeBoard(s, p) {
  const g = new THREE.Group(); g.position.set(...p); s.add(g);
  for (const sx of [-1, 1]) limb(g, [sx * 0.75, 0, 0], [sx * 0.75, 2.2, 0], 0.045, soft(0x3a3028), 0.02);
  part(g, rbox(1.7, 1.2, 0.06, 0.02), soft(0x6a4a30), { p: [0, 1.6, 0], o: 0.02 });
  const t = canvasTex(512, 360, (x, W, H) => {
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, W, H); x.fillStyle = '#15110f'; x.font = '44px Anton'; x.textAlign = 'center'; x.fillText('LISTE DES ABRIS', W / 2, 54);
    x.font = 'bold 26px monospace'; x.textAlign = 'left';
    ['MOREAU ..... 03', 'GIRARD ..... 09', 'DUPUIS ..... 13', 'ROUSSEL .... 47', 'BONNET ..... 22', 'LAMBERT .... 29', 'FONTAINE ... 36'].forEach((l, i) => { x.fillText('✓ ' + l, 40, 104 + i * 36); });
  });
  part(g, PLANE(1.58, 1.1), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), { p: [0, 1.6, 0.035], o: 0 });
  return g;
}
export function rue({ seed = 1, list = false } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); street(s, { seed });
  if (list) { noticeBoard(s, [-2.2, 0, -1.2]); const L = new THREE.SpotLight(0xffe2b0, 7, 6, 0.6, 0.6, 1.2); L.position.set(-1.6, 3.2, 1.2); L.target.position.set(-2.2, 1.6, -1.2); s.add(L, L.target); }
  return { scene: s, post: { ...POST(0.5), exposure: 1.3 }, cams: {
    large_haut: [[0.3, 7.5, 9], [0, 0.5, -8], 50], large: [[0.4, 1.8, 6.5], [0, 1.2, -6], 52], bas: [[0.3, 0.45, 4.2], [0, 1.6, -3], 56],
    plan_moyen: [[0.5, 1.6, 3.4], [0, 1.4, 0], 46], gros: [[0.3, 1.75, 3.1], [0, 1.65, 0], 38], dos: [[0.2, 1.8, 3.2], [0, 1.2, -8], 50],
    liste: [[-1.75, 1.8, 1.5], [-2.2, 1.6, -1.2], 46], cote: [[3.3, 1.9, 2.5], [-0.5, 1.1, -3], 46], haut: [[0.4, 3.4, 5.8], [0, 1.0, -5], 50], aerien: [[0.5, 14, 6], [0, 0, -8], 50],
  } };
}
export function rueZombie() { const r = zCloseup(); return { scene: r.scene, post: r.post, cams: { contre: [[0.5, 0.95, 2.6], [0, 1.85, 0], 56] } }; }

// ---------- La ville vue du ciel : une trappe de bunker dans chaque cour ----------
export function villeCiel({ hatches = 'ouvertes' } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = skyTex('#05070f', '#1c2340', '#0b1024'); s.fog = new THREE.FogExp2(0x121830, 0.018);
  const ground = new THREE.Mesh(PLANE(120, 120), soft(0x2a2d33)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const R = rng(4), lids = [], walls = [0x4a4f63, 0x5a5058, 0x46545c, 0x5c5450];
  for (let bx = -2; bx <= 2; bx++) for (let bz = -3; bz <= 1; bz++) {
    const cx = bx * 9, cz = bz * 9;
    part(s, PLANE(6.6, 6.6), soft(0x34463a), { p: [cx, 0.01, cz], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
    townHouse(s, cx - 1.4, cz - 1.6, { w: 3.0, floors: 2 + ((bx + bz + 9) % 2), wall: walls[(bx + bz + 8) % 4], seed: 300 + bx * 11 + bz });
    const hx = cx + 1.8, hz = cz + 1.7;
    part(s, new THREE.CylinderGeometry(0.62, 0.66, 0.12, 32), soft(0x5a5c60, { metalness: 0.3 }), { p: [hx, 0.06, hz], o: 0.03 });
    part(s, new THREE.CircleGeometry(0.5, 32), flat(0xffc070), { p: [hx, 0.125, hz], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false });
    const hinge = new THREE.Group(); hinge.position.set(hx, 0.14, hz - 0.55); s.add(hinge);
    part(hinge, new THREE.CylinderGeometry(0.58, 0.58, 0.07, 32), soft(0x7a7c80, { metalness: 0.35 }), { p: [0, 0, 0.55], o: 0.025 });
    const lamp = part(hinge, new THREE.SphereGeometry(0.07, 10, 8), glow(0xff3a2a, 0.2), { p: [0, 0.06, 0.55], o: 0, shadow: false });
    lids.push({ hinge, lamp, d: R() * 0.35 });
    for (let k = 0; k < 2; k++) part(s, new THREE.SphereGeometry(0.5 + R() * 0.3, 14, 10), soft(0x2f5a34), { p: [cx - 2.6 + R() * 1.2, 0.4, cz + 1.8 + R() * 1.2], o: 0.02 });
  }
  for (let i = -3; i <= 3; i++) { part(s, PLANE(2.2, 120), soft(0x1f2126), { p: [i * 9 + 4.5, 0.012, 0], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false }); part(s, PLANE(120, 2.2), soft(0x1f2126), { p: [0, 0.013, i * 9 + 4.5], r: [-Math.PI / 2, 0, 0], o: 0, shadow: false }); }
  lights(s, { ki: 1.6, kp: [-10, 30, -12], kt: [0, 0, -8], box: 40, hemi: [0x6a7aaa, 0x2a2018, 1.5] });
  for (const [x, z] of [[4.5, 4.5], [-4.5, -4.5], [4.5, -13.5], [-13.5, -4.5]]) { const L = new THREE.PointLight(0xffb060, 30, 14, 1.4); L.position.set(x, 4, z); s.add(L); }
  const openA = -1.9;
  const update = (t, u) => {
    for (const l of lids) {
      const k = hatches === 'ouvertes' ? 0 : hatches === 'fermees' ? 1 : THREE.MathUtils.smoothstep(u, 0.1 + l.d, 0.55 + l.d);
      l.hinge.rotation.x = openA * (1 - k);
      l.lamp.children[0].material.color.setRGB(1, 0.2, 0.15).multiplyScalar(hatches === 'ouvertes' ? 0.3 : 1.5 + Math.sin(t * 9) * 0.8);
    }
  };
  return { scene: s, post: { ...POST(0.6), exposure: 1.35 }, update, cams: {
    zenith: [[1, 24, -6.5], [1, 0, -7], 50, [0, 0, -1]], oblique: [[5, 17, 12], [0.5, 0, -4], 50], bas: [[3.2, 3.6, 4.2], [1.8, 0, 0.2], 52] } };
}

// ---------- Coupe du sol : les maisons dessus, les bunkers dessous ----------
export function coupe() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = skyTex('#05070f', '#1c2340', '#0b1024');
  const earth = soft(0x4a3426), deep = soft(0x3a281e);
  const rooms = [[-1.65, -2.3], [1.65, -3.7]], rw = 2.9, rh = 1.8;
  // façade de la coupe (z = 0), percée de 3 pièces
  const yTop = 0, yBot = -6.5, xs = [-9, ...rooms.flatMap(([x]) => [x - rw / 2, x + rw / 2]), 9];
  for (let i = 0; i < xs.length - 1; i += 2) part(s, PLANE(xs[i + 1] - xs[i], yTop - yBot), earth, { p: [(xs[i] + xs[i + 1]) / 2, (yTop + yBot) / 2, 0], o: 0 });
  rooms.forEach(([x, y]) => {
    part(s, PLANE(rw, yTop - (y + rh / 2)), earth, { p: [x, (yTop + y + rh / 2) / 2, 0], o: 0 });
    part(s, PLANE(rw, (y - rh / 2) - yBot), earth, { p: [x, (y - rh / 2 + yBot) / 2, 0], o: 0 });
    const B = new THREE.Group(); B.position.set(x, y, 0); s.add(B);
    part(B, PLANE(rw, rh), soft(0xb8a88a), { p: [0, 0, -1.4], o: 0 });
    part(B, PLANE(rw, 1.4), soft(0x8a7a62), { p: [0, -rh / 2, -0.7], r: [-Math.PI / 2, 0, 0], o: 0 });
    part(B, PLANE(rw, 1.4), soft(0x9a8a72), { p: [0, rh / 2, -0.7], r: [Math.PI / 2, 0, 0], o: 0 });
    for (const sx of [-1, 1]) part(B, PLANE(1.4, rh), soft(0xa89878), { p: [sx * rw / 2, 0, -0.7], r: [0, -sx * Math.PI / 2, 0], o: 0 });
    part(B, rbox(0.5, 0.06, 0.06, 0.01), glow(0xfff0c8, 3), { p: [0, rh / 2 - 0.05, -0.7], o: 0, shadow: false });
    const L = new THREE.PointLight(0xffd8a0, 6, 4, 1.5); L.position.set(0, rh / 2 - 0.3, -0.5); B.add(L);
    // puits d'accès
    part(s, PLANE(0.5, -(y + rh / 2)), soft(0x2a1c14), { p: [x + 0.9, (y + rh / 2) / 2, 0.005], o: 0 });
    for (let k = 0; k < 8; k++) part(s, rbox(0.4, 0.03, 0.03, 0.005), soft(0x9a9a9a), { p: [x + 0.9, y + rh / 2 + 0.25 + k * (-(y + rh / 2)) / 8, 0.02], o: 0 });
  });
  part(s, rbox(16, 0.25, 0.3, 0.02), soft(0x2f4a2e), { p: [0, 0.12, -0.1], o: 0 });
  const top = new THREE.Mesh(PLANE(30, 20), soft(0x2f4a2e)); top.rotation.x = -Math.PI / 2; top.position.set(0, 0, -10); top.receiveShadow = true; s.add(top);
  rooms.forEach(([x], i) => townHouse(s, x, -1.6, { w: 2.9, floors: 2 + (i % 2), wall: [0x4a4f63, 0x5a5058, 0x46545c][i], seed: 500 + i }));
  // une famille par pièce (silhouettes simples)
  const fams = [];
  rooms.forEach(([x, y], i) => { for (let k = 0; k < 2; k++) { const a = civilActor(s, { p: [x - 0.5 + k * 0.6, y - rh / 2, -0.7], ry: (k - 0.5) * 0.6, seed: 40 + i * 3 + k }); a.root.scale.setScalar(0.62); fams.push(a); } });
  for (let i = 0; i < 2; i++) { const L = new THREE.PointLight(0xffb060, 10, 8, 1.4); L.position.set(i ? 3 : -3, 3.2, 1.5); s.add(L); }
  lights(s, { key: 0x9fb0ff, ki: 1.2, kp: [-5, 12, 10], kt: [0, -2, 0], box: 10, hemi: [0x5a6a9a, 0x2a1a10, 1.1] });
  const update = (t) => fams.forEach((a, i) => a.update(t, { pose: 'neutre', phase: i * 0.37 }));
  return { scene: s, post: POST(0.5), update, cams: { face_haut: [[0, 2.6, 10.5], [0, 1.6, 0], 50], face_bas: [[0, -1.8, 11], [0, -2.8, 0], 52] } };
}

// ---------- Bunkers (décors existants de la charte) ----------
const wrap = (r, cams, extra) => { const o = { scene: r.scene, post: r.post, cams: { base: [r.camera.position.toArray(), null, r.camera.fov, null, r.camera], ...cams } }; extra && extra(o); return o; };
export function bunker03() { return wrap(zBunker03(), { large: [[0.25, 1.6, 4.6], [0.05, 1.35, -2], 50] }); }
export function bunker03Glace() {
  const r = zBunker03(), s = r.scene;
  const ice = new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0, emissive: 0x24506a, emissiveIntensity: 0.6, depthWrite: false });
  [-2.2, 2.2].forEach((x, i) => {
    zombie(s, { p: [x, 0, -6.6], ry: -x * 0.08, seed: 60 + i, eyes: 1.2 });
    const b = part(s, rbox(1.5, 2.9, 1.2, 0.08), ice, { p: [x, 1.45, -6.6], o: 0.02, shadow: false }); b.children[0].renderOrder = 3;
  });
  return wrap(r, { glace: [[1.4, 1.75, -3.2], [2.2, 1.8, -6.6], 46], glace_large: [[0, 1.6, -1.5], [0, 1.5, -6.6], 52] });
}
export function bunker09() {
  const r = zBunker09(), s = r.scene;
  const film = canvasTex(512, 300, (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2a6ad8'); gr.addColorStop(1, '#f2b928'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(W * 0.35, H * 0.55, 60, 0, 7); g.fill(); g.fillStyle = '#15110f'; g.beginPath(); g.arc(W * 0.33, H * 0.5, 12, 0, 7); g.arc(W * 0.4, H * 0.5, 12, 0, 7); g.fill(); });
  part(s, rbox(2.7, 1.6, 0.08, 0.02), soft(0x15110f), { p: [-2.2, 2.0, -9.44], o: 0 });
  part(s, PLANE(2.5, 1.42), basic(film, 1.3), { p: [-2.2, 2.0, -9.39], o: 0, shadow: false });
  // buffet à volonté
  part(s, rbox(2.4, 0.1, 0.9, 0.03), soft(0xf6f0e4), { p: [-2.6, 0.82, -3.2], o: 0.02 });
  part(s, rbox(2.42, 0.5, 0.92, 0.03), soft(0xe8d8b8), { p: [-2.6, 0.5, -3.2], o: 0 });
  const R = rng(9), foods = [0xd9772e, 0xc0473a, 0xf2b928, 0x55a04a, 0x8a5a3c, 0xf3d0a0];
  for (let i = 0; i < 9; i++) { const x = -3.6 + i * 0.25; part(s, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), soft(0xffffff), { p: [x, 0.88, -3.2 + (i % 2) * 0.25 - 0.1], o: 0.01 });
    part(s, new THREE.SphereGeometry(0.07 + R() * 0.04, 14, 10), soft(foods[i % 6]), { p: [x, 0.95, -3.2 + (i % 2) * 0.25 - 0.1], s: [1, 0.7, 1], o: 0.01 }); }
  part(s, new THREE.CylinderGeometry(0.26, 0.2, 0.3, 24), soft(0xc89a3a, { metalness: 0.5 }), { p: [-1.6, 1.02, -3.2], o: 0.02 });
  part(s, new THREE.SphereGeometry(0.2, 20, 14), soft(0xd9772e), { p: [-1.6, 1.2, -3.2], s: [1.1, 0.8, 1], o: 0.02 });
  return wrap(r, { large: [[0.6, 2.4, 5.2], [0, 1.2, -4], 54], piscine: [[3.6, 2.2, -0.8], [1.2, 0.2, -5.4], 50], cinema: [[-1.4, 1.5, -5.2], [-2.2, 1.9, -9.4], 50],
    buffet: [[-1.9, 1.45, -1.6], [-2.6, 0.9, -3.2], 50], roi: [[-0.2, 1.6, 2.1], [-0.55, 1.55, 0.1], 42] });
}
export function bunker13() { return wrap(zBunker13(), { large: [[-0.1, 1.6, 4.6], [0.2, 1.7, -4], 52], affiche: [[-0.45, 2.1, -2.6], [-0.55, 2.2, -5.5], 50] }); }
export function bunker47() {
  const r = zBunker47({ withHero: false });
  return wrap(r, { vide: [[0, 0.4, 0], [0, -30, 0.01], 74, [0, 0, -1]], marches: [[0, 1.0, 0], [1.7, -3.2, 1.3], 70] });
}
export function porte100({ door = 'fermee' } = {}) {
  const r = zBunker100({ withHero: false }), s = r.scene, D = s.userData.door;
  const blaze = part(s, new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.85, 1.0).multiplyScalar(2.2) }), { p: [0, 3.0, -4.2], o: 0, shadow: false });
  blaze.visible = false;
  const L = new THREE.PointLight(0x9fd8ff, 0, 14, 1.2); L.position.set(0, 2.6, -2.8); s.add(L);
  const update = (t, u) => {
    const k = door === 'ouverte' ? 1 : door === 'ouverture' ? THREE.MathUtils.smoothstep(u, 0.15, 0.85) : 0;
    D.position.x = 5.6 * k; D.rotation.z = -k * 2.2; blaze.visible = k > 0.01; L.intensity = 40 * k;
  };
  return wrap(r, { large: [[0.3, 2.0, 6.2], [0, 2.8, -3.8], 58], numero: [[0, 4.1, -0.4], [0, 4.3, -3.8], 44], bas: [[1.2, 0.7, 4.4], [0.1, 2.7, -3.5], 60],
    dos: [[1.6, 1.9, 3.2], [0, 2.4, -3.8], 52] }, (o) => { o.update = update; });
}
export function salle({ alarm = false, screen = 'registre', screenParams = {} } = {}) {
  const r = zRegistre({ withHero: false }), s = r.scene;
  const tex = screenTexture(); const scr = s.userData.screen.children[0]; scr.material.map = tex; scr.material.color.setScalar(0.92); tex.userData.show(screen, screenParams);
  const reds = [];
  s.traverse((o) => { if (o.isMesh && o.material?.isMeshBasicMaterial && o.material.map && o !== scr) reds.push(o.material); if (o.isLight && !o.isHemisphereLight) o.userData.c0 = o.color.clone(); });
  // salle plus profonde vers la caméra pour la foule
  part(s, PLANE(8, 6), soft(0x20242a), { p: [0, 0.002, 7.5], r: [-Math.PI / 2, 0, 0], o: 0 });
  const update = (t, u, shot) => {
    const sp = shot?.screenAt ? shot.screenAt.filter(([uu]) => u >= uu).pop() : null;
    if (sp) tex.userData.show(sp[1], { ...(sp[2] || {}), u }); else tex.userData.show(screen, { ...screenParams, u });
    const pulse = alarm ? 0.55 + 0.45 * Math.max(0, Math.sin(t * 6)) : 0;
    for (const m of reds) m.color.setRGB(alarm ? 1.6 : 1.15, alarm ? 0.35 : 1.15, alarm ? 0.35 : 1.15);
    s.traverse((o) => { if (o.userData.c0) { o.color.copy(o.userData.c0); if (alarm) o.color.setRGB(1, 0.12, 0.08).multiplyScalar(0.6 + pulse); } });
    s.fog.color.setRGB(alarm ? 0.12 : 0.027, alarm ? 0.01 : 0.043, alarm ? 0.01 : 0.063);
  };
  if (alarm) { const R2 = new THREE.PointLight(0xff2020, 30, 14, 1.3); R2.position.set(0, 3.4, 3); R2.userData.c0 = R2.color.clone(); s.add(R2); }
  return wrap(r, { large: [[1.9, 1.75, 4.8], [-0.05, 1.9, -3.9], 52], ecran: [[0, 2.2, 1.0], [0, 2.2, -3.86], 52], moniteurs: [[-1.6, 1.9, -1.9], [-2.4, 1.9, -3.9], 50],
    epaule: [[2.1, 2.15, 0.6], [-0.3, 2.0, -3.86], 50], visage: [[0.15, 1.95, -0.6], [0.6, 1.85, -1.7], 40], foule: [[0.9, 3.0, -3.7], [0.2, 1.1, 4], 56],
    foule_bas: [[0.2, 1.0, -1.2], [0, 1.9, 4], 60], contre_heros: [[0.7, 1.25, 1.0], [0.6, 1.95, -1.6], 48] }, (o) => { o.update = update; });
}

// ---------- Bus scolaire renversé ----------
function busBody(s, p, ry = 0) {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; s.add(g);
  const B = new THREE.Group(); B.rotation.z = Math.PI / 2 - 0.08; B.position.y = 1.25; g.add(B);  // couché sur le flanc
  part(B, rbox(2.5, 2.4, 8.5, 0.25), soft(0xf2b928), { o: 0.04 });
  part(B, rbox(2.52, 0.18, 8.52, 0.04), soft(0x15110f), { p: [0, -0.2, 0], o: 0 });
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) part(B, PLANE(0.75, 0.62), soft(0x22304a, { emissive: i === 3 && sx < 0 ? 0x553311 : 0x000000 }), { p: [sx * 1.262, 0.5, -3.4 + i * 0.95], r: [0, sx * Math.PI / 2, 0], o: 0 });
  const t = canvasTex(512, 64, (x, W, H) => { x.fillStyle = '#15110f'; x.font = '52px Anton'; x.textAlign = 'center'; x.fillText('TRANSPORT SCOLAIRE', W / 2, 54); });
  part(B, PLANE(4, 0.5), new THREE.MeshStandardMaterial({ map: t, transparent: true }), { p: [1.263, -0.55, 0], r: [0, Math.PI / 2, 0], o: 0 });
  part(B, PLANE(2.0, 1.9), soft(0x22304a), { p: [0.1, 0.4, 4.262], o: 0 });  // pare-brise
  for (const sx of [-1, 1]) part(B, new THREE.CircleGeometry(0.16, 16), glow(0xfff0c0, 1.4), { p: [-0.8, sx * 0.85, 4.27], o: 0, shadow: false });
  for (const z of [-2.8, 2.6]) part(B, new THREE.CylinderGeometry(0.55, 0.55, 0.4, 24), soft(0x1b1b1e), { p: [-0.9, -1.25, z], r: [0, 0, Math.PI / 2], o: 0.03 });
  return g;
}
export function bus() {
  setShading('flat');
  const s = new THREE.Scene(); street(s, { seed: 3 });
  busBody(s, [0.6, 0, -5.5], 0.25);
  part(s, new THREE.SphereGeometry(0.12, 12, 8), glow(0xffb060, 2), { p: [-0.4, 1.5, -3.6], o: 0, shadow: false });
  const L = new THREE.PointLight(0xffa050, 5, 4, 1.6); L.position.set(-0.2, 1.4, -4.4); s.add(L);
  return { scene: s, post: { ...POST(0.5), exposure: 1.3 }, cams: { large: [[-1.8, 4.4, 4.2], [0.5, 0.9, -5.0], 50], bas: [[-1.8, 0.6, 1.2], [0.5, 1.6, -5.5], 56] } };
}
export function busInterieur() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x05070f); s.fog = new THREE.FogExp2(0x0b1024, 0.06);
  const L = 8, W = 2.3, H = 2.4;
  // sol = rangée de fenêtres (le bus est couché), plafond = l'autre rangée, ouverte sur le ciel
  part(s, PLANE(W, L), soft(0x2a3448), { p: [0, 0, -L / 2 + 1], r: [-Math.PI / 2, 0, 0], o: 0 });
  for (let i = 0; i < 8; i++) part(s, rbox(W, 0.06, 0.08, 0.01), soft(0xd8c060), { p: [0, 0.03, 1 - i * 1.0], o: 0 });
  part(s, PLANE(L, H), soft(0xe8c050), { p: [-W / 2, H / 2, -L / 2 + 1], r: [0, Math.PI / 2, 0], o: 0 });   // toit (jaune, dedans crème)
  part(s, PLANE(L, H), soft(0x6a6a72), { p: [W / 2, H / 2, -L / 2 + 1], r: [0, -Math.PI / 2, 0], o: 0 });   // plancher du bus
  for (let i = 0; i < 6; i++) { part(s, rbox(0.55, 0.9, 0.12, 0.04), soft(0x2a5ab0), { p: [W / 2 - 0.3, 1.0, -0.6 - i * 1.1], r: [0, 0, Math.PI / 2], o: 0.02 });
    part(s, rbox(0.55, 0.12, 0.6, 0.04), soft(0x2a5ab0), { p: [W / 2 - 0.3, 1.45, -0.9 - i * 1.1], o: 0.02 }); }
  const sky = new THREE.Mesh(PLANE(W, L), new THREE.MeshBasicMaterial({ color: 0x1a2450 })); sky.rotation.x = Math.PI / 2; sky.position.set(0, H, -L / 2 + 1); s.add(sky);
  part(s, new THREE.SphereGeometry(0.35, 20, 14), glow(0xdfe8ff, 1.6), { p: [-0.2, H + 3, -3], o: 0, shadow: false });
  // couverture, oreiller, lampe de poche
  part(s, rbox(0.9, 0.12, 2.2, 0.05), soft(0x8a3a3a), { p: [-0.35, 0.06, -0.6], o: 0.02 });
  part(s, rbox(0.6, 0.14, 0.35, 0.06), soft(0xe8e2d4), { p: [-0.35, 0.12, -2.05], o: 0.02 });
  const moon = softLight(new THREE.DirectionalLight(0x8fa6ff, 1.2), 1024, 4); moon.position.set(-0.4, 8, -3); moon.target.position.set(0, 0, -1); s.add(moon, moon.target);
  const lamp = new THREE.PointLight(0xffb060, 4, 3, 1.6); lamp.position.set(0.5, 0.4, -0.4); s.add(lamp);
  s.add(new THREE.HemisphereLight(0x3a4a7a, 0x1a1410, 0.8));
  return { scene: s, post: POST(0.45), cams: { dessus: [[0.3, 2.25, 0.9], [-0.35, 0.2, -1.0], 56], visage: [[0.45, 1.55, 0.2], [-0.35, 0.45, -1.5], 44] } };
}

// ---------- Hôpital ----------
export function hopital({ flashback = false } = {}) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = skyTex('#05070f', '#1c2340', '#0b1024'); s.fog = new THREE.FogExp2(0x121830, 0.03);
  const ground = new THREE.Mesh(PLANE(80, 80), soft(0x2a2c32)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const F = new THREE.Group(); F.position.set(0, 0, -5); s.add(F);
  // façade : panneaux, bandeaux d'étage, coulures sous les fenêtres (texture), aile latérale en retrait et toit équipé
  const fac = canvasTex(1024, 683, (g, W, Hh) => {
    const Rf = rng(77); g.fillStyle = flashback ? '#e2ddd0' : '#cfcbbf'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 500; i++) { g.fillStyle = Rf() < 0.6 ? `rgba(0,0,0,${0.02 + Rf() * 0.04})` : `rgba(255,255,255,${0.03 + Rf() * 0.04})`; g.beginPath(); g.arc(Rf() * W, Rf() * Hh, 3 + Rf() * 30, 0, 7); g.fill(); }
    for (let fl = 0; fl < 4; fl++) { const y = Hh * (1 - (0.75 + fl * 1.85) / 8); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, y, W, 10); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y - 4, W, 4);
      for (let i = 0; i < 8; i++) { const x = W * (0.5 + (-4.9 + i * 1.4) / 12); const gr = g.createLinearGradient(0, y + 10, 0, y + 10 + 60 + Rf() * 60);
        gr.addColorStop(0, 'rgba(40,30,20,0.28)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(x - 30 + Rf() * 40, y + 10, 6 + Rf() * 10, 120); } }
    for (let x = 0; x < W; x += W / 12) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 2, Hh); }
    const gb = g.createLinearGradient(0, Hh * 0.8, 0, Hh); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gb; g.fillRect(0, Hh * 0.8, W, Hh * 0.2);
  });
  part(F, rbox(12, 8, 3, 0.05), new THREE.MeshStandardMaterial({ map: fac, roughness: 0.95 }), { p: [0, 4, -1.5], o: 0.03 });
  part(F, rbox(5, 5.5, 3, 0.05), soft(flashback ? 0xd2cdbf : 0xb9b5aa), { p: [8.4, 2.75, -2.2], o: 0.03 });
  part(F, rbox(12.4, 0.35, 3.3, 0.03), soft(0x8a877e), { p: [0, 8.1, -1.5], o: 0.02 });
  for (const [x, z] of [[-3.5, -2], [2.6, -1.4], [4.4, -2.3]]) part(F, rbox(1.0, 0.6, 0.8, 0.04), soft(0x9a9a94), { p: [x, 8.55, z], o: 0.015 });
  limb(F, [-4.6, 8.2, -1.2], [-4.6, 10.2, -1.2], 0.03, soft(0x5a5a5a), 0.01);
  // auvent d'entrée sur poteaux
  part(F, rbox(4.2, 0.22, 2.2, 0.03), soft(0xe8e4d8), { p: [0, 2.55, 1.1], o: 0.025 });
  for (const sx of [-1, 1]) part(F, new THREE.CylinderGeometry(0.08, 0.08, 2.5, 14), soft(0x8a8a86), { p: [sx * 1.9, 1.27, 2.0], o: 0.015 });
  const glass = canvasTex(64, 128, (g, W, Hh) => { const gr = g.createLinearGradient(0, 0, W, Hh); gr.addColorStop(0, flashback ? '#4a5a6e' : '#1a2230'); gr.addColorStop(0.45, flashback ? '#6a7a8e' : '#2a3648'); gr.addColorStop(0.5, flashback ? '#3b4656' : '#141a24'); gr.addColorStop(1, flashback ? '#2e3846' : '#0c1016'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh); });
  const R = rng(flashback ? 2 : 7);
  for (let fl = 0; fl < 4; fl++) for (let i = 0; i < 8; i++) { if (fl === 0 && (i === 3 || i === 4)) continue;
    const lit = flashback ? R() < 0.6 : R() < 0.08;
    part(F, PLANE(0.8, 1.0), lit ? flat(0xffe0a0) : new THREE.MeshStandardMaterial({ map: glass, roughness: 0.4 }), { p: [-4.9 + i * 1.4, 1.3 + fl * 1.85, 0.01], o: 0, shadow: false });
    part(F, rbox(0.9, 1.1, 0.04, 0.01), soft(0xb8b6ac), { p: [-4.9 + i * 1.4, 1.3 + fl * 1.85, 0.0], o: 0 }); }
  part(F, rbox(2.4, 2.3, 0.1, 0.02), soft(0x8fb8c8, { emissive: flashback ? 0x55606a : 0x0 }), { p: [0, 1.15, 0.02], o: 0.02 });
  const sign = canvasTex(1024, 180, (g, W, H) => { g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8312a'; g.font = '150px Anton'; g.textAlign = 'center'; g.fillText('HÔPITAL', W / 2, 155); });
  part(F, rbox(4.2, 0.8, 0.12, 0.03), soft(0x9a988e), { p: [0, 2.8, 0.06], o: 0.02 });
  part(F, PLANE(4.0, 0.7), new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: flashback ? 0.7 : 0.15 }), { p: [0, 2.8, 0.13], o: 0, shadow: false });
  for (const [w, h] of [[0.5, 1.6], [1.6, 0.5]]) part(F, rbox(w, h, 0.1, 0.02), flashback ? glow(0xff3a3a, 1.6) : soft(0x7a2a2a), { p: [4.6, 6.6, 0.06], o: 0 });
  for (let i = 0; i < 3; i++) part(s, rbox(4 - i * 0.4, 0.18 * (i + 1), i === 2 ? 1.4 : 0.5, 0.02), soft(0xb8b6ac), { p: [0, 0.09 * (i + 1), i === 2 ? -4.55 : -3.2 - i * 0.45], o: 0 });
  const lamp = new THREE.PointLight(flashback ? 0xffd8a0 : 0xa0b8ff, flashback ? 20 : 6, 8, 1.4); lamp.position.set(0, 3.6, -3.0); s.add(lamp);
  part(s, new THREE.SphereGeometry(0.15, 12, 8), glow(flashback ? 0xffd8a0 : 0xa0b8ff, 3), { p: [0, 3.65, -3.4], o: 0, shadow: false });
  lights(s, { ki: 1.0, kp: [-6, 14, 8], kt: [0, 0, -4], box: 14 });
  if (!flashback) for (let i = 0; i < 9; i++) part(s, rbox(0.2 + R() * 0.3, 0.1, 0.2 + R() * 0.3, 0.01), soft(0x5a5c60), { p: [(R() - 0.5) * 8, 0.05, -1 + R() * 3], r: [0, R() * 3, 0], o: 0 });
  return { scene: s, post: flashback ? { ...POST(0.6), grade: 'souvenir' } : POST(0.5), cams: {
    large: [[0.6, 2.2, 8.5], [0, 2.6, -5], 52], couffin: [[0.6, 1.35, -1.9], [0, 0.8, -4.3], 44], gros_couffin: [[0.1, 1.5, -3.25], [0, 0.85, -4.2], 34], bas: [[1.5, 0.5, 4.5], [0, 2.6, -5], 56] } };
}

// ---------- Couloir du sous-sol vers le bunker 100 ----------
export function couloir() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x07080a); s.fog = new THREE.FogExp2(0x0c0e12, 0.06);
  bunkerRoom(s, { w: 3.4, d: 26, h: 3.0, wall: '#5a5e64', floor: '#3a3c40', ceil: '#2a2c30', seed: 55, z: -9, paint: '#3a5246' });
  for (let i = 0; i < 8; i++) { part(s, rbox(0.12, 0.05, 1.2, 0.01), glow(0xdff0ff, 2.6), { p: [0, 2.96, 2 - i * 3.2], o: 0, shadow: false });
    const L = new THREE.PointLight(0xcfe0ff, 5, 5, 1.6); L.position.set(0, 2.7, 2 - i * 3.2); s.add(L); }
  for (const sx of [-1, 1]) tube(s, [[sx * 1.6, 2.6, 4], [sx * 1.6, 2.6, -22]], 0.06, soft(0x6a5a48), 0, false);
  const D = new THREE.Group(); D.position.set(0, 1.5, -21.9); s.add(D);
  part(D, new THREE.CylinderGeometry(1.35, 1.35, 0.3, 48), soft(0x7a7c7e, { metalness: 0.35 }), { r: [Math.PI / 2, 0, 0], o: 0.04 });
  part(D, new THREE.TorusGeometry(0.45, 0.06, 10, 32), soft(0xc8312a), { p: [0, 0, 0.2], o: 0.02 });
  const L = new THREE.SpotLight(0xffc27a, 40, 8, 0.6, 0.5, 1.4); L.position.set(0, 2.9, -19.5); L.target.position.set(0, 1.4, -21.9); s.add(L, L.target);
  s.add(new THREE.HemisphereLight(0x5a6a8a, 0x101010, 0.6));
  return { scene: s, post: POST(0.55), cams: { dos: [[-0.4, 2.2, 3.6], [0.2, 1.3, -18], 50], bas: [[0.6, 0.5, 2.5], [0, 1.6, -18], 56] } };
}

export const SETS = {
  studio, rue, rueZombie, villeCiel, coupe, bunker03, bunker03Glace, bunker09, bunker13, bunker47, porte100, salle, bus, busInterieur, hopital, couloir };
