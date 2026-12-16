// Test étude HISTORIA : bâtiment en primitives, 3 personnages glTF animés, caméra et trajectoire en clés, rendu 540x960.
import { readFileSync, writeFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createCadraMcpServer } from './dist/server.js';
import { createLogger } from './dist/logger.js';

const W = 540, H = 960, FPS = 30, N = +(process.argv[2] || 60);
const ws = '/tmp/claude-0/s/326837293019/scratchpad/etude/tests/cadra_ws';
const { server } = createCadraMcpServer({ config: { workspaceRoot: ws, outputDirectory: ws + '/out' }, logger: createLogger('t', {}, () => {}) });
const [ct, st] = InMemoryTransport.createLinkedPair();
const c = new Client({ name: 't', version: '0' }); await Promise.all([server.connect(st), c.connect(ct)]);
const call = async (name, args) => { const r = await c.callTool({ name, arguments: args }); return JSON.parse(r.content[0].text); };

const GLB = '/tmp/claude-0/s/326837293019/scratchpad/etude/idea-to-3d/skills/idea-to-3d/assets';
const up = async (f) => (await call('upload_asset', { bytesBase64: readFileSync(f).toString('base64'), contentType: 'model/gltf-binary' })).assetRef;
const robot = await up(GLB + '/robot-expressive/RobotExpressive.glb');

const T = (p, r = [0, 0, 0], s = [1, 1, 1]) => ({ position: p, rotation: r, scale: s });
const kf = (...k) => ({ type: 'keyframeTrack', keyframes: k.map(([frame, value]) => ({ frame, value, easing: 'easeInOutCubic' })) });
let n = 0;
const mesh = (shape, p, color, r, s) => ({ id: 'm' + n++, kind: 'mesh', transform: T(p, r, s), visible: true, geometry: shape, materialRef: 'mat',
  material: { baseColor: [...color, 1], metalness: 0, roughness: 0.8 }, castShadow: true, receiveShadow: true, children: [] });
// bâtiment « complexe » : tour à étages, colonnes, toit conique, fenêtres
const parts = [mesh({ type: 'plane', width: 80, height: 80 }, [0, 0, 0], [0.45, 0.6, 0.35], [-Math.PI / 2, 0, 0])];
for (let e = 0; e < 4; e++) {
  parts.push(mesh({ type: 'box', width: 6 - e, height: 2.5, depth: 6 - e }, [0, 1.25 + e * 2.5, -6], [0.85, 0.78, 0.65]));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, rr = (6 - e) / 2 + 0.01;
    parts.push(mesh({ type: 'box', width: 0.7, height: 1, depth: 0.05 }, [Math.sin(a) * rr, 1.4 + e * 2.5, -6 + Math.cos(a) * rr], [0.2, 0.25, 0.4], [0, a, 0])); }
}
for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; parts.push(mesh({ type: 'cylinder', radiusTop: 0.2, radiusBottom: 0.25, height: 3 }, [Math.sin(a) * 4.2, 1.5, -6 + Math.cos(a) * 4.2], [0.9, 0.9, 0.88])); }
parts.push(mesh({ type: 'cone', radius: 2.6, height: 3 }, [0, 11.5, -6], [0.7, 0.25, 0.2]));
// paysage : collines et arbres
for (let k = 0; k < 14; k++) { const x = -18 + k * 2.8, z = -16 - (k % 3) * 3;
  parts.push(mesh({ type: 'sphere', radius: 3 + (k % 4) }, [x, -1, z - 6], [0.35, 0.55, 0.3]));
  parts.push(mesh({ type: 'cylinder', radiusTop: 0.15, radiusBottom: 0.2, height: 1.5 }, [x + 1, 0.75, z + 6], [0.45, 0.3, 0.2]), mesh({ type: 'cone', radius: 0.9, height: 2.4 }, [x + 1, 2.6, z + 6], [0.2, 0.45, 0.25])); }
const model = (id, p, clip, path) => ({ id, kind: 'model', transform: path ? { position: path, rotation: [0, Math.PI / 2, 0], scale: [0.5, 0.5, 0.5] } : T(p, [0, 0, 0], [0.5, 0.5, 0.5]),
  visible: true, assetRef: robot, castShadow: true, receiveShadow: false, clips: [{ name: clip, weight: 1 }], children: [] });
const actors = [model('r1', [-1.2, 0, 0], 'Wave'), model('r2', [1.2, 0, 0], 'Dance'), model('r3', null, 'Walking', kf([0, [-8, 0, 3]], [N - 1, [6, 0, 3]]))];
const cam = { id: 'cam', kind: 'camera', transform: { position: kf([0, [0, 14, 22]], [N - 1, [2, 2.2, 9]]), rotation: [0, 0, 0], scale: [1, 1, 1] }, visible: true, fov: 50, near: 0.1, far: 500, target: [0, 1.5, -2], children: [] };
const lights = [{ id: 'sun', kind: 'light', transform: T([8, 14, 6]), visible: true, lightType: 'directional', color: [1, 0.95, 0.85, 1], intensity: 2.2, castShadow: true, children: [] },
  { id: 'amb', kind: 'light', transform: T([0, 0, 0]), visible: true, lightType: 'ambient', color: [0.7, 0.8, 1, 1], intensity: 0.8, children: [] }];
const clip = (id, node) => ({ id: 't' + id, name: id, clips: [{ id: 'c' + id, startFrame: 0, durationInFrames: N, node }] });
const doc = { schemaVersion: 1, project: { id: 'p', name: 'test', compositions: [{ id: 'main', name: 'Main', fps: FPS, durationInFrames: N, width: W, height: H, activeCameraTrack: [{ startFrame: 0, durationInFrames: N, cameraNodeId: 'cam' }],
  tracks: [clip('cam', cam), clip('world', { id: 'world', kind: 'group', transform: T([0, 0, 0]), visible: true, children: [...parts, ...lights, ...actors] })] }] } };
writeFileSync(ws + '/doc.json', JSON.stringify(doc));
console.log('document', JSON.stringify(doc).length, 'octets,', parts.length, 'maillages');
const v = await call('validate_scene', { document: doc }); console.log('validate', JSON.stringify(v).slice(0, 600));
await call('create_scene', { sceneId: 's', name: 't', composition: { id: 'main', name: 'Main', fps: FPS, durationInFrames: N, width: W, height: H } }); await call('update_scene', { sceneId: 's', mode: 'replace', document: doc }).then((r) => console.log('create', JSON.stringify(r).slice(0, 300)));
const t0 = Date.now();
const r = await call('render_scene', { sceneId: 's', compositionId: 'main', seed: 1, format: 'mp4', bitrate: 4_000_000 }); console.log('render', JSON.stringify(r).slice(0, 300));
let s; for (;;) { s = await call('get_render_status', { jobId: r.jobId }); if (s.outcome) break; await new Promise((q) => setTimeout(q, 1000)); }
console.log('status', JSON.stringify(s).slice(0, 800), '\ndurée', (Date.now() - t0) / 1000, 's pour', N, 'images');
console.log(JSON.stringify(await call('get_render_output', { jobId: r.jobId })));
process.exit(0);
