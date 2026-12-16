# Test de capacité HISTORIA : 20 premières secondes de la référence « statue » (16/12/2026)

Sources : `ref_shots.tsv` (10 plans détectés + 0,5 s du 11e), `sheet2fps.jpg` (2 i/s), `sheet_hd.jpg` (1 image par plan).
Référence : 576×1024, 30 i/s, anglais, style « blocs » type jeu vidéo. Durée totale 140,9 s ; seules 0-20 s sont traitées.

## 1. Découpage de la référence

| # | Temps | Durée | Paroles (réf.) | Décor | Personnages / action | Caméra | Transition |
|---|---|---|---|---|---|---|---|
| 0 | 0,00-2,43 | 2,4 | In this town, a terrifying monster can | Lac turquoise, ville colorée au bord, montagne couverte de forêt, plateforme flottante, voiliers | Créature debout immobile sur la plateforme, minuscule | Vue aérienne plongeante très large, léger push-in | Cut sec |
| 1 | 2,43-4,93 | 2,5 | only move when nobody is looking at it! | Quai sur pilotis, front de mer, montagne, ciel bleu | Créature (≈ 8-10 m) de profil, penchée, bras démesurés tendus vers la ville, griffes ouvertes | Contre-plongée basse au ras de l'eau, léger travelling latéral | Cut |
| 2 | 4,93-6,53 | 1,6 | And even one second is | Ville et montagne floues derrière | Visage de la créature : tête ovoïde noire brillante, 2 yeux blancs lumineux, bouche à dents, buste squelettique | Gros plan face, contre-plongée, push-in | Cut |
| 3 | 6,53-8,33 | 1,8 | enough for it to kill you! | Ville en fond, objet bleu (cabine, voiture-tamponneuse ou siège : confiance faible) | Vieil homme chauve à lunettes, veste marron, peur (sourcils relevés, bouche crispée) | Gros plan, push-in lent | Cut |
| 4 | 8,33-10,43 | 2,1 | Five years ago, this mysterious creature | Plage, ponton en bois menant à une plateforme, voiliers, montagne | Créature seule debout sur la plateforme | Large, légère plongée, **étalonnage sépia désaturé (flashback)** | Cut |
| 5 | 10,43-12,53 | 2,1 | creature appeared in the middle of our town. | Rue de maisons, montagne | Foule de 4-6 habitants surpris, l'un pointe du doigt vers la caméra | Plan moyen serré, légère contre-plongée, sépia | Cut |
| 6 | 12,53-14,93 | 2,4 | At first, everyone thought it was a statue. | Quai sur pilotis, ville, montagne | Bras griffu de la créature au premier plan haut (amorce), habitants minuscules sur le quai | Par-dessus l'épaule de la créature, plongée | Cut |
| 7 | 14,93-16,63 | 1,7 | But when a police officer looked away | Quai, montagne | Policier de dos, la main griffue au-dessus de lui | Contre-plongée derrière le policier, main en amorce | Cut |
| 8 | 16,63-17,83 | 1,2 | for just one second, | Ciel, montagne | Policier (casquette, uniforme, badge) tourne la tête et détourne le regard | Gros plan 3/4, contre-plongée | Cut |
| 9 | 17,83-19,53 | 1,7 | he disappeared! | Bord du quai, lac, phare au loin | Quai vide, la casquette du policier tombe et roule au sol | Plan bas au ras du quai, légère plongée | Cut |
| 10 | 19,53-20,0 | 0,5 | (we…) | Maisons de banlieue | (début du plan suivant, non traité) | | |

Rythme : 1 plan toutes les 2,0 s en moyenne (1,2 à 2,5 s), uniquement des cuts secs, mouvements lents continus (push, truck). Aucun fondu.

## 2. Ce que HISTORIA possède et ce qui manque

Constat central : **la direction artistique B (`stylestills/src/b/perso.js`, `b/decors.js`) n'est pas branchée sur la chaîne HISTORIA.** `historia/director.js` n'instancie que les acteurs de l'ancien système (`actors.js` → `rig.js` + `charte.js` : hero, zombie, civil, bebe). Produire en DA B impose d'abord ce branchement.

