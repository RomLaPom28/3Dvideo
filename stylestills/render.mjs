// Rend les images fixes : node render.mjs [indices] [--nosub]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0);
const port = srv.address().port;
const args = process.argv.slice(2);
const nosub = args.includes('--nosub');
const qa = args.includes('--qa');
const ol = (args.find((a) => a.startsWith('--ol=')) || '').slice(5); // contour constant à l'écran (essai)
let total = 0;
const ids = (args.find((a) => /^[0-9,]+$/.test(a)) || '0,1,2,3,4,5,6,7').split(',').map(Number);
const names = ['1_personnage', '2_chat', '3_dragon', '4_monstre', '5_ville', '6_nuit_horreur', '7_diner_v2', '8_place_v2', 'charte_expressions', 'charte_personnages', '9_dragon', '10_chat_chien', '11_vague_requin', '12_espace', '13_dragon_menace', '14_requin_menace',
  'z1_horde', 'z2_zombie', 'z3_bunker03', 'z4_bunker09', 'z5_bunker13', 'z6_bunker47', 'z7_bunker100', 'z8_registre', 'qa_piege', 'charte_visages_mix', 'b_silhouettes', 'b_rotation_1', 'b_rotation_2',
  'd_rotation_1', 'd_rotation_2', 'd_rotation_3', 'd_poses_1', 'd_poses_2', 'd_allures', 'd_echelle', 'd_silhouettes'];
fs.mkdirSync(path.join(root, 'out'), { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const i of ids) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  const t = Date.now();
  await p.goto(`http://localhost:${port}/?s=${i}${nosub ? '&nosub' : ''}${qa ? '&qa' : ''}${ol ? '&ol=' + ol : ''}`);
  await p.waitForFunction('window.__done', null, { timeout: 180000 });
  if (qa) {
    // mode contrôle : image annotée + rapport, l'image finale n'est pas écrasée
    const issues = await p.evaluate('window.__qa');
    fs.mkdirSync(path.join(root, 'out', 'qa'), { recursive: true });
    await p.screenshot({ path: path.join(root, 'out', 'qa', names[i] + '_qa.png') });
    fs.writeFileSync(path.join(root, 'out', 'qa', names[i] + '.json'), JSON.stringify(issues, null, 1));
    const e = issues.filter((x) => x.level === 'erreur').length;
    total += e;
    console.log(`\n${names[i]} : ${e} erreur(s), ${issues.length - e} alerte(s)`);
    issues.forEach((x, k) => console.log(`  ${k + 1}. [${x.level}] ${x.msg}`));
  } else {
    await p.screenshot({ path: path.join(root, 'out', names[i] + (ol ? '_ol' + ol : '') + '.png') });
    console.log(names[i], ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
  await p.close();
}
await b.close(); srv.close();
if (qa) { console.log(total ? `\nÉCHEC : ${total} erreur(s) à corriger avant de livrer.` : '\nOK : aucune erreur bloquante.'); process.exitCode = total ? 1 : 0; }
