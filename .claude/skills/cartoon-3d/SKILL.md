---
name: cartoon-3d
description: Produit une courte vidéo verticale (9:16, 1080×1920, 30 i/s, 15-60 s) dans le style HISTORIA validé, entièrement en code. Personnages à grosse tête blanche et contour noir, visages expressifs en géométrie 3D, créatures, décors 3D cartoon procéduraux, caméra dynamique, narration française calée au mot, bruitages synthétisés. Use when the user runs /cartoon-3d, asks for a new scene or video "dans le style", or wants to extend the procedural 3D prototype (Thomas, la créature, la forêt).
---

# Style cartoon-3d (HISTORIA, validé le 15/12/2026)

Référence : `docs/reference/forest3d_v2.mp4` (copie versionnée de `prototypes/out/forest3d_v2.mp4`) et la planche `docs/img/forest3d_v2_contact.png`.
Code de référence : `prototypes/src/proto3d/` (scène modèle : `ForestEncounter.tsx`). Rapport : `docs/PROTOTYPE-3D-PROCEDURAL.md`.
Respecter `CLAUDE.md` : tout est fonction de t, pas de `Math.random`, ne jamais écraser un original, jamais d'API payante sans annoncer le coût.

## Le look (ne pas dévier sans demande explicite)
- **Personnages** : `Human.tsx`. Grosse tête sphère blanche (#f7f4ee), contour noir (coque inversée `outline()`), corps en capsules (`limbGeo`), mains boules blanches. Nouvelle tenue = nouveau `HumanSpec` (couleurs vives qui tranchent sur le décor : veste orange, écharpe rouge…).
- **Visages** : `face.tsx`. Polygones plaqués sur la sphère **et subdivisés**. Grands yeux blancs cerclés noir, pupilles qui rétrécissent avec la peur, sourcils épais, bouche avec dents. Expressions dans `expressions.ts` : calm, alert, fear, terror, scream, wince ; en ajouter plutôt que coder en dur. Jouer les yeux **avant** la tête, et la tête avant le corps.
- **Créatures** : `Creature.tsx`, à réutiliser comme base. Sombres et moussues, crâne d'os allongé, museau, crocs, bois, **yeux lumineux jaunes** : un seul choix audacieux par vidéo.
- **Décor** : `Forest3D.tsx`. Généré depuis une graine, fusionné en quelques maillages, ombrage toon 3 tons, brouillard (FogExp2), une lumière principale + ciel/sol, rayons additifs, poussières. La variable `mood` 0→0,75 assombrit et refroidit à la révélation. Pour un nouveau décor, suivre le même schéma : `put()` dans un sac de géométries → `mergeGeometries` → 1 maillage + 1 contour.
- **Image** : tonemapping ACES, exposition ≈ 1,2, vignette radiale, ombres portées.
- **Sous-titres** : 1 mot à la fois, Poppins Bold 92 px, MAJUSCULES, contour noir 18 px, à 68 % de la hauteur, mots clés en jaune #ffd76a, petit « pop » à l'apparition.
- **Son** : voix edge-tts `fr-FR-YvesNeural` (rate −4 %, pitch −6 Hz) placée ligne par ligne. Bruitages synthétisés en numpy : pas calés sur la marche, ambiance qui se tait au moment clé, stinger, chocs. Mix final à −14 LUFS.

## Méthode (dans cet ordre)
1. **Script d'abord** : accroche dans les 2 premières secondes, une idée par phrase, une révélation, une fin qui laisse en suspens. Écrire `public/<id>/lines.json` (`[{t, text}]`) puis :
   `python tools/voice_lines.py public/<id>/lines.json public/<id>` → `voice.wav` + `words.json` (temps au mot).
2. **Plan de tournage** : 6 à 8 plans, ancrés sur les mots de `words.json`. Coupes franches ; travelling lent ou grue dans chaque plan. Alterner les échelles : large, plan moyen, gros plan visage, contrechamp. Toujours garder le personnage dans le cadre : en 9:16, le champ horizontal est étroit.
3. **Scène** : copier `ForestEncounter.tsx` vers `src/proto3d/<Nom>.tsx`. Remplacer les clés de pose (`Key<Pose>[]`), d'expression et de créature, puis les plans (`SHOTS`). Déclarer la composition dans `src/Root.tsx`.
4. **Contrôle qualité** : appliquer `docs/PROCESS-QA.md` (règles de mise en scène, `--qa` sur les images fixes, zéro erreur, relecture en pleine résolution).
   **Planche avant tout rendu** :
   `node tools/stills_sheet.mjs <Composition> out/<id>_sheet.png 1,3,5,... 0.3 8`
   La regarder. Corriger cadrages, lisibilité et luminosité au timecode près. Recommencer jusqu'à ce que ce soit propre (2 à 4 tours).
5. **Bruitages** : copier `tools/sfx_forest.py`, recaler les instants sur la nouvelle timeline, générer `public/<id>/sfx.wav`.
6. **Rendu** depuis `prototypes/` :
   `npx remotion render src/index.ts <Composition> out/<id>_raw.mp4 --concurrency=4`
   Sans GPU (cloud) : ajouter `--gl=swangle`.
   Puis `ffmpeg -i out/<id>_raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k out/<id>.mp4`
7. **Vérifier la vidéo finale** : planche 2 i/s (`ffmpeg -vf "fps=2,scale=216:-1,tile=10x4"`) et bandes à 10 i/s sur les moments d'action. Ne pas déclarer « réussi » sans cette inspection.
8. **Livrer** : la vidéo, le temps et un mot sur les limites. En session cloud, committer la vidéo finale dans `deliveries/` sur la branche de travail pour que l'utilisateur la récupère depuis GitHub.

## Installation (machine neuve ou session cloud)
```bash
cd prototypes && npm ci
pip install edge-tts numpy scipy
```
Remotion télécharge lui-même son Chrome headless et embarque ffmpeg. Le loudnorm final utilise le ffmpeg du système s'il existe, sinon `npx remotion ffmpeg`.

## Pièges connus
- Traits du visage non subdivisés → la peau les traverse. Matériaux plats en `toneMapped: false`, sinon le blanc vire au gris.
- Contour d'une pièce mise à l'échelle : diviser l'épaisseur par l'échelle moyenne (déjà fait dans `Part`).
- Un arbre proche peut boucher la caméra : vérifier sur la planche.
- Une créature visible avant la révélation gâche l'effet : ne l'afficher qu'à partir du plan de révélation.
- Herbe instanciée près d'une caméra basse → grandes lames au premier plan : l'exclure autour de l'action.
- Économie de tokens : une nouvelle session par vidéo, des planches à l'échelle 0,3, ne pas relire les modules qui marchent déjà.
