// Phase D : planches de validation des animaux et créatures paramétriques (beast.js).
import * as THREE from 'three';
import { soft, setShading } from './lib.js';
import { skyTex } from './build.js';
import { softLight } from './scenes2.js';
import { label, ortho } from './scenes6.js';
import { character, setPose, mixPose, walk, POSES, CAST_B } from './rig.js';
import { beast, species, gait, tailWag, flap, BEAST_POSES as BP, SPECIES, SPECIES_ORDER } from './beast.js';

// Studio : fond crème, lumière douce de 3/4 avec ombres (comme les planches de la phase B).
function studio(top = 10, bottom = -2) {
  setShading('flat');
  const s = new THREE.Scene(); s.background = skyTex('#f3ece0', '#e2d5bf');
  s.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a70, 1.5));
  const L = softLight(new THREE.DirectionalLight(0xfff1dc, 1.6), 2048, 8); L.position.set(3, 14, 9);
  Object.assign(L.shadow.camera, { left: -5, right: 5, top, bottom, far: 40 }); L.target.position.set(0, 3.5, 0); s.add(L, L.target);
  return s;
}
const disc = (s, x, y, r = 0.78) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), soft(0xd8c8ac)); d.rotation.x = -Math.PI / 2; d.position.set(x, y - 0.002, 0); d.receiveShadow = true; s.add(d); };
const box = (o) => new THREE.Box3().setFromObject(o);

// Échelle commune d'une espèce pour que ses vues tiennent dans leurs cases : face (fw × h) et profil (pw × h).
function fitSize(sp, fw, pw, h, pose = {}) {
  const tmp = new THREE.Scene();
  let k = Infinity;
  for (const [ry, w] of [[0, fw], [0.75, fw], [Math.PI / 2, pw]]) {
    const rig = beast(tmp, { ...sp, ry }); setPose(rig, pose);
    const sz = box(rig.root).getSize(new THREE.Vector3());
    k = Math.min(k, w / sz.x, h / sz.y);
    tmp.remove(rig.root);
  }
  return (sp.size || 1) * k;
}
// Place un animal pieds en y, centré en x (boîte englobante recentrée).
function place(s, sp, x, y, ry, pose = {}, size) {
  const rig = beast(s, { ...sp, size, p: [x, y, 0], ry });
  setPose(rig, pose);
  const b = box(rig.root); rig.root.position.x += x - (b.min.x + b.max.x) / 2;
  return rig;
}

// Rotations : deux espèces par planche ; face et trois-quarts en haut, profil en grand dessous.
export function sheetBeastTurn(partIdx) {
  return () => {
    const s = studio();
    SPECIES_ORDER.slice(partIdx * 2, partIdx * 2 + 2).forEach((k, blk) => {
      const y0 = 7.3 - blk * 4.75, sp = SPECIES[k], size = fitSize(sp, 2.3, 4.7, 1.75);
      label(s, sp.name, [0, y0 + 2.05, 0], 0.22, '#3a3028');
      [[-1.35, 0], [1.35, 0.75]].forEach(([x, ry]) => { disc(s, x, y0, 1.15); place(s, sp, x, y0, ry, {}, size); });
      const yp = y0 - 2.3; disc(s, 0, yp, 2.0); place(s, sp, 0, yp, Math.PI / 2, {}, size);
    });
    return { scene: s, camera: ortho(4.75, 3), sub: '', post: { ao: 0.6, bloom: 0, grain: 0.02 } };
  };
}

