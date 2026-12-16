// MONDE : paysages extérieurs décrits en données (relief, eau, forêt, quartiers, objets), dans la charte du décor
// (pas de contour, lumière douce, couleurs franches). Un décor = une fiche { ciel, relief, eau, foret, quartiers, objets }.
// Toutes les fonctions sont déterministes (graine) : même fiche → même monde, d'un plan à l'autre.
import * as THREE from 'three';
import { rng } from '../lib.js';
import { OBJETS } from './objets.js';

// ---------- Bruit (valeur 2D, fBm) ----------
function bruit2(seed) {
  const R = rng(seed), P = new Float32Array(512); for (let i = 0; i < 512; i++) P[i] = R();
  const h = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511];
  const f = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  return (x, y, oct = 4) => { let s = 0, a = 0.5, fq = 1, n = 0; for (let o = 0; o < oct; o++) { s += a * f(x * fq + o * 17.3, y * fq - o * 9.1); n += a; a *= 0.5; fq *= 2.03; } return s / n; };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- Relief : somme de formes ----------
// rivage { p: [x, z], n: [nx, nz] (vers l'eau), terre, profondeur, plage } ; montagne / colline { c, r: [rx, rz], h, bruit, crete }
// plat { c, r, h, bord } (aplanit une zone : ville, place) ; base : altitude par défaut.
export function relief(spec = {}, seed = 1) {
  const N = bruit2(seed * 31 + 7), F = spec.formes || [];
  return (x, z) => {
    let h = spec.base ?? 0.6;
    for (const f of F) {
      if (f.type === 'rivage') { const d = (x - f.p[0]) * f.n[0] + (z - f.p[1]) * f.n[1] + (f.ondule ?? 0) * (N(x / 60, z / 60, 2) - 0.5) * 2;
        h = (f.terre ?? h) + (-(f.profondeur ?? 4) - (f.terre ?? h)) * sstep(-(f.plage ?? 3), (f.plage ?? 3) + (f.talus ?? 25), d); }
    }
    for (const f of F) {
      if (f.type === 'montagne' || f.type === 'colline') {
        const dx = (x - f.c[0]) / f.r[0], dz = (z - f.c[1]) / f.r[1], d2 = dx * dx + dz * dz;
        if (d2 > 9) continue;
        const n = N(x / (f.echelle ?? 90), z / (f.echelle ?? 90), 5), cr = f.crete ? Math.pow(1 - Math.abs(2 * N(x / 140 + 3, z / 140, 3) - 1), 2) * f.crete : 0;
        h += f.h * Math.exp(-d2 * 1.6) * (1 - (f.bruit ?? 0.35) + (f.bruit ?? 0.35) * 2 * n + cr);
      }
    }
    for (const f of F) if (f.type === 'plat') {
      const dx = (x - f.c[0]) / f.r[0], dz = (z - f.c[1]) / f.r[1], d = Math.sqrt(dx * dx + dz * dz);
      h += ((f.h ?? 0.6) - h) * (1 - sstep(1, 1 + (f.bord ?? 0.4), d));
    }
    return h + (spec.grain ?? 0.4) * (N(x / 9, z / 9, 2) - 0.5);
  };
}

// Couleurs du sol selon l'altitude et la pente (charte décor : aplats légèrement nuancés).
const SOL = { sable: 0xe8d8a8, herbe: 0x8cc152, herbe2: 0x6aa83e, sous_bois: 0x2f6e34, roche: 0x9a958a, neige: 0xf4f6f8, fond: 0x5fc9c2 };
function solMesh(H, spec, seed) {
  const T = spec.taille ?? 1400, n = spec.segments ?? 220, c = spec.centre || [0, -300];
  const g = new THREE.PlaneGeometry(T, T, n, n); g.rotateX(-Math.PI / 2); g.translate(c[0], 0, c[1]);
  const P = g.attributes.position, col = new Float32Array(P.count * 3), N = bruit2(seed * 5 + 1), C = (k) => new THREE.Color(spec.couleurs?.[k] ?? SOL[k]);
  const pal = Object.fromEntries(Object.keys(SOL).map((k) => [k, C(k)])), tmp = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), y = H(x, z), e = T / n;
    const sl = Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e);
    P.setY(i, y);
    const v = N(x / 25, z / 25, 2);
    if (y < -0.3) tmp.copy(pal.fond).lerp(pal.sable, sstep(-3, -0.3, y));
    else if (y < (spec.plage ?? 1.4)) tmp.copy(pal.sable);
    else tmp.copy(pal.herbe).lerp(pal.herbe2, v).lerp(pal.sous_bois, sstep(spec.couvert?.[0] ?? 4, spec.couvert?.[1] ?? 25, y) * (0.75 + 0.25 * v));
    tmp.lerp(pal.roche, sstep(spec.roche?.[0] ?? 1.4, spec.roche?.[1] ?? 2.2, sl) * 0.85);
    if (spec.neige) tmp.lerp(pal.neige, sstep(spec.neige, spec.neige + 25, y + v * 20));
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; m.name = 'sol';
  return m;
}

