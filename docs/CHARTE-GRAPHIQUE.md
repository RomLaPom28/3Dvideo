# Charte graphique (v1, 16/12/2026)

Le principe : **des personnages doux et un monde éclairé comme au cinéma.**
Le dessin des personnages vient de @novembreville. La lumière, le relief et les titres d'accroche viennent de nos vidéos style Roblox.
Le genre (drame, joie, horreur, magie, SF) se règle **uniquement par la lumière et la palette**. Les personnages ne changent jamais de style.

Code : `stylestills/src/` (`charte.js` pour les visages et les coiffures, `lib.js` et `build.js` pour les briques, `scenes2.js` et `scenes3.js` pour les exemples).
Planches de référence : `stylestills/out/charte_expressions.png`, `charte_personnages.png`.

## 0. Trois registres de dessin, une seule grammaire
La v1 dessinait tout ce qui vit avec les mêmes yeux ronds : un dragon ou un requin y perdaient toute menace. Erreur corrigée.
**Ce qui ne change jamais** : contour noir, étalonnage, lumière de cinéma, textes. **Ce qui change** : le dessin, selon le rôle dans l'histoire.

| Registre | Pour | Yeux | Bouche | Silhouette | Ombrage | Lumière |
|---|---|---|---|---|---|---|
| **Doux** | humains, animaux familiers, alliés | grands, ronds, reflets | dessinée, petite | rondes, en boules | quasi plat (`flat`) | de face, douce |
| **Merveilleux** | créatures magiques, esprits | en amande, lumineux, sans pupille ronde | discrète ou absente | élancée, courbes | doux + halo (bloom) | contre-jour coloré |
| **Menace** | monstres, prédateurs, zombies | petits, fendus ou noirs, ou lumineux ; jamais de joues roses | dents en 3D, gueule ouverte, gencives | pointue : cornes, épines, griffes, membres trop longs | dur (`HARD`, 3 aplats contrastés) | par en dessous ou en contre-jour, couleurs opposées (feu / nuit) |

Règle d'or : **la menace est toujours plus grande que l'humain dans le cadre**. Caméra basse, grand angle, l'humain mignon au premier plan. C'est le contraste entre le mignon et l'effrayant qui fait peur (même principe que @horrorchoice5).
Exemples : `13_dragon_menace.png`, `14_requin_menace.png` (code dans `src/scenes4.js`).

## 1. Les « acteurs » : contour noir, ombrage quasi plat
Sont des acteurs : les personnages, les animaux, les créatures, et les véhicules ou objets héros (bateau, fusée, astéroïde, planète).
- `setShading('flat')` : l'ombre est à peine visible, la couleur reste franche.
- Contour noir épais : 0,03 unité pour les personnages, jusqu'à 0,06 pour les très gros objets (planète).
- Tête ronde, 0,52 de rayon pour 1,1 de corps. Corps en cloche, mains en boules, petites jambes.
- **Le visage est toujours dessiné à plat** (`face()`), même pour un animal ou un monstre. Tout ce qui a un visage vit.

## 2. Le décor : pas de contour, lumière douce
- Aucun contour (`o: 0`). C'est ce qui fait ressortir les acteurs.
- Matériaux mats (`soft`), textures dessinées sur canevas : papier peint, parquet, damier, pavés.
- Occlusion ambiante (GTAO), ombres floues (VSM), brouillard pour la profondeur.
- Le détail est au service du récit : calendrier, cadre photo, horloge, panneau avec du texte.

## 3. Visages : 12 expressions
`calm`, `talk`, `happy`, `laugh`, `love`, `sad`, `cry`, `scared`, `angry`, `surprised`, `blase`, `shy`, `smug`.
Options : `glasses`, `mustache`, `freckles`, `look: [x, y]` (direction du regard).
Les yeux font 0,17 rad (0,20 pour la peur et la surprise). Joues roses toujours présentes, sauf pour `shy`, qui a de grosses joues.
Pour un animal ou un monstre, on garde les mêmes yeux. On ajoute seulement museau, crocs ou sourcils.

