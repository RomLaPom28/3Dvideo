# Chaîne de production HISTORIA : « une vidéo TikTok en entrée, une vidéo HISTORIA en sortie » (proposition, 16/12/2026)

Statut : proposition, rien n'est développé. À valider avant le prototype.

## 1. L'expérience visée
```
/historia https://www.tiktok.com/@compte/video/123        # 10 à 15 min plus tard : aperçu
« plan 14 : mamie plus triste ; plan 30 : de nuit »       # ne refait que les plans 14 et 30
/historia valide                                          # rendu final, vidéo livrée
```
Une seule validation humaine : l'aperçu (planche d'images clés + animatique avec la voix).

## 2. Ce que l'état actuel du dépôt implique
| Constat | Conséquence |
|---|---|
| `stylestills/` (three.js « vanilla ») porte la charte v2, `rig.js`, `beast.js`, le contrôle qualité `--qa` et le post-traitement. Il ne fait que des images fixes. | C'est le moteur le plus avancé : il devient **le** moteur. |
| `prototypes/` (Remotion + R3F, animé, style v1 forêt), `tools/voice_lines.py`, `tools/sfx_forest.py`, `tools/stills_sheet.mjs` et `CLAUDE.md` sont cités par la skill mais **absents du dépôt**. | Une session cloud ne peut pas les utiliser. Il faut les pousser avant tout. |
| Chaque image fixe est une fonction écrite à la main (`scenes*.js`, 3 400 lignes). | C'est le poste qui coûte des tokens à chaque vidéo. Il faut le remplacer par un plan de tournage en données. |
| Deux moteurs 3D (vanilla et R3F) avec deux versions du style. | Double maintenance. On n'en garde qu'un. |

## 3. Mesures sur une vraie vidéo (test du 16/12/2026)
Référence : @novembreville, « Dans ma ville, ton ombre meurt un an avant toi » (2:46). Non versionnée (droits).

| Étape locale | Outil | Temps (4 CPU, sans GPU) | Tokens |
|---|---|---|---|
| Téléchargement 540p h264 + aac | yt-dlp | 3 s | 0 |
| Détection des coupes (seuil 0,3) | ffmpeg `select=gt(scene,0.3)` | 3,5 s → 73 coupes, 74 plans | 0 |
| Transcription au mot | faster-whisper `small`, int8 | 76 s, 93 phrases, ≈ 2 % de mots faux (« coordonnier », « émanuie ») | 0 |
| Planche 1 image par plan, 120 px, numérotée | ffmpeg `tile=10x8` | 2 s, 1 200×1 704 | ≈ 2 700 à la lecture |
| Image fixe du moteur actuel | `render.mjs` (SwiftShader) | 2 à 6 s par image | 0 |

Ce que la planche suffit à lire : échelle de plan, angle, personnages présents, lieu, inserts (calendrier, horloge), jour ou nuit.
Ce que la vidéo montre : narration en voix off quasi continue, animation minimale (petits gestes, zooms lents), 1 plan toutes les 2,2 s, 6 personnages récurrents, environ 8 lieux.
Conséquence : « reproduire la mise en scène » se ramène, par plan, à **cadrage + angle + mouvement de caméra + pose + expression + regard**. Aucune capture de mouvement n'est nécessaire.

Réserve réseau : le CDN `v16m.tiktokcdn-us.com` (1080p HEVC) est refusé par le proxy du cloud, le 540p passe. Le 540p suffit pour l'analyse.

## 4. Prémisse à corriger : recopier ou adapter
Refaire une vidéo virale avec le même texte dans un autre style reste une œuvre dérivée du texte d'autrui. TikTok classe ce contenu comme non original : pas de rémunération (Creator Rewards exige du contenu original), risque de signalement par l'auteur.
Proposition : mode **adaptation** par défaut. On garde ce qui fait marcher la vidéo (concept en une phrase, ordre des temps forts, rythme des plans, grammaire des cadrages) et Claude réécrit l'histoire (autre règle absurde, autres noms, autre objet révélateur). Le coût en tokens est le même. Un mode « fidèle » reste possible pour un usage privé.
Confiance : forte sur la règle d'originalité de TikTok, moyenne sur la sévérité réelle de son application.

## 5. La chaîne, étape par étape
Tout vit dans `productions/<id>/`. Chaque étape lit des fichiers, écrit des fichiers, et ne se relance que si ses entrées ont changé (empreinte stockée dans `state.json`). Une correction ne refait que les plans touchés.

