# Étude des projets open source : quoi réutiliser pour HISTORIA (16/12/2026)

Statut : étude terminée, moteur HISTORIA non modifié (tous les tests ont tourné dans des dossiers séparés, hors du dépôt).
Environnement de mesure : le conteneur cloud habituel, 4 CPU, 15 Go, **sans GPU** (rendu WebGL logiciel SwiftShader), Node 22, ffmpeg 6.1.
Convention : **[T]** testé ici, **[L]** lu dans le code sans test, **[H]** hypothèse avec niveau de confiance.

---

## 0. Prémisses à corriger

1. **Aucun des six dépôts ne fait ce que tu cherches de bout en bout.** Aucun ne prend une vidéo de référence pour produire une vidéo 9:16 avec des personnages 3D, un storyboard validé et un rendu en cache. Chacun couvre un morceau. La question utile est donc « quelles briques brancher sur HISTORIA », pas « quel projet adopter à la place ».
2. **Le gaspillage potentiel se trouve surtout dans ce qui reste à écrire, peu dans ce qui est écrit.** Le code HISTORIA actuel n'a pratiquement pas d'équivalent supérieur dans ces dépôts. En revanche, le plan de l'audit (`AUDIT-MOTEUR-GENERALISTE.md`) prévoyait d'écrire le résolveur de cadrage (C2), les effets (C10), une partie de l'ambiance (C12) et d'améliorer l'analyse de référence : ces quatre chantiers existent déjà, testés, sous licence MIT ou CC0.
3. **Quatre dépôts sur six sont des « skills » Claude Code** (méthode écrite + scripts + gabarit) et pas des moteurs. Leur valeur est autant dans les règles apprises à l'usage que dans le code.

---

## 1. Classement

| Rang | Projet | Verdict | Ce qu'on prend | Coût d'intégration [H, confiance moyenne] |
|---|---|---|---|---|
| 1 | **reverse-video** | **Intégrer tel quel** | l'analyse de la vidéo de référence (`measure.py`) | ½ jour, ≈ 20 k jetons |
| 2 | **idea-to-3d** | **Reprendre le réalisateur et l'audit** | cadrage par intention, caméra qui évite les murs, audit temporel ; assets CC0 de remplissage | 2 à 3 jours, ≈ 150 k jetons |
| 3 | **style-short** | **Extraire le moteur de rendu et d'effets** (pas les personnages) | passe d'encre, bloom, profondeur de champ, flou de mouvement, étalonnage ; explosions, feu, fumée, pluie, neige, braises ; textures peintes ; méthode de comparaison à la référence | 3 à 4 jours, ≈ 200 k jetons, plus un test A/B |
| 4 | **what-if-animation** | **Prendre 2 scripts** | `mixcheck.py` (effets qui masquent un mot), `plan.py` (cadence de coupes calée sur les mots) | ½ jour |
| 5 | **video2threejs** | **Lire 4 fiches, prendre 1 outil** | `solve_ik_arm.mjs` (cinématique inverse du bras), méthode de sculpture « un seul maillage » pour les têtes | 1 jour |
| 6 | **Cadra** | **Écarter** | rien à court terme | réécrire tout le style dans Cadra : plusieurs semaines |

**Meilleure fondation technique : HISTORIA lui-même**, en architecture hybride (§4). C'est le seul des sept systèmes qui réunit personnages 3D de la charte, format 9:16, plans en données (`story.json`), rendu parallèle avec cache par plan, sous-titres au mot et mixage. Le remplacer coûterait plus que d'y brancher les briques ci-dessus.

---

## 2. Mesures communes

### 2.1 Vitesse de rendu (même conteneur, sans GPU)

