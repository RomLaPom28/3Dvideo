# Diagnostic et proposition de méthode hybride (16/12/2026)

Statut : **proposition, rien n'est modifié dans le moteur.** À valider avant le prototype.

Sources : les 3 vidéos @novembreville fournies (6945, 6946, 6947 : ce sont les mêmes que dans `ANALYSE-REFERENCES-novembreville.md`, qui en étudiait la narration ; ce document étudie la fabrication). Méthode : détection des coupes (ffmpeg, seuil 0,3), une image par plan sur planche, images en pleine résolution, bandes de 6 images à l'intérieur des plans longs pour lire le mouvement. Comparaison avec `deliveries/etude_da/`, `deliveries/test_moteur/` et le code de `stylestills/`.

Convention : **[F]** = fait observable sur les images ; **[H]** = hypothèse, avec confiance.

---

## 1. Analyse des trois vidéos

### 1.1 Mesures
| | 6945 | 6946 | 6947 |
|---|---|---|---|
| Durée | 2:43 | 2:32 | 2:45 |
| Plans détectés (coupes franches) | 88 | 71 | 91 |
| Durée médiane d'un plan | 1,5 s | 1,6 s | 1,4 s |
| Plan le plus long | 10,1 s | 9,2 s | 5,4 s |

[F] Le détecteur sous-compte : plusieurs « plans » de 5 à 7 s contiennent en réalité 2 ou 3 plans liés par **fondu enchaîné** (6946 plan 10, 6945 plan 83, la voiture de 6946). Le rythme réel est donc plus rapide que 1,4 s.