| # | Étape | Qui | Entrée → sortie |
|---|---|---|---|
| 1 | `ingest` | script | URL → `src.mp4`, `shots.tsv` (début, fin, mouvement mesuré par flux optique grossier), `transcript.json` (au mot), `sheet.jpg` |
| 2 | `analyse` | **Claude** | `shots.tsv` + transcription + `sheet.jpg` + `library/catalog.json` → `story.json` (distribution, lieux, une ligne par plan) |
| 3 | `voice` | script | narration de `story.json` → `voice.wav`, `words.json` (edge-tts, gratuit) ; durées des plans recalées sur la nouvelle voix |
| 4 | `build` | script | `story.json` → scènes par le **réalisateur automatique** (`director.js`) : il pose les personnages, calcule la caméra depuis l'intention (« gros plan Félix, contre-plongée »), applique le contrôle qualité |
| 5 | `preview` | script | une image clé par plan (≈ 3 s/plan) + `--qa` + animatique ffmpeg (images + zoom lent + voix + sous-titres, 540p) + planche référence / HISTORIA côte à côte |
| 6 | contrôle | **Claude** | lit le rapport QA (JSON) et la planche comparative (1 image). Corrige seul les erreurs bloquantes, puis présente l'aperçu |
| 7 | validation | **toi** | corrections en langage naturel → Claude modifie les lignes concernées de `story.json` → étapes 4-5 sur ces plans seulement |
| 8 | `render` | script | animation complète (clés de pose, clignements, respiration, mouvement de caméra, bouche calée sur l'amplitude de la voix pour les répliques), bruitages par étiquettes, mix −14 LUFS, `final.mp4` |
| 9 | `check` | script + Claude | planche 2 i/s + QA toutes les 0,5 s ; Claude ne lit que les erreurs |

### Le format qui supprime le code par vidéo : une ligne de `story.json`
```json
{ "id": 14, "ref": [24.96, 28.04], "lieu": "rue_hiver", "moment": "jour_gris",
  "cadrage": "plan_moyen", "angle": "plongee", "camera": "zoom_lent",
  "acteurs": [{ "qui": "cordonnier", "pose": "accroupi", "expr": "concentre", "regard": "enfant" },
              { "qui": "enfant_1", "pose": "course", "expr": "joie" }],
  "texte": "Le cordonnier recoud les ombres des enfants qui courent trop vite.",
  "sfx": ["pas_neige"] }
```
Toutes les valeurs viennent d'énumérations du catalogue (`library/catalog.json`, généré par script, ≈ 1 500 tokens). Un schéma valide le fichier avant le rendu : une valeur inconnue est une erreur de script, pas un appel IA.

### La bibliothèque (ce qui rend chaque vidéo moins chère que la précédente)
```
engine/      moteur unique (issu de stylestills) : lib, charte, rig, beast, qa, post, keys (courbes, porté de keys.ts)
library/
  cast/      fiches personnage en JSON (Félix, Mamie Jeanne…) : body, couleurs, coiffure, visage
  sets/      un module par lieu (rue_hiver, ecole, chambre, hopital…) : fonction(graine, moment) → décor
  props/     objets (horloge, calendrier, canne, tricot…)
  sfx/       bruitages synthétisés par étiquette
  catalog.json   généré : noms, poses, expressions, lieux, objets disponibles
productions/<id>/   tout ce qui concerne une vidéo
tools/historia.py   la commande : ingest | voice | build | preview | render | check | status
```
Seul un élément **absent du catalogue** fait écrire du code à Claude (nouveau lieu, nouvel objet). Il entre ensuite dans la bibliothèque et ne coûte plus rien.

## 6. Moteur 3D et prototype Remotion/R3F
Recommandation : un seul moteur, le three.js « vanilla » de `stylestills` devenu `engine/`.
- On ajoute un temps : `scene.setTime(t)` déplace caméra, poses et expressions à partir des clés. Tout reste fonction de t, sans `Math.random`.
- Capture des images : Playwright (déjà en place) lit le canvas image par image ; ffmpeg encode et mixe le son. Sous-titres en surcouche HTML (déjà en place).
- Du prototype R3F on récupère les idées et les outils, pas le moteur : `keys.ts` (courbes) porté en JS, `voice_lines.py`, `sfx_forest.py` généralisé en bibliothèque, `stills_sheet.mjs`.
- Remotion n'est gardé que si la capture Playwright se révèle trop lente (critère : surcoût de capture > 0,3 s par image).
Confiance : moyenne. Ce qui me ferait changer d'avis : le prototype Remotion contient des briques que je n'ai pas vues (transitions, textes animés) ou le test de capture échoue.

**Où rendre le final.** Mesuré sur ta RTX 4060 Ti avec le prototype C : 0,06 s/image, soit ≈ 5 min pour 2:46. Dans le cloud, sans GPU, je l'estime entre 0,5 et 1,5 s/image avec le post-traitement, soit 40 à 120 min (non mesuré, c'est le premier test du prototype). Proposition : aperçu dans le cloud, rendu final sur ton PC ou dans le cloud selon le résultat du test.

