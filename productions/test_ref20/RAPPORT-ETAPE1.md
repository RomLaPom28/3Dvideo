# Étape 1 : direction B dans le moteur vidéo + premier test représentatif (16/12/2026)

Livrables : `validation1/comparaison.jpg` (référence / HISTORIA), `validation1/apercu_test.mp4` (aperçu 540×960, 15 i/s, non versionné).
Production de test : `productions/_test_b/story.json` (5 plans calqués sur les plans 0, 1, 2, 7, 8 de la référence).

## Ajouts au moteur (génériques)
| Ajout | Fichier | Réutilisable pour |
|---|---|---|
| Acteur `perso` : toute fiche B animée (poses, marche, regard, clignements, saccades, humeur fondue) | historia/actors.js, director.js | tout personnage B |
| Bibliothèque en données `library/persos/*.json`, `library/decors/*.json`, héritage `{ base, ...modifs }`, `story.cast` | director.js | toutes les productions |
| Fiche personnage : `echelle`, `tete.forme`, `yeux.lumineux`, `mains.doigts`, `brillant` (laque), bouche `crocs`, `couvreChef`, `haut.insignes` | b/perso.js | créatures humanoïdes, uniformes, métiers |
| Moteur de paysage en données : relief (rivage, montagne, colline, plat), eau stylisée, forêt instanciée, quartiers instanciés, ciel + brume | monde/paysage.js | tout extérieur |
| Recettes d'objets : ponton, plateforme, quai, voilier, phare, banc, lampadaire | monde/objets.js | décors extérieurs |
| Pose au sol automatique (terrain, plancher, quai) | director.js | tout extérieur |
| Caméra en vocabulaire de tournage `{ vise, plan, az, el, decal }` + collision caméra | director.js | tous les plans |
| Production sans voix : `historia.py words` (sous-titres depuis `texte`), assemblage sans voix ni musique | tools/historia.py | tests, montages muets |
| Empreinte de plan sans les champs non visuels (texte, ref, sfx, tag) ; moteur B et bibliothèque dans l'empreinte | tools/render_shots.mjs | cache |

## Non-régression
66 images clés (bunker 58, test_moteur 8) comparées avant / après : écart moyen ≤ 1,2 / 255, identique à l'écart entre deux rendus du moteur d'origine (le rendu logiciel n'est pas déterministe au pixel près). Aucune régression.

## Mesures
- Images clés : 5 plans en 10 s. Aperçu : 156 images en 44 s (4 tâches, 1,1 s/image/tâche), dont le plan aérien avec 16 000 arbres et ~350 maisons.
- Rendu final non mesuré (1080×1920 avec occlusion ambiante : ≈ ×4 à ×6 attendu).

## Écarts restants avec la référence (constatés sur la planche)
1. Créature : membres en tubes lisses, pas d'anatomie (côtes, articulations saillantes, doigts osseux) ; yeux ronds qui la rendent « mignonne » au lieu d'inquiétante. Réglable en partie par la fiche (yeux étroits inclinés) ; l'anatomie demande une extension du moteur personnage (volumes secondaires sur le tronc et les membres).
2. Échelle et cadrage : la référence montre la créature nettement plus grande et plus proche ; ce sont des réglages de plan (caméra, `scale`), pas des limites du moteur.
3. Rotation de tête du personnage B : lisible, mais un visage dessiné vu de profil reste plat (limite connue de la direction B, `TESTS-IMAGES-FIXES-B.md`).
4. Eau : aplat sans reflet ; la référence a des reflets clairs et de l'écume. Reflets réels non prévus (coût).
5. Le rendu logiciel n'est pas déterministe au pixel près (ombres VSM) : sans effet visible, mais empêche une non-régression stricte.