// Poses d'animation : trois poses par espèce (allure, tête, interaction). part = 0 ou 1.
const PI2 = Math.PI / 2;
const POSE_SET = {
  renard: [['Trot', gait(0.2, 'trot'), PI2], ['Tête + queue', { ...BP.regarde, ...tailWag(0.25) }, 0.55], ['Renifle', BP.renifle, 1.0]],
  loup: [['Galop', gait(0.3, 'gallop'), PI2], ['Hurle', BP.hurle, 1.25], ['Grogne', BP.grogne, 0.55]],
  ours: [['Marche', gait(0.15, 'walk'), PI2], ['Dressé', BP.dresse, 1.15], ['Renifle', BP.renifle, 0.7]],
  lapin: [['Bondit', BP.bondit, PI2], ['Alerte', BP.alerte, 0.7], ['Tourne la tête', BP.regarde, 0.35]],
  dragonnet: [['Ailes déployées', { ...BP.alerte, ...BP.ailes }, 0.45], ['Battement + galop', { ...gait(0.3, 'gallop'), ...flap(0) }, PI2], ['Grogne', BP.grogne, 0.9]],
  gardien: [['Marche (rig.js)', walk(0.25), 1.0], ['Attaque (rig.js)', POSES.attaque, PI2], ['Rugit', BP.rugit, 0.35]],
};
export function sheetBeastPoses(partIdx) {
  return () => {
    const s = studio();
    SPECIES_ORDER.slice(partIdx * 3, partIdx * 3 + 3).forEach((k, row) => {
      const y = 6.55 - row * 3.2, sp = SPECIES[k];
      label(s, sp.name, [0, y + 2.5, 0], 0.22, '#3a3028');
      POSE_SET[k].forEach(([name, pose, ry], col) => {
        const x = (col - 1) * 1.8, size = fitSize(sp, 1.6, 1.6, 2.0, pose);
        disc(s, x, y, 0.8); place(s, sp, x, y, ry, pose, size);
        label(s, name, [x, y - 0.3, 1], 0.12, '#6a5a48');
      });
    });
    return { scene: s, camera: ortho(4.75, 3), sub: '', post: { ao: 0.6, bloom: 0, grain: 0.02 } };
  };
}

// Allures : quatre phases de chaque cycle, de profil (contrôle des articulations image par image).
const STRIPS = [['loup', 'Loup : trot', (t) => gait(t, 'trot')], ['renard', 'Renard : galop', (t) => gait(t, 'gallop')],
  ['ours', 'Ours : marche', (t) => gait(t, 'walk')], ['gardien', 'Gardien : marche', (t) => walk(t)]];
export function sheetGaits() {
  const s = studio();
  STRIPS.forEach(([k, name, f], row) => {
    const y = 7.2 - row * 2.35, sp = SPECIES[k];
    const size = Math.min(...[0, 0.25, 0.5, 0.75].map((t) => fitSize(sp, 1.25, 1.25, 1.65, f(t))));
    label(s, name, [0, y + 1.85, 0], 0.18, '#3a3028');
    [0, 0.25, 0.5, 0.75].forEach((t, col) => {
      const x = (col - 1.5) * 1.33;
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.02), soft(0xb8a888)); g.position.set(x, y - 0.01, 0.5); s.add(g);
      const rig = beast(s, { ...sp, size, p: [x, y, 0], ry: PI2 }); setPose(rig, f(t));
      label(s, 'phase ' + t, [x, y - 0.2, 1], 0.11, '#6a5a48');
    });
  });
  return { scene: s, camera: ortho(4.75, 0.6), sub: '', post: { ao: 0.5, bloom: 0, grain: 0.02 } };
}