## 7. Budget de tokens par vidéo (estimation)
| Poste | Bibliothèque mûre | Première vidéo d'un univers |
|---|---|---|
| Analyse (transcription, tableau des plans, 1 à 3 planches) | 12-18 k en entrée | idem |
| `story.json` (74 plans × ≈ 150 tokens) | 10-14 k en sortie | idem |
| Contrôle de l'aperçu (rapport QA + 1 planche) | 5-8 k | 10-20 k (plusieurs tours) |
| Corrections (diff sur quelques lignes) | 2-5 k par tour | idem |
| Nouveaux lieux, objets, personnages | 0 | 10-25 k par lieu |
| **Total** | **≈ 35-60 k** | **≈ 150-250 k** |
Confiance : moyenne. Le poste qui peut déraper est la correction visuelle des nouveaux lieux.

Règles qui tiennent ce budget :
1. Claude ne lit jamais une vidéo ni une image en pleine résolution : planches à 120 px, zoom sur un plan seulement en cas de doute.
2. Claude ne lit pas le code du moteur : il lit `catalog.json`.
3. Claude écrit des données (`story.json`), jamais des coordonnées de caméra : le réalisateur automatique les calcule.
4. Le contrôle qualité automatique filtre avant tout regard de Claude ; Claude lit le JSON des erreurs.
5. Une nouvelle session par vidéo ; `productions/<id>/state.json` permet de reprendre sans relire.

## 8. Chemin le plus court vers le prototype
Vidéo test : la même (« ton ombre meurt »), limitée d'abord aux 30 premières secondes (13 plans, rue + foule + Félix + Mamie), puis complète.

| Étape | Travail | Critère de réussite |
|---|---|---|
| P0 | Pousser `prototypes/`, `tools/` et `CLAUDE.md` depuis ton PC sur la branche | la session cloud les voit |
| P1 | `historia.py ingest` (le test ci-dessus, figé en script) | `shots.tsv`, `transcript.json`, `sheet.jpg` en moins de 2 min, 0 token |
| P2 | `engine/` + `director.js` (cadrage automatique) + `catalog.json` + 2 lieux (rue d'hiver, intérieur) | 13 plans rendus depuis `story.json` sans code par plan ; QA à zéro erreur |
| P3 | `voice` + `preview` (images clés + animatique) | aperçu lisible sur téléphone, voix calée, < 10 min de bout en bout |
| P4 | `setTime(t)`, clés, capture, mix ; banc de mesure cloud vs PC | vidéo 30 s complète ; temps par image mesuré |
| P5 | boucle de correction avec cache | « plan 7 plus sombre » ne refait que le plan 7 |
| P6 | vidéo complète 2:46 | tokens comptés et comparés au tableau du §7 |

## 9. Premier essai réel : « bunker » (16/12/2026)
Référence US de 2:08 (53 plans), voix française de 1:45 fournie, musique fournie. Mode fidèle : l'audio dicte, la mise en scène suit la référence.
| Étape | Mesure (cloud, 4 CPU, sans GPU) |
|---|---|
| `ingest` (copie, 2 transcriptions, coupes, planche) | ≈ 1 min 40, 0 token |
| `story.json` | 58 plans calés au mot, écrits par Claude (script `mkstory.py` dans la session) |
| Images clés (58) | 2 min 20 par tour ; 3 tours de correction de cadrage |
| Aperçu animé 540×960 à 15 i/s (1 599 images) | 4 min 14 (≈ 0,6 s/image/cœur), montage 20 s |
| Décors ajoutés à la bibliothèque | ville vue du ciel, coupe du sol, bus renversé (dehors, dedans), hôpital (souvenir, présent), couloir, salle de contrôle à écrans animés et alarme |
Constat de performance : sans GPU, chaque image coûte ≈ 0,5 s de frais fixes (milliers d'appels de dessin) plus un coût proportionnel aux pixels ; l'occlusion ambiante double le temps. D'où un navigateur par cœur et deux profils (aperçu léger, final complet).
Procédure réutilisable : `.claude/skills/historia/SKILL.md`. Code : `tools/historia.py`, `tools/render_shots.mjs`, `stylestills/src/historia/`.
