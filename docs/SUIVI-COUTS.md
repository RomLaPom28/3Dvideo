# Suivi des coûts de développement (jetons et temps)

Mesure : `python3 tools/jetons.py <début ISO> <fin ISO>` sur le journal de la session (bornes = horodatage du message de l'utilisateur qui lance la tâche et de celui qui la clôt).
Colonnes : **générés** = jetons de sortie ; **cache relu** = contexte relu à chaque appel ; **cache écrit** = contexte nouveau mis en cache ; **entrée** = jetons hors cache (négligeable).

| Date | Tâche | Appels | Générés | Cache écrit | Cache relu | Durée |
|---|---|---|---|---|---|---|
| 16/12/2026 | Benchmark des 6 dépôts (`ETUDE-PROJETS-OPEN-SOURCE.md`) | 111 | 57 838 | 208 453 | 21 262 573 | 35 min |

## Ce que la mesure apprend
- Le **cache relu domine** : chaque appel relit tout le contexte. Il valait 63 k jetons au premier appel du benchmark (consignes + outils) et 270 k au dernier. Coût ≈ nombre d'appels × taille moyenne du contexte.
- Leviers par ordre d'effet : 1) **une session neuve par étape** (`/clear`), le contexte repart à ≈ 65 k ; 2) moins d'appels (regrouper les commandes) ; 3) sorties d'outils courtes (`tail`, `head`, planches réduites) ; 4) peu d'images lues.
- L'estimation « 400 à 500 k jetons » de l'étude ne distinguait pas ces catégories : elle est retirée. Chaque étape reçoit désormais un chiffrage dans ces quatre colonnes avant développement, puis sa mesure réelle ici.

## Résultats conservés de l'étude (16/12/2026)
- `docs/etude-oss/reverse-video_bunker_summary.md` : mesures de reverse-video sur la référence « bunker » (base de comparaison de l'étape 1).
- `docs/etude-oss/idea-to-3d_scene_test.js`, `docs/etude-oss/cadra_test.mjs` : scènes de test, réexécutables.
- `docs/img/etude-oss/` : planches.