// Échelle réelle : toutes les espèces à leur taille, avec deux humains de la phase B, et deux variantes dérivées par species().
export const VARIANTS = {
  louveteau: species('loup', { name: 'Louveteau', size: 0.55, head: { r: 0.34 } }),
  polaire: species('renard', { name: 'Renard polaire', colors: { fur: 0xf1eee8, sock: 0xc9c4ba, inner: 0x8a8378, tip: 0xf1eee8, mask: 0xffffff },
    head: { ears: { type: 'round', size: 0.85 } }, tail: { tip: 0 } }),
};
export function sheetScale() {
  const s = studio(10, -2);
  const rows = [
    [[CAST_B.enfant, 'Enfant', true], [SPECIES.lapin], [SPECIES.renard], [VARIANTS.polaire], [VARIANTS.louveteau]],
    [[CAST_B.mince, 'Adulte', true], [SPECIES.loup], [SPECIES.ours]],
    [[SPECIES.dragonnet], [SPECIES.gardien], [CAST_B.mince, 'Adulte', true]],
  ];
  const ry = 1.0, gap = 0.25;
  const built = rows.map((row) => row.map(([sp, name, human]) => {
    const g = human ? character(s, { ...sp, ry: 0.35 }) : beast(s, { ...sp, ry });
    const b = box(g.root); return { g, b, name: name || sp.name, w: b.max.x - b.min.x, h: b.max.y };
  }));
  const widths = built.map((r) => r.reduce((a, i) => a + i.w, 0) + gap * (r.length - 1));
  const W = Math.max(...widths) / 2 + 0.25; // demi-largeur de la caméra
  const H = built.reduce((a, r) => a + Math.max(...r.map((i) => i.h)) + 0.45, 0) + 0.6; // hauteur du contenu
  let y = W * 16 / 9 + H / 2 - 0.35; // contenu centré verticalement
  built.forEach((row, r) => {
    const top = Math.max(...row.map((i) => i.h)); y -= top + 0.45;
    let x = -widths[r] / 2;
    row.forEach((i) => {
      i.g.root.position.set(x - i.b.min.x, y, 0); x += i.w + gap;
      label(s, i.name, [i.g.root.position.x + (i.b.min.x + i.b.max.x) / 2, y - 0.2 * W / 2.7, 1], 0.12 * W / 2.7, '#6a5a48');
    });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 0.3, 0.025 * W / 2.7), soft(0xb8a888)); g.position.set(0, y - 0.01, 0.8); s.add(g);
  });
  label(s, 'Échelle réelle', [0, W * 16 / 9 + H / 2 + 0.1, 0], 0.22 * W / 2.7, '#3a3028');
  const cam = ortho(W * 16 / 9, 0, W);
  return { scene: s, camera: cam, sub: '', post: { ao: 0.5, bloom: 0, grain: 0.02 } };
}

// Silhouettes noires : les six espèces au repos (profil), puis en action. Taille normalisée par case.
const ACTION_D = { renard: BP.bondit, loup: BP.hurle, ours: BP.dresse, lapin: BP.dresse, dragonnet: { ...BP.grogne, ...flap(0.1) }, gardien: BP.rugit };
export function sheetBeastSilhouettes() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0xffffff);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
  [false, true].forEach((act, half) => SPECIES_ORDER.forEach((k, i) => {
    const x = (i % 3 - 1) * 1.8, y = 7.25 - (half * 2 + Math.floor(i / 3)) * 2.3, sp = SPECIES[k], pose = act ? ACTION_D[k] : {};
    const ry = act && k === 'gardien' ? 0.6 : PI2;
    const rig = place(s, sp, x, y, ry, pose, fitSize(sp, 1.55, 1.55, 1.5, pose));
    rig.root.traverse((m) => { if (!m.isMesh) return; if (m.material.map) m.visible = false; else if (!m.material.isShaderMaterial) m.material = black; });
    label(s, sp.name, [x, y - 0.2, 1], 0.14, '#555');
  }));
  label(s, 'Repos', [0, 9.25, 0], 0.18, '#999'); label(s, 'Action', [0, 4.55, 0], 0.18, '#999');
  return { scene: s, camera: ortho(4.75, 0), sub: '', post: { ao: 0, bloom: 0, grain: 0 } };
}

export const D_SCENES = [sheetBeastTurn(0), sheetBeastTurn(1), sheetBeastTurn(2), sheetBeastPoses(0), sheetBeastPoses(1), sheetGaits, sheetScale, sheetBeastSilhouettes];
