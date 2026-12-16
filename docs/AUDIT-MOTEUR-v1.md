# Audit du moteur après l'aperçu « bunker » v1 (16/12/2026)

Aperçu refusé par l'utilisateur : la chaîne fonctionne, la qualité d'image ne suffit pas.
Méthode : images de l'aperçu en taille réelle, lecture du code qui les produit, recherche de la cause commune.

## 1. Défauts constatés → cause technique → portée

| # | Défaut visible | Cause dans le code | Plans touchés |
|---|---|---|---|
| P1 | Pansement du héros sur l'œil droit | `heroFace` place le pansement à des coordonnées fixes (0,44 ; −0,08) calculées pour l'ancien visage (`humanFace`, yeux à 0,33). Le visage de la charte a des yeux plus grands (0,27 ± 0,17) : l'œil droit s'étend jusqu'à 0,44. | tous les plans du héros (≈ 15) |
| P2 | « Barre noire devant les yeux » du roi | `kingFace` dessine des lunettes en bande fixe (−0,08 → 0,12), elles aussi calées sur l'ancien visage. Les yeux de la charte dépassent sous la bande. | roi (3 plans) |
| P3 | Cheveux en casque, anneaux noirs, éclats noirs vus de dos | Toutes les coiffures partent d'une **calotte ouverte** (sphère coupée) avec contour : l'intérieur de la coque inversée apparaît en noir dès qu'on voit le bord par dessous ou de dos. Le héros porte en plus une 2ᵉ calotte (héritée de `scenes5.hero`) basculée vers l'avant : bord droit au ras des sourcils. | tous les personnages |
| P4 | Visages « dessinés dessus » | Le calque du visage est en `MeshBasicMaterial` non éclairé : blancs des yeux et traits gardent la même luminosité quelle que soit la lumière (nuit, néon cyan, alarme rouge), alors que la peau dessous est éclairée. | tous les gros plans |
| P5 | Expressions figées | Le visage change seulement quand un plan le demande (`keys`), d'un coup. Aucun clignement, aucun mouvement d'yeux, aucune transition. | tous |
| P6 | Bunker 13 blanc, « 100 » illisible, halos | Chaque décor a ses intensités choisies à la main (projecteur à 90, plafonnier lumineux ×2,4, brouillard blanc), **sans mesure de l'exposition**. Le seuil du bloom (1,2) laisse baver toute surface claire. Le contrôle qualité existant (`qa.js` : surexposition, halo, yeux masqués) **n'est pas branché** sur la nouvelle chaîne. | 13, 100, néons du couloir, écrans |
| P7 | Nuits trop sombres, personnages qui se fondent dans le fond | Pas de lumière de découpe sur les personnages : en nuit, l'ombrage quasi plat ne sépare plus la silhouette du décor. Les zombies perdent leur vert sous les lumières colorées (lampadaires, alarme). | rue, hôpital, salle rouge |
| P8 | Personnages immobiles, caméra qui compense | Les acteurs n'ont que « marche » ou « pose fixe ». Aucun mouvement de repos (poids, tête, respiration visible), aucune orientation du corps vers la marche, changements de pose instantanés, aucun regard qui suit quelqu'un. | ≈ 40 plans |
| P9 | Interactions peu naturelles | Aucune primitive d'interaction : un zombie « poursuit » en glissant sur une ligne, sans saisir, sans réaction de la victime. | rue |
| P10 | Décors en primitives (bus, coupe, glace, salle) | Formes de base (boîtes, plans) en couleur unie, sans texture, sans usure, sans objets secondaires. La glace = boîte semi-transparente à contour noir. Les écrans de surveillance = icônes cyan identiques. | 7, 9, 20, 21, 34-35 |

## 2. Causes communes (structurelles)
1. **Accessoires et coiffures non rattachés au visage** : positions en dur, pas de zones réservées (yeux, bouche) → P1, P2, P3.
2. **Géométrie ouverte avec contour** : toute coque ouverte montre son intérieur noir → P3 (et ponctuellement ailleurs).
3. **Visage hors de l'éclairage** : calque non éclairé → P4, une part de P7.
4. **Aucune mesure de l'image** : ni exposition, ni contrôle qualité sur la chaîne vidéo → P6, P7.
5. **Animation sans couche « vie »** : pas de repos animé, pas de transitions, pas de regard, pas d'interaction → P5, P8, P9.
6. **Décors construits plan par plan** sans bibliothèque de matières (métal, verre, sol, plastique) → P10.