### 1.2 Personnages
- **Proportions [F]** : tête ronde sans cou, posée sur un corps en trapèze (manteau évasé) ; bras en tubes fins, mains rondes sans doigts ; jambes en tubes fins, chaussures en boules. Enfant ≈ 2,3 têtes de haut, adulte ≈ 3 à 3,5 têtes (la différence vient presque uniquement des jambes). La tête de l'enfant est aussi large que son corps.
- **Les personnages sont en 3D [F, confiance ≈ 90 %]** : l'hélice du chapeau (6947, plan 10) tourne avec un raccourci de perspective ; une tête penchée montre le dessus du chapeau et un visage écrasé en bas ; les vues de trois quarts (banc, étreinte) déplacent les traits du visage sur la sphère et font apparaître l'oreille. Une marionnette 2D ne produirait pas ces raccourcis.
- **Visage [F]** : traits 2D posés sur la sphère (texture ou décalcomanie). Yeux = ovales blancs à contour noir épais, grosse pupille noire à **deux reflets** (un grand en haut, un petit en bas) ; sourcils courts et épais ; bouche minuscule (trait, arc, zigzag pour l'angoisse, « o ») ; joues roses en ellipses floues ; larme bleue à contour ; yeux fermés en arcs « ^^ » ; lunettes = deux anneaux noirs très épais. Les traits sont placés **sous** le centre de la tête, front très dégagé.
- **Cheveux [F]** : volumes fermés à contour, couleur unie : nuage de lobes (héros), chignon = boule sur calotte, carré à frange, calotte courte, chauve à touffes latérales, couvre-chefs (chapeau de paille, bonnet à hélice). Les lobes ont des contours intérieurs.
- **Vêtements [F]** : peu de pièces, très lisibles : manteau à boutons (boutons = disques plats), écharpe rayée qui pend, pull à col roulé, gilet, robe évasée. Aucun pli, aucune texture.
- **Matériaux et contours [F]** : personnages et objets « héros » (cloche, voiture, horloge, gilet en insert) sont en **aplats sans ombrage visible**, contour noir épais et régulier (≈ 5 % du rayon de tête), contours intérieurs (bras devant le corps, mèches). Ombres portées des personnages sur le sol faibles ou absentes.
- **Animation [F]** : minimale. Poses tenues, légers balancements, clignements, direction du regard, changements d'expression nets, changement de pose d'un plan à l'autre, cycle de marche simple, bras levés. Gags par **apparition d'objets** (bouquets puis bijoux qui surgissent, confettis), **icônes flottantes** (« ? », notes de musique), larmes.

### 1.3 Décors et accessoires
- [F] Décors 3D éclairés « physiquement » : lumière indirecte douce, coins assombris, ombres floues, une source chaude motivée (suspension, fenêtre, lampadaire). Palette sourde (gris-vert, beige, ardoise, bois). Brouillard en extérieur, feuilles mortes qui tombent, pluie.
- [F] Flou d'arrière-plan fort dans les gros plans.
- [F] Inserts plein écran en **2D graphique** : lettre manuscrite, copies notées, classement, panneau « Merci pour tout » ; la caméra les balaie lentement.
- [H, 70 %] Décors faits avec un moteur à éclairage global (Eevee ou Cycles de Blender, ou équivalent). Rien sur les images ne permet de nommer le logiciel ; seule la qualité de lumière indirecte indique un rendu « physique » ou une lumière précalculée.

### 1.4 Caméra et plans
- [F] Caméra frontale, à hauteur d'yeux, sujet centré. **Presque chaque plan a un lent travelling avant** (≈ 10 à 25 % de grossissement sur la durée du plan). Quelques panoramiques sur les documents. Peu de mouvements complexes.
- [F] Transitions : coupe franche dans la grande majorité ; fondu enchaîné pour les ellipses temporelles et les souvenirs.
- Répartition des plans (estimation visuelle sur les planches, ±10 points) : gros plans visage 25-35 %, plans moyens à 1-3 personnages 30-40 %, plans larges d'établissement 10-15 %, inserts objet ou document 15-20 %.

### 1.5 Réutilisation
- [F] Même héros dans les 3 vidéos (manteau bleu, écharpe rouge, cheveux noirs bouclés), même boulangère, même maîtresse, même rouquin.
- [F] Mêmes lieux d'une vidéo à l'autre : rue aux façades identiques, cimetière (même tombe, seuls le nom et le portrait changent : ROSE, GASTON, BERNARD, MAMAN), boulangerie, école, cuisine (même implantation, calendrier 30 ou 27, couleurs changées).
- [F] Figurants = même gabarit avec coiffure, peau et couleur de manteau changées. Salles de classe = un pupitre répété.
- [H, 80 %] Une bibliothèque de personnages riggés, de poses et de lieux, assemblée plan par plan. Le coût marginal d'une vidéo est surtout l'écriture, la voix et le montage.

### 1.6 Ce qui est commun aux trois
Grammaire visuelle constante : personnages 3D en aplats à contour sur décors 3D à lumière douce, visage 2D sur tête ronde, caméra frontale à travelling avant, plans de 1 à 2 s, inserts 2D, gags par apparition d'objets et d'icônes, mêmes personnages et lieux. **La qualité vient du dessin des assets (silhouettes, visages, palette) et de la lumière des décors. L'animation est pauvre et ça ne se voit pas.**

---

## 2. Analyse technique : notre moteur face à la référence

### 2.1 Ce que le moteur sait déjà faire (à garder)
| Capacité | Où | Valeur |
|---|---|---|
| Ingest (coupes, transcription au mot, planche), voix, sous-titres, mixage | `tools/historia.py` | indépendant du rendu, garde toute sa valeur |
| Plan de tournage en données, cache par plan, rendu parallèle | `story.json`, `render_shots.mjs` | bonne base |
| Visage 2D paramétrique sur tête 3D, expressions mélangeables | `charte.js` | **bonne approche**, c'est celle de la référence ; c'est le dessin qui pèche |
| Couche « vie » : clignements, saccades, regard qui suit, respiration | `director.js` / `actors.js` | utile, au-dessus de ce que fait la référence |
| Contour par coque inversée, option largeur constante | `lib.js` | suffisant |
| Personnages en aplats composés au-dessus d'un décor flou | `da/etude.js` (approche B) | technique validée |
| Mouvements de caméra `push`, `pull`, `pan`… | `director.js` | suffisant |

### 2.2 Ce qui manque réellement
1. **Des assets dessinés** : silhouettes de cheveux (lobes, chignon, frange), vêtements (manteau évasé, écharpe qui pend, col roulé), mains et chaussures. Aujourd'hui : capsules, sphères et profils tournés.
2. **Une lumière de décor de qualité** : sans éclairage global, l'AO en temps réel imite la référence sans l'atteindre, et coûte 4,9 s par image sur le CPU du cloud.
3. **Des objets « héros »** dans le style des personnages (aplats + contour) pour les inserts.
4. **Des inserts 2D** (lettre, copie, classement) : gabarits graphiques réutilisables.
5. **Une bibliothèque de gags** : apparition d'objet avec rebond, icônes flottantes, confettis, larme qui coule.
6. **Des transitions** : fondu enchaîné, traitement « souvenir ».
7. **Une grammaire de plans fermée** : le `story.json` actuel contient des coordonnées de caméra écrites par Claude (`"cam": [[0.6,1.65,3.4],…]`), ce qui coûte des tokens et des allers-retours.

### 2.3 Ce qui est insuffisant dans l'approche procédurale actuelle
- **Plafond de forme** : three.js n'offre que des primitives et des profils. Pas de subdivision, de biseau, de booléens, de métaboules ni de courbes à épaisseur. D'où les têtes « casque », les corps en cloche, l'écharpe absente.
- **Le code est la source de vérité de l'asset** : chaque correction visuelle passe par Claude (modifier le code, rendre, regarder, recommencer). C'est cher en tokens et ça plafonne vite. Personne ne peut retoucher un personnage à la main.
- **Décors construits en code plan par plan** (`scenes*.js`, 3 400 lignes ; `sets.js`) : chaque lieu coûte 10 à 25 k tokens et reste au niveau « primitives ».
- **Post-traitement en compensation** (bloom, ACES, liseré, mesure d'exposition) : il corrige des problèmes de lumière que la référence n'a pas, puisque ses personnages ne sont pas éclairés.

### 2.4 Ce qui gagne à être modélisé individuellement
Personnages (corps par gabarit, têtes), coiffures, tenues, objets héros, modules de décor (façade, fenêtre, porte, meuble, pupitre, comptoir). Ce sont des éléments vus en gros plan, réutilisés des dizaines de fois : un soin initial est rentabilisé.

### 2.5 Ce qui peut rester généré par code
Assemblage des lieux à partir de modules (rangées de pupitres, rue de façades recolorées), variations de figurants (couleurs, coiffure, tenue), textures simples (papier peint à pois, damier, parquet), parties de visage (vectorielles, paramétriques), inserts 2D (HTML/SVG), particules (feuilles, pluie, confettis), caméra, transitions, couche « vie ».

### 2.6 Assets et systèmes réutilisables
Squelette commun (mêmes noms d'os pour enfant, adulte, âgé) → toute pose et toute animation sert à tous les personnages. Kit de coiffures et de tenues interchangeables. Bibliothèque de parties de visage. Kit de modules de décor. Gabarits d'inserts. Grammaire de 6 types de plans.

---

## 3. Diagnostic

1. **Le problème est la fabrication des assets, pas le moteur de rendu.** L'étude DA l'avait montré (B ≫ C avec le même moteur). Les 3 vidéos le confirment : la référence a une animation plus pauvre que la nôtre, mais des formes et une lumière bien meilleures.
2. **Générer la géométrie en three.js est une impasse pour la qualité.** On peut continuer à générer par code, mais avec un outil de modélisation (Blender : subdivision, métaboules, courbes, biseaux) et en gardant le fichier produit comme source de vérité, retouchable à la main.
3. **Les personnages de la référence ne sont pas éclairés.** La lumière ne concerne que les décors, qui sont fixes : on peut donc **précalculer** leur lumière une fois par lieu (cuisson de lightmaps) au lieu de la calculer à chaque image. C'est l'argument central de l'architecture proposée.
4. Ce que nous avons construit de bon (chaîne de données, voix, sous-titres, cache, couche « vie », visage paramétrique) est indépendant de ce changement.

---

## 4. Améliorations nécessaires (par ordre d'impact visuel)
1. **Fiche modèle** du héros et de 2 gabarits (enfant, adulte, âgé) : proportions chiffrées, palette, coiffure. Personnage original : **ne pas cloner Félix** (manteau bleu + écharpe rouge + cheveux noirs bouclés), ni la cuisine de la référence.
2. **Visage v2** : parties vectorielles (SVG) dessinées avec soin, 15 à 20 expressions, lisibles en plan large.
3. **Personnages modélisés** sous Blender (forme, coiffures en volumes fermés, tenues), squelette commun, matériau plat + contour.
4. **Décors modulaires à lumière cuite** (Cycles), exportés en glTF.
5. **Grammaire de plans** (6 types) + travelling avant par défaut + fondu enchaîné.
6. **Bibliothèques** : poses (≈ 15), gags (apparition, icônes, larmes, confettis), inserts 2D.

---

## 5. Outils et techniques recommandés
| Besoin | Outil | Pourquoi | Confiance |
|---|---|---|---|
| Modéliser, rigger, cuire la lumière | **Blender**, piloté par scripts Python (`bpy`) et retouchable à la main | gratuit, scriptable par Claude, outils de forme absents de three.js ; Cycles tourne sur CPU sans GPU | forte |
| Format d'échange | **glTF (.glb)** : maillage, squelette, clips d'animation, lightmap | lu nativement par three.js, déjà en place | forte |
| Rendu des plans | **three.js** (existant) : décor non éclairé + lightmap, personnages en aplats + contour | rapide sur le CPU du cloud (plus d'AO ni d'ombres en temps réel), garde toute la chaîne | moyenne (≈ 65 %), à mesurer au prototype |
| Visage | parties **SVG** composées sur un canevas, appliqué comme texture de tête | même principe que la référence, Claude écrit bien du SVG, planche de contrôle bon marché | forte |
| Inserts 2D | gabarits **HTML/SVG** rendus en image | texte réel, polices, zéro modélisation | forte |
| Voix, sous-titres, mixage | existant (`historia.py`, ffmpeg) | inchangé | forte |

Alternative à garder en tête : **tout faire dans Blender** (assemblage et rendu Eevee). Plus fidèle a priori, mais Eevee demande un GPU : le rendu final se ferait sur ton PC et plus dans une session cloud, et il faudrait porter le réalisateur et la couche « vie » en Python. Je ne la recommande que si le prototype montre un écart visible entre la lumière cuite dans three.js et un rendu Blender direct (la comparaison sort gratuitement de l'étape de cuisson).

À vérifier en premier : l'installation de Blender dans le cloud. `bpy` est disponible sur PyPI (5.3.1) ; la compatibilité avec le Python 3.13 du conteneur reste à tester (sinon un Python 3.11 via `uv`). `download.blender.org` n'est pas dans la liste des hôtes autorisés.

---

## 6. Architecture de production

```
library/                               ← les assets sont des FICHIERS, pas du code
  characters/<nom>.blend → .glb        maillage + squelette commun + matériau plat
  kit/hair/*.glb  kit/outfits/*.glb  props/*.glb
  faces/parts/*.svg  faces/expressions.json
  anims/poses.glb                      clips sur le squelette commun
  sets/<lieu>.blend → .glb             lightmap cuite + places.json (emplacements, axes de caméra)
  inserts/*.html                       lettre, copie, classement…
  catalog.json                         SEULE chose que Claude lit pour écrire un story.json
tools/
  assets.py   (bpy)  : construit / exporte / cuit un asset, une fois
  historia.py        : ingest, voix, sous-titres, mixage (inchangé)
stylestills/src/runtime/ (three.js) : chargeur glb, visage SVG, grammaire de plans, couche vie, rendu
productions/<id>/story.json
```

Un plan dans `story.json` ne contient que des intentions :
```json
{"t": 12.4, "set": "cuisine", "shot": "gros_plan", "who": ["malo"],
 "pose": {"malo": "bras_ballants"}, "expr": {"malo": "triste"},
 "gag": "larme", "move": "push", "trans": "cut"}
```
Types de plans : `large`, `moyen`, `duo`, `gros_plan`, `insert_objet`, `insert_doc`. Le réalisateur calcule la caméra depuis `places.json` du lieu.

Coût en tokens visé par vidéo (lieux et personnages existants) : ≈ 35 à 60 k, comme dans `PIPELINE-HISTORIA.md` §7. Un nouvel asset coûte une fois : il entre au catalogue.

Ce qui disparaît : `rig.js` (corps en primitives), `hair()`, `sets.js`, `scenes*.js`, la mesure d'exposition, le bloom, le liseré et l'ACES sur les personnages.

---

## 7. Prototype de validation

Objectif : prouver la qualité sur **un personnage, un lieu, 3 plans**, avant d'industrialiser.

| Étape | Contenu | Critère de réussite |
|---|---|---|
| P1 Faisabilité | Blender headless dans le cloud ; un glb riggé chargé dans three.js avec contour | rotation à 360° sans défaut de contour ; temps d'installation et de cuisson mesurés |
| P2 Personnage | héros original : corps enfant, coiffure en lobes, tenue avec écharpe ; 6 poses sur squelette commun | planche face / trois quarts / dos à côté de silhouettes de référence ; ta validation |
| P3 Visage v2 | parties SVG, 12 expressions | planche à 3 échelles (gros plan, moyen, large) : expressions lisibles même en plan large |
| P4 Lieu | une cuisine originale en modules, lumière cuite dans Cycles | planche : même cadrage en three.js cuit et en Cycles direct ; écart invisible sur téléphone |
| P5 Séquence | 8 s depuis un `story.json` : plan large → plan moyen avec gag → gros plan triste, travelling avant, fondu, voix et sous-titres | rendu cloud **< 1,5 s par image** (actuel : 4,9 s) ; story.json écrit sans aucune coordonnée |
| P6 Réutilisation | 2ᵉ personnage obtenu par le kit (autre coiffure, tenue, couleurs) | moins de 15 min et moins de 10 k tokens |

Livrables : planche comparative référence / prototype par type de plan, vidéo de 8 s, mesures (temps de rendu, tokens).
Ce qui ferait abandonner la piste three.js : si P4 montre un écart visible entre cuisson et rendu direct, on passe au rendu Blender complet (rendu final sur ton PC).
