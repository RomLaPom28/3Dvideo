// Rendu des plans de productions/<id>/story.json, avec cache : un plan n'est refait que si sa ligne (ou le moteur) a changé.
// node tools/render_shots.mjs <id> [--mode=preview|final] [--shots=3,7,12] [--stills] [--jobs=3]
//   preview : 540×960 à 15 i/s ; final : 1080×1920 à 30 i/s ; --stills : une image au milieu de chaque plan (contrôle) ;
//   --strip=N : N images réparties dans chaque plan, côte à côte (contrôle du mouvement sans rendre la vidéo).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2), opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const id = args[0], mode = opt('mode', 'preview'), jobs = +opt('jobs', 4), strip = +opt('strip', 0), stills = args.includes('--stills') || strip > 0;
const W = mode === 'final' ? 1080 : 540, FPS = mode === 'final' ? 30 : 15;
// profils : l'aperçu allège la géométrie et coupe l'occlusion ambiante (≈ 0,9 s/image sans GPU) ; le final garde tout
const QUALITY = mode === 'final' ? '&detail=0.75' : '&detail=0.5&noao';
const prod = path.join(ROOT, 'productions', id), story = JSON.parse(fs.readFileSync(path.join(prod, 'story.json')));
const only = opt('shots', '') ? opt('shots').split(',') : null;

// champs sans effet sur l'image (texte, sous-titres, bruitages, notes) : exclus de l'empreinte du plan → pas de re-rendu
// empreinte du moteur : tout le code qui influe sur l'image
const engineFiles = ['stylestills/shot.html', ...fs.readdirSync(path.join(ROOT, 'stylestills/src')).filter((f) => f.endsWith('.js')).map((f) => 'stylestills/src/' + f),
  ...fs.readdirSync(path.join(ROOT, 'stylestills/src/historia')).map((f) => 'stylestills/src/historia/' + f),
  ...['b', 'monde'].flatMap((d) => fs.existsSync(path.join(ROOT, 'stylestills/src', d)) ? fs.readdirSync(path.join(ROOT, 'stylestills/src', d)).filter((f) => f.endsWith('.js')).map((f) => `stylestills/src/${d}/${f}`) : []),
  ...['persos', 'objets', 'decors'].flatMap((d) => fs.existsSync(path.join(ROOT, 'library', d)) ? fs.readdirSync(path.join(ROOT, 'library', d)).filter((f) => f.endsWith('.json')).map((f) => `library/${d}/${f}`) : [])];
const engine = crypto.createHash('sha1'); engineFiles.sort().forEach((f) => engine.update(fs.readFileSync(path.join(ROOT, f)))); const EH = engine.digest('hex').slice(0, 8);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const port = srv.address().port;

const shots = story.shots.map((s, i) => ({ ...s, t1: story.shots[i + 1]?.t ?? story.end }));
const outDir = path.join(prod, 'cache', strip ? 'strips' : stills ? 'stills' : mode); fs.mkdirSync(outDir, { recursive: true });
const todo = shots.filter((s) => !only || only.includes(String(s.id))).map((s) => {
  const h = crypto.createHash('sha1').update(JSON.stringify({ ...s, t: undefined, t1: undefined, texte: undefined, ref: undefined, sfx: undefined, tag: undefined }) + (s.t1 - s.t).toFixed(3) + EH + mode + QUALITY + strip).digest('hex').slice(0, 10);
  return { s, file: path.join(outDir, `${String(s.id).padStart(3, '0')}_${h}.${stills ? 'jpg' : 'mp4'}`) };
});
// un navigateur par tâche : chaque navigateur a son propre processus graphique (sinon un seul cœur travaille)
const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now(); let nf = 0, done = 0, skipped = 0;
async function one({ s, file }, browser) {
  if (fs.existsSync(file)) { skipped++; return; }
  const p = await browser.newPage({ viewport: { width: W, height: Math.round(W * 16 / 9) } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`http://localhost:${port}/stylestills/shot.html?prod=${id}&shot=${s.id}&w=${W}${stills ? '' : QUALITY}`);
  try { await p.waitForFunction('window.__ready', null, { timeout: 120000 }); } catch (e) { console.log(`plan ${s.id} : ÉCHEC`, errs.join(' | ')); await p.close(); return; }
  meters[s.id] = await p.evaluate(() => window.__meter);
  const tmp = file + '.part';
  if (strip) {
    const parts = [];
    for (let k = 0; k < strip; k++) { const f = `${tmp}${k}.jpg`; fs.writeFileSync(f, Buffer.from(await p.evaluate((t) => window.__frame(t, 0.85), (s.t1 - s.t) * (k + 0.5) / strip), 'base64')); parts.push(f); }
    await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', ...parts.flatMap((f) => ['-i', f]), '-filter_complex', `${parts.map((_, i) => `[${i}]scale=270:-1[s${i}]`).join(';')};${parts.map((_, i) => `[s${i}]`).join('')}hstack=inputs=${strip}`, file]).on('close', r));
    parts.forEach((f) => fs.unlinkSync(f));
  } else if (stills) {
    const b64 = await p.evaluate((t) => window.__frame(t, 0.85), (s.t1 - s.t) * (s.still ?? 0.5));
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  } else {
    const f0 = Math.round(s.t * FPS), f1 = Math.round(s.t1 * FPS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', mode === 'final' ? 'medium' : 'veryfast',
      '-crf', mode === 'final' ? '17' : '23', '-pix_fmt', 'yuv420p', '-f', 'mp4', tmp]);
    for (let f = f0; f < f1; f++) {
      const b64 = await p.evaluate((t) => window.__frame(t), (f - f0) / FPS);
      if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      nf++;
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); fs.renameSync(tmp, file);
  }
  if (errs.length) console.log(`plan ${s.id} : erreurs console`, errs.slice(0, 3).join(' | '));
  done++; process.stdout.write(`plan ${s.id} ok (${done}/${todo.length - skipped}) ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  await p.close();
}
const meters = {};
const queue = [...todo]; await Promise.all(Array.from({ length: jobs }, async () => { const b = await launch(); while (queue.length) await one(queue.shift(), b); await b.close(); }));
srv.close();
// liste des plans à jour, dans l'ordre (pour l'assemblage) ; anciens fichiers du même plan supprimés
const list = todo.map((x) => x.file).filter((f) => fs.existsSync(f));
for (const f of fs.readdirSync(outDir)) { const full = path.join(outDir, f); if (!list.includes(full) && !only && !f.endsWith('.txt')) fs.unlinkSync(full); }
if (Object.keys(meters).length) fs.writeFileSync(path.join(outDir, 'meter.json'), JSON.stringify(meters, null, 1));
if (!only) fs.writeFileSync(path.join(outDir, 'list.txt'), list.map((f) => `file '${f}'`).join('\n') + '\n');
const sec = (Date.now() - t0) / 1000;
console.log(`terminé : ${done} plan(s) rendu(s), ${skipped} en cache, ${nf} images, ${sec.toFixed(0)} s${nf ? `, ${(sec / nf * jobs).toFixed(2)} s/image/tâche` : ''}`);