| Besoin | Existant | Manque (générique) | Gravité |
|---|---|---|---|
| Personnages DA B dans story.json (vieil homme à lunettes, habitants, policier) | `personnage()` B : morphologies, coiffures, vêtements, lunettes, moustache, 12 expressions | Type d'acteur `"perso"` dans `director.js` acceptant une fiche B, marche et poses animées (B n'a que des poses fixes), regard (`gaze`) | **Bloquant** |
| Couvre-chef (casquette de policier) | Coiffures modelées, pas d'accessoire de tête | Accessoires de tête génériques (casquette, chapeau, képi, casque) en fiche | Fort |
| Créature filiforme géante à griffes longues | `beast.js` bipède `gardien`, `claws` = 3 pointes courtes | Doigts articulés longs (n, longueur, phalanges), membres très longs et minces, matière laquée noire, yeux émissifs (existe : `glow`). Une fois écrit : nouvelle espèce par fiche | Fort |
| Créature dans story.json | Aucun branchement de `beast.js` dans `director.js` | Type d'acteur `"beast"` (espèce + variante + poses `BEAST_POSES`) | **Bloquant** |
| Paysage extérieur : lac, montagne boisée, ville au bord de l'eau | `street`, `villeCiel`, `townHouse`, `scatter` ; tout est rue ou intérieur | Systèmes génériques : terrain (relief par fonction de hauteur), surface d'eau stylisée (couleur, reflets, écume aux pilotis), forêt instanciée (milliers d'arbres), ville par disposition de façades le long d'une courbe | **Bloquant** (5 plans sur 10) |
| Quai sur pilotis, plateforme flottante, voilier, phare | Aucun | Recettes d'objets (paramétriques, gardées en bibliothèque) | Moyen |
| Caméras du nouveau décor | Caméras écrites à la main par décor | Cadrage automatique par cible (`cadrer`/`cadrerGroupe` de B existent, non utilisés par `director.js`) | Fort (sinon réglage à la main pour chaque décor) |
| Accessoire qui tombe (casquette) | Aucun objet animé hors acteurs | Entité `props` dans story.json avec images clés (position, rotation) ; chute simple calculée | Moyen |
| Disparition d'un personnage | Aucun champ de visibilité | Clé `visible` dans `keys` | Faible |
| Flashback sépia | `grade: 'souvenir'` existe | Rien | OK |
| Mouvements caméra push / truck / contre-plongée | `move` push, truck, rise… | Rien | OK |
| Sous-titres mot à mot, assemblage, cache par plan | Chaîne complète | Rien | OK |
| Voix française | Aucune voix fournie pour ce test | Voix à fournir (ou décision ci-dessous) | **Décision** |

Limites probables même après développement (à vérifier sur les images clés, confiance moyenne) :
- Plan 0 (aérien, ville entière + forêt) : des milliers d'arbres et ~150 maisons en rendu logiciel sans GPU. Estimation 2 à 6 s/image en final si les arbres sont instanciés, beaucoup plus sinon. Instanciation obligatoire.
- Eau : un rendu stylisé (aplat turquoise + dégradé + écume) est faisable ; des reflets réels (miroir) doublent le coût par image et ne sont pas prévus.
- Plan 3 : l'objet bleu de la référence n'est pas identifié. Je le remplace par un banc public bleu (à valider) plutôt que de deviner.

## 3. Plan de reconstruction

Ordre imposé par les dépendances. Chaque étape sert à toutes les vidéos suivantes ; rien n'est spécifique à celle-ci sauf `story.json`.

**Étape A. Branchement DA B dans le moteur (générique)**
1. `director.js` : type d'acteur `perso` (fiche B : morphologie, coiffure, tenue, lunettes, expression), `beast` (espèce `beast.js`), `prop` (recette d'objet). Les anciens types restent pour les productions existantes.
2. Poses et marche pour les personnages B (reprise des conventions `rig.js`), regard, clignements.
3. Clés `visible` et `props` animés (chute avec rebond simple).
4. Cadrage automatique : `cam: {"frame": [acteurs], "shot": "gros|moyen|large", "angle": ...}` utilisant `cadrer`.
Contrôle : `bunker` et `test_moteur` doivent toujours se rendre à l'identique (non-régression), plus une planche de 6 images avec acteurs B.

**Étape B. Systèmes de paysage (générique)**
5. Terrain par fonction de hauteur (montagne, berge, plage), eau stylisée, forêt instanciée avec densité par pente, ville le long d'une courbe de rivage (façades colorées réutilisant `townHouse`).
6. Décor `lacMontagne` exposé dans `SETS` avec paramètres (saison, densité, ville oui/non) + caméras auto.
Contrôle : 4 vues fixes (aérien, rasant, rivage, rue) et temps par image mesuré.

**Étape C. Assets manquants (conservés en bibliothèque, statut brouillon → validé après ton accord)**
7. Créature `filiforme` : fiche `beast.js` + extension générique `fingers` (doigts longs articulés) et matière laquée.
8. Recettes : quai sur pilotis, plateforme flottante, voilier, phare, banc, casquette de police.
9. Personnages : vieil homme à lunettes, policier, 6 habitants variés (fiches B).
Contrôle : vignette 4 vues de chaque asset, test de reconnaissance à l'aveugle.

**Étape D. Production**
10. `story.json` 10 plans calés sur la voix, mêmes cadrages et rythme que la référence.
11. Images clés + planche numérotée → **présentée à toi (prévisualisation 1)**.
12. Aperçu animé 540×960 15 i/s → **présenté à toi (prévisualisation 2)**.
13. Après validation : rendu final 1080×1920 30 i/s.
14. Rapport : ce qui a marché sans code, ce qui a demandé du code moteur, temps et jetons par étape, défauts restants.

Estimation (confiance faible, à corriger après l'étape A) : A et B sont le gros du travail ; C ≈ 1 tour par asset ; D ≈ 20-40 min de rendu aperçu sans GPU.
