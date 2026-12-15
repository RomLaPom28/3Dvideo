# ADR 0001 : style 3D procédural (grosse tête blanche + décors 3D cartoon)

- Date : 15/12/2026
- Statut : accepté (validé par l'utilisateur, à peaufiner)

## Contexte
Le prototype A (illustrations IA découpées) et le prototype B (vectoriel 2D par code) ont été comparés (`docs/PROTOTYPE-COMPARAISON.md`).
Un prototype C a ensuite été construit : personnages et créature en géométrie 3D, forêt procédurale, tout en code (`docs/PROTOTYPE-3D-PROCEDURAL.md`).

## Décision
La direction artistique par défaut est celle du prototype C, définie dans la skill `.claude/skills/cartoon-3d/` :
grosse tête blanche à contour noir, visages géométriques expressifs, créatures et décors 3D cartoon, ombrage toon, brouillard, caméra dynamique.
La pile reste inchangée : Remotion + React Three Fiber + three.js, voix edge-tts, bruitages synthétisés (numpy/scipy), ffmpeg.
**Aucune nouvelle dépendance.**

## Conséquences
- Coût marginal nul par vidéo. Rendu ≈ 35 s pour 18 s de vidéo sur la RTX 4060 Ti. Personnages parfaitement cohérents d'un plan à l'autre.
- Les modules `prototypes/src/proto3d/` servent de base au futur `library/`. Le passage au moteur (étape 4) reste soumis à validation.
- Limites connues : pas de cinématique inverse, silhouettes en capsules, pas de bloom ni de flou de profondeur (il faudrait une dépendance, donc un ADR).
- Le style vit dans le dépôt (skill + docs) et pas seulement dans la mémoire locale, pour pouvoir produire depuis une session cloud ou mobile.
