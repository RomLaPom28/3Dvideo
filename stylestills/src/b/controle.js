// CONTRÔLE AUTOMATIQUE des images fixes « 3D simplifiée » : géométrie, superposition, cadrage, lisibilité.
// Complète qa.js (objets qui flottent, yeux masqués, lueurs) avec des mesures propres aux personnages B :
//   géométrie   : têtes qui se traversent, bras qui traversent une tête, troncs imbriqués, mains/genoux/pieds dans un meuble,
//                 pieds qui flottent ou s'enfoncent, pieds dans le vide en position assise ;
//   superposition : part visible de chaque personnage (masque d'identifiants), visage caché par une autre tête, têtes tangentes ;
//   cadrage     : tête coupée, pieds coupés quand le plan doit les montrer, visage sous l'interface TikTok (9:16) ;
//   lisibilité  : taille du visage et des yeux en pixels, visage de dos ou de profil, contraste silhouette / fond.
import * as THREE from 'three';
import { reperes } from './perso.js';
import { runQA } from '../qa.js';

const V = THREE.Vector3;
function segDist(p, a, b) { const ab = b.clone().sub(a), t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()), 0, 1); return p.distanceTo(a.clone().add(ab.multiplyScalar(t))); }

export function controle({ renderer, scene, camera, persos, W, H, canvas, attendu = {} }) {
  const issues = [], add = (niveau, type, msg, box = null) => issues.push({ level: niveau, kind: type, msg, box });
  scene.updateMatrixWorld(true); camera.updateMatrixWorld();
  const camPos = camera.getWorldPosition(new V()), depth = (p) => -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const proj = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const fovK = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const R = persos.map((p) => reperes(p)), nom = (i) => persos[i].root.userData.actor;
  const principaux = attendu.principaux ?? persos.map((_, i) => i);
  const mesures = { personnages: [] };

  // ---------- Géométrie ----------
  for (let i = 0; i < persos.length; i++) for (let j = i + 1; j < persos.length; j++) {
    const d = R[i].tete.distanceTo(R[j].tete);
    if (d < (R[i].R + R[j].R) * 0.97) add('erreur', 'géométrie', `${nom(i)} et ${nom(j)} : les têtes se traversent (${Math.round((1 - d / (R[i].R + R[j].R)) * 100)} %)`);
    const a = R[i].hanches, b = R[j].hanches, ra = persos[i].profil.rad(persos[i].M.tronc * persos[i].R * 0.35), rb = persos[j].profil.rad(persos[j].M.tronc * persos[j].R * 0.35);
    const dh = Math.hypot(a.x - b.x, a.z - b.z);
    if (dh < (ra + rb) * 0.8 && Math.abs(a.y - b.y) < 0.6) add('erreur', 'géométrie', `${nom(i)} et ${nom(j)} : les corps rentrent l'un dans l'autre (écart ${dh.toFixed(2)} m pour ${(ra + rb).toFixed(2)} m)`);
  }
  persos.forEach((p, i) => { // bras contre les têtes (la sienne comprise)
    const r = R[i], armR = p.M.brasR * p.R;
    for (const s of [0, 1]) for (let j = 0; j < persos.length; j++) {
      const t = R[j].tete, lim = R[j].R + armR * 0.6;
      const d = Math.min(segDist(t, r.epaules[s], r.coudes[s]), segDist(t, r.coudes[s], r.mains[s]));
      if (i === j && d < R[j].R * 0.95) add('erreur', 'géométrie', `${nom(i)} : le bras ${s ? 'gauche' : 'droit'} traverse sa propre tête`);
      if (i !== j && d < lim * 0.9) add('erreur', 'géométrie', `${nom(i)} : le bras ${s ? 'gauche' : 'droit'} traverse la tête de ${nom(j)} (${Math.round((1 - d / lim) * 100)} % de pénétration)`);
    }
  });
  // points du corps à l'intérieur des meubles (boîtes orientées des objets de décor pleins)
  const solides = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible || o.material.transparent || persos.some((p) => { for (let x = o; x; x = x.parent) if (x === p.root) return true; return false; })) return;
    const t = o.geometry.type; if (t === 'PlaneGeometry' || t === 'CircleGeometry') return;
    o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new V()).multiply(o.getWorldScale(new V()));
    if (Math.min(s.x, s.y, s.z) < 0.02 || Math.max(s.x, s.y, s.z) > 3.5) return; solides.push(o);
  });
  const dedans = (pt) => { for (const o of solides) { const l = o.worldToLocal(pt.clone()), b = o.geometry.boundingBox, sc = o.getWorldScale(new V());
    const m = Math.min(l.x - b.min.x, b.max.x - l.x, l.y - b.min.y, b.max.y - l.y, l.z - b.min.z, b.max.z - l.z) * Math.min(sc.x, sc.y, sc.z); if (m > 0.025) return [o, m]; } return null; };
  persos.forEach((p, i) => {
    const r = R[i], pts = [['main droite', r.mains[0]], ['main gauche', r.mains[1]], ['genou droit', r.genoux[0]], ['genou gauche', r.genoux[1]], ['pied droit', r.chevilles[0]], ['pied gauche', r.chevilles[1]], ['bassin', r.hanches]];
    for (const [k, pt] of pts) { const h = dedans(pt); if (h) add('erreur', 'géométrie', `${nom(i)} : ${k} dans « ${h[0].name || h[0].geometry.type} » (${Math.round(h[1] * 100)} cm)`, null); }
    const sol = attendu.sol ?? 0, assis = !!p.spec.assis;
    if (!assis && !p.spec.vole) { if (r.pieds > sol + 0.03) add('erreur', 'géométrie', `${nom(i)} flotte : pieds à ${Math.round((r.pieds - sol) * 100)} cm du sol`); if (r.pieds < sol - 0.04) add('erreur', 'géométrie', `${nom(i)} s'enfonce dans le sol (${Math.round((sol - r.pieds) * 100)} cm)`); }
    if (assis && r.pieds > sol + 0.06 && p.spec.morpho !== 'enfant') add('alerte', 'géométrie', `${nom(i)} assis : pieds dans le vide (${Math.round((r.pieds - sol) * 100)} cm), assise trop haute pour cette morphologie`);
  });

  // ---------- Masque d'identifiants : part visible de chaque personnage ----------
  const sw = Math.round(W / 2), sh = Math.round(H / 2), rt = new THREE.WebGLRenderTarget(sw, sh, { samples: 0 });
  const saved = [], idMat = persos.map((_, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 16, 0, 0) }));
  const idVet = persos.map((_, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 16, 1, 0) })); // vêtements : canal vert
  const noir = new THREE.MeshBasicMaterial({ color: 0x000000 }), charOf = (o) => { for (let x = o; x; x = x.parent) { const k = persos.findIndex((p) => p.root === x); if (k >= 0) return k; } return -1; };
  scene.traverse((o) => { if (!o.isMesh) return; saved.push([o, o.material, o.visible]); const k = charOf(o);
    if (o.material.transparent) { o.visible = false; return; }
    o.material = k >= 0 ? (o.parent?.userData.vetement ? idVet[k] : idMat[k]) : noir; });
  const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null;
  const lire = () => { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    const buf = new Uint8Array(sw * sh * 4); renderer.readRenderTargetPixels(rt, 0, 0, sw, sh, buf); return buf; };
  const ids = lire(), idAt = (x, y) => { const v = ids[((sh - 1 - y) * sw + x) * 4]; return v < 8 ? -1 : Math.round(v / 16) - 1; };
  const vetAt = (x, y) => ids[((sh - 1 - y) * sw + x) * 4 + 1] > 128;
  const vis = persos.map(() => 0); let y0 = sh, y1 = -1, npx = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const k = idAt(x, y); if (k >= 0) { vis[k]++; npx++; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  // vide au-dessus des têtes (plafond, ciel) et sous le personnage le plus bas (sol) ; idAt lit déjà l'image de haut en bas
  if (y1 >= 0) { mesures.vide_haut = +(y0 / sh).toFixed(2); mesures.vide_bas = +((sh - 1 - y1) / sh).toFixed(2); mesures.couverture = +(npx / (sw * sh)).toFixed(2);
    if (persos.length >= 2 && W / H < 0.6 && !attendu.large && mesures.vide_haut + mesures.vide_bas > 0.35)
      add('alerte', 'cadrage', `groupe en 9:16 : ${Math.round((mesures.vide_haut + mesures.vide_bas) * 100)} % de la hauteur sans personnage (haut ${Math.round(mesures.vide_haut * 100)} %, bas ${Math.round(mesures.vide_bas * 100)} %, seuil 35 %)`); }
  const seul = persos.map((p, i) => { const keep = []; scene.traverse((o) => { if (o.isMesh && o.visible && charOf(o) !== i) { keep.push(o); o.visible = false; } });
    const b = lire(); keep.forEach((o) => (o.visible = true)); let n = 0; for (let k = 0; k < b.length; k += 4) if (b[k] >= 8) n++; return n; });
  saved.forEach(([o, m, v]) => { o.material = m; o.visible = v; }); scene.background = bg; scene.fog = fog; rt.dispose();
  // pixels de l'image finale
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(canvas, 0, 0);
  const px = g.getImageData(0, 0, W, H).data, lum = (x, y) => { const k = ((Math.min(H - 1, y * 2)) * W + Math.min(W - 1, x * 2)) * 4; return (0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]) / 255; };
  const rgb = (x, y) => { const k = ((Math.min(H - 1, y * 2)) * W + Math.min(W - 1, x * 2)) * 4; return [px[k], px[k + 1], px[k + 2]]; };
  const lab = ([r, g2, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; const R0 = f(r), G0 = f(g2), B0 = f(b);
    const X = (0.4124 * R0 + 0.3576 * G0 + 0.1805 * B0) / 0.9505, Y = 0.2126 * R0 + 0.7152 * G0 + 0.0722 * B0, Z = (0.0193 * R0 + 0.1192 * G0 + 0.9505 * B0) / 1.089;
    const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]; };

  // assise lisible : aucun meuble entre la caméra et le bassin ou les genoux d'un personnage assis (assise, coussin, dossier tolérés)
  const ray = new THREE.Raycaster(), admis = /assise|coussin|canape|dossier|banc/;
  persos.forEach((p, i) => { if (!p.spec.assis) return; const r = R[i]; // à table (attendu.table), le plateau qui cache les genoux est normal
    if (attendu.table) return;
    for (const [k, pt] of [['bassin', r.hanches], ['genou', r.genoux[0].clone().lerp(r.genoux[1], 0.5)]]) {
      const dir = pt.clone().sub(camPos), L = dir.length(); ray.set(camPos, dir.normalize()); ray.far = L - 0.12;
      const hit = ray.intersectObjects(solides, false).find((h) => !admis.test(h.object.name || ''));
      if (hit) add('alerte', 'lisibilité', `${nom(i)} assis : ${k} caché par « ${hit.object.name || hit.object.geometry.type} », la pose assise se lit mal`); } });

  // ---------- Par personnage : cadrage, lisibilité, superposition, contraste ----------
  const tetes = [];
  persos.forEach((p, i) => {
    const r = R[i], d = depth(r.tete), main = principaux.includes(i);
    const m = { nom: nom(i), visible: seul[i] ? +(vis[i] / seul[i]).toFixed(2) : 0, distance: +d.toFixed(2) };
    if (d <= 0.05) { mesures.personnages.push(m); return; }
    const pr = r.R * fovK / d, [sx, sy] = proj(r.tete), fwd = new V(0, 0, 1).transformDirection(p.head.matrixWorld);
    const face = fwd.dot(camPos.clone().sub(r.tete).normalize());
    Object.assign(m, { tete_px: Math.round(pr), oeil_px: Math.round(pr * 0.4), contour_px: +(Math.max(p.outline.tw.value * fovK / d, 2)).toFixed(1), face: +face.toFixed(2) });
    const box = [sx - pr, sy - pr, sx + pr, sy + pr]; tetes.push({ i, sx, sy, pr, d, main, box });
    const ix = Math.max(0, Math.min(sx + pr, W) - Math.max(sx - pr, 0)), iy = Math.max(0, Math.min(sy + pr, H) - Math.max(sy - pr, 0)), frac = (ix * iy) / (4 * pr * pr);
    if (main && frac < 0.97 && !attendu.coupeTete && frac > 0) add(attendu.gros ? 'alerte' : 'erreur', 'cadrage', `${nom(i)} : tête coupée par le cadre (${Math.round(frac * 100)} % visible)`, box);
    if (main && frac === 0) add('erreur', 'cadrage', `${nom(i)} : hors champ`);
    if (main && frac > 0 && !attendu.gros) { // corps coupé par un bord latéral
      let x0 = 1e9, x1 = -1e9; const b = r.boite; for (let k = 0; k < 8; k++) { const q = new V(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z); if (depth(q) > 0.05) { const [qx] = proj(q); x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); } }
      const cut = (Math.max(0, -x0) + Math.max(0, x1 - W)) / Math.max(1, x1 - x0); if (cut > 0.12) add('alerte', 'cadrage', `${nom(i)} : corps coupé par le bord de l'image (${Math.round(cut * 100)} % hors cadre)`, box);
    }
    if (main && attendu.pieds) { const [, fy] = proj(new V(r.hanches.x, r.pieds, r.hanches.z)); if (fy > H) add('alerte', 'cadrage', `${nom(i)} : pieds coupés alors que le plan doit les montrer`, box); }
    if (main && frac > 0.5 && W / H < 0.6) { // interface TikTok en 9:16 : colonne de boutons à droite, légende en bas
      const ex = sx, ey = sy - pr * 0.04;
      if (ex > 0.86 * W && ey > 0.42 * H && ey < 0.86 * H) add('alerte', 'cadrage', `${nom(i)} : les yeux tombent sous les boutons TikTok (colonne de droite)`, box);
      if (ey > 0.8 * H) add('alerte', 'cadrage', `${nom(i)} : les yeux tombent dans la zone de légende TikTok (bas de l'écran)`, box);
    }
    if (main && frac > 0) {
      if (pr < 22) add('erreur', 'lisibilité', `${nom(i)} : visage illisible (tête de ${Math.round(pr)} px de rayon, yeux de ${Math.round(pr * 0.4)} px)`, box);
      else if (pr < 42) add('alerte', 'lisibilité', `${nom(i)} : expression difficile à lire (tête de ${Math.round(pr)} px de rayon, yeux de ${Math.round(pr * 0.4)} px)`, box);
      if (face < 0.2 && !attendu.dos) add('alerte', 'lisibilité', `${nom(i)} : visage de dos ou de profil, l'expression ne se voit pas (orientation ${face.toFixed(2)})`, box);
    }
    if (m.visible < 0.5 && seul[i] > 0 && main) add('alerte', 'superposition', `${nom(i)} : seulement ${Math.round(m.visible * 100)} % du personnage est visible`, box);
    // contraste : anneau de fond autour de la silhouette (masque à demi-résolution) vs intérieur du personnage
    let nf = 0, lf = 0, np = 0, lp = 0; const cf = [0, 0, 0], cp = [0, 0, 0]; const acc = (a, v) => { a[0] += v[0]; a[1] += v[1]; a[2] += v[2]; }; const rr = Math.ceil((m.contour_px + 4) / 2), r2 = rr + 2; // anneau au-delà du contour noir
    // mesure sur les VÊTEMENTS (haut, manches) contre le décor qui les borde ; à défaut de vêtement visible, sur tout le personnage
    let aVet = false; for (let y = 0; y < sh && !aVet; y += 2) for (let x = 0; x < sw; x += 2) if (idAt(x, y) === i && vetAt(x, y)) { aVet = true; break; }
    const est = (x, y) => idAt(x, y) === i && (!aVet || vetAt(x, y));
    const near = (x, y, r) => est(x - r, y) || est(x + r, y) || est(x, y - r) || est(x, y + r);
    for (let y = r2; y < sh - r2; y += 1) for (let x = r2; x < sw - r2; x += 1) {
      const k = idAt(x, y);
      if (k === i) { if (est(x, y) && est(x - 3, y) && est(x + 3, y) && est(x, y - 3) && est(x, y + 3)) { np++; lp += lum(x, y); acc(cp, rgb(x, y)); } }
      else if (k === -1 && !near(x, y, rr) && near(x, y, r2)) { nf++; lf += lum(x, y); acc(cf, rgb(x, y)); }
    }
    if (nf > 20 && np > 20) { m.lum_fond = +(lf / nf).toFixed(2); m.lum_perso = +(lp / np).toFixed(2);
      if (main && m.lum_fond < 0.1) add('alerte', 'lisibilité', `${nom(i)} : fond très sombre autour de la silhouette (${Math.round(m.lum_fond * 100)} %), le contour noir disparaît`, box);
      const A = lab(cp.map((v) => v / np)), B2 = lab(cf.map((v) => v / nf)), dE = Math.hypot(A[0] - B2[0], A[1] - B2[1], A[2] - B2[2]); m.ecart_couleur = Math.round(dE);
      if (main && dE < 15) add('alerte', 'lisibilité', `${nom(i)} : se détache mal du fond (écart de couleur ΔE ${Math.round(dE)} entre le vêtement et le décor autour, seuil 15)`, box); }
    mesures.personnages.push(m);
  });
  // superposition des visages à l'écran
  for (const a of tetes) for (const b of tetes) {
    if (a === b || a.d >= b.d) continue; // a devant b
    const dd = Math.hypot(a.sx - b.sx, a.sy - b.sy);
    if (dd < a.pr + b.pr * 0.45 && (a.main || b.main)) add('erreur', 'superposition', `${nom(b.i)} : visage caché par la tête de ${nom(a.i)}`, b.box);
    else if (Math.abs(dd - (a.pr + b.pr)) < 0.04 * (a.pr + b.pr) && (a.main || b.main)) add('alerte', 'superposition', `${nom(a.i)} et ${nom(b.i)} : têtes tangentes à l'écran (les contours se touchent, lecture confuse)`, b.box);
  }
  // contrôles généraux de qa.js (objets qui flottent, yeux masqués, lueurs) ; le verre (opacité < 0,3) ne masque pas les yeux mais porte les objets
  const verres = [];
  const anciens = runQA({ scene, camera, canvas, size: [W, H] }).filter((x) => x.kind !== 'imbriqués' && !(x.kind === 'cadre'));
  verres.forEach((o) => (o.visible = true));
  issues.push(...anciens.map((x) => ({ ...x, kind: { flotte: 'géométrie', yeux: 'superposition', lumière: 'lisibilité', lueur: 'lisibilité', 'premier plan': 'cadrage' }[x.kind] || x.kind })));
  return { issues, mesures };
}

