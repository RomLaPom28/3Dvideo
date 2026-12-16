// Rend les tests d'images fixes « 3D simplifiée » : node b.mjs [filtre,…|all] → out/b/<id>.jpg + out/b/<id>.json (paramètres, contrôle, temps)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(new URL(import.meta.url).pathname), out = path.join(root, 'out', 'b');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u === '/' ? 'b.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0);
const port = srv.address().port;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// liste des tests depuis la page
const p0 = await b.newPage(); await p0.goto(`http://localhost:${port}/b.html?t=__liste`);
const ids = await p0.evaluate(async () => Object.keys((await import('/src/b/tests.js')).TESTS)); await p0.close();
const filtres = (process.argv[2] || 'all').split(','), sel = ids.filter((id) => filtres.includes('all') || filtres.some((f) => id === f || (f.endsWith('*') && id.startsWith(f.slice(0, -1)))));
const conc = Number(process.env.CONC || 3); let k = 0, err = 0; const t0 = Date.now();
async function worker() {
  while (k < sel.length) {
    const id = sel[k++], t = Date.now();
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', (e) => console.log(id, 'pageerror:', e.message));
    p.on('console', (m) => m.type() === 'error' && console.log(id, 'console:', m.text()));
    await p.goto(`http://localhost:${port}/b.html?t=${id}`);
    await p.waitForFunction('window.__done', null, { timeout: 600000 });
    const res = await p.evaluate(() => window.__result);
    if (res.erreur) { console.log(id, 'ERREUR', res.erreur); err++; await p.close(); continue; }
    await p.setViewportSize({ width: res.W, height: res.H });
    await p.locator('#c').screenshot({ path: path.join(out, id + '.jpg'), type: 'jpeg', quality: 93 });
    res.temps_ms.total_page = Date.now() - t;
    fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(res, null, 1));
    const n = res.qa.issues.length, e = res.qa.issues.filter((x) => x.level === 'erreur').length;
    console.log(id.padEnd(34), (res.temps_ms.total_page / 1000).toFixed(1) + 's', `défauts: ${e} erreurs, ${n - e} alertes`);
    await p.close();
  }
}
await Promise.all(Array.from({ length: conc }, worker));
console.log(`${sel.length} tests en ${((Date.now() - t0) / 1000).toFixed(0)} s, ${err} échecs`);
await b.close(); srv.close();