| Moteur | Contenu rendu | Taille | Images | Temps | s/image |
|---|---|---|---|---|---|
| **HISTORIA** | 4 plans réels de « bunker » (rue, bunker de glace, bus, salle) | 540×960 | 123 | 38 s, 4 tâches | **0,31** effectif (1,23 par tâche) [T] |
| **idea-to-3d** | ma scène de test : ville + terrain + 3 personnages + taxi, audit et 12 vignettes compris | 540×960 | 180 | 83 s, 1 navigateur | ≤ 0,46 [T] |
| **Cadra** | ma scène de test : tour, 3 robots animés, collines, caméra en clés, sans post-traitement | 540×960 | 60 | 12,4 s | **0,21** [T] |
| **style-short** | film d'exemple « Mill », aperçu | 540×960 | 90 | 134 s | 1,49 [T] |
| **style-short** | film d'exemple « Mill », final avec flou de mouvement | 1080×1920 | 30 | 410 s | **13,7** [T] |
| **what-if** | épisode d'exemple « Rewind », SVG 2D | 1920×1080 | 150 | 82 s | 0,55 [T] |
| **video2threejs** | gabarit « chambre » | 540×960 | 1 capture | ≈ 5 s (dont 4 s d'attente fixe) | non applicable : pas de sortie vidéo [T] |
| **reverse-video** | analyse de `productions/bunker/ref.mp4` (128 s) | | | 165 s | ≈ 1,3 × la durée [T] |

Lecture : Cadra et HISTORIA sont les plus rapides, mais sur des images très différentes. style-short produit les images les plus riches et les paie 4 à 40 fois plus cher : son rendu final n'est réaliste que sur GPU (ta RTX 4060 Ti) [H, confiance forte].

### 2.2 Coût en jetons d'une vidéo (ce que Claude doit écrire)

| Format | Taille | Durée couverte | Octets par seconde de vidéo |
|---|---|---|---|
| HISTORIA `story.json` (bunker) | 14 Ko | 106 s | **≈ 130** |
| idea-to-3d `scene.js` (mon test) | 3,5 Ko | 12 s | ≈ 300 |
| what-if `episode.json` + `shots.tsx` | 34 Ko | ≈ 20 s | ≈ 1 700 |
| style-short `film.ts` + `world.ts` (Mill) | 224 Ko | 54 s | **≈ 4 100** |
| Cadra (JSON du test, une scène simple) | 26 Ko | 2 s | non comparable : un plan complet en JSON brut serait énorme |

HISTORIA est déjà le format le plus économe. style-short coûte ≈ 30 fois plus de texte par seconde : son film d'exemple a demandé 132 tours de boucle sur 8 heures. Son approche « tout en code par film » est à l'opposé de l'objectif d'économie.

### 2.3 Grille des tests demandés

| Test | HISTORIA | idea-to-3d | style-short | Cadra | what-if | video2threejs |
|---|---|---|---|---|---|---|
| Personnage | 3D charte | GLB animés (Kenney, robot) [T] | panneau 2D dans la 3D [T, exemple] | GLB animé [T] | figurine 2D SVG [T, exemple] | maillage sculpté [T, gabarit] |
| Bâtiment complexe | décors écrits à la main | GLB Kenney assemblés par carte ASCII [T] | moulin peint très détaillé [T, exemple] | tour à étages en 72 primitives [T] | pièces 2D | chambre unique |
| Paysage | forêt procédurale | terrain + forêt + herbe instanciée [T] | ciel, neige, montagnes [T, exemple] | sphères et cônes, rudimentaire [T] | non | non |
| Plusieurs personnages | oui, foules | 3 + taxi [T] | 5 [T, exemple] | 3 [T] | 2-3 | 2 + chat |
| Trajectoire | marche sans glissement, `follow` | courbe Catmull-Rom, marche sans glissement [T] | caméra volante | clés linéaires, le robot glisse [T] | caméra 2D | parcours avec points de passage |
| Aperçu vidéo | oui | oui, MP4 [T] | oui, MP4 [T] | oui, MP4 [T] | oui, MP4 [T] | **non** |
| 9:16 natif | oui | non (pensé 16:9) | oui | oui | **non** (16:9) | non (16:9) |

« [T, exemple] » : j'ai rendu l'exemple fourni sans créer de scène nouvelle. Créer un film neuf dans style-short ou what-if demande des milliers de lignes ; je l'ai jugé hors de proportion pour une étude.

Planche comparative (même format 9:16) : HISTORIA, style-short, idea-to-3d, Cadra.
![comparatif](img/etude-oss/comparatif_4_moteurs.jpg)

---

## 3. Fiches par dépôt

### 3.1 reverse-video (kelano86, MIT) : rang 1

**Ce que c'est** [L] : un skill d'analyse de vidéo. `measure.py` (1 700 lignes Python, OpenCV, faster-whisper, RapidOCR, Demucs optionnel) mesure coupes et types de coupe, mouvements de caméra par plan, cadence, débit de parole, sous-titres à l'image près (position, taille, couleurs, avance sur la voix), palette, luminosité, loudness, voix contre musique. `listen.py` nomme musique et bruitages avec des modèles audio locaux (Torch). `compare.py` compare plusieurs vidéos (la nôtre contre la référence). Tout est local, sans clé.

**Testé** [T] : installé sans Torch ni Demucs (≈ 1 Go évités), lancé sur la référence « bunker ».
- 165 s pour 128 s de vidéo, 0 jeton.
- **101 plans détectés contre 53 pour l'ingest HISTORIA** sur la même vidéo. Vérifié image par image sur les 7 premières secondes : les coupes supplémentaires sont réelles (changement de grosseur de plan sur le même décor, que notre seuil `scene > 0,3` ne voit pas). Chaque plan reçoit un type de mouvement (push in 52 %, snap zoom 7,5 %, caméra à l'épaule…), qui est exactement l'information dont `story.json` a besoin.
- Sous-titres mesurés : 1 mot à la fois, tenu 0,5 s, centre à 69 % de la hauteur, couleurs `#E3FB2B`. Loudness −15,6 LUFS. Débit 187 mots/min.

