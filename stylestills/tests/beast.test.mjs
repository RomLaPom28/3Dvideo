// Tests du moteur d'animaux : node tests/beast.test.mjs (code de sortie 1 en cas d'échec).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u);
  if (u === '/') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(`<!DOCTYPE html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">import { runTests } from '/src/beasttest.js'; try { window.__r = runTests(); } catch (e) { window.__r = [{ name: 'exception : ' + e.message + e.stack, ok: false }]; }</script>`); }
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto(`http://localhost:${srv.address().port}/`);
await p.waitForFunction('window.__r', null, { timeout: 120000 });
const r = await p.evaluate('window.__r');
await b.close(); srv.close();
for (const t of r) console.log(`${t.ok ? 'ok  ' : 'ÉCHEC'} ${t.name}${t.info ? '  (' + t.info + ')' : ''}`);
const bad = r.filter((t) => !t.ok).length;
console.log(bad ? `\n${bad} test(s) en échec sur ${r.length}` : `\n${r.length} tests réussis`);
process.exitCode = bad ? 1 : 0;
