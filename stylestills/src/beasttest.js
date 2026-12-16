// Tests automatiques du moteur d'animaux (phase D), exécutés dans Chromium par tests/beast.test.mjs.
import * as THREE from 'three';
import { beast, species, gait, tailWag, flap, BEAST_POSES, SPECIES, SPECIES_ORDER, LEGS } from './beast.js';
import { character, setPose, mixPose, walk, POSES, CAST_B } from './rig.js';

export function runTests() {
  const out = [], scene = new THREE.Scene(), V = THREE.Vector3;
  const ok = (name, cond, info = '') => out.push({ name, ok: !!cond, info });
  const poses = (sp) => {
    const L = Object.entries(BEAST_POSES).map(([k, p]) => ['pose ' + k, p]);
    for (const g of ['walk', 'trot', 'gallop']) for (let i = 0; i < 8; i++) L.push([`${g} ${i}/8`, gait(i / 8, g)]);
    for (let i = 0; i < 4; i++) L.push([`queue ${i}/4`, tailWag(i / 4)], [`ailes ${i}/4`, flap(i / 4)], [`walk rig.js ${i}/4`, walk(i / 4)]);
    L.push(['mix', mixPose(BEAST_POSES.hurle, gait(0.3, 'trot'), 0.5)]);
    for (const k of Object.keys(POSES)) L.push(['POSES rig.js ' + k, POSES[k]]);
    return L;
  };
  for (const k of SPECIES_ORDER) {
    const rig = beast(scene, { ...SPECIES[k], p: [3, 0.5, -2], ry: 0.7 }); // hors de l'origine, tourné : les calculs doivent rester locaux
    let worst = 0, flat = 1, nan = false, n = 0;
    for (const [name, P] of poses(SPECIES[k])) {
      setPose(rig, P); n++;
      const y = Math.min(...rig.chains.filter((c) => c.ground).map((c) => rig.root.worldToLocal(c.sole.getWorldPosition(new V())).y));
      worst = Math.max(worst, Math.abs(y - (P.lift || 0)));
      for (const c of rig.chains) {
        const up = new V(0, 1, 0).applyQuaternion(rig.J[c.foot].getWorldQuaternion(new THREE.Quaternion()));
        flat = Math.min(flat, up.dot(new V(0, 1, 0)));
      }
      rig.root.traverse((o) => { if (o.matrixWorld.elements.some((e) => !Number.isFinite(e))) nan = true; });
    }
    ok(`${k} : posé au sol dans ${n} poses`, worst < 1e-4, `écart max ${worst.toExponential(1)} m`);
    ok(`${k} : pieds à plat dans toutes les poses`, flat > 0.9999, `cos min ${flat.toFixed(6)}`);
    ok(`${k} : aucune valeur non finie`, !nan);
    setPose(rig, {});
    const need = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'wrL', 'haL', 'hipR', 'knR', 'hkR', 'ftR'];
    ok(`${k} : articulations de base présentes`, need.every((j) => rig.J[j]), need.filter((j) => !rig.J[j]).join(','));
    ok(`${k} : acteur et tête déclarés (contrôle qualité)`, rig.root.userData.actor && rig.head.userData.head);
    ok(`${k} : mâchoire et queue animables`, rig.J.jaw && rig.tails.length > 0);
    if (!SPECIES[k].stance) { // quadrupède : les 4 pattes touchent le sol au repos
      const ys = rig.chains.map((c) => rig.root.worldToLocal(c.sole.getWorldPosition(new V())).y);
      ok(`${k} : 4 pattes au sol au repos`, ys.length === 4 && Math.max(...ys) < 2e-3, ys.map((v) => v.toFixed(4)).join(' '));
    }
    scene.remove(rig.root);
  }
  // taille : tout est proportionnel, le contour reste constant à l'écran
  const a = beast(scene, SPECIES.loup), b = beast(scene, species('loup', { size: 2 }));
  const ha = new THREE.Box3().setFromObject(a.root).getSize(new V()).y, hb = new THREE.Box3().setFromObject(b.root).getSize(new V()).y;
  ok('size 2 → deux fois plus grand (au contour près)', Math.abs(hb / ha - 2) < 0.03, (hb / ha).toFixed(3));
  const thick = (r) => { let t = 0; r.root.traverse((o) => { if (o.material?.isShaderMaterial && !t) t = o.material.uniforms.t.value * o.getWorldScale(new V()).x; }); return t; };
  ok('contour constant en unités monde quelle que soit la taille', Math.abs(thick(a) - thick(b)) < 1e-6, `${thick(a).toFixed(4)} / ${thick(b).toFixed(4)}`);
  // species() ne modifie pas la fiche d'origine
  const before = JSON.stringify(SPECIES.renard);
  const v = species('renard', { colors: { fur: 0xffffff }, head: { ears: { type: 'round' } } });
  ok('species() dérive sans modifier l\'original', JSON.stringify(SPECIES.renard) === before && v.colors.fur === 0xffffff && v.colors.belly === SPECIES.renard.colors.belly && v.head.ears.spread === SPECIES.renard.head.ears.spread);
  // déterminisme : deux constructions identiques
  const sig = (r) => { const p = []; r.root.traverse((o) => o.isMesh && p.push(o.geometry.attributes.position.count, ...o.matrixWorld.elements.map((e) => e.toFixed(5)))); return p.join(); };
  ok('construction déterministe', sig(beast(scene, SPECIES.dragonnet)) === sig(beast(scene, SPECIES.dragonnet)));
  // préréglages de membres : patte d'aplomb au repos (somme des angles nulle)
  const legs = Object.entries(LEGS).filter(([k]) => k !== 'arm').map(([, l]) => l); // le bras pend, il n'a pas à être d'aplomb
  ok('préréglages LEGS : pattes porteuses d\'aplomb, fractions de longueur = 1', legs.every((l) => Math.abs(l.a.reduce((x, y) => x + y, 0)) < 1e-9)
    && Object.values(LEGS).every((l) => Math.abs(l.k.reduce((x, y) => x + y, 0) - 1) < 1e-9));
  // compatibilité : un personnage de la phase B garde l'ancien calcul (pied = -(hanche + genou))
  const h = character(scene, CAST_B.mince); setPose(h, POSES.course);
  ok('rig.js : personnage humain inchangé (pas de chaînes, ancien calcul des pieds)', !h.chains && Math.abs(h.J.ftL.rotation.x + h.J.hipL.rotation.x + h.J.knL.rotation.x) < 1e-12);
  return out;
}