**Défauts trouvés** [T] :
- Les planches d'images sont noires : le script utilise la syntaxe `-/filter:v` de ffmpeg 7, absente de notre ffmpeg 6.1. Les chiffres restent justes. Correctif : ffmpeg 7 statique, ou une ligne à changer.
- Le modèle de détection de visages (YuNet) est téléchargé depuis un hôte refusé par le réseau du cloud : à fournir dans le venv.

**Licence** : MIT. Modèles téléchargés à part (Whisper MIT, RapidOCR Apache 2.0, YuNet MIT/Apache). La vidéo analysée reste à toi d'usage (dossier `work/` hors git, déjà prévu par le skill).

**Réutilisation** : directe, comme outil externe. `historia.py ingest` garde la transcription de la voix et appelle `measure.py` pour la référence ; Claude lit `summary.md` (texte) au lieu de la planche d'images. **Gain** : storyboard plus fidèle (2× plus de plans, mouvements de caméra connus), 0 jeton d'analyse visuelle pour les rythmes.

### 3.2 idea-to-3d (jackywest, MIT + assets CC0) : rang 2

**Ce que c'est** [L] : ≈ 1 000 lignes JS au-dessus de three.js r181. Un **réalisateur** (`cine.js`, 306 lignes) : acteurs sur des chronologies (`path`, `act`, `turn`, `attach`, `toss`, `fall`), plans décrits **par intention** (`focus`, `size: close|medium|full|wide`, `angle: threequarter|side…`, `azimuth`, `elev`, `lead`, `blend`), caméra qui ne traverse jamais les obstacles déclarés, et un **audit** qui échantillonne tout le film : sujet hors champ, trop petit, masqué, caméra dans la géométrie, corps qui s'interpénètrent, objets qui flottent, à-coups de caméra, mouvement sans motif (`why` obligatoire). Plus un pack de 33 modèles CC0 (Kenney ville, voitures, personnages, sci-fi ; robot Quaternius) et un constructeur de ville par carte ASCII.

