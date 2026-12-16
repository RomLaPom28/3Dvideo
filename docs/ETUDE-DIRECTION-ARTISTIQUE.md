# Étude de direction artistique (16/12/2026)

Statut : **expérience, en attente de validation**. La charte (`CHARTE-GRAPHIQUE.md`) n'est pas modifiée.
Planche : `deliveries/etude_da/planche_comparative.jpg` (Référence | A | B | C × 3 situations). Images seules : `deliveries/etude_da/*.png`.
Code : `stylestills/src/da/etude.js`, page `stylestills/da.html`, rendu `node stylestills/da.mjs [situations] [A,B,C]`, planche `stylestills/tests/planche_da.py`.

## 1. Ce qui fait la qualité de la référence (mesuré sur 87 plans)

| Critère | Référence | HISTORIA actuel (C) |
|---|---|---|
| Proportions | ≈ 2,8 têtes de haut (adultes jusqu'à 3,5). Manteau en trapèze évasé, jambes et bras fins, pas de cou | ≈ 2,2 têtes, corps en cloche trapu, membres épais |
| Tête | cercle parfait, presque toujours de face ; cheveux = petits volumes posés sur le crâne, **front très dégagé** | casque de cheveux qui descend jusqu'aux sourcils (effet champignon) |
| Yeux | grands (≈ 0,2 R de large, ovales verticaux), **sous le centre** de la tête, grosse pupille (≈ 65 %) à deux reflets | plus petits, plus hauts, pupille plus petite |
| Sourcils, bouche | sourcils courts et épais, très mobiles ; bouche minuscule et basse ; tristesse = bouche en zigzag | comparable, mais traits plus fins |
| Contours | noirs, épais (≈ 5 % du rayon de tête), réguliers, aussi à l'intérieur (mèches, bras devant le corps) | idem en largeur, mais le volume éclairé dilue leur effet |
| Ombrage des personnages | **quasi nul** (≈ 5 % d'écart entre lumière et ombre) | toon à rampe, reflets brillants sur les cheveux, liseré |
| Palette | sourde : gris-vert, beige, ardoise ; vêtements en primaires assourdies ; héros à peau blanche | saturée (orange vif, violet), contraste ACES |
| Matériaux | personnages : aplats ; décor : mat, sans reflets | cheveux texturés à reflet, corps « plastique » |
| Éclairage | décor seulement : lumière indirecte douce, occlusion ambiante, ombres floues ; une source chaude motivée (lampe, fenêtre) | idem pour le décor, mais les personnages réagissent aussi (bloom, liseré, ombres) |
| Décors | 3D simple, chanfreins, peu d'objets mais lisibles (calendrier, cadre, lampe) | même approche, au même niveau |
| Composition | frontale et centrée, à hauteur d'yeux ; gros plans très serrés (la tête remplit la largeur) ; arrière-plan flou | plus d'angles en plongée/contre-plongée, plus de vide |
| Expressions | tout passe par les yeux et les sourcils, lisibles même en plan large | lisibles en gros plan, perdues en plan large (yeux trop petits) |

Comment la référence est probablement faite (confiance ≈ 70 %) : **personnages 3D** (on voit les mèches en volumes et les têtes de trois quarts) **à ombrage quasi plat + tracé de contour** (type Line Art de Blender), dans **des décors 3D éclairés normalement** (Eevee). C'est exactement l'approche B. Ce qui ferait baisser cette confiance : un plan où un personnage tourne sans que ses volumes changent (ce serait alors de la 2D découpée).

## 2. L'expérience

Mêmes trois personnages HISTORIA (Malo au gilet orange, Inès, Gérard), mêmes décors (cuisine, place), mêmes places et mêmes caméras dans les trois approches. Aucun élément de la référence n'est repris (personnages, textes, compositions précises).

- **A. 2,5D** : personnages dessinés en 2D (vectoriel), posés en cartes dans le décor 3D ; décor en aplats toon à 3 tons, traits nets détectés à l'écran, couleurs plus franches.
- **B. 3D simplifiée** : même squelette `rig.js`, proportions et visage de l'étude, **personnages non éclairés** (aplats) à contour ; décor 3D inchangé (AO, ombres floues) ; personnages composés au-dessus du décor pour que l'AO ne les salisse pas.
- **C. Moteur actuel** : personnages et visages de la charte v1, toon éclairé, liseré, AO, bloom, ACES, exposition mesurée.

Les gros plans ont tous le même flou d'arrière-plan (calque décor flouté, personnage net au-dessus).

## 3. Lecture des résultats

1. **L'écart vient du dessin des personnages, pas du moteur.** B utilise le même moteur que C (three.js, même rig, mêmes décors) et se rapproche nettement de la référence. Les trois changements qui comptent : proportions (tête/corps), visage (yeux grands et bas, front dégagé), personnages en aplats.
2. **B est l'approche la plus fidèle** : c'est la recette supposée de la référence, et elle garde tout ce qui existe (rig, poses, marche, regard, clignements, caméra). Coût : surtout du réglage de données (fiches de proportions, visage, matériau des personnages).
3. **A donne l'image la plus propre**, mais chaque angle et chaque pose doit être dessiné en 2D : c'est un nouveau système d'animation (hors périmètre demandé). Le décor en toon à traits s'éloigne de la référence (plus « bande dessinée », moins doux).
4. **C n'atteindra pas la référence par réglage de rendu** : le volume éclairé, les cheveux brillants et les proportions trapues sont la signature du moteur actuel. Pour s'approcher, il faudrait changer précisément ce que B change.

Recommandation : **B** (confiance ≈ 75 %). Ce qui me ferait changer d'avis : si vous préférez l'image plus graphique de A et acceptez de financer un système de personnages 2D.

## 4. Écarts qui restent entre B et la référence (à traiter si B est retenu)

- Cheveux : remplacer le casque par des volumes en lobes (boucles, chignon, mèches) avec contours intérieurs ; aujourd'hui Malo perd une partie de sa coiffure en piques.
- Ombrage : ajouter un très léger ombrage (≈ 5 %) aux personnages plutôt que l'aplat pur, comme la référence.
- Composition : cadrer plus serré (la référence met deux personnages plein cadre sur le banc ; notre plan extérieur laisse trop de décor).
- Palette : vêtements moins saturés (l'orange de Malo est le plus éloigné), décors extérieurs plus gris-bleu.
- Contour : légère variation d'épaisseur pour un trait moins mécanique.
- Vigilance juridique : notre cuisine (calendrier, cadre, suspension, carrelage en damier) est déjà très proche de celle de la référence. Ce sont des éléments génériques, mais pour une production publiée il faudra varier la composition et les objets.

## 5. Pour décider

1. Ouvrir `deliveries/etude_da/planche_comparative.jpg`, comparer chaque ligne à la colonne Référence.
2. Choisir A, B ou C (ou un mélange, par exemple B avec les décors de A).
3. Après validation seulement : intégrer les fiches de proportions et le visage de l'étude dans `charte.js` / `rig.js`, mettre à jour la charte, puis refaire un plan du test « bunker » pour vérifier le rendu en mouvement.
