---
name: historia
description: Refait une vidéo TikTok de référence dans le style HISTORIA à partir d'une voix fournie (l'audio dicte tout). Analyse locale, story.json, images clés, aperçu animé à valider, puis rendu final. Use when the user gives a reference video (URL or file) and/or a voice track and asks to recreate it "dans notre style", or runs /historia.
---

# HISTORIA : vidéo de référence + voix → vidéo dans le style

Règles fixées avec l'utilisateur (16/12/2026) :
- **L'audio dicte la vidéo.** Le texte de la voix fournie fait foi ; la mise en scène, les cadrages, le rythme (≈ 1 plan / 2 s) et les inserts suivent la référence, transposés dans la charte HISTORIA (`docs/CHARTE-GRAPHIQUE.md`).
- Sous-titres comme la référence : un mot à la fois, Poppins ExtraBold, contour noir, quelques mots clés en jaune.
- Textes à l'écran en français. Bruitages très légers et synthétiques (whoosh doux, boum sourd, tic discret) : **jamais d'alarme, de sirène ni de son reconnaissable** (blocage TikTok).
- Musique : fournie par l'utilisateur, mixée sous la voix (`music_db` dans story.json, −17 dB par défaut), loudness finale −14 LUFS.
- Une seule validation humaine : l'aperçu animé. Ne refaire que les plans corrigés (cache par plan).

## Chaîne (tout en local, Claude n'écrit que story.json et, si besoin, un décor manquant)
```bash
python3 tools/historia.py ingest <id> <url|ref.mp4> <voix.mp3>   # productions/<id>/ : ref_shots.tsv, ref_sheet.jpg, voice_words.json
# copier la musique : productions/<id>/music.mp3
# Claude écrit productions/<id>/story.json (voir le format ci-dessous)
node tools/render_shots.mjs <id> --stills          # une image clé par plan (≈ 2,5 s/plan)
python3 tools/historia.py sheet <id>               # planche numérotée → la lire, corriger, recommencer (2-3 tours)
node tools/render_shots.mjs <id> --mode=preview    # 540×960, 15 i/s
python3 tools/historia.py assemble <id> preview    # out/<id>_preview.mp4 → à montrer à l'utilisateur
node tools/render_shots.mjs <id> --mode=final      # après validation : 1080×1920, 30 i/s
python3 tools/historia.py assemble <id> final
```
Sans GPU, lancer les rendus en arrière-plan. Un plan corrigé : `--shots=12,14`.

## Économie de tokens
- Lire `ref_shots.tsv` (texte) et `ref_sheet.jpg` (1 image), jamais la vidéo. Planche 1 i/s seulement si un plan long est ambigu.
- Ne pas relire le moteur : décors et caméras disponibles = `SETS` et `cams` dans `stylestills/src/historia/sets.js` (lire seulement les lignes `cams:` avec grep).
- Contrôle visuel sur la planche des images clés (150 px), recadrer avec ffmpeg sur une rangée si besoin.

## Format de story.json (un plan par ligne)
```json
{"id": 9, "t": 13.6, "set": "bunker03Glace", "cam": "glace", "move": {"type": "push", "k": 0.18},
 "opts": {...}, "tag": "BUNKER 03", "sfx": ["boom"], "shake": 0.02,
 "actors": [{"who": "hero", "p": [x, z] | [x, y, z], "ry": rad, "face": [x, z], "to": [x, z], "walk": {"cadence": 0.9, "amp": 1},
             "pose": "neutre|tape|fuite|bras_zombie|…", "mood": "blase|sad|scared|surprised|…", "look": [x, y],
             "keys": [[u, {...}]], "anim": {"headTurn": [[a], [b], u0, u1]}, "turnTo": [x, z], "turnAt": u, "lie": true}],
 "crowds": [{"n": 30, "seed": 3, "x": [a, b], "z": [a, b], "face": [x, z], "walk": {...}, "move": [dx, dz], "pose": "neutre", "avoid": [[x, z, r]]}],
 "ref": "plan de référence imité"}
```
`t` = début du plan en secondes sur la voix (caler sur `voice_words.json`). `cam` = nom d'une caméra du décor ou `[[pos], [cible], fov]`.
Mouvements : push, pull, rise, fall, descend, truck, orbit, tilt, roll (k = amplitude).
Acteurs : hero (gilet orange), zombie, civil, bebe. Écrans de la salle : `opts.screen` (registre, recherche, fiche, photo, patient, alerte, detecte, confinement, compte, message, signe, eteint), `screenAt` pour changer en cours de plan.

## Pièges rencontrés
- 9:16 : le champ horizontal est étroit ; un écran ou un objet large doit être pris de loin (≥ 5 m pour 2,8 m de large).
- Caméra dans un mur, un bâtiment ou une foule → image noire ou unie : vérifier les plans unis sur la planche ; ajouter `avoid` autour de la caméra.
- Gros plan visage : garder ≥ 1,3 m entre la caméra et le visage (la tête fait 1 m de diamètre).
- Coût du rendu sans GPU : ≈ 0,5 s fixe par image (appels de dessin) + le reste proportionnel aux pixels ; l'occlusion ambiante double le temps. Un navigateur par tâche.

## Moteur v2 : champs d'acteur et de plan (story.json)
- `gaze` : `'cam'`, indice d'acteur (sa tête), `[x, z]` ou `[x, y, z]` ; animable (`anim.gaze`) ou par `keys` (les yeux précèdent la tête).
- `to` + `go: [u0, u1]` (fenêtre de déplacement) + `ramp` (0,18 par défaut) ; le corps s'oriente seul vers la marche (`faceMove: false` pour l'empêcher).
- `follow: { actor, off: [x, z], at, blend }` : accroché à un autre acteur (saisie, traîné). Poses : `saisie`, `agrippe`, `surprise`.
- `pose` et `mood` dans `keys` sont fondus ; clignements et micro-mouvements sont automatiques (`still: true`, `noBlink`, `noSaccade` pour les couper).
- Caméra : `move: { type: 'follow', actor, k, lag }`.
- `post` : `key` (exposition visée), `rim`, `meter: false`, `faceGlow` via `STYLE`. L'ambiance par défaut vient du décor (`MOOD` dans `director.js`).
- Extrait de voix : `start` (s) dans story.json ; les plans gardent des `t` absolus.
- Contrôle : `node tools/render_shots.mjs <id> --strip=5` avant tout rendu vidéo ; `cache/*/meter.json` donne l'exposition retenue par plan.
- Têtes de ~1 m de diamètre : gros plan à ≥ 3,5 m avec fov 32 ; deux personnages en contact à ≥ 1,1 m d'axe.
