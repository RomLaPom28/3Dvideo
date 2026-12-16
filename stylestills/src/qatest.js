// Scène piège : chaque défaut connu y est mis exprès. `node render.mjs 24 --qa` doit tous les trouver.
import * as THREE from 'three';
import { part, soft, setShading } from './lib.js';
import { human, rbox } from './build.js';
import { face } from './charte.js';

export function qaTrap() {
  setShading('flat');
  const s = new THREE.Scene(); s.background = new THREE.Color(0x8a9aa8);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), soft(0x9a9488)); fl.rotation.x = -Math.PI / 2; s.add(fl);
  human(s, { p: [0, 0, 0], face: face({ mood: 'calm' }) });
  human(s, { p: [0.3, 0, -0.2], coat: 0xc0473a, face: face({ mood: 'calm' }) });                          // piège : imbriqués
  part(s, rbox(0.6, 0.4, 0.6), soft(0x6e4a2e), { p: [-1.2, 1.3, -1], o: 0 });                                // piège : flotte
  part(s, new THREE.SphereGeometry(0.12, 12, 8), soft(0xffffff), { p: [-0.14, 1.55, 0.75], o: 0 });           // piège : buée devant l'œil
  part(s, new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5) }), { p: [1.2, 2.6, -1.5], o: 0 }); // piège : lueur
  human(s, { p: [-1.1, 0, 0.6], ry: 0.3, coat: 0x55704a, skin: 0xf3dcc8, face: face({ mood: 'calm', skin: '#f3dcc8' }) });
  const burn = new THREE.PointLight(0xffffff, 12, 3, 1.6); burn.position.set(-0.9, 1.75, 1.3); s.add(burn);              // piège : visage brûlé
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(2, 6, 5); s.add(sun, new THREE.HemisphereLight(0xffffff, 0x666666, 1.2));
  const c = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.05, 100); c.position.set(0, 1.5, 4); c.lookAt(0, 1.5, 0);
  return { scene: s, camera: c, sub: 'Le sous-titre <b>ici</b>.', post: { ao: 0, bloom: 0.9, grain: 0 } };
}