**Testé** [T] : scène de 12 s écrite en 3,5 Ko (terrain, 70 arbres, 1 500 brins d'herbe, quartier de 16 bâtiments, 2 personnages Kenney, robot, taxi sur courbe, 4 plans).
- Rendu + audit + vidéo 15 i/s : 83 s.
- L'audit a trouvé seul un vrai défaut : le robot traverse le taxi à t = 2,1 s.
- **Mais** en 9:16 le cadrage automatique échoue : plan de marche filmé de dos en très gros plan, plan de groupe qui perd le robot, et l'audit annonce pourtant « 0 % hors champ ». Les tailles de plan sont calibrées pour du 16:9. Défaut corrigeable, mais il faut le savoir.
![idea-to-3d](img/etude-oss/idea-to-3d_test.jpg)

**Licence** : code MIT ; modèles CC0 (preuves dans `assets/NOTICE.md`). Aucune restriction commerciale.

**Réutilisation** :
- **Directe** : la logique de cadrage (`aimPoint`, tailles de plan, évitement d'obstacles par lancer de rayons) et l'audit temporel. C'est le chantier C2 de notre audit, déjà écrit et testé.
- **Adaptation** : brancher sur nos acteurs (hauteur, boîtes englobantes, tête de 1 m), recalibrer les tailles pour 9:16, faire porter l'audit sur le cadre vertical, garder notre `qa.js` (yeux masqués, texte sur visage) en plus.
- **Assets Kenney** : utiles pour peupler l'arrière-plan (immeubles, voitures, mobilier) après passage au matériau toon de la charte. Leurs personnages ne correspondent pas à la charte : non.

### 3.3 style-short (kelano86, MIT ; Remotion sous licence propre) : rang 3

**Ce que c'est** [L] : un kit three.js rendu dans Remotion, 1080×1920 à 30 i/s. Moteur (`src/engine`, ≈ 3 900 lignes TS, **dépend uniquement de three.js**, déterministe : `update(t)`, générateur pseudo-aléatoire à graine) :
- `core.ts` : rendu par passes (normales + profondeur, couleur HDR, **passe d'encre** pour les contours, profondeur de champ, bloom, **flou de mouvement par sous-images**, fondus enchaînés, étalonnage lift/gain/saturation/chaleur).
- `vfx.ts`, `fx2.ts`, `fireball.ts` : explosion de bâtiment, fumée, débris, braises, pluie, éclair, neige, poussière, flammes, étincelles, boule de feu en raymarching.
- `paint.ts`, `sky.ts` : surfaces peintes (pierre, bois, pavés, herbe) et ciel nocturne.
- `cast.ts` : personnages à **grosse tête blanche et contour noir**, dessinés sur un canvas et posés comme un panneau face caméra (10 expressions, 19 gestes de bras, marche, lèvres).
Plus une méthode : mesurer notre rendu avec reverse-video et le comparer à la référence, plan par plan, en boucle.

**Testé** [T] : installation, contrôle de types, images fixes et deux rendus vidéo du film d'exemple (voir §2.1). Il a fallu fournir le navigateur local (Remotion le télécharge depuis un hôte refusé par le réseau du cloud).
![style-short](img/etude-oss/style-short_mill.jpg)

**Constats** :
- Visuellement, c'est le plus proche de la charte HISTORIA : tête blanche, contour noir, visage expressif, décors 3D peints et éclairés.
- **Les personnages sont plats** [L, T] : toujours tournés vers la caméra, trois-quarts simulé en décalant les traits, ni profil ni dos, non éclairés par la scène. Notre charte veut des visages en géométrie 3D qui tournent : on garde nos personnages.
- Coût : 13,7 s par image finale sur CPU, soit ≈ 6 h pour 54 s. Sur GPU, à mesurer.
- Chaque film est un programme de ≈ 4 400 lignes (§2.2) : on ne reprend pas sa façon d'écrire les films.

**Licence** : kit MIT ; polices Inter et Archivo Black OFL ; Remotion gratuit pour un particulier ou une société de 3 personnes au plus, licence payante au-delà. Si on extrait seulement `src/engine`, Remotion n'est plus nécessaire du tout.

**Réutilisation** :
- **Directe après conversion TS → JS** (esbuild, sans réécriture) : `vfx.ts`, `fx2.ts`, `fireball.ts` couvrent le chantier C10 (effets) ; `core.ts` peut remplacer ou compléter notre post-traitement.
- **Adaptation** : brancher `core.ts` dans `shot.html` et `render_shots.mjs` à la place de notre composeur ; décider par un test A/B si sa passe d'encre remplace notre contour par coque inversée (confiance moyenne qu'elle soit meilleure sur les décors, faible sur nos visages).

### 3.4 what-if-animation (kelano86, MIT) : rang 4

**Ce que c'est** [L] : chaîne complète pour des épisodes « What if » de 15 à 25 s en **2D SVG** dans Remotion, au format **16:9**. Script en 7 temps, voix ElevenLabs (payante), liste de plans, storyboard d'images fixes vérifié avant d'animer, bruitages générés, contrôle du mixage, mastering −14 LUFS.

**Testé** [T] : storyboard de 12 plans en 12 s ; 150 images 1920×1080 en 82 s. Polices chargées depuis Google Fonts au rendu : bloquées par le proxy du cloud, remplacées par des fichiers locaux pour le test.
![what-if](img/etude-oss/what-if_storyboard.jpg)

**Ce qu'on a déjà** : storyboard (`--stills` + `sheet`), mastering −14 LUFS, bruitages synthétisés gratuits. Leur moteur 2D ne sert pas.

**À prendre** : `mixcheck.py` (45 lignes : liste les moments où un effet ou la musique arrive à moins de 3 dB d'un mot) et les règles de `plan.py` (cadence de coupes, aucun plan fixe de plus de 3 s). **Licence** : code libre ; l'audio d'exemple vient d'ElevenLabs sous ses conditions : ne pas le réutiliser.

### 3.5 video2threejs (cpppppp7, MIT) : rang 5

**Ce que c'est** [L] : un skill de méthode (21 fiches dans `grimoire/`) pour reconstruire une pièce vue dans une vidéo, en code, à l'identique. Code réel : un gabarit de chambre (`room.template.js`, 850 lignes), un solveur de caméra par repères (Python et JS), un solveur de cinématique inverse du bras (`solve_ik_arm.mjs`), 3 scripts shell **écrits pour macOS** (chemin de Chrome codé en dur).

**Testé** [T] : gabarit servi et capturé en 9:16 (≈ 5 s par capture, aucune erreur). Pas d'horloge déterministe (le temps vient de l'horloge réelle), pas d'export vidéo, une seule pièce en 16:9.
![video2threejs](img/etude-oss/video2threejs_template.jpg)

**Écart entre documentation et code** [T] : sur 13 paramètres de diagnostic annoncés par le SKILL.md, 6 n'existent pas dans le gabarit (`zebra`, `clay`, `weights`, `blank`, `sub`, `off`).

**À prendre** :
- `solve_ik_arm.mjs` : « paume ici, tournée vers là, doigts dans ce sens » → angles d'épaule, coude, poignet, avec continuité entre clés. Utile pour nos gestes (C9).
- Fiches `one_mesh_sculpting.md` et `box_modelling.md` : leur diagnostic (« une forme organique assemblée de primitives produit coutures, anneaux de contour et décrochements ») correspond exactement au défaut « tête casque » de `DIAGNOSTIC-METHODE-HYBRIDE.md`. À lire avant de retoucher nos têtes.
- Fiches `perspective_solving.md` et `shader_traps.md`.

### 3.6 Cadra (YASSERRMD, Apache 2.0 selon LICENSE, MIT selon package.json) : rang 6

**Ce que c'est** [L] : le plus gros dépôt (≈ 63 000 lignes TypeScript, ≈ 68 000 lignes de tests, 16 paquets) : description de scène en JSON validée par schéma, moteur de chronologie à l'image près, rendu three.js WebGPU/WebGL2, rendu sans écran en parallèle, serveur MCP (créer, valider, réparer, rendre une scène), ingestion de clips de vidéo générative (Veo, Runway, Kling, Luma, Pika), éditeur visuel.

**Testé** [T] : installation et compilation complètes (27 s). Scène écrite via son serveur MCP comme le ferait Claude : tour à étages, collines et arbres en primitives, 3 robots glTF animés (Wave, Dance, Walking), trajectoire et caméra en clés. Rendu MP4 540×960 réussi : 60 images en 12,4 s.
![Cadra](img/etude-oss/cadra_test.jpg)

**Pourquoi il est écarté** :
- **Géométrie limitée à 7 primitives** (boîte, sphère, plan, tore, cylindre, cône, capsule) plus le glTF. Pas de géométrie procédurale, pas de terrain.
- **Aucun matériau toon ni contour** : la charte HISTORIA ne s'exprime pas sans modifier son moteur de rendu.
- Pensé pour le motion design (55 occurrences de nœuds texte dans le schéma contre 1 pour les modèles) et le montage de clips IA.
- Maturité réelle inférieure à l'affichage : un seul commit (historique écrasé), le CLI annoncé est un fichier de 16 lignes marqué « placeholder », les tests de bout en bout rendent du 64×64, le paramètre `target` de la caméra semble sans effet dans mon test, le diagnostic de validation se limite à « Invalid input » pour un nom d'easing faux, licence contradictoire.
- Verbeux pour Claude : 26 Ko de JSON pour une scène simple.
- Playwright épinglé sur une autre version que celle du système : il a fallu lui fournir le navigateur.

Ce qui me ferait changer d'avis : si tu décidais d'intégrer des plans générés par IA (Veo, Kling…) dans les vidéos, sa couche `providers` + cache par empreinte serait la partie à regarder.

---

## 4. Comparaison avec HISTORIA

### 4.1 Développé inutilement
Peu de choses, et c'est un constat factuel, pas une politesse :
- **Détection des plans de la référence** (`historia.py`, fonction `cuts`) : reverse-video fait mieux (2× plus de plans, mouvements de caméra, sous-titres, rythme). Une vingtaine de lignes, à remplacer.
- **Planche de la référence** lue par Claude pour comprendre le rythme : remplacée par `summary.md` en texte (moins de jetons).
- Le reste du code existant n'a pas d'équivalent supérieur ici. Les doublons internes (`rig.js`, deux systèmes de visages) étaient déjà relevés par l'audit et ne viennent pas de ces dépôts.

### 4.2 À conserver
- Personnages direction B (`b/perso.js`) et `beast.js` : aucun dépôt n'a de personnages 3D dans la charte.
- `story.json` (le format le plus économe en jetons, §2.2), `render_shots.mjs` (rendu parallèle, cache par plan, profils aperçu/final), `historia.py` (sous-titres au mot, bruitages synthétisés gratuits, mixage).
- Logique temporelle de `historia/director.js` (marche sans glissement, regard, `follow`, foules) et `qa.js` (contrôles propres à la charte).

### 4.3 À remplacer
| Existant ou prévu | Remplacé par |
|---|---|
| `cuts` + lecture de la planche de référence | `reverse-video/measure.py` + `summary.md` |
| caméras écrites à la main par décor (`cams` de `sets.js`) | cadrage par intention de `idea-to-3d/cine.js`, adapté au 9:16 |
| post-traitement actuel | `style-short/core.ts`, **seulement si** le test A/B le confirme |

### 4.4 À intégrer sans réécrire
- Effets de `style-short` (explosion, feu, fumée, pluie, neige, braises, débris).
- Audit temporel de `idea-to-3d`, à côté de `qa.js`.
- Pack CC0 Kenney pour l'arrière-plan, restylé en toon.
- `mixcheck.py` de what-if ; `solve_ik_arm.mjs` de video2threejs.

### 4.5 Architecture hybride retenue
```
Référence ──► reverse-video (measure.py)  ──► summary.md, plans + mouvements de caméra
Voix      ──► historia.py (transcription au mot, inchangé)
Claude    ──► story.json (format HISTORIA, enrichi : intentions de plan au lieu de caméras nommées)
Moteur    ──► HISTORIA (personnages, décors, director.js)
              + cadrage et audit idea-to-3d
              + effets et post-traitement style-short (src/engine, sans Remotion)
Contrôle  ──► --stills + planche → TA validation → aperçu → rendu final (GPU recommandé)
Son       ──► historia.py + mixcheck.py (what-if)
```
Effet sur le plan en 8 phases de l'audit : C2 (cadrage), C10 (effets) et une partie de C12 (ambiance, étalonnage) passent de « à écrire » à « à brancher ». C1 (recettes géométriques), C5 (terrain), C7 (architecture) et C9 (squelette unifié) restent à faire : aucun dépôt ne les couvre pour notre style.

---

## 5. Limites de cette étude
- Pas de GPU ici : les temps de style-short sur ta RTX 4060 Ti restent à mesurer (c'est ce qui décide s'il est viable en production).
- style-short et what-if : j'ai rendu leurs exemples sans écrire de film neuf.
- La qualité visuelle de la passe d'encre de style-short sur NOS personnages n'est pas testée (test A/B prévu ci-dessous).
- reverse-video tourné sans Demucs ni modèles audio (musique et bruitages mesurés sur le mix).

## 6. Actions, dans l'ordre

1. **reverse-video dans l'ingest** (½ jour). Installer le venv léger (sans Torch), ffmpeg 7 statique, YuNet fourni localement ; `historia.py ingest` appelle `measure.py --stems off --model small`. *Réussi si* sur « bunker » on obtient ≥ 95 plans, des planches non noires, et que Claude écrit `story.json` à partir de `summary.md` sans ouvrir la planche.
2. **Test A/B du rendu style-short** (1 jour). Convertir `src/engine` en JS (esbuild), rendre 5 plans de « bunker » avec notre post-traitement et avec `core.ts` + passe d'encre, mesurer le temps par image ici et sur ta carte graphique. *Réussi si* tu choisis la version B sur la planche et que l'aperçu reste sous 1 s/image ici ; sinon on ne garde que les effets.
3. **Effets** (1 jour). Brancher `Rain`, `Snow`, `PuffSystem`, `Flames`, `buildBlast` comme champs de `story.json` (`fx: [...]`). *Réussi si* un plan avec explosion se rend en cache comme les autres et que deux rendus successifs donnent des images identiques (déterminisme).
4. **Cadrage par intention** (2 à 3 jours). Porter `aimPoint`/tailles/évitement d'obstacles de `cine.js` sur nos acteurs, recalibrer pour 9:16, champ `shot: {focus, size, angle}` dans `story.json` à la place des caméras nommées. *Réussi si* les 58 plans de « bunker » réécrits en intentions passent l'audit **et** ta relecture de la planche sans visage coupé ni plan de dos non voulu.
5. **mixcheck** (½ jour) dans `historia.py assemble`.
6. Lire les fiches de sculpture de video2threejs avant le prochain chantier sur les têtes.

Coût total estimé des étapes 1 à 5 : 5 à 6 jours de travail de Claude, ≈ 400 à 500 k jetons [H, confiance moyenne : l'étape 4 est la plus incertaine]. À comparer avec l'écriture de ces mêmes systèmes à partir de zéro, que j'estime à 3 à 4 fois plus [H, confiance moyenne].
