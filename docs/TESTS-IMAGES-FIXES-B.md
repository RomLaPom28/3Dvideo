# Tests d'images fixes, direction B « 3D simplifiée »

Date : 16/12/2026. Environnement : three.js 0.187, Chromium sans écran (rendu logiciel), tout piloté par `node`. Aucune vidéo, aucune animation, charte inchangée.

## Reproduire

```bash
cd stylestills && node b.mjs all            # 153 images + paramètres -> out/b/<id>.jpg / .json
python3 tests/planches_b.py                 # planches + rapport -> deliveries/tests_images_fixes/
python3 tools/jetons.py 2026-12-16T13:16:49Z 2026-12-16T14:20:00Z   # jetons sur un intervalle
```

Une image : `node b.mjs p3_table`. Un groupe : `node b.mjs 'p2_gp_*'`.

## 1. Planches (deliveries/tests_images_fixes/)

| Planche | Contenu |
|---|---|
| 1a_rotations | 5 morphologies × face / 3-4 / profil / dos |
| 1b_coiffures_1, 1b_coiffures_2 | 9 coiffures × 4 angles |
| 1c_vetements | 6 vêtements × 3 angles |
| 1d_visage_profil | visage plaqué avec et sans « triche » vers la caméra |
| 2a, 2b, 2c | 12 expressions en gros plan, en plan moyen, puis sur 5 morphologies |
| 3_scenes | 2 qui discutent, 3 à table, 5 dans une pièce, épaules (2 variantes), objet, assise |
| 4a_decors, 4b_matieres | cuisine, salon, rue, chambre, rue de nuit, chambre de nuit ; 6 matières × 3 lumières |
| 5a, 5b | 6 valeurs de plan en 9:16 ; jour / intérieur / nuit, distances 3 à 13 m, groupe serré |
| 6_personnage_supplementaire | Yasmine, créée par une seule fiche de données |
| planche_defauts_1 | images avec erreur, défauts encadrés |
| rapport.md | tableau des 153 tests : erreurs, alertes, temps, taille des visages |

Badge sur chaque vignette : ✓ = contrôle automatique sans remarque, « n E · m A » = erreurs / alertes.

## 2. Défauts constatés

Contrôle automatique final : 153 images, **1 erreur, 31 alertes, 131 images sans remarque**. Les défauts suivants combinent le contrôle automatique et la relecture visuelle des planches.

| # | Défaut | Où | Gravité |
|---|---|---|---|
| D1 | Le bras passé sur l'épaule opposée traverse la grosse tête du partenaire (37 %) | p3_epaule_loin | bloquant pour ce geste |
| D2 | Les groupes en 9:16 laissent 40 à 50 % de l'image en sol ou plafond, personnages petits | p3_discussion, p3_table, p3_cinq | fort (composition) |
| D3 | La pose assise se lit mal en vue de 3/4 : la table coupe le corps, la chaise est cachée, on croit le personnage debout | p3_assis | moyen |
| D4 | Objet tenu peu lisible quand il est petit (tasse de Malo) | p3_objet | moyen |
| D5 | Coiffure « chauve » : les touffes grises latérales ressemblent à des taches en profil et de dos | 1b chauve | moyen, à redessiner |
| D6 | Les coiffures se lisent comme des casques en 3/4 et profil (volume fermé, bord net sur le front) | 1b, 1a | moyen, choix de style |
| D7 | Dégoût se lit plutôt comme « moquerie » (langue tirée) | p2_gp_degout | faible |
| D8 | Personnage en costume gris peu détaché des fonds gris ou verts (ΔE 7 à 14) | p3_cinq, p3_table, p3_objet, p5_foule | faible, réglable par la palette |
| D9 | Têtes tangentes et personnage à 28 % visible dans le groupe serré 9:16 | p5_foule_9x16 | moyen |
| D10 | Bande sombre de plafond en haut des intérieurs cadrés larges | 3_scenes, 4a | faible |
| D11 | Hugo (adulte mince) mesure 2,07 m pour 3,7 têtes : trop grand à côté des autres | 1a | faible, réglage de fiche |

