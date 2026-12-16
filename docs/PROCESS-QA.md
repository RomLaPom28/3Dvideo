# Procédure qualité des images (v1, 16/12/2026)

But : qu'aucune image ne sorte avec un défaut qu'un spectateur remarquerait (objet qui flotte, truc devant les yeux, lueur qui bave, personnages imbriqués, visage brûlé, tête coupée).

## Pourquoi ces défauts arrivent
Chaque objet est placé à la main, par coordonnées, sans gravité ni collision. Rien n'empêche une boîte de flotter à 19 cm du sol ni deux personnages de se traverser. Et un contrôle à l'œil sur une planche réduite laisse passer les petits défauts.
La réponse tient en trois couches : **construire juste**, **contrôler automatiquement**, **relire en pleine résolution ce que la machine ne sait pas juger**.

## 1. Construire juste (règles de mise en scène)
- **Tout repose sur quelque chose.** Un meuble a des pieds qui touchent le sol, un radiateur ou une affiche touche le mur, une lampe a un câble ou une fixation. Ce qui vole exprès (lune, oiseau, poussière) porte `userData.float = true`.
- **Les figurants se placent avec `scatter()`** (tirage à graine avec distance minimale, zone à éviter autour du héros). Jamais de positions aléatoires sans espacement.
- **Rien entre la caméra et les yeux du personnage principal** : ni buée, ni particule, ni main. Les effets (souffle, neige) vont à côté du visage, jamais devant.
- **Budget de lueur** : yeux lumineux ×1,3 à ×1,8, ampoules ×3 au plus. Bloom 0,4 à 0,5 par défaut, 0,7 maximum.
- **Lampe à plus d'1,5 m d'une tête**, sinon le visage est brûlé.
- **Le visage principal est entier dans le cadre** et hors des zones de texte (bandeau 6-21 %, étiquette 5-12 %, sous-titre 60-75 % de la hauteur).
- **Chaque objet a une raison d'être dans le plan.** Avant d'écrire la scène, lister les éléments avec leur rôle dans l'histoire et ce qui les tient dans le monde réel. Un élément qui n'a ni l'un ni l'autre est retiré.

## 2. Contrôle automatique (à chaque rendu)
```bash
cd stylestills && node render.mjs 16,17,18 --qa
```
Pour chaque image : la liste des défauts dans la console, l'image annotée dans `out/qa/<nom>_qa.png` (rouge = erreur, orange = alerte, numérotés) et le rapport `out/qa/<nom>.json`. Le code de sortie vaut 1 s'il reste une erreur.

| Contrôle | Niveau | Règle |
|---|---|---|
| Objet qui flotte | erreur | chaque pièce doit être reliée au sol par une chaîne de contacts (tolérance 2,5 cm) |
| Yeux masqués | erreur | rayon caméra → chaque œil du visage principal ; un figurant caché par un autre dans une foule est toléré |
| Texte sur le visage | erreur | les yeux d'un visage principal ne doivent pas croiser le bandeau, l'étiquette ou le sous-titre |
| Tête coupée | erreur / alerte | erreur pour le plus gros visage, alerte pour les autres visages importants |
| Visage brûlé | erreur | plus de 20 % de blanc pur dans le disque du visage |
| Personnages imbriqués | erreur | deux personnages trop proches au sol |
| Premier plan qui bouche | alerte | une pièce de personnage très proche de la caméra couvre plus de 22 % de la largeur |
| Halo trop fort | alerte | la lumière autour d'une source est nettement plus forte qu'un peu plus loin |
| Source très grande, surexposition | alerte | source de plus de 0,4 % de l'image, ou plus de 2 % de blanc pur |

**Règle de livraison : zéro erreur.** Une alerte peut rester si elle est voulue (ex. : plafond aveuglant du bunker 13) ; on la note dans le message de livraison.

**Non-régression** : `node render.mjs 24 --qa` rend une scène piège (`src/qatest.js`) qui contient chaque défaut connu. Elle doit sortir en ÉCHEC avec tous les pièges trouvés. Chaque nouveau bug rencontré y est ajouté avec sa règle.

**Non-régression visuelle** (avant de livrer une évolution du moteur) : rendre les scènes existantes avant et après, puis
`python3 tests/compare.py <dossier avant> out` (depuis `stylestills/`). La comparaison se fait sur images réduites 4 fois : les scènes avec post-traitement ne sont pas déterministes au pixel près (≈ 0,3 % de pixels de bruit d'un rendu à l'autre).
Les planches de validation (`b_*`, `d_*`) empilent plusieurs rangées au-dessus du sol : le contrôle « objet qui flotte » n'a pas de sens pour elles.

## 3. Relecture humaine (ce que la machine ne juge pas)
En pleine résolution, pas sur la planche réduite :
1. Recadrage serré de chaque visage principal : expression lisible, regard dans la bonne direction.
2. L'image découpée en 3 × 3 : chercher l'objet incohérent, la texture étirée, la forme qui ne ressemble à rien.
3. La question « est-ce que ça existe en vrai ? » pour chaque objet : comment il tient, à quoi il sert, est-il à la bonne taille par rapport au personnage.
4. Lisibilité sur téléphone : l'image réduite à 270 px de large, on doit comprendre le plan en une seconde.

## Limites connues
- Les contacts sont testés sur des boîtes englobantes : un objet posé de travers peut passer pour posé.
- Le contrôle ne comprend pas le sens : un parasol dans un bunker gelé passe. C'est le rôle de l'étape 3.
- Pour la vidéo animée, le même contrôle devra tourner sur une image toutes les 0,5 s, pas seulement sur une image fixe.
