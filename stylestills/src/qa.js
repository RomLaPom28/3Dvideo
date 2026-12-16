// Contrôle qualité automatique d'une image : détecte les défauts de mise en scène avant qu'un humain les voie.
// 1. objets qui flottent (non reliés au sol par une chaîne de contacts)
// 2. yeux masqués par un objet, visage sous un texte, tête coupée par le cadre
// 3. objet au premier plan qui bouche l'image
// 4. personnages imbriqués l'un dans l'autre
// 5. lueurs trop fortes (halo qui bave, source trop grande, surexposition)
// Conventions : sol à y = 0 ; userData.float = true pour ce qui vole exprès (lune, oiseau, poussière) ;
// userData.actor sur un personnage, userData.head = { r, face } sur une tête.
import * as THREE from 'three';

let W = 1080, H = 1920; const V = THREE.Vector3; // taille modifiable par runQA({ size })
const isOutline = (m) => m.material && m.material.isShaderMaterial;
const anc = (o, f) => { for (let x = o; x; x = x.parent) if (f(x)) return x; return null; };
const actorOf = (o) => anc(o, (x) => x.userData.actor);
const floats = (o) => anc(o, (x) => x.userData.float);
const glowK = (m) => { const t = m.material; if (!t || !t.isMeshBasicMaterial || t.map) return 0; return Math.max(t.color.r, t.color.g, t.color.b); };
const label = (o) => { const a = actorOf(o); if (a) return a.userData.actor; return (o.name || o.geometry.type.replace('Geometry', '').replace('RoundedBox', 'Boîte')); };
const fmt = (v) => `(${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;

export function runQA({ scene, camera, sub, tag, banner, canvas, size }) {
  if (size) [W, H] = size;
  scene.updateMatrixWorld(true); camera.updateMatrixWorld();
  const issues = [];
  const add = (level, kind, msg, box) => issues.push({ level, kind, msg, box });
  const camPos = camera.getWorldPosition(new V());
  const depthOf = (p) => -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const proj = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const fovK = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const sbox = (b) => { // boîte écran d'une boîte 3D (null si derrière la caméra)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ok = false;
    for (let i = 0; i < 8; i++) {
      const p = new V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
      if (depthOf(p) <= 0.05) continue; ok = true;
      const [x, y] = proj(p); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return ok ? [x0, y0, x1, y1] : null;
  };
  const onScreen = (bx) => bx && bx[2] > 0 && bx[0] < W && bx[3] > 0 && bx[1] < H;

  const meshes = [];
  scene.traverse((o) => { if (o.isMesh && o.visible && !isOutline(o) && o.geometry) meshes.push(o); });
  const info = meshes.map((m) => {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    const s = b.getSize(new V());
    const hollow = m.material.side === THREE.BackSide || (m.geometry.type === 'CylinderGeometry' && m.geometry.parameters.openEnded);
    return { m, b, size: Math.max(s.x, s.y, s.z), hollow, actor: actorOf(m) };
  });

  // pixels de l'image rendue
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(canvas, 0, 0);
  const px = g.getImageData(0, 0, W, H).data;
  const lum = (x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); const k = (y * W + x) * 4; return (0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]) / 255; };

  // ---------- 1. Objets qui flottent ----------
  const T = 0.025;
  const nodes = info.filter((n) => !floats(n.m) && (n.size >= 0.05 || n.actor));
  const ex = nodes.map((n) => n.b.clone().expandByScalar(T));
  const adj = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (ex[i].intersectsBox(ex[j])) { adj[i].push(j); adj[j].push(i); }
  const grounded = new Uint8Array(nodes.length), queue = [];
  nodes.forEach((n, i) => { if (n.b.min.y <= 0.03) { grounded[i] = 1; queue.push(i); } });
  while (queue.length) { const i = queue.pop(); if (nodes[i].hollow) continue; for (const j of adj[i]) if (!grounded[j]) { grounded[j] = 1; queue.push(j); } }
  const seen = new Uint8Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    if (grounded[i] || seen[i]) continue;
    const comp = [], st = [i]; seen[i] = 1;
    while (st.length) { const k = st.pop(); comp.push(k); for (const j of adj[k]) if (!grounded[j] && !seen[j]) { seen[j] = 1; st.push(j); } }
    const b = new THREE.Box3(); comp.forEach((k) => b.union(nodes[k].b));
    const bx = sbox(b);
    if (!onScreen(bx)) continue;
    const names = [...new Set(comp.map((k) => label(nodes[k].m)))].slice(0, 3).join(', ');
    const gap = b.min.y;
    add('erreur', 'flotte', `Objet qui flotte : ${names} en ${fmt(b.getCenter(new V()))}, ${comp.length} pièce(s), rien ne le tient (bas à ${gap.toFixed(2)} m)`, bx);
  }

  // ---------- 2. Visages : yeux masqués, texte par-dessus, cadre ----------
  const heads = []; scene.traverse((o) => o.userData.head && heads.push(o));
  const ray = new THREE.Raycaster();
  const zones = [];
  if (sub) zones.push(['sous-titre', 0.60 * H, 0.75 * H]);
  if (tag) zones.push(['étiquette de lieu', 0.05 * H, 0.12 * H]);
  if (banner) zones.push(['bandeau d’accroche', 0.06 * H, 0.21 * H]);
  let nearestFace = Infinity;
  const prOf = (h) => { const d = depthOf(h.getWorldPosition(new V())); return d > 0.1 ? h.userData.head.r * h.getWorldScale(new V()).x * fovK / d : 0; };
  const prMax = Math.max(0, ...heads.filter((h) => { const [x, y] = proj(h.getWorldPosition(new V())); return x > 0 && x < W && y > 0 && y < H; }).map(prOf));
  for (const h of heads) {
    const c = h.getWorldPosition(new V()), sc = h.getWorldScale(new V()).x, rw = h.userData.head.r * sc;
    const d = depthOf(c); if (d <= 0.1) continue;
    const pr = rw * fovK / d; if (pr < 40) continue;
    const main = pr >= 0.6 * prMax, hero = pr >= 0.9 * prMax; // main : visage important ; hero : le plus gros visage
    const [sx, sy] = proj(c), box = [sx - pr, sy - pr, sx + pr, sy + pr];
    if (!onScreen(box)) continue;
    const who = actorOf(h)?.userData.actor || 'tête';
    const ix = Math.max(0, Math.min(sx + pr, W) - Math.max(sx - pr, 0)), iy = Math.max(0, Math.min(sy + pr, H) - Math.max(sy - pr, 0));
    const frac = (ix * iy) / (4 * pr * pr);
    if (frac < 0.97 && main) add(hero ? 'erreur' : 'alerte', 'cadre', `${who} : tête coupée par le bord de l’image (${Math.round(frac * 100)} % visible)`, box);
    const fwd = new V(0, 0, 1).transformDirection(h.matrixWorld);
    const facing = fwd.dot(camPos.clone().sub(c).normalize());
    if (!h.userData.head.face || facing < 0.25 || !main) continue;
    nearestFace = Math.min(nearestFace, d);
    let hot = 0, tot = 0; // visage brûlé : part de pixels quasi blancs dans le disque du visage
    for (let a = -0.6; a <= 0.6; a += 0.1) for (let b = -0.6; b <= 0.6; b += 0.1) { if (a * a + b * b > 0.36) continue; tot++; if (lum(sx + a * pr, sy + b * pr) > 0.96) hot++; }
    if (hot / tot > 0.2) add('erreur', 'lumière', `${who} : visage brûlé par la lumière (${Math.round(hot / tot * 100)} % de blanc pur), éloigner ou baisser la lampe`, box);
    for (const s of [-1, 1]) {
      const e = h.localToWorld(new V(Math.sin(0.27 * s) * h.userData.head.r * 1.01, 0, Math.cos(0.27) * h.userData.head.r * 1.01));
      const [ex2, ey2] = proj(e);
      if (ex2 < 0 || ex2 > W || ey2 < 0 || ey2 > H) continue;
      const dir = e.clone().sub(camPos), dist = dir.length();
      ray.set(camPos, dir.normalize()); ray.far = dist - 0.02;
      const hit = ray.intersectObjects(meshes, false).find((x) => !anc(x.object, (o) => o === h) && !(x.object.material.transparent && x.object.material.opacity < 0.3)
        && !(info.find((n) => n.m === x.object)?.size < 0.05 && !actorOf(x.object)));
      if (hit && !hero && actorOf(hit.object)) continue; // dans une foule, un figurant caché par un autre est normal
      if (hit) { add('erreur', 'yeux', `${who} : œil ${s < 0 ? 'gauche' : 'droit'} masqué par ${label(hit.object)} (à ${hit.distance.toFixed(2)} m de la caméra)`, [ex2 - 40, ey2 - 40, ex2 + 40, ey2 + 40]); break; }
    }
    for (const [zn, z0, z1] of zones) if (sy + pr * 0.25 > z0 && sy - pr * 0.25 < z1) add('erreur', 'texte', `${who} : le ${zn} passe sur les yeux`, box);
  }

  // ---------- 3. Objet au premier plan qui bouche l'image ----------
  if (nearestFace < Infinity) for (const n of info) {
    if (!n.actor || n.size > 1.6) continue;
    const c = n.b.getCenter(new V()), d = depthOf(c);
    if (d <= 0.05 || d > nearestFace * 0.75) continue;
    const bx = sbox(n.b); if (!onScreen(bx)) continue;
    if (bx[2] - bx[0] > 0.22 * W) add('alerte', 'premier plan', `${label(n.m)} : une pièce très proche de la caméra bouche l’image (${Math.round((bx[2] - bx[0]) / W * 100)} % de la largeur)`, bx);
  }

  // ---------- 4. Personnages imbriqués ----------
  const actors = []; scene.traverse((o) => o.userData.actor && actors.push(o));
  for (let i = 0; i < actors.length; i++) for (let j = i + 1; j < actors.length; j++) {
    const a = actors[i].getWorldPosition(new V()), b = actors[j].getWorldPosition(new V());
    const sa = actors[i].getWorldScale(new V()).x, sb = actors[j].getWorldScale(new V()).x;
    if (Math.hypot(a.x - b.x, a.z - b.z) < 0.38 * (sa + sb) && Math.abs(a.y - b.y) < 1) {
      const bx = sbox(new THREE.Box3().setFromObject(actors[j]));
      if (onScreen(bx)) add('erreur', 'imbriqués', `${actors[i].userData.actor} et ${actors[j].userData.actor} rentrent l’un dans l’autre en ${fmt(b)}`, bx);
    }
  }

  // ---------- 5. Lueurs ----------
  let clip = 0, n = 0;
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const k = (y * W + x) * 4; n++; if (px[k] > 249 && px[k + 1] > 249 && px[k + 2] > 249) clip++; }
  if (clip / n > 0.02) add('alerte', 'lueur', `Surexposition : ${(clip / n * 100).toFixed(1)} % de l’image est blanc pur`, null);
  const halos = [], bigs = [];
  for (const nn of info) {
    const k = glowK(nn.m); if (k < 1.2 || nn.size < 0.05) continue;
    const c = nn.b.getCenter(new V()), d = depthOf(c); if (d <= 0.05) continue;
    const dir = c.clone().sub(camPos), dl = dir.length(); ray.set(camPos, dir.normalize()); ray.far = dl - nn.size;
    if (ray.intersectObjects(meshes, false).some((x) => x.object !== nn.m && !(x.object.material.transparent && x.object.material.opacity < 0.3))) continue; // source cachée
    const pr = (nn.size / 2) * fovK / d; const [sx, sy] = proj(c);
    if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
    if ((Math.PI * pr * pr) / (W * H) > 0.004) bigs.push([pr, nn, sx, sy]);
    const R = Math.max(pr * 3, pr + 28); let m = 0;
    for (let i = 0; i < 16; i++) m += lum(sx + Math.cos(i / 16 * 6.283) * R, sy + Math.sin(i / 16 * 6.283) * R);
    let m2 = 0; for (let i = 0; i < 16; i++) m2 += lum(sx + Math.cos(i / 16 * 6.283) * R * 2.5, sy + Math.sin(i / 16 * 6.283) * R * 2.5);
    m /= 16; m2 /= 16; if (m > 0.75 && m - m2 > 0.12) halos.push([m, nn, sx, sy, R]); // la lueur déborde nettement sur ce qui l'entoure
  }
  halos.sort((a, b) => b[0] - a[0]).slice(0, 6).forEach(([m, nn, sx, sy, R]) =>
    add('alerte', 'lueur', `Halo trop fort autour de ${label(nn.m)} : la lumière bave sur ${Math.round(R)} px (luminosité ${Math.round(m * 100)} %)`, [sx - R, sy - R, sx + R, sy + R]));
  if (halos.length > 6) add('alerte', 'lueur', `… et ${halos.length - 6} autres halos trop forts`, null);
  bigs.sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(([pr, nn, sx, sy]) =>
    add('alerte', 'lueur', `Source lumineuse très grande à l’écran : ${label(nn.m)} (${Math.round(pr)} px de rayon)`, [sx - pr, sy - pr, sx + pr, sy + pr]));
  return issues;
}

// Calque de contrôle : encadre chaque défaut (rouge = erreur, orange = alerte) avec son numéro.
export function drawOverlay(issues, el) {
  el.width = W; el.height = H; const g = el.getContext('2d');
  issues.forEach((it, i) => {
    if (!it.box) return;
    const [x0, y0, x1, y1] = it.box, col = it.level === 'erreur' ? '#ff2a2a' : '#ffa31a';
    g.lineWidth = 6; g.strokeStyle = col; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = col; g.fillRect(Math.max(0, x0), Math.max(0, y0) - 44, 60, 44);
    g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; g.fillText(String(i + 1), Math.max(0, x0) + 10, Math.max(0, y0) - 10);
  });
}