Corrigés pendant les tests (détectés par le contrôle) : canapé et casseroles flottants, dossier de banc sans appui, mobilier de rue posé sur la chaussée, parquet à bandes noires, pieds d'adultes dans le vide sur les chaises, canne sous le sol, Inès dans le lit, têtes coupées dans les scènes de groupe.

## 3. Limites de la méthode

1. **Le contrôle automatique ne juge pas l'esthétique.** Il trouve les collisions, flottements, coupes, visages trop petits et contrastes faibles. Il ne voit ni une expression ratée (D7), ni une composition vide (D2), ni une pose illisible (D3). Une relecture humaine des planches reste nécessaire. Confiance élevée.
2. **Le 9:16 contraint les groupes.** Au-delà de 2 personnages côte à côte, il faut étager en profondeur ou couper les corps. Le cadrage automatique actuel privilégie « tout le monde en entier », ce qui produit D2.
3. **Visage plaqué sur la sphère.** Il exige une rotation de triche (0,35) vers la caméra en 3/4 et en profil. Sans elle, le profil est illisible (planche 1d). Avec elle, un vrai profil strict n'existe plus.
4. **Grosses têtes et contacts.** Tout geste qui passe près d'une tête (bras sur l'épaule opposée, embrassade, chuchotement) entre en collision. Il faut des poses dédiées, pas une cinématique générique.
5. **Jambes courtes et mobilier réel.** Les proportions (2,4 à 3,7 têtes) obligent à adapter l'assise et la table (échelle mobilier réduite) ; les enfants ont les pieds dans le vide.
6. **Contours par coque inversée.** Propres sur les volumes simples, ils gribouillent quand beaucoup de pièces se croisent (mèches, pointes). D'où les coiffures en volumes fermés, et donc D6.
7. **Temps de rendu.** 17 s par page en médiane (construction 1,4 s, rendu 8,6 s, contrôle 4,2 s) en rendu logiciel ; 6,3 s par image avec 3 rendus en parallèle. Correct pour des fixes, lourd pour de la vidéo (non testé, à mesurer avant toute décision).

## 4. Corrections nécessaires avant production

Par ordre de priorité, rien n'est appliqué à la charte sans votre validation :

1. **Cadrage de groupe** : ajouter un mode « plan américain » (coupe à mi-cuisse) pour 3 personnages et plus, et refuser automatiquement une image où le sol ou le plafond dépasse 35 % (règle à ajouter au contrôle). Corrige D2, D10.
2. **Poses de contact dédiées** : bras sur l'épaule proche seulement, ou main sur le dos ; interdire la main sur l'épaule lointaine. Corrige D1.
3. **Assise** : caméra imposée de face ou à 3/4 côté libre, table jamais entre caméra et bassin. Corrige D3.
4. **Coiffures** : refaire « chauve » (couronne continue au lieu de touffes) ; tester une frange découpée sur le front pour casser l'effet casque. Corrige D5, D6.
5. **Dégoût** : remplacer la langue par une bouche tordue et un nez plissé. Corrige D7.
6. **Palette** : règle « écart ΔE ≥ 15 entre vêtement et fond » appliquée au choix des couleurs de décor par scène. Corrige D8.
7. **Fiche Hugo** : réduire la jambe pour rester sous 3,3 têtes. Corrige D11.
8. **Proposition de charte** (à valider) : triche visage 0,35 ; ombrage cheveux 0,2 ; échelle mobilier réduite (assise 0,36 m, table 0,66 m).

## 5. Coût d'un personnage supplémentaire

Mesuré sur Yasmine (planche 6), créée après que le moteur était en place :

| Poste | Mesure |
|---|---|
| Données | 1 fiche de 5 lignes (≈ 350 caractères) : morphologie de base + ajustements, peau, coiffure, vêtement, couleurs |
| Code nouveau | aucun |
| Rendu | 7 images (4 angles + 3 expressions) : 121 s de calcul, ≈ 45 s avec 3 rendus parallèles |
| Contrôle | 7/7 images sans remarque |
| Jetons | 5 appels au modèle, 5 382 jetons de sortie, 7 866 écrits en cache, 1,75 M relus en cache |

