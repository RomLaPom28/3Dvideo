// Phase B : planches de validation du character engine (silhouettes noires, rotations).
import * as THREE from 'three';
import { part, soft, setShading } from './lib.js';
import { canvasTex, skyTex } from './build.js';
import { softLight } from './scenes2.js';
import { character, setPose, POSES, walk, CAST_B } from './rig.js';

const ORDER = ['enfant', 'mince', 'corpulent', 'age', 'renard', 'creature'];
// pose d'action et angle de vue qui la rend lisible en silhouette
const ACTION = { enfant: [POSES.course, 1.2], mince: [walk(0.25), 1.2], corpulent: [POSES.poings, 0.3], age: [walk(0.25, 0.4), 1.2], renard: [POSES.course, 1.2], creature: [POSES.attaque, 0.9] };
export function label(parent, text, p, size, color) {
  const t = canvasTex(640, 96, (g, W, H) => { g.fillStyle = color; g.font = '800 60px Fraunces'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2); });
  part(parent, new THREE.PlaneGeometry(size * 640 / 96, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), { p, o: 0, shadow: false });
}
export const ortho = (cy, tilt = 0, w = 2.7) => { const c = new THREE.OrthographicCamera(-w, w, w * 16 / 9, -w * 16 / 9, 0.1, 80); c.position.set(0, cy + tilt, 20); c.lookAt(0, cy, 0); return c; };

// Silhouettes noires : 6 profils au repos (2 rangées), puis les mêmes en action (2 rangées).
export function sheetSilhouettes() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0xffffff);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
  [false, true].forEach((act, half) => ORDER.forEach((k, i) => {
    const x = (i % 3 - 1) * 2.1, y = 8.45 - (half * 2 + Math.floor(i / 3)) * 2.8;
    const rig = character(s, { ...CAST_B[k], p: [x, y, 0], ry: act ? ACTION[k][1] : 0 });
    if (act) setPose(rig, ACTION[k][0]);
    rig.root.traverse((m) => { if (!m.isMesh) return; if (m.material.map) m.visible = false; else if (!m.material.isShaderMaterial) m.material = black; });
    label(s, CAST_B[k].name, [x, y - 0.2, 1], 0.2, '#555');
  }));
  return { scene: s, camera: ortho(5.45, 0, 3.25), sub: '', post: { ao: 0, bloom: 0, grain: 0 } };
}

// Rotation : face, trois-quarts, profil. part = 0 (enfant, mince, corpulent) ou 1 (âgé, renard, créature).
export function sheetTurn(partIdx) {
  return () => {
    setShading('flat');
    const s = new THREE.Scene(); s.background = skyTex('#f3ece0', '#e2d5bf');
    s.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a70, 1.5));
    const L = softLight(new THREE.DirectionalLight(0xfff1dc, 1.6), 2048, 8); L.position.set(3, 14, 9);
    Object.assign(L.shadow.camera, { left: -4, right: 4, top: 10, bottom: -2, far: 40 }); L.target.position.set(0, 3.5, 0); s.add(L, L.target);
    ORDER.slice(partIdx * 3, partIdx * 3 + 3).forEach((k, row) => {
      const y = 6.55 - row * 3.2;
      [0, 0.75, Math.PI / 2].forEach((ry, col) => {
        const x = (col - 1) * 1.8;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), soft(0xd8c8ac)); disc.rotation.x = -Math.PI / 2; disc.position.set(x, y - 0.002, 0); disc.receiveShadow = true; s.add(disc);
        character(s, { ...CAST_B[k], p: [x, y, 0], ry });
      });
      label(s, CAST_B[k].name, [0, y + 2.85, 0], 0.2, '#3a3028');
    });
    return { scene: s, camera: ortho(4.75, 3), sub: '', post: { ao: 0.6, bloom: 0, grain: 0.02 } };
  };
}
