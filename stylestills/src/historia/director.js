// HISTORIA : le réalisateur. Construit un plan de story.json (décor + acteurs + caméra + mouvement) et le joue en fonction de t.
// Tout est fonction du temps local du plan : même t → même image.
import * as THREE from 'three';
import { SETS } from './sets.js';
import { heroActor, zombieActor, civilActor, babyBasket } from './actors.js';
import { scatter } from '../scenes5.js';
import { rng } from '../lib.js';

const V = (a) => new THREE.Vector3(...a);
const ease = (u) => { const s = u * u * (3 - 2 * u); return 0.55 * u + 0.45 * s; };
const XZ = (p) => (p.length === 2 ? [p[0], 0, p[1]] : p);
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);

function makeActor(scene, a, i) {
  const p = XZ(a.p || [0, 0]);
  const ry = a.face ? faceTo([p[0], p[2]], a.face) : (a.ry || 0);
  const mk = { hero: heroActor, zombie: zombieActor, civil: civilActor, bebe: babyBasket }[a.who];
  const r = mk(scene, { p, ry, scale: a.scale || 1, seed: a.seed ?? 10 + i, eyes: a.eyes });
  if (a.lie) r.root.rotation.x = -Math.PI / 2;  // allongé sur le dos, tête vers -z
  return { rig: r, spec: a, p0: p, ry0: ry };
}
function stateAt(spec, u) {
  let st = { ...spec };
  for (const [k, ov] of spec.keys || []) if (u >= k) st = { ...st, ...ov };
  for (const [k, [a, b, u0 = 0, u1 = 1]] of Object.entries(spec.anim || {})) {  // interpolation douce d'une valeur
    const w = Math.min(1, Math.max(0, (u - u0) / (u1 - u0))), sm = w * w * (3 - 2 * w);
    st[k] = Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * sm) : a + (b - a) * sm;
  }
  return st;
}

// Allège la géométrie (logiciel sans GPU : le coût suit le nombre de triangles). k = 1 : intacte ; 0,5 : moitié des segments.
const GEO_CACHE = new Map();
function lighter(g, k) {
  const P = g.parameters, T = g.type; if (!P) return g;
  const r = (n, m) => Math.max(m, Math.round(n * k));
  const key = T + JSON.stringify(P, (kk, v) => (v && v.isVector2 ? [v.x, v.y] : v)) + k;
  if (GEO_CACHE.has(key)) return GEO_CACHE.get(key);
  let n = null;
  if (T === 'SphereGeometry' && P.widthSegments > 12) n = new THREE.SphereGeometry(P.radius, r(P.widthSegments, 12), r(P.heightSegments, 8), P.phiStart, P.phiLength, P.thetaStart, P.thetaLength);
  else if (T === 'CapsuleGeometry' && (P.capSegments > 4 || P.radialSegments > 10)) n = new THREE.CapsuleGeometry(P.radius, P.height, r(P.capSegments, 3), r(P.radialSegments, 10));
  else if (T === 'TorusGeometry' && P.tubularSegments > 16) n = new THREE.TorusGeometry(P.radius, P.tube, r(P.radialSegments, 6), r(P.tubularSegments, 16), P.arc);
  else if (T === 'LatheGeometry' && P.segments > 16) n = new THREE.LatheGeometry(P.points, r(P.segments, 16), P.phiStart, P.phiLength);
  else if (T === 'CylinderGeometry' && P.radialSegments > 16) n = new THREE.CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, r(P.radialSegments, 12), P.heightSegments, P.openEnded, P.thetaStart, P.thetaLength);
  GEO_CACHE.set(key, n || g);
  return n || g;
}
export function simplify(scene, k) {
  if (k >= 1) return;
  scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) o.geometry = lighter(o.geometry, k); });
}