Le poste dominant est le contexte relu (1,75 M), qui dépend de la longueur de la conversation plus que du personnage. Dans une session courte dédiée, il serait nettement plus bas (estimation : 10 à 20 fois moins, confiance moyenne, non mesuré).
Hors de ce cas simple, une coiffure ou un vêtement nouveau demande du code (estimé 30 à 60 min de travail assisté et 20 à 50 k jetons de sortie, confiance faible).

Coût total de cette phase de tests (de votre message à la livraison, ≈ 1 h) : 78 appels, 181 k jetons de sortie, 348 k écrits en cache, 19,4 M relus en cache.

## 6. Corrections après validation de la direction B (2e passe, 16/12/2026)

Planche de synthèse : `deliveries/tests_images_fixes/planche_validation_corrections.jpg` (`python3 stylestills/tests/planche_validation_b.py`, images « avant » lues dans git au commit 5acdc47).
Planches régénérées : 1a, 1b (×2), 1d (remplacée par `1d_visage_rotation`), 2a, 2b, 3, 5b. Les planches 1c, 2c, 4a, 4b, 5a et 6 n'ont **pas** été régénérées : elles montrent encore les anciennes coiffures et l'ancien visage glissant.
Contrôle automatique sur les 114 images refaites : 0 erreur ; alertes restantes : table et salon à 5 (vide 39 et 40 %), corps latéraux coupés à table, nuit et distances (inchangées).

| # | Correction | Code | Résultat mesuré |
|---|---|---|---|
| 1 | Groupes 9:16 : étagement en profondeur, plongée, plan américain (`cadrerGroupe` : `coupe`, `cotes: 'tete'`, têtes calées en haut) ; règle de contrôle « sol + plafond vides ≤ 35 % » | tests.js, controle.js | vide : discussion 18 %, objet 27 %, foule 26 %, épaules 28 %, table 39 %, salon à 5 : 40 % |
| 2 | Contact : `mainSurEpaule` (épaule proche, main hors de la sphère de la tête) ; épaule opposée abandonnée | perso.js | 3 variantes (face, 3/4, les deux) sans défaut |
| 3 | Assise : chaise libre, vue 3/4 côté ouvert ou presque profil ; contrôle par rayon caméra → bassin/genoux (meuble = alerte, sauf à table) | tests.js, controle.js | 2/2 sans défaut |
| 4 | Coiffures : calotte modelée (épaisseur effilée vers une ligne d'implantation : front, pattes, oreille, nuque), frange découpée en mèches, raie en sillon ; chauve = couronne continue festonnée | perso.js | 36 vues sans défaut |
| 5 | Dégoût : yeux plissés détournés, nez froncé, rictus asymétrique sur dents serrées, teint verdâtre | perso.js | — (jugement visuel) |
| 6 | Contraste : mesure restreinte aux pixels de vêtement ; `assurerContraste` éclaircit/assombrit le vêtement et refait le rendu tant que ΔE < 16 ; costume de Hugo bleu ardoise | controle.js, b.html, tests.js | ΔE min salon à 5 : 7 → 19 ; foule : 9 → 31 ; aucune correction automatique n'a été nécessaire après le changement de palette |
| 7 | Hugo : `ajuste { jambe 1,95, tronc 2,25, bras 2,05 }` | tests.js | 2,07 m / 3,7 têtes → 1,77 m / 3,17 têtes |
| 8 | Visage vers la caméra : la tête entière tourne (50 % de l'écart, 0,6 rad max), pupilles compensées ; l'ancien glissement du calque reste disponible (`methode: 'glisse'`) | perso.js | grille 3 méthodes × 6 angles (planche 1d) |

Limite géométrique (point 1) : en 9:16, le recul est fixé par la largeur des têtes. Le cadre ne se remplit que si la largeur des têtes reste sous ≈ 0,56 × la hauteur utile (des têtes à la coupe). Trois personnes assises à une table ou cinq sur un canapé dépassent ce rapport ; la plongée forte (testée à 44°) rapproche du seuil mais écrase la scène en vue de dessus. Options restantes : couper partiellement une tête en bord de cadre, ou découper la scène en deux plans.