// GARANTIE DE CONTRASTE vêtement / fond, mesurée sur l'IMAGE FINALE (post-traitement compris) avec la même mesure que le contrôle :
// tant qu'un personnage principal est sous ΔE 16 (seuil 15 + marge), la valeur de ses vêtements (haut, manches) s'éloigne de celle
// du fond (assombrie sur fond clair, éclaircie sur fond sombre), teinte conservée ; puis nouveau rendu. Au plus `tours` reprises.
export async function assurerContraste({ S, rendre, mesurer, cible = 16, tours = 4 }) {
  const journal = [], facteur = S.persos.map(() => 1), sens = S.persos.map(() => 0), prec = S.persos.map(() => null), inverse = S.persos.map(() => false);
  const vet = S.persos.map((p) => { const m = new Set(); p.root.traverse((o) => { if (o.isMesh && !o.material.isShaderMaterial && o.parent?.userData.vetement) m.add(o.material); }); return [...m]; });
  let qa = mesurer();
  for (let t = 0; t < tours; t++) {
    let change = false;
    qa.mesures.personnages.forEach((m, i) => {
      if (m.ecart_couleur === undefined || m.ecart_couleur >= cible || !vet[i]?.length) return;
      // sens : d'abord assombrir (fond clair) ou éclaircir (fond sombre) ; si le pas précédent n'a rien gagné, on annule et on inverse
      if (prec[i] && m.ecart_couleur <= prec[i].dE + 1 && !inverse[i]) { vet[i].forEach((mt) => mt.color.multiplyScalar(1 / prec[i].f)); facteur[i] /= prec[i].f; sens[i] = -sens[i]; inverse[i] = true; }
      if (sens[i] === 0) sens[i] = m.lum_perso < m.lum_fond || m.lum_fond > 0.55 ? -1 : 1;
      const f = sens[i] < 0 ? 0.7 : 1.2;
      if (facteur[i] * f < 0.4 || facteur[i] * f > 1.32) return;
      prec[i] = { dE: m.ecart_couleur, f };
      if (!journal.find((x) => x.nom === m.nom)) journal.push({ nom: m.nom, ecart_initial: m.ecart_couleur });
      facteur[i] *= f; vet[i].forEach((mt) => mt.color.multiplyScalar(f)); change = true;
    });
    if (!change) break;
    await rendre(); qa = mesurer();
  }
  journal.forEach((j) => { const i = S.persos.findIndex((p) => p.root.userData.actor === j.nom); j.valeur_vetement = +facteur[i].toFixed(2); j.ecart_final = qa.mesures.personnages[i].ecart_couleur; });
  return { qa, journal };
}
