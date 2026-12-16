# Analyse de 3 vidéos de référence (compte @novembreville, 16/12/2026)

Fichiers analysés : 6945 (la mère qui se fait oublier), 6946 (les morts et les assiettes), 6947 (le dernier de la classe).
Ces vidéos ne sont pas versionnées, pour des raisons de droits.

## Mesures
| | 6945 | 6946 | 6947 |
|---|---|---|---|
| Durée | 2:43 | 2:32 | 2:45 |
| Plans (coupes détectées) | 93 | 76 | 92 |
| Durée médiane d'un plan | 1,4 s | 1,6 s | 1,4 s |
| Débit de la voix | 232 mots/min | 237 | 226 |
| Hauteur de la voix (F0 médiane) | 103 Hz | 104 | 110 |
| Loudness | −14,9 LUFS | −14,9 | −14,9 |
Format : 576×1024 à 30 i/s, sans doute téléchargé en basse définition.

## Structure narrative (identique dans les 3)
1. **0–2 s** : « Dans ma ville, [règle absurde et mortelle]. » Le concept tient en une phrase.
2. **2–30 s** : les conséquences de la règle et des gags sur des habitants récurrents (Mme Corbin, M. Girard, la boulangère, Hugo). C'est drôle et ça construit le monde.
3. **≈ 21–32 s** : « Moi, je m'appelle Félix. » Il présente son lien affectif (maman, la famille, la maîtresse).
4. **Conflit** : un proche semble cruel ou hostile (la mère le rejette, la famille ment, la maîtresse le persécute). Félix conclut : « Pour moi, c'était simple. »
5. **Retournement à ≈ 75–85 %** : un objet révélateur (lettre, cicatrice, 13ᵉ copie) relit tout le passé. Le « méchant » se sacrifiait par amour.
6. **Fin douce-amère en boucle** : une phrase du début revient avec un nouveau sens (« On ne choisit pas », « Je sais compter maintenant », la 4ᵉ assiette).

## Pourquoi ça marche (hypothèses classées par confiance)
- **Forte** : le concept tient en une phrase et pose une question de mort, d'où un taux d'arrêt élevé.
- **Forte** : le retournement donne envie de revoir et de commenter (« j'ai pleuré »), ce qui pousse le partage.
- **Forte** : plus d'une minute, donc éligible à la rémunération TikTok. Le format long est un choix économique.
- **Forte** : aucun temps mort. Un plan toutes les 1,4 s, une voix rapide, 1 à 3 mots de sous-titre.
- **Moyenne** : le contraste entre des personnages mignons et des thèmes durs (deuil, sacrifice).
- **Moyenne** : héros et ville récurrents (Félix, écharpe rouge, manteau bleu), ce qui en fait une série reconnaissable qui fidélise.
- **Moyenne** : des inserts texte (lettre, classement, copies) qu'on met en pause pour lire.
- L'animation est minimale : petits gestes, clignements, lents zooms avant. C'est l'écriture qui porte la vidéo, pas l'animation.

## Style visuel
- Personnages 3D en ombrage toon et contour noir épais. Visages plats : grands yeux blancs cerclés, pupille noire avec reflet, joues roses, petite bouche.
- Grosse tête ronde : peau beige, sauf le héros (blanc). Cheveux en masse sombre, tenue en couleurs primaires.
- Décors intérieurs 3D simples (cuisine, classe, mairie, boulangerie, rue), lumière chaude, peu de détails, objets lisibles.
- Sous-titres : 1 à 3 mots, serif gras, blanc avec ombre sombre, casse normale, au centre (≈ 65 % de la hauteur).

## Écarts avec notre style cartoon-3d (HISTORIA)
| | HISTORIA (proto C) | Références |
|---|---|---|
| Durée | 15–60 s | 2:30–2:45 |
| Ton | horreur / suspense | conte doux-amer, humour puis émotion |
| Lieux | forêt sombre | intérieurs chauds et variés |
| Sous-titres | Poppins MAJUSCULES, mots-clés jaunes | serif gras, casse normale, blanc |
| Plans | 6–8 par vidéo | ≈ 90 par vidéo |
| Peau | blanche | beige (héros blanc) |

## Pourquoi nos images v1 étaient moins bonnes, et ce qui a été corrigé (v2, 16/12/2026)
Comparaison image par image (`stylestills/out/comparaison_v2.png`) :

| Écart v1 | Chez @novembreville | Correction v2 |
|---|---|---|
| Personnages en ombrage toon à 3 bandes : effet « 3D bon marché » | Personnages presque plats, ombre à peine visible | `setShading('flat')` : rampe douce, quasi plate |
| Contours sur tous les objets du décor : image chargée | Contours seulement sur les personnages : ils se détachent du décor | Décor sans contour (`o: 0`) |
| Lumière dure, aucune lumière indirecte : effet plastique | Ombres très douces, coins assombris, lumière qui « baigne » | Occlusion ambiante GTAO, ombres VSM floues, hémisphère doux |
| Couleurs saturées | Palette éteinte : gris-vert, beige, ardoise | Désaturation de 14 %, léger réchauffement |
| Image trop nette et propre | Grain léger, vignette, halo des lampes | Grain fixe, vignette, bloom réservé aux sources (seuil au-dessus du blanc) |
| Yeux énormes | Yeux plus petits, petite bouche, yeux fermés « ^^ » | `nvFace` aux proportions des références |
| Murs nus | Papier peint à pois, parquet, carrelage en damier, cadres, calendrier | Textures dessinées sur canevas |
| Cadrages serrés, en biais | Perspective frontale, souvent symétrique ; personnages plus petits dans des pièces plus grandes | Caméra frontale, recul, personnages réduits |

Piège rencontré : le flou de profondeur (BokehPass) efface les contours, qui sont des coques inversées absentes de la passe de profondeur. Il est désactivé ; c'est le brouillard qui donne la profondeur.

## Comment ces vidéos sont probablement faites (hypothèse, confiance moyenne)
- Les décors ont un rendu de lumière physique (lumière indirecte, occlusion ambiante, ombres douces) typique de Blender (Eevee ou Cycles). Confiance d'environ 60 %.
- Les personnages sont des rigs réutilisés avec un ombrage plat et un contour épais : *toon shader* plus coque inversée ou Freestyle, ou bien des pantins 2D. Les mêmes poses reviennent d'une vidéo à l'autre.
- L'animation est minimale : petites rotations de membres, clignements, lents zooms. C'est rentable à produire en volume.
- Rien n'indique Claude Code en particulier. Si c'est le cas, l'usage le plus probable est l'écriture de scripts Python pour Blender (`bpy`).
