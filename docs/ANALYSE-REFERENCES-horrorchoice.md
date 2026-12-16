# Analyse de 2 vidéos de référence (compte @horrorchoice5, 16/12/2026)

Fichiers : 6948 (l'homme qui siffle, 1:21) et 6949 (Teke Teke dans le métro, 1:06). Elles ne sont pas versionnées.
Les deux portent la mention TikTok « AI-generated ».

## Mesures
| | 6948 | 6949 |
|---|---|---|
| Durée | 1:21 | 1:06 |
| Plans | 27 | 28 |
| Durée médiane d'un plan | 1,8 s | 2,1 s |
| Débit de la voix | 129 mots/min | 148 mots/min |

## Formule
- **Accroche** : une légende urbaine réelle (Teke Teke, l'homme qui siffle), menaçante, posée dès la 1ʳᵉ seconde.
- **Ressort** : un héros récurrent (Elijah) totalement impassible face au monstre, qui le désamorce par l'absurde (« Vous la connaissez, la réponse ? »).
- **Rythme** : renversement comique, bagarre courte (ceinture noire, coups de pied), chute en une phrase.
- **Ton** : moitié horreur, moitié comédie. Le monstre est vraiment effrayant, le héros s'en moque.
- **Durée** : plus d'une minute, comme le compte @novembreville.
- **Moins de mots, plus d'images** : la voix est presque deux fois moins dense que chez @novembreville, l'action raconte.

## Style visuel : ce qu'ils font mieux que notre version 1
1. **Proportions** : personnages chibi avec un cou, des épaules et des vêtements à motifs (poncho, uniforme à boutons). Ils ne sont pas réduits à une cloche.
2. **Cheveux** : des mèches pointues en couches (frange, côtés). Une boule ou un bonnet ne passe pas.
3. **Visages** : paupières mi-closes, sourcils plats, cure-dent, petit nez en relief. On lit l'expression « blasé » d'un coup d'œil.
4. **Monstres** : un réalisme d'horreur qui tranche avec le héros mignon. Orbites noires, sourire jusqu'aux oreilles avec des dizaines de dents, membres trop longs, cheveux filasses qui cachent le visage.
5. **Lumière** : nuit bleue saturée, sources chaudes (fenêtres, néons), contre-jour, ombres portées longues, brouillard qui donne la profondeur.
6. **Décors denses** : fils électriques, poteaux, château d'eau, panneaux avec texte, distributeurs, balcons. Le ciel vide est rare dans le cadre.
7. **Sous-titres** : Montserrat Black italique, blanc à contour noir, **mot clé en rouge**, 1 à 2 lignes. Placés en haut quand le visage est en bas.
8. **Effets** : sol fissuré à l'impact, corbeaux, barre de vie façon jeu de combat (« ELIJAH vs TEKE TEKE »), plongées et contre-plongées.

## Ce qui est appliqué dans le moteur (`stylestills/`)
- Cou optionnel, cheveux `spiky` (mèches en cônes aplatis), expression `cool` (paupières mi-closes avec trait de paupière, sourcils plats, rictus).
- Peau des têtes sans ombres portées des mèches, pour un visage propre.
- Créature longiligne d'horreur : orbites noires, sourire à dents multiples, cheveux filasses, doigts trop longs.
- Éclairage de nuit : ciel dégradé, brouillard exponentiel, lune en contre-jour, contre-lumière bleue, fenêtres chaudes et lumières ponctuelles.
- Sous-titres « horror » : Montserrat Black italique, mot clé en rouge (`<b>`).
- Image de démonstration : `stylestills/out/6_nuit_horreur.png`.

## Reste à faire, par impact
1. Corps : épaules, mains à doigts, vêtements texturés (motifs dessinés sur canevas).
2. Cheveux : mèches plus nombreuses et décalées en couches, pour en finir avec l'effet bonnet.
3. Remplir le cadre : premier plan (poteau, rambarde), objets de décor avec du texte.
4. Animation : marche, coups, réactions, et effets (fissures, poussière, lignes de vitesse).
5. Post-traitement : bloom sur les sources de lumière, grain léger (`EffectComposer` de three/addons, sans nouvelle dépendance).
