// Test HISTORIA : paysage + ville + 3 personnages + trajectoire de véhicule + caméra dirigée, 12 s.
import { Assets, EXPRESSIVE_CLIPS } from './assets.js';
import { buildCity } from './city.js';

export default {
  title: 'test historia',
  config: { mood: 'sunset', duration: 12, fog: [60, 220], camera: { radius: 30, height: 12, target: [0, 2, 0] } },
  async build({ scene, kit, cine, THREE }) {
    const assets = new Assets();
    // paysage : terrain vallonné, forêt, rochers, herbe instanciée, nuages
    const terr = kit.terrain({ size: 220, seg: 160, height: 9, flatRadius: 48, seed: 3 });
    terr.mesh.position.y = -0.02; scene.add(terr.mesh);
    const rng = kit.rng(7);
    for (let i = 0; i < 70; i++) { const a = rng() * 6.283, r = 55 + rng() * 45, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const t = (i % 2 ? kit.pine(4 + rng() * 4) : kit.roundTree(3 + rng() * 3)); t.position.set(x, terr.heightAt(x, z), z); scene.add(t); }
    scene.add(kit.scatter(kit.grassBlade(), '#7aa65a', 1500, { radius: 100, minR: 46, rng, heightAt: terr.heightAt }));
    scene.add(...kit.clouds(8, { seed: 2 }));
    // ville : bâtiments complexes (GLB Kenney), rues, lampadaires
    const city = await buildCity({ scene, cine, assets, cell: 8, seed: 4, houses: 'bc', skyscrapers: ['a'], lamps: true,
      rows: ['SbSa|ScSb', 'abcd|efga', '----+----', 'hbhe|hcht'] });
    const zRoad = city.laneZ(2), zN = zRoad - 2.9, x0 = city.laneX(0), x8 = city.laneX(8);
    // trois personnages, dont un robot animé
    const H = 2.2;
    const mk = async (n, f) => cine.actor(n, await assets.character('kenney-mini-characters/' + f, { height: H }), { height: H, radius: 0.35, strideLen: 2.3 });
    const a = await mk('a', 'character-female-b'), b = await mk('b', 'character-male-c');
    const r = cine.actor('r', await assets.character('robot-expressive/RobotExpressive', { height: 2.4, map: EXPRESSIVE_CLIPS }), { height: 2.4, radius: 0.5 });
    cine.place(a, [x0, 0, zN], 90); cine.place(b, [x0 + 2, 0, zN - 0.2], 90); cine.place(r, [x8 - 6, 0, zN], -90);
    cine.path(a, [[x0, 0, zN], [x8 - 10, 0, zN]], { t: 0.5, dur: 6.5 });
    cine.path(b, [[x0 + 2, 0, zN - 0.2], [x8 - 8.6, 0, zN - 0.2]], { t: 0.5, dur: 6.5 });
    cine.turn(r, a, { t: 5, dur: 0.6 }); cine.act(r, 'wave', { t: 7.2, dur: 2.5 }); cine.act(a, 'startle', { t: 7.4, dur: 1.5 }); cine.act(b, 'point', { t: 8, dur: 2 });
    // trajectoire : un taxi sur une courbe
    const m = await assets.model('kenney-car-kit/taxi', { size: 4.4 });
    const taxi = cine.actor('taxi', { group: m, height: 1.9 }, { height: 1.9, radius: 1.2, clips: { idle() {}, drive() {} } }); taxi.canJump = true; taxi.allow = ['*obstacle'];
    cine.path(taxi, [[x8 + 6, 0, zRoad - 1.6], [0, 0, zRoad - 1.6], [x0 - 10, 0, zRoad + 6]], { t: 1, dur: 8, anim: 'drive', ease: 'lin' });
    cine.shot({ t: 0, dur: 3, type: 'move', fov: 44, ease: 'soft', why: 'du paysage à la rue', from: { focus: [0, 2, zRoad], dist: 70, azimuth: 120, angle: 0, elev: 30 }, to: { focus: [a, b], size: 'wide', angle: 'threequarter', elev: 8 } });
    cine.shot({ t: 3, dur: 4, type: 'track', focus: [a, b], size: 'full', angle: 'side', side: 'right', lead: 0.8, smooth: 0.6, elev: 4, blend: 0.6, why: 'on marche avec eux' });
    cine.shot({ t: 7, dur: 2.5, type: 'static', focus: r, size: 'medium', azimuth: 270, angle: 0, elev: 3, why: 'le robot salue' });
    cine.shot({ t: 9.5, dur: 2.5, type: 'static', focus: [a, b, r], size: 'wide', azimuth: 200, angle: 0, elev: 6, why: 'réaction de groupe' });
  },
};
