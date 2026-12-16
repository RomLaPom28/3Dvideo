# Audit : de HISTORIA « bunker » à un moteur 3D généraliste (16/12/2026)

Statut : audit et proposition. Rien n'est développé.
Périmètre lu : `stylestills/src` (≈ 6 500 lignes), `tools/`, `.claude/skills/`, `docs/`, `productions/bunker`. Environnement mesuré : 4 CPU, 15 Go, sans GPU, Python 3.13, Node 22, ffmpeg, Playwright/Chromium (SwiftShader).

Convention : **[F]** fait vérifié dans le dépôt, **[H]** hypothèse avec niveau de confiance.

---

## 0. Prémisses à corriger avant tout

1. **« Généraliste » doit recevoir une définition mesurable.** L'ensemble des scènes possibles est infini ; sans liste de référence, on ne saura jamais si le moteur l'est devenu. Proposition : un **banc de généralité** de 30 scènes (les 10 de ta demande + 20 autres tirées de vraies vidéos), rendu à chaque étape. Le moteur est « généraliste » quand une scène nouvelle du banc passe sans écrire une ligne de code moteur, seulement des données (recettes, story.json).
2. **Liberté totale, qualité, automatisation et faible coût tirent dans des sens opposés.** La géométrie générée par code par Claude a un plafond visuel déjà constaté (`DIAGNOSTIC-METHODE-HYBRIDE.md` §2.3 : têtes « casque », coiffures en volumes fermés). Ce qui rend l'objectif atteignable, c'est le style cartoon : une tour Eiffel stylisée en treillis simplifié est reconnaissable avec quelques dizaines d'opérations, une tour Eiffel photoréaliste ne l'est pas. **Le moteur généraliste n'est réaliste qu'en restant stylisé.** Confiance forte.
3. **« Sans fonctionnalité spécifique par élément » reste vrai pour les objets, faux pour les phénomènes.** Une montgolfière s'assemble à partir d'opérations génériques. L'eau, le feu, la fumée, la physique d'un effondrement, le terrain, la foule demandent chacun un système dédié, écrit une fois. Ce sont des systèmes génériques (servent à toutes les vidéos), mais il faut les écrire : environ 8 à 10 systèmes, pas zéro.
4. **« Claude construit automatiquement » exige un juge automatique.** Sans contrôle, une montgolfière ratée entre au catalogue et pollue toutes les vidéos suivantes. Chaque asset généré doit passer des tests (géométrie, reconnaissance à l'aveugle, ta validation sur les images clés) avant d'être promu dans la bibliothèque.

---

## 1. Ce que nous possédons déjà

### 1.1 Chaîne de production (solide, à garder telle quelle)
| Brique | Fichier | État |
|---|---|---|
| Ingest : téléchargement, coupes, transcription au mot, planche | `tools/historia.py` | [F] mesuré : ≈ 1 min 40, 0 token |
| Plan de tournage en données | `productions/<id>/story.json` | [F] 58 plans pour « bunker » |
| Rendu parallèle, cache par plan, profils aperçu / final, images clés, bandes | `tools/render_shots.mjs` | [F] 0,6 s/image/cœur en aperçu |
| Sous-titres au mot, bruitages synthétisés, mixage −14 LUFS, assemblage | `tools/historia.py` | [F] |
| Déterminisme : tout est fonction de t, graines, pas de `Math.random` | partout | [F] condition indispensable au rendu parallèle |
| Compteur de jetons | `tools/jetons.py` | [F] |

### 1.2 Moteur de scène (utile mais spécialisé)
| Brique | Fichier | Généricité |
|---|---|---|
| Réalisateur : 9 mouvements de caméra, acteurs à clés, marche sans glissement, regard, `follow`, foules, exposition mesurée, liseré, post-traitement | `historia/director.js` | **moyenne** : bonne logique temporelle, mais types d'acteurs codés en dur (`hero`, `zombie`, `civil`, `bebe`) et caméras nommées par décor |
| Personnage direction B : 5 morphologies, 9 coiffures, 12 expressions, assise, atteinte, main sur l'épaule, visage vers caméra | `b/perso.js` | bonne pour les humains cartoon |
| Personnage articulé v1, poses, marche | `rig.js` | redondant avec `b/perso.js` |
| Visages paramétriques | `charte.js` et `b/perso.js` | deux systèmes parallèles |
| Créatures quadrupèdes et volantes, 6 espèces, allures | `beast.js` | **bonne** : c'est déjà une recette paramétrique |
| Couche « vie » : clignements, saccades, respiration | `historia/actors.js` | générique |
| Contrôle qualité géométrique : flottement, tête coupée, imbrication, yeux masqués, lueurs | `qa.js` | générique, mais suppose un sol à y = 0 |
| Matériaux toon / matcap / doux, contour par coque inversée, trait d'épaisseur constante | `lib.js`, `b/perso.js` | générique |
| Décors : 16 décors HISTORIA + 6 décors B | `historia/sets.js`, `b/decors.js` | **faible** : chaque décor est une fonction écrite à la main |
| Éléments isolés : arbre, fusée, tsunami, espace, requin, dragon | `build.js`, `scenes*.js` | **nulle** : scènes de test, non réutilisables en l'état |

### 1.3 Ce qui n'existe pas [F]
Terrain, végétation paramétrique, eau, feu, fumée, météo, particules, physique, véhicules génériques, générateur d'architecture, trajectoires 3D (courbes), cinématique inverse générale, format d'asset, catalogue (`library/` ne contient que des polices), chargement de glTF (aucun `GLTFLoader` dans le code). Le prototype Remotion (`prototypes/`) cité par la skill `cartoon-3d` est absent du dépôt.

### 1.4 Dette structurelle qui bloque la généralisation
1. **Le code est l'asset.** Un décor ou un objet n'existe que comme fonction JS. Pas de paramètres déclarés, pas de dimensions connues, pas de points d'attache, pas de vignette. Claude doit relire le code pour s'en servir.
2. **Bibliothèque accrochée aux tests.** `historia/sets.js` importe des fonctions de `scenes5.js` et `scenes2.js` (fichiers de tests d'images fixes). Toute retouche d'un test peut casser une production.
3. **Caméras écrites à la main par décor** (`cams: { large_haut: [[0.3, 7.5, 9], …] }`). Ça ne passe pas à l'échelle : chaque nouveau décor coûte un réglage manuel de caméras.
4. **Le monde vit le temps d'un plan.** `buildShot` reconstruit tout le décor à chaque plan. Un événement qui traverse plusieurs plans (un pont qui s'effondre vu sous 4 angles) n'a pas d'état partagé.
5. **Cache invalidé en bloc.** L'empreinte du moteur (`EH`) hache tous les fichiers de `src/` : une retouche d'une coiffure invalide tous les plans de toutes les productions.
6. **Hypothèses d'échelle et de gravité figées** : sol à y = 0 (QA, `scatter`), tête de ≈ 1 m, format 1080/1920 codé dans la caméra. Une scène spatiale, sous-marine ou d'escalade les viole toutes.
7. **Trois systèmes de personnages et deux systèmes de visages** (`rig.js`, `b/perso.js`, `beast.js` ; `charte.js`, `b/perso.js`).
8. **Dépôt alourdi** : `.git` = 323 Mo, dont 147 Mo d'images de test versionnées dans `stylestills/out`. Avec des assets 3D générés, ce poste exploserait.

---

## 2. Capacités universelles qui manquent

Classées par effet de levier (combien de scènes du banc chaque capacité débloque).

| # | Capacité | Débloque | Contenu minimal |
|---|---|---|---|
| C1 | **Langage de recettes géométriques** | tous les objets, véhicules, monuments | primitives, révolution, extrusion, balayage le long d'une courbe, lissage entre profils, répétition (grille, cercle, courbe), symétrie, déformations (courber, effiler, tordre, bruit), booléens, volumes organiques (métaboules), points d'attache |
| C2 | **Résolveur de cadrage** | tous les plans | caméra calculée depuis l'intention (« gros plan sur X, contre-plongée, X à gauche ») et les boîtes englobantes ; évitement des obstacles par lancer de rayons |
| C3 | **Résolveur de placement** | décors, foules, villes | contraintes « sur », « près de », « face à », « le long de », « éviter » ; dispersion sur surface ; alignement au sol quel qu'il soit |
| C4 | **Monde persistant + chronologie** | effondrement, décollage, poursuites | un monde par séquence, des événements en temps absolu, des plans qui le filment |
| C5 | **Terrain, ciel, eau** | montagnes, vallée, mer, sous-marin, espace | champ de hauteur par bruit, matériau selon pente et altitude, niveau d'eau, ciel par heure, nuages, étoiles, brouillard |
| C6 | **Végétation et dispersion** | paysages, villages | arbres et buissons par recette (tronc + houppier ou L-système simple), instanciation massive |
| C7 | **Architecture par grammaire** | villes, châteaux, cathédrales | emprise → étages → façades en modules → toiture ; kits de modules ; monuments comme recettes C1 |
| C8 | **Trajectoires** | véhicules, vols, poursuites | courbes 3D, vitesse le long de la courbe, inclinaison dans les virages, suivi de caméra |
| C9 | **Squelette unifié + animation** | personnages, créatures, machines | un format de squelette décrit en données (humain, quadrupède, libre), clips + procédural (marche, regard, respiration), cinématique inverse (mains, pieds sur des prises) |
| C10 | **Effets cuits** | feu, fumée, pluie, neige, étincelles, poussière, explosions | particules simulées une fois, stockées, rejouées ; feu et fumée stylisés (cartes animées, bruit) |
| C11 | **Physique cuite** | effondrement, chutes, collisions | simulation hors rendu (Rapier), fragmentation préalable, pistes de transformation par image |
| C12 | **Lumière et ambiance en préréglages** | tout | jour, aube, nuit, intérieur, espace, sous-marin, orage : lumières + brouillard + étalonnage en données |
| C13 | **Couche de style séparée** | cohérence visuelle | la géométrie ne connaît pas le style ; un profil (toon, contour, palette) s'applique à la fin |

Sans C1 à C4, toute nouvelle vidéo reste du développement. C5 à C13 sont les systèmes « phénomènes » du §0.3.

---

## 3. Limites structurelles de Three.js pour cet objectif

| Limite | Effet concret | Contournement | Confiance |
|---|---|---|---|
| **Rendu logiciel dans le cloud** (SwiftShader) | 0,5 s fixes par image + coût par pixel ; 4,9 s avec occlusion ambiante [F]. Une ville ou une forêt fera exploser les appels de dessin | instanciation et fusion systématiques, niveaux de détail ; rendu final sur ta RTX 4060 Ti (0,06 s/image mesuré) | forte |
| Aucun noyau de modélisation | pas de biseau, de subdivision, de remaillage ; booléens seulement via bibliothèque tierce (`three-bvh-csg`) | C1 en JS pour 90 % des besoins ; **Blender en mode script (`bpy`)** pour les assets de qualité : roue `bpy 5.3.1` pour Python 3.13 Linux disponible sur PyPI (428 Mo, installation non testée) | moyenne |
| Aucune illumination globale | lumière « plate » ou AO coûteux | cuisson de lumière (Blender) sur les décors fixes ; le style cartoon tolère une lumière simple | moyenne |
| Aucune physique, ni tissu, ni fluide | effondrement, drapeau, eau qui coule impossibles nativement | Rapier (WASM, déterministe) en Node, résultat cuit ; tissu et fluide stylisés (ondes analytiques) | forte pour Rapier |
| Pas de volumétrie | fumée, nuages, rayons de lumière | cartes animées, cônes additifs, brouillard ; vraie volumétrie trop chère sur CPU | forte |
| Animation limitée | mélange de clips, peau, reciblage (`SkeletonUtils`) ; cinématique inverse rudimentaire (CCD) | solveur à deux os maison (bras, jambes), suffisant en cartoon | forte |
| Mémoire de WebGL en navigateur sans écran | grandes textures et grosses scènes peuvent échouer | budgets par scène vérifiés par le contrôle | moyenne |

Ce que Three.js fait bien et qui justifie de le garder : Claude l'écrit couramment, il lit le glTF, il est déterministe, il tourne partout, et toute la chaîne existe déjà autour.

**Alternatives écartées** : Blender comme moteur de rendu complet (Eevee demande un GPU, Cycles sur CPU coûte des minutes par image) ; Godot ou Unreal sans écran (GPU requis, Claude moins efficace, chaîne à réécrire). Ce qui me ferait changer d'avis : un GPU disponible dans le cloud, ou un écart de qualité visible au test P4 du diagnostic hybride.

**Conclusion** : Three.js tient comme moteur de rendu. Sa vraie limite est le coût d'image sur CPU, qui impose une discipline de scène (instanciation, budgets) et un rendu final sur GPU. Blender intervient comme **usine d'assets**, jamais dans la boucle de rendu.

---

## 4. Organisation des systèmes

### 4.1 Six couches, dépendances vers le bas seulement
```
L5 production   story.json, ingest, voix, assemblage           (existant : tools/)
L4 réalisation  plans, intentions de caméra, résolveur de cadrage, transitions
L3 monde        monde persistant, chronologie, placement, foules, trajectoires, simulations cuites
L2 assets       recettes en données + cache glb + catalogue     (library/)
L1 générateurs  opérations géométriques, terrain, végétation, architecture, squelettes, effets, matériaux
L0 exécution    rendu, temps, déterminisme, style, post-traitement, contrôle qualité
```
Règle : une couche n'importe jamais une couche supérieure, ni un fichier de test.

### 4.2 Le contrat commun : l'entité
Tout ce qui est dans une scène (personnage, montgolfière, montagne, nuage de fumée) est une entité décrite en données :
```json
{ "id": "ballon1", "asset": "montgolfiere", "params": { "couleurs": ["#d94a3a", "#f2c14e"], "taille": 1.0 },
  "place": { "sur": "terrain", "altitude": 180, "pres_de": "village" },
  "path": { "courbe": "derive_vallee", "vitesse": 2.5, "debut": 0, "fin": 40 },
  "anim": [{ "t": 3, "evenement": "bruleur", "duree": 1.5 }] }
```
Chaque asset déclare dans ses métadonnées : dimensions réelles en mètres, origine et contact au sol, **points d'attache** nommés (`nacelle`, `siege`, `main_d`, `porte`, `sommet`), paramètres avec bornes, étiquettes, provenance et licence. C'est ce contrat qui rend les systèmes combinables : un personnage s'assoit sur n'importe quel `siege`, une caméra cadre n'importe quelle boîte englobante, une flamme s'accroche à n'importe quel point d'attache.

### 4.3 Monde et plans séparés
- Un **monde** par séquence : terrain, décors, entités, chronologie d'événements en secondes absolues.
- Un **plan** filme le monde entre t0 et t1 avec une intention de caméra. Deux plans du même effondrement lisent la même simulation cuite.
- Les simulations (physique, particules à état) tournent **une fois**, avant le rendu, et produisent des pistes stockées. Le rendu reste une fonction pure de t, condition du rendu parallèle actuel.

### 4.4 Style en dernier
Les générateurs produisent une géométrie neutre (formes, groupes de matériaux nommés : `tissu`, `metal`, `bois`, `peau`). Le profil de style (charte HISTORIA : toon, contour, palette) les traduit en matériaux. Changer de style ne touche à aucun asset.

---

## 5. Permettre à Claude de construire des éléments complexes sans réécrire le moteur

### 5.1 Recettes en données plutôt qu'en code
Claude écrit une **recette JSON** compilée par le moteur. Exemple abrégé, montgolfière :
```json
{ "asset": "montgolfiere", "params": { "taille": [0.5, 2, 1], "couleurs": "palette" },
  "parts": [
    { "id": "enveloppe", "op": "revolution", "profil": [[0,0],[2.2,1.5],[4.1,5],[3.6,8],[0,9.5]], "segments": 32,
      "materiau": "tissu", "bandes": { "n": 12, "couleurs": "$couleurs" } },
    { "id": "nacelle", "op": "boite_arrondie", "taille": [1.2,1,1.2], "pos": [0,-3.2,0], "materiau": "osier" },
    { "id": "cordes", "op": "tube", "de": "enveloppe.bas@cercle(8)", "vers": "nacelle.haut@coins", "rayon": 0.02 },
    { "id": "bruleur", "op": "cylindre", "rayon": 0.25, "hauteur": 0.4, "pos": [0,-1.6,0], "materiau": "metal" } ],
  "attache": { "passagers": "nacelle.interieur", "flamme": "bruleur.haut" } }
```
Avantages mesurables par rapport à du JS : validation par schéma avant rendu (une erreur coûte 0 appel IA), empreinte stable pour le cache, paramètres et variantes gratuites, lecture par un autre Claude sans contexte, ≈ 3 à 5 fois moins de jetons qu'un module JS équivalent [H, confiance moyenne, à mesurer en phase 1].

### 5.2 Faire grandir le vocabulaire, pas les cas particuliers
Quand une recette ne peut pas s'exprimer (ex. : un treillis métallique pour la tour Eiffel), Claude ajoute **une opération générique** (`treillis_le_long_de_profil`), testée isolément, documentée en une ligne dans la fiche des opérations. Elle sert ensuite au pylône, à la grue, au pont ferroviaire. Interdit : une fonction `tourEiffel()` dans le moteur.

### 5.3 Boucle de construction d'un asset manquant
1. Recherche dans le catalogue (outil `catalog search`, résultat de 5 lignes).
2. Absent : Claude écrit la recette à partir de la fiche des opérations (≈ 2 k jetons, lue une fois par session).
3. Compilation + contrôle automatique : dimensions plausibles, pièces flottantes, auto-intersections, nombre de triangles dans le budget.
4. Vignette 4 vues à 160 px, lue par Claude ; au plus 3 itérations, puis question à toi.
5. **Test de reconnaissance à l'aveugle** : un sous-agent sans contexte reçoit la vignette et doit nommer l'objet. Échec → itération.
6. Entrée dans la production en statut `brouillon` ; promotion au catalogue (`valide`) après ta validation des images clés.

### 5.4 Sources externes, en complément
- **Blender scripté** pour les assets vus de près et réutilisés souvent (personnages récurrents, objets héros) : subdivision, biseaux, cuisson de lumière, export glb.
- **Objaverse** (hébergé sur Hugging Face, hôte autorisé par le réseau du cloud) : des centaines de milliers de modèles, licences hétérogènes, qualité et style très inégaux. Utilisable comme base à restyler, licence vérifiée objet par objet. Confiance moyenne sur l'intérêt réel : le style s'harmonise mal.
- **Génération 3D par IA** (modèles image ou texte vers 3D sur Hugging Face) : exige un GPU, maillages lourds, style difficile à tenir. À réévaluer plus tard, hors du chemin critique.

---

## 6. Gestion des assets et du cache

### 6.1 Structure
```
library/
  ops.md                         fiche des opérations (≈ 2 k jetons)
  catalog.json                   généré : nom, étiquettes, paramètres, attaches, dimensions, statut (une ligne par asset)
  assets/<categorie>/<nom>/
    recipe.json                  source de vérité (versionnée dans git)
    meta.json                    dimensions, attaches, licence, provenance, statut, jetons dépensés
    thumb.jpg                    4 vues, 160 px (versionnée, ≈ 15 Ko)
    tests.json                   critères de non-régression (dimensions, triangles, reconnaissance)
  styles/<profil>.json           charte HISTORIA, autres styles
cache/ (hors git)                glb compilés, adressés par empreinte
```

### 6.2 Règles
1. **Adressage par contenu** : empreinte = recette + paramètres + versions des opérations utilisées. Deux plans qui demandent la même variante partagent le même glb.
2. **Versionner chaque opération**, pas le moteur entier : une retouche de `revolution` n'invalide que les assets qui l'utilisent, et seulement les plans qui contiennent ces assets. Corrige le défaut §1.4.5.
3. **Dépendances par plan** : le rendu enregistre la liste des assets, opérations et simulations touchés par chaque plan ; l'empreinte du plan se calcule sur cette liste.
4. **Variantes par paramètres et graine**, jamais par copie de recette.
5. **Rien de binaire dans git** sauf les vignettes : les glb se recompilent. Les assets Blender (`.blend`) vont dans un stockage externe (Git LFS ou un dossier de ton PC synchronisé). Les images de test (`stylestills/out`, 147 Mo) sortent de git.
6. Statuts `brouillon` → `valide` → `obsolete` ; une production fige les versions qu'elle utilise (`productions/<id>/lock.json`) pour rester reproductible.

---

## 7. Limiter les jetons et le temps

### 7.1 Jetons
| Règle | Gain attendu |
|---|---|
| Claude ne lit jamais le code du moteur en production ; il lit `ops.md`, cherche dans le catalogue et lit des rapports JSON | l'essentiel : la lecture de code coûte 10 à 50 k par session |
| Claude écrit des intentions (« gros plan, contre-plongée, sujet à gauche »), jamais de coordonnées de caméra | supprime les tours de correction de cadrage (3 tours sur « bunker ») |
| Contrôle automatique d'abord, regard de Claude ensuite, seulement sur les plans signalés | ≈ 5 k au lieu de 15-20 k par contrôle |
| Images lues à 120-160 px, en planches ; zoom sur un seul plan en cas de doute | déjà appliqué |
| Plafond d'itérations par asset (3) puis question | borne le pire cas |
| Une session par vidéo, état dans `state.json` | évite le contexte qui enfle |
| Jetons comptés par production et par asset (`jetons.py` étendu) | permet de vérifier que le coût marginal baisse |

Budget cible par vidéo [H, confiance moyenne] : 35-60 k jetons quand le catalogue couvre la vidéo ; + 5-10 k par asset simple manquant, + 15-25 k par système ou opération nouvelle. Le critère de rentabilité : **le coût moyen par vidéo doit baisser d'une vidéo à l'autre**. Si ce n'est pas le cas après 5 vidéos, l'architecture a échoué sur son objectif principal.

### 7.2 Temps machine
- Budgets de scène contrôlés : appels de dessin < 300, triangles < 1,5 M en aperçu [H, seuils à calibrer en phase 0].
- Instanciation obligatoire au-delà de 10 copies (foules, arbres, fenêtres).
- Simulations cuites une fois, réutilisées par tous les plans.
- Aperçu dans le cloud, final sur GPU dès que possible.
- Cache par dépendance : une correction ne refait que les plans touchés.

---

## 8. Plan de développement progressif

Chaque phase a un livrable visible, un test automatique et un critère chiffré. On ne passe à la suivante que si le critère est atteint.

| Phase | Contenu | Test | Critère de réussite |
|---|---|---|---|
| **0. Fondations** | `engine/` unique (L0-L4 séparés, `scenes*.js` hors du chemin de production) ; schéma JSON du monde et des plans + validateur ; format d'asset + cache par empreinte ; catalogue généré ; dépendances par plan ; un seul système de personnage (direction B) | rerendre les 58 plans de « bunker » depuis la nouvelle structure ; retoucher une coiffure | images identiques à l'ancienne version (écart SSIM > 0,99) ; la retouche ne refait que les plans qui contiennent cette coiffure |
| **1. Recettes géométriques (C1, C13)** | ≈ 20 opérations, points d'attache, profil de style, contrôle d'asset, vignettes, reconnaissance à l'aveugle | **10 objets jamais vus**, écrits par Claude en recettes seules : montgolfière, fusée, Arc de Triomphe, tour Eiffel, voiture, bateau, pont, sous-marin, lampadaire, château fort simple | ≥ 8/10 sans modification du moteur ; ≥ 8/10 reconnus à l'aveugle ; < 8 k jetons par objet en moyenne |
| **2. Cadrage et placement (C2, C3)** | résolveur de caméra par intention, placement par contraintes, suppression des `cams` nommées | réécrire 20 plans de « bunker » en intentions seules | zéro erreur QA ; sujet entre 15 et 60 % de la hauteur selon l'échelle de plan ; 0 tour de correction manuel |
| **3. Nature (C5, C6, C12)** | terrain, ciel par heure, eau analytique, végétation instanciée, préréglages d'ambiance | 3 images : montgolfière dans les montagnes, village dans une vallée, ville sous-marine | ta validation visuelle ; < 2 s par image en aperçu cloud |
| **4. Architecture et échelle (C7)** | grammaire de bâtiments, kits de modules, villes instanciées | ville de 200 bâtiments, cathédrale, château | < 300 appels de dessin ; rendu aperçu < 3 s/image ; 3 villes différentes par simple changement de graine |
| **5. Mouvement (C4, C8, C9)** | monde persistant, chronologie, courbes, véhicules, squelette en données, cinématique inverse | fusée qui décolle (trajectoire), personnage qui escalade (prises), montgolfière qui dérive filmée sous 3 angles | erreur de contact main/prise < 3 cm ; même instant identique dans les 3 plans |
| **6. Effets et physique (C10, C11)** | particules cuites, feu et fumée stylisés, météo, Rapier, fragmentation | pont qui s'effondre en 4 plans ; décollage avec fumée ; pluie de nuit | image t rendue dans 2 processus différents = même empreinte de pixels ; effondrement jugé crédible par toi |
| **7. Réalisateur automatique** | analyse de la vidéo de référence → monde + plans + liste d'assets manquants → construction → images clés → validation | 3 vidéos de genres différents, de bout en bout | 0 ligne de code moteur écrite ; jetons et temps mesurés ; coût de la 3ᵉ vidéo < coût de la 1ʳᵉ |

Ordre justifié : les phases 0 à 2 ne produisent presque rien de spectaculaire, mais sans elles chaque capacité suivante serait encore un module ad hoc de plus. Les phases 3 à 6 sont permutables selon les vidéos que tu veux faire en premier.

Durée [H, confiance faible] : phase 0 et 1 en 2 à 4 sessions chacune ; l'ensemble en 15 à 25 sessions. Ce qui la ferait varier : le nombre de tours de validation visuelle par phase.

---

## 9. Décisions à prendre par toi

1. Adopter le banc de généralité de 30 scènes comme définition de l'objectif (je propose la liste en phase 0).
2. Choisir le système de personnage unique (je recommande `b/perso.js`, le plus récent et le plus testé).
3. Accepter le rendu final sur ton GPU (ou payer un GPU cloud) : sans cela, les scènes complexes (ville, forêt) coûteront plusieurs secondes par image.
4. Autoriser la sortie des 147 Mo d'images de test de git et choisir le stockage des fichiers Blender.
5. Valider l'ordre des phases 3 à 6 selon les prochaines vidéos visées.
