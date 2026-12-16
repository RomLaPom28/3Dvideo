// Rend l'étude de direction artistique : node da.mjs [sit,...] [A,B,C] → out/da/<sit>_<mode>.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'da.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0);
const port = srv.address().port, args = process.argv.slice(2);
const sits = (args[0] || 'gros_plan,table,dehors').split(','), modes = (args[1] || 'A,B,C').split(',');
fs.mkdirSync(path.join(root, 'out', 'da'), { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sit of sits) for (const mode of modes) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  const t = Date.now();
  await p.goto(`http://localhost:${port}/da.html?sit=${sit}&mode=${mode}`);
  await p.waitForFunction('window.__done', null, { timeout: 300000 });
  await p.screenshot({ path: path.join(root, 'out', 'da', `${sit}_${mode}.png`) });
  console.log(sit, mode, ((Date.now() - t) / 1000).toFixed(1) + 's');
  await p.close();
}
await b.close(); srv.close();