**Moteur (phase A, `charte.js`)** : un visage est un vecteur de paramètres (`NEUTRAL`), les humeurs sont des préréglages (`EXPR`).
- `face({ mood, ...surcharges })` : API historique, inchangée pour les scènes existantes.
- `expr(mood, over)` → paramètres ; `mixFace(a, b, t)` → mélange ; `updateFace(tête, P)` redessine sur place (vidéo, redessin seulement si P change).
- Paramètres utiles : `eyeOpen` (clignement), `mouthOpen` / `round` / `mouthW` (parole), `slit` (pupille fendue, menace), `eyeShape: 'glow'` (merveilleux), `lookX/lookY`.
- Matériaux par registre : `mat(couleur, 'doux' | 'merveilleux' | 'menace')` (`lib.js`), indépendant de `setShading()`.
- Contour constant à l'écran : `STYLE.outlineRef = <distance>` (désactivé par défaut ; essai : `node render.mjs 9,17 --ol=6`).
- Coiffures : toutes dans `hair()` (9 styles).
Planche de contrôle : `out/charte_visages_mix.png` (indice 25).

## 4. Variété des personnages
On varie en priorité la coiffure (`curly`, `bowl`, `bun`, `spiky`, `ponytail`, `afro`, `bald`, `cap`, `bob`), puis la couleur de peau (`PALETTE.skins`), la taille (`scale` de 0,85 pour un enfant à 1,08 pour un adulte), les accessoires et la couleur du manteau.
**Deux personnages d'une même scène ne partagent jamais la même coiffure et la même couleur de manteau.**

**Moteur (phase B, `src/rig.js`)** : `character(parent, fiche)` construit un personnage articulé. La diversité vient des **proportions**, pas des couleurs.
- Fiche : `{ body, register, skin, top, bottom, shoes, hairStyle, hairColor, face, traits }`. `body` = nom (`enfant`, `mince`, `corpulent`, `age`, `renard`, `creature`, `base`) ou objet de proportions : `headR`, `neck`, `torsoH`, rayons du tronc `hip` / `belly` / `chest` / `shoulder`, `depth`, `legLen`, `legR`, `footL`, `armLen`, `armR`, `handR`, `hunch` (dos voûté), `crouch` (genoux fléchis).
- `traits` (animaux, créatures) : `ears` (`human`, `pointy`, `round`, `long`, `none`), `snout`, `horns`, `tail`, `spikes`, `claws`, `teeth`.
- Articulations (groupes pivots) : `hips`, `spine`, `neck`, `head`, `shL/elL/haL`, `shR/elR/haR`, `hipL/knL/ftL`, `hipR/knR/ftR`, `tail`. `haL`/`haR` servent de points d'ancrage aux accessoires.
- Animation : `setPose(rig, P)` (angles ajoutés à la pose de repos ; pieds à plat et bassin posé au sol automatiquement), `mixPose(a, b, t)`, `walk(phase)`, `POSES` (`salut`, `joie`, `poings`, `course`, `attaque`). Pas de cinématique inverse.
- `human()` (build.js) reste inchangé pour les scènes existantes.
- Limite connue : avec une tête de 0,5, un geste de bras d'enfant au-dessus ou devant la tête n'est pas lisible de face. Montrer ses gestes de profil ou de trois-quarts, ou jouer la tête et le corps.
Planches : `out/b_silhouettes.png` (repos et action, tout en noir), `out/b_rotation_1.png`, `out/b_rotation_2.png` (face, trois-quarts, profil).