// Eau stylisée : aplat turquoise, plus clair au bord (profondeur lue dans le relief), léger scintillement de vagues.
function eauMesh(H, spec, solSpec) {
  const T = spec.taille ?? (solSpec.taille ?? 1400) * 1.6, c = solSpec.centre || [0, -300], n = 160;
  const g = new THREE.PlaneGeometry(T, T, n, n); g.rotateX(-Math.PI / 2); g.translate(c[0], spec.niveau ?? 0, c[1]);
  const P = g.attributes.position, col = new Float32Array(P.count * 3), prof = new THREE.Color(spec.couleur ?? 0x2ec4c9), bord = new THREE.Color(spec.bord ?? 0x8fe8de), tmp = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const d = (spec.niveau ?? 0) - H(P.getX(i), P.getZ(i)); tmp.copy(bord).lerp(prof, sstep(0.2, spec.degrade ?? 5, d)); col.set([tmp.r, tmp.g, tmp.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: spec.rugosite ?? 0.35, metalness: 0, transparent: false }));
  m.receiveShadow = true; m.name = 'eau';
  // reflet du ciel : petites vagues procédurales dans la normale (shader), sans miroir (coût constant)
  m.material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q = vW.xz * 0.35; float a = sin(q.x * 1.7 + q.y * 0.6) + sin(q.x * -0.8 + q.y * 2.1) * 0.7 + sin(q.x * 3.9 - q.y * 3.3) * 0.25;
          normal = normalize(normal + vec3(0.06 * cos(q.x * 1.7 + q.y * 0.6), 0.0, 0.05 * cos(q.x * -0.8 + q.y * 2.1)) * ${(spec.vagues ?? 1).toFixed(2)}); }`);
  };
  return m;
}

// ---------- Forêt : arbres instanciés (milliers), densité par bruit, exclusions ----------
const arbreGeo = {
  sapin(seg = 7) { const parts = []; for (const [y, r, h] of [[1.2, 1.5, 2.6], [2.6, 1.15, 2.2], [3.8, 0.78, 1.8]]) { const c = new THREE.ConeGeometry(r, h, seg); c.translate(0, y + h / 2 - 0.4, 0); parts.push(c); } return merge(parts); },
  feuillu(seg = 1) { const s = new THREE.IcosahedronGeometry(1.5, seg); s.scale(1, 1.1, 1); s.translate(0, 3.0, 0); return s; },
  tronc() { const c = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); c.translate(0, 0.8, 0); return c; },
};
function merge(geos) {
  const pos = [], nor = []; for (const g of geos) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o;
}
function foret(H, spec, seed, eviter) {
  const R = rng(seed * 11 + 3), N = bruit2(seed * 13 + 5), grp = new THREE.Group(); grp.name = 'foret';
  const zone = spec.zone || { x: [-600, 600], z: [-700, -20] }, n = spec.n ?? 4000, pts = [];
  for (let k = 0; k < n * 4 && pts.length < n; k++) {
    const x = zone.x[0] + R() * (zone.x[1] - zone.x[0]), z = zone.z[0] + R() * (zone.z[1] - zone.z[0]), y = H(x, z);
    if (y < (spec.altMin ?? 2) || (spec.altMax && y > spec.altMax)) continue;
    const sl = Math.hypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4; if (sl > (spec.penteMax ?? 1.1)) continue;
    if (N(x / (spec.amas ?? 70), z / (spec.amas ?? 70), 3) < (spec.clairiere ?? 0.38)) continue;
    if (eviter.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r)) continue;
    pts.push([x, y, z, 0.7 + R() * 0.7 * (spec.variete ?? 1), R()]);
  }
  const verts = [0x2f7d3a, 0x3d9145, 0x2a6b35, 0x4ea04c, 0x23603a].map((c) => new THREE.Color(c)), tc = new THREE.Color(0x6b4a2e);
  const kinds = [['sapin', spec.sapins ?? 0.8], ['feuillu', 1]];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), cc = new THREE.Color();
  for (const [kind, thr] of kinds) {
    const sel = pts.filter((t) => (kind === 'sapin' ? t[4] < thr : t[4] >= (spec.sapins ?? 0.8)));
    if (!sel.length) continue;
    const fol = new THREE.InstancedMesh(arbreGeo[kind](), new THREE.MeshLambertMaterial({ flatShading: kind === 'sapin' }), sel.length);
    const tr = new THREE.InstancedMesh(arbreGeo.tronc(), new THREE.MeshLambertMaterial({ color: tc }), sel.length);
    sel.forEach(([x, y, z, sc, r], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r * 6.28); s.set(sc * (spec.taille ?? 1), sc * (spec.taille ?? 1) * (0.9 + r * 0.3), sc * (spec.taille ?? 1)); p.set(x, y - 0.2, z);
      m4.compose(p, q, s); fol.setMatrixAt(i, m4); tr.setMatrixAt(i, m4);
      cc.copy(verts[Math.floor(r * 97) % verts.length]).offsetHSL(0, 0, (N(x / 30, z / 30, 1) - 0.5) * 0.08); fol.setColorAt(i, cc);
    });
    fol.castShadow = spec.ombres ?? true; fol.receiveShadow = false; grp.add(fol, tr);
  }
  grp.userData.n = pts.length;
  return grp;
}

// ---------- Quartiers : maisons instanciées le long d'une ligne (rivage, rue) ----------
// { de: [x, z], a: [x, z], rangs, prof, larg: [min, max], etages: [min, max], couleurs: [...], toits: [...], recul, graine }
function facadeTex() {
  const W = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, W);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 30 + c * 76, y = 22 + r * 60;
    g.fillStyle = '#3a4a5a'; g.fillRect(x, y, 44, 36); g.fillStyle = '#eef2f4'; g.fillRect(x + 20, y, 4, 36); g.fillRect(x, y + 16, 44, 4); }
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, W - 10, W, 10);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function toitGeo() { // prisme à deux pans, base 1 × 1, faîte à y = 1
  const s = new THREE.Shape(); s.moveTo(-0.55, 0); s.lineTo(0.55, 0); s.lineTo(0, 1); s.lineTo(-0.55, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.08, bevelEnabled: false }); g.translate(0, 0, -0.54); return g;
}
function quartier(H, q, seed) {
  const R = rng((q.graine ?? seed) * 17 + 1), grp = new THREE.Group(); grp.name = 'quartier';
  const A = new THREE.Vector2(...q.de), B = new THREE.Vector2(...q.a), L = A.distanceTo(B), dir = B.clone().sub(A).normalize(), nor = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(q.cote ?? 1);
  const pal = (q.couleurs || ['#f2c14e', '#e8744f', '#5fb7d4', '#f6f1e7', '#d95d72', '#8fcf7a', '#b58fd9', '#f39c6b']).map((c) => new THREE.Color(c));
  const toits = (q.toits || ['#b5523b', '#8a3b30', '#5a5f6b', '#c26a3c']).map((c) => new THREE.Color(c));
  const maisons = [];
  for (let r = 0; r < (q.rangs ?? 3); r++) {
    let u = R() * 3;
    while (u < L) {
      const w = (q.larg?.[0] ?? 6) + R() * ((q.larg?.[1] ?? 10) - (q.larg?.[0] ?? 6)), d = (q.prof ?? 8) * (0.8 + R() * 0.4);
      const et = Math.round((q.etages?.[0] ?? 2) + R() * ((q.etages?.[1] ?? 4) - (q.etages?.[0] ?? 2))), h = et * 3.1;
      const off = (q.recul ?? 4) + r * ((q.prof ?? 8) + (q.rue ?? 6)) + d / 2 + (R() - 0.5) * 1.2;
      const c = A.clone().addScaledVector(dir, u + w / 2).addScaledVector(nor, -off);
      const y = H(c.x, c.y);
      if (y > (q.altMin ?? 0.3)) maisons.push({ x: c.x, z: c.y, y, w, d, h, et, ang: Math.atan2(-dir.y, dir.x), col: pal[Math.floor(R() * pal.length)], toit: toits[Math.floor(R() * toits.length)], th: 1.6 + R() * 2.2 });
      u += w + (q.ecart ?? 0.6) + R() * 1.2;
    }
  }
  const tex = facadeTex(), murs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ map: tex }), maisons.length);
  const roofs = new THREE.InstancedMesh(toitGeo(), new THREE.MeshLambertMaterial({ flatShading: true }), maisons.length);
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), Yv = new THREE.Vector3(0, 1, 0);
  // UV des murs : la fenêtre se répète par étage et par travée de ~3 m
  const uv = murs.geometry.attributes.uv; murs.geometry.setAttribute('uv0', uv.clone());
  maisons.forEach((m, i) => {
    qq.setFromAxisAngle(Yv, m.ang);
    m4.compose(new THREE.Vector3(m.x, m.y - 0.6 + (m.h + 0.6) / 2, m.z), qq, new THREE.Vector3(m.w, m.h + 0.6, m.d)); murs.setMatrixAt(i, m4); murs.setColorAt(i, m.col);
    m4.compose(new THREE.Vector3(m.x, m.y + m.h, m.z), qq, new THREE.Vector3(m.w, m.th, m.d)); roofs.setMatrixAt(i, m4); roofs.setColorAt(i, m.toit);
  });
  // répétition des fenêtres selon la taille de chaque maison (attribut d'instance lu dans le shader)
  const rep = new Float32Array(maisons.length * 2); maisons.forEach((m, i) => { rep[i * 2] = Math.max(1, Math.round(m.w / 3.2)) / 3; rep[i * 2 + 1] = m.et / 4; });
  murs.geometry.setAttribute('rep', new THREE.InstancedBufferAttribute(rep, 2));
  murs.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rep;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = uv * rep;\n#endif'); };
  murs.castShadow = roofs.castShadow = true; murs.receiveShadow = roofs.receiveShadow = true;
  grp.add(murs, roofs); grp.userData.maisons = maisons;
  return grp;
}

// ---------- Ciel : dégradé + brume (perspective atmosphérique) ----------
function ciel(scene, c = {}) {
  const haut = new THREE.Color(c.haut ?? 0x3f9be8), bas = new THREE.Color(c.horizon ?? 0xcfe9f7);
  const g = new THREE.SphereGeometry(c.rayon ?? 2500, 32, 16);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { haut: { value: haut }, bas: { value: bas } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 haut, bas; varying vec3 vP; void main(){ float t = smoothstep(-0.02, 0.45, vP.y); gl_FragColor = vec4(mix(bas, haut, t), 1.0); \n#include <colorspace_fragment>\n}' });
  const sky = new THREE.Mesh(g, m); sky.name = 'ciel'; sky.renderOrder = -1; scene.add(sky);
  scene.fog = new THREE.Fog(bas, c.brume?.[0] ?? 250, c.brume?.[1] ?? 1800);
  return sky;
}

// ---------- Décor complet ----------
// fiche : { graine, ciel, soleil: { dir, force, ombre: { c, r } }, relief, sol, eau, foret, quartiers: [...], objets: [{ type, p, ry, ...params }] }
export function paysage(fiche = {}) {
  const s = new THREE.Scene(), seed = fiche.graine ?? 1;
  const H = relief(fiche.relief, seed);
  ciel(s, fiche.ciel);
  const sol = fiche.sol || {};
  s.add(solMesh(H, sol, seed));
  if (fiche.eau !== false) s.add(eauMesh(H, fiche.eau || {}, sol));
  // objets d'abord : ils déclarent leurs zones à éviter (arbres, maisons)
  const eviter = [...(fiche.foret?.eviter || [])], objets = [];
  for (const o of fiche.objets || []) {
    const mk = OBJETS[o.type]; if (!mk) throw new Error(`objet inconnu « ${o.type} » (${Object.keys(OBJETS).join(', ')})`);
    const g = mk(o, { H }); const y = o.y ?? (o.flotte ? (fiche.eau?.niveau ?? 0) : H(o.p[0], o.p[1]));
    g.position.set(o.p[0], y, o.p[1]); g.rotation.y = o.ry || 0; g.userData.type = o.type; s.add(g); objets.push(g);
    if (o.eviter) eviter.push([o.p[0], o.p[1], o.eviter]);
  }
  const quart = (fiche.quartiers || []).map((q, i) => { const g = quartier(H, q, seed + i); s.add(g); for (const m of g.userData.maisons) eviter.push([m.x, m.z, Math.max(m.w, m.d) * 0.75]); return g; });
  let nArbres = 0;
  for (const f of [].concat(fiche.foret || [])) { if (!f) continue; const g = foret(H, f, seed + (f.graine ?? 0), eviter); nArbres += g.userData.n; s.add(g); }
  // lumière : ciel + soleil (ombres sur une zone d'intérêt, sinon la carte d'ombre serait floue sur 1 km)
  const so = fiche.soleil || {};
  s.add(new THREE.HemisphereLight(so.ciel ?? 0xdff1ff, so.sol ?? 0x8a9a6a, so.ambiance ?? 1.6));
  const L = new THREE.DirectionalLight(so.couleur ?? 0xfff2dc, so.force ?? 2.4), dir = new THREE.Vector3(...(so.dir || [-0.5, 0.8, 0.45])).normalize();
  const oc = so.ombre?.c || [0, 0], orr = so.ombre?.r ?? 60;
  L.position.set(oc[0] + dir.x * 300, dir.y * 300, oc[1] + dir.z * 300); L.target.position.set(oc[0], 0, oc[1]);
  L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.radius = 4; L.shadow.bias = -0.0005; L.shadow.normalBias = 0.05;
  Object.assign(L.shadow.camera, { left: -orr, right: orr, top: orr, bottom: -orr, near: 10, far: 700 });
  s.add(L, L.target);
  return { scene: s, H, objets, quartiers: quart, stats: { arbres: nArbres, maisons: quart.reduce((a, g) => a + g.userData.maisons.length, 0) } };
}