export function buildShot(shot, { detail = 1 } = {}) {
  const set = SETS[shot.set](shot.opts || {});
  const { scene } = set;
  const actors = (shot.actors || []).map((a, i) => makeActor(scene, a, i));
  for (const c of shot.crowds || []) {
    const pts = scatter(c.seed || 1, c.n, { x: c.x, z: c.z, minD: c.minD || 0.9, avoid: c.avoid || [] });
    const R = rng((c.seed || 1) * 7);
    pts.forEach(([x, z], k) => actors.push(makeActor(scene, { who: c.who || 'zombie', p: [x, z], face: c.face, ry: c.face ? undefined : (c.ry || 0) + (R() - 0.5) * (c.jitter ?? 0.5),
      seed: (c.seed || 1) * 100 + k, eyes: c.eyes ?? 1.6, pose: c.pose, walk: c.walk && { ...c.walk, cadence: c.walk.cadence * (0.85 + R() * 0.3) }, to: c.move && [x + c.move[0], z + c.move[1]],
      keys: c.keys, headTurn: c.headTurn, scale: 0.94 + R() * 0.12 }, k)));
  }
  // caméra
  const cs = typeof shot.cam === 'string' ? set.cams[shot.cam] : shot.cam;
  if (!cs) throw new Error(`plan ${shot.id} : caméra inconnue « ${shot.cam} » (décor ${shot.set} : ${Object.keys(set.cams).join(', ')})`);
  const camera = new THREE.PerspectiveCamera(cs[2] || 50, 1080 / 1920, 0.05, 400);
  let P0, T0;
  if (cs[4]) { P0 = cs[4].position.clone(); T0 = P0.clone().add(new THREE.Vector3(0, 0, -6).applyQuaternion(cs[4].quaternion)); if (cs[4].up) camera.up.copy(cs[4].up); }
  else { P0 = V(cs[0]); T0 = V(cs[1]); if (cs[3]) camera.up.set(...cs[3]); }
  const mv = shot.move || { type: 'push', k: 0.08 };
  const dur = shot.dur;

  function update(t) {
    const u = Math.min(1, Math.max(0, t / dur)), e = ease(u);
    const P = P0.clone(), T = T0.clone(), d = T0.clone().sub(P0), right = d.clone().cross(camera.up).normalize();
    const k = mv.k ?? 0.1;
    switch (mv.type) {
      case 'push': P.addScaledVector(d, k * e); break;
      case 'pull': P.addScaledVector(d, k * (1 - e)); break;
      case 'rise': P.y += k * e; T.y += k * e * 0.5; break;
      case 'fall': P.y += k * (1 - e); T.y += k * (1 - e) * 0.5; break;
      case 'descend': P.y -= k * e; T.y -= k * e; break;
      case 'truck': P.addScaledVector(right, k * (e - 0.5)); T.addScaledVector(right, k * (e - 0.5)); break;
      case 'orbit': { const a = k * (e - 0.5), o = P.clone().sub(T); o.applyAxisAngle(camera.up, a); P.copy(T).add(o); break; }
      case 'tilt': T.y += k * (e - 0.5) * d.length(); break;
      case 'roll': break;
      default: break;
    }
    if (shot.shake) { const a = shot.shake; P.x += a * Math.sin(t * 13.1) * 0.6; P.y += a * Math.sin(t * 17.3 + 1); T.x += a * Math.sin(t * 11.7 + 2) * 0.5; }
    camera.position.copy(P); camera.lookAt(T);
    if (mv.type === 'roll') camera.rotateZ(k * (e - 0.5));
    if (shot.fov) camera.fov = shot.fov; camera.updateProjectionMatrix();
    for (const A of actors) {
      const st = stateAt(A.spec, u);
      if (A.spec.to) { const to = XZ(A.spec.to); const w = A.spec.toEase ? e : u; A.rig.root.position.set(A.p0[0] + (to[0] - A.p0[0]) * w, A.p0[1] + (to[1] - A.p0[1]) * w, A.p0[2] + (to[2] - A.p0[2]) * w); }
      if (st.turnTo) { const target = st.turnTo, cur = [A.rig.root.position.x, A.rig.root.position.z]; const goal = faceTo(cur, target);
        const kk = Math.min(1, Math.max(0, (u - (st.turnAt ?? 0)) / 0.25)); A.rig.root.rotation.y = A.ry0 + (goal - A.ry0) * kk * kk * (3 - 2 * kk); }
      else if (st.ry !== undefined) A.rig.root.rotation.y = st.ry;
      A.rig.update(t, st);
    }
    set.update && set.update(t, u, shot);
  }
  simplify(scene, detail);
  update(0);
  return { scene, camera, post: { ...set.post, ...(shot.post || {}) }, update };
}

// Post-traitement de la charte (repris d'index.html) : AO, bloom, étalonnage, grain, vignette ; « souvenir » = sépia doux.
export async function makePost(renderer, scene, camera, post, W, H) {
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
  const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
  const { ShaderPass } = await import('three/addons/postprocessing/ShaderPass.js');
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: post.msaa ?? 4 });
  const c = new EffectComposer(renderer, rt);
  c.addPass(new RenderPass(scene, camera));
  if (post.ao) { const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1, samples: 12 }); ao.blendIntensity = post.ao; c.addPass(ao); }
  if (post.bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), post.bloom, 0.5, 1.2));
  c.addPass(new OutputPass());
  c.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, grain: { value: post.grain || 0 }, sepia: { value: post.grade === 'souvenir' ? 1 : 0 }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float grain; uniform float sepia; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 0.86);
        c *= vec3(1.02, 1.0, 0.96);
        c = mix(c, vec3(l) * vec3(1.18, 1.0, 0.78) + 0.04, sepia * 0.8);
        c += (h(floor(vUv * res)) - 0.5) * grain;
        vec2 d = vUv - 0.5; c *= 1.0 - (0.35 + 0.25 * sepia) * smoothstep(0.35, 0.85, length(d * vec2(1.0, 0.8)));
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  return c;
}