## 4 bis. Animaux et créatures (phase D, `src/beast.js`)
`beast(parent, fiche)` construit un animal ou une créature articulé à partir d'une **fiche de données**. Aucun code par espèce.
- Espèces de validation (`SPECIES`) : `renard`, `loup`, `ours`, `lapin`, `dragonnet` (merveilleux), `gardien` (bipède, menace).
- Nouvelle espèce ou variante : `species('loup', { name: 'Louveteau', size: 0.55, head: { r: 0.34 } })` (fusion profonde, l'original n'est pas modifié).
- Fiche (valeurs par défaut dans `BEAST_DEFAULT`) :
  - `stance` : `quad` ou `biped` ; `register` : `doux`, `merveilleux`, `menace` ; `size` : échelle globale (le contour reste constant).
  - `body` : `len` (bassin → poitrail), rayons `hip` / `belly` / `chest`, `width`, `tall`, `hump` (garrot), `lean` (bipède penché).
  - `neck` : `len`, `rad`, `angle` (0 = horizontal, π/2 = vertical).
  - `head` : `r`, `skull` [l, h, p], `mood` (humeurs de `charte.js`), `eyes` { x, y, r, pupil, slit, glow }, `muzzle` { len, w, h, tip, drop, pitch } (relatifs à `r`), `nose`, `nostrils`, `ears` { type `pointy` / `round` / `long` / `floppy` / `none`, size, spread, lat, tilt, back }, `cheeks` (touffes), `fangs`, `teeth`, `incisors`, `horns` { type `curved` / `straight` / `ram` / `antlers`, len, rad, spread }.
  - `front` / `hind` : `len`, `rad`, `thigh`, `paw`, `foot`, `legs` = préréglage `LEGS` (`digiF`, `digiH`, `plantiF`, `plantiH`, `hopH`, `bipedH`, `arm`).
  - `tail` : `shape` `taper` / `bushy` / `puff` / `none`, `len`, `rad`, `n` segments, `droop`, `curve`, `tip`, `spikes`.
  - Appendices : `claws`, `spikes` (épines dorsales), `ruff` (collier de fourrure), `wings` { type `bat` / `feather`, span, chord, raise, sweep, fold }.
  - `colors` : `fur`, `belly`, `muzzle`, `head` (crâne d'os…), `sock`, `mask`, `socket` (orbites), `nose`, `inner`, `horn`, `claw`, `wing`, `spike`, `tip`, `ruff`, `mouth`.
- Articulations : `hips`, `spine`, `chest`, `neck`, `head`, `jaw`, `earL/R`, pattes avant `shL/elL/wrL/haL` (bras du bipède), pattes arrière `hipL/knL/hkL/ftL`, queue `tail0…`, ailes `wingL/R` + pointe `wingLt/Rt`.
- Animation : `setPose()` / `mixPose()` de `rig.js` (mêmes conventions ; pieds à plat et corps posé au sol automatiquement, par cinématique directe). `P.tail` se répartit sur toute la queue.
  Allures `gait(phase, 'walk' | 'trot' | 'gallop')`, `tailWag(phase)`, `flap(phase)` ; poses `BEAST_POSES` : `alerte`, `regarde`, `renifle`, `hurle`, `grogne`, `dresse`, `bondit`, `rugit`, `ailes`. Un bipède utilise aussi `walk()` et `POSES` de `rig.js`.
- Pas de cinématique inverse : une patte posée sur une marche se règle à la main.
Planches : `out/d_rotation_1..3.png` (face, 3/4, profil), `d_poses_1..2.png`, `d_allures.png` (cycles image par image), `d_echelle.png` (tailles réelles avec les humains), `d_silhouettes.png`.
Tests : `node tests/beast.test.mjs` (47 tests : sol, pieds à plat, déterminisme, taille, compatibilité `rig.js`).

## 5. Lumière par genre
| Genre | Ciel / fond | Lumière principale | Effets |
|---|---|---|---|
| Quotidien, drame | gris doux, intérieur beige-vert | suspension chaude, fenêtre bleue | grain léger, bloom discret |
| Joie | ciel clair, couleurs plus vives | soleil chaud en 3/4 | bloom 0,3 |
| Magie, merveilleux | coucher de soleil rose-orangé | contre-jour chaud + face pêche | bloom 0,4 |
| Horreur | nuit bleue, brouillard | lune en contre-jour, sources chaudes ponctuelles | yeux lumineux, bloom 0,5 |
| SF, espace | bleu nuit + nébuleuses | soleil blanc latéral | flammes et halos très lumineux |
| Catastrophe | ciel orageux gris-sarcelle | lumière blanche froide + contre-jour | écume, embruns |

## 6. Texte à l'écran
- Sous-titres : Fraunces 800, blanc, ombre sombre, 1 à 3 mots, à 63 % de la hauteur. Mot clé en `<b>`.
- Accroche (2 premières secondes) : bandeau Anton en majuscules, ligne 1 sur fond jaune `#ffd23c`, ligne 2 sur fond rouge `#e8312f`, légèrement incliné.
- Étiquettes de lieu ou de chapitre (« BUNKER 03 ») : Anton sur fond sombre, en haut.

## 7. Étalonnage commun (toutes les images)
ACES, désaturation de 14 %, léger réchauffement, grain fixe, vignette. Le bloom ne touche que ce qui dépasse le blanc (lampes, flammes, yeux lumineux).

## 8. Pièges connus
Contrôle automatique obligatoire avant livraison : `node render.mjs <indices> --qa` (voir `docs/PROCESS-QA.md`). Zéro erreur pour livrer.
- Le flou de profondeur (BokehPass) efface les contours : ne pas l'utiliser.
- Seuil de bloom sous 1 : les yeux blancs se mettent à briller.
- Lumière ponctuelle trop proche d'une tête : le visage est brûlé. Garder plus d'1 m.
- Cadrage 9:16 : 3 personnages maximum de front, sinon ceux des bords sont coupés.