## 3. Corrections prioritaires et impact attendu
| Priorité | Correction (dans le moteur, pas plan par plan) | Impact |
|---|---|---|
| 1 | Accessoires ancrés sur les paramètres du visage (le pansement va sur la pommette sous l'œil, les lunettes entourent les yeux qu'elles cachent) ; suppression de la 2ᵉ calotte du héros | supprime P1, P2 partout |
| 2 | Coiffures en **volumes fermés** (sphère décalée vers l'arrière et le haut : la ligne des cheveux naît de l'intersection, courbe et au-dessus des sourcils) | supprime P3 dans toutes les coiffures |
| 3 | Visage éclairé comme la peau (même rampe), avec une légère émission pour rester lisible de nuit | intègre les visages à la scène (P4) |
| 4 | Couche « vie » automatique pour tout acteur : clignements à intervalles variés, petits mouvements des yeux, respiration, transfert du poids, transitions douces de pose et d'expression | P5, P8 sans écrire une ligne par plan |
| 5 | **Regard** : tête et yeux suivent une cible (acteur ou point), les yeux partent avant la tête ; corps orienté dans le sens de la marche, démarrage et arrêt progressifs | P8, P9 (les zombies regardent le héros passer) |
| 6 | Interaction « saisir » : le zombie tend les bras vers sa cible et l'atteint ; la victime trébuche et se débat | P9 |
| 7 | **Exposition mesurée** par plan (image clé analysée, réglage automatique visant une luminosité par ambiance : jour, nuit, intérieur), bloom à seuil plus haut, lueurs plafonnées, lumière de découpe sur les personnages ; contrôle qualité `qa.js` branché sur les images clés | P6, P7 dans tous les décors |
| 8 | Matières dessinées (métal riveté, peinture écaillée, givre, terre en strates) et modelage par profils (bus extrudé, bloc de glace biseauté et givré) ; écrans de surveillance qui montrent les vrais décors des bunkers (rendus une fois, puis réutilisés) | P10 |

## 4. Validation prévue
- Vidéo test de 17,7 s sur la voix réelle (39,8 → 57,5 s) : marche nocturne parmi les zombies, zombie qui saisit un habitant, gros plan zombie qui suit du regard, gros plan du héros, départ de la horde, hôpital, couloir intérieur, porte du bunker 100.
- Planche avant / après des décors refusés (bunker 13, porte 100, glace, bus, coupe, salle) en images clés.
- Mesures : temps et coût de rendu par image, avant / après.

## 5. État après corrections (moteur v2, 16/12/2026)

| # | Statut | Ce qui a changé dans le moteur |
|---|---|---|
| P1, P2 | corrigé | `charte.bandage(f, P)` et `charte.sunglasses(f, P)` : positions calculées depuis `eyeX/eyeY/eyeR`. 2ᵉ calotte du héros supprimée (`actors.js`, `scenes5.hero`). |
| P3 | corrigé | `hair()` : volumes fermés + `hairMat()` (mèches peintes, reflet en couronne, noir pur relevé). Mèches latérales du style `spiky` limitées à la nuque. |
| P4 | corrigé | `STYLE.litFace` : calque visage en `MeshToonMaterial` (même rampe que la peau) + émission 0,22. Activé par `director.js`, les images fixes historiques restent inchangées. |
| P5 | corrigé | `lifeOf(seed)` : clignements (60 ms / 110 ms, parfois doubles), saccades, transfert de poids, respiration, dérive de tête. Fondus pose (0,3 s) et humeur (0,25 s). |
| P6 | corrigé en grande partie | `meterExposure` (mesure par plan, médiane ou 90ᵉ centile selon l'ambiance, < 1,5 % brûlé, bornée ×0,6–×1,45), bloom seuil 1,6 / rayon 0,35, « 100 » en pochoir sur plaque, projecteur 90 → 45. Les lueurs du décor `coupe` brûlent encore. |
| P7 | corrigé | Liseré de contre-jour (`applyRim`) sur les personnages seulement ; cible nuit sur les sujets ; peaux zombies en verts saturés. |
| P8 | corrigé | `gaze` (acteur, point, `'cam'`, animable) : les yeux partent en 80 ms, la tête suit en 0,4 s avec 0,18 s de retard. Corps orienté vers la marche, rampes d'accélération (`ramp`), phase de marche liée à la distance (plus de glissement), fenêtre `go`. Caméra `follow`. |
| P9 | partiel | `follow` (un acteur accroché à un autre) + poses `saisie` / `agrippe` / `surprise`. Lisible en mouvement, la mise en place reste à régler plan par plan (têtes de 1 m de diamètre : écarter de ≥ 1,1 m). |
| P10 | partiel | `wallTex` / `floorTex` (béton coffré, coulures, soubassement peint, salissure en pied) + poutres et gaines dans `bunkerRoom` (tous les intérieurs) ; façade de l'hôpital texturée avec aile, auvent, toit équipé. **Pas encore traités : bus, glace, coupe, écrans de la salle.** |

### Mesures
- Vidéo test : 8 plans, 17,7 s, 531 images 1080×1920 à 30 i/s, qualité finale (AO, ombres, detail 0,75).
- Rendu : 648 s sur 4 cœurs, **4,9 s par image et par tâche** (v1 en aperçu : 0,63 s ; le final n'avait pas été mesuré). Mesure d'exposition : 1 à 5 rendus de plus par plan, ≈ 2 % du temps.
- Extrapolation à la production complète (106,6 s, 3 200 images) : ≈ 65 min sur 4 cœurs. Confiance moyenne : la salle (22 plans) a moins de géométrie que la rue.
- Contrôle du mouvement sans vidéo : `--strip=5` (5 images par plan côte à côte), 8 plans en 40 s.
- Son : −13,9 LUFS intégrés, crête −1,5 dBTP.

### Limites connues
- Gros plans de nuit sous lumière très colorée : avec le visage éclairé et l'émission, le blanc des yeux prend la couleur de la lumière (plan 41 : yeux bleutés). À doser par décor (`faceGlow`).
- La silhouette « grosse tête » rend les contacts physiques difficiles à cadrer (saisie, étreinte).
- Les plans de suivi de dos montrent surtout la nuque du héros : préférer des axes de trois quarts.
