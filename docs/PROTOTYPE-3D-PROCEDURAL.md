# Prototype C : personnages et décor 100 % procéduraux en 3D (15/12/2026)

Vidéo : `prototypes/out/forest3d_v2.mp4` (1080×1920, 30 i/s, 18,7 s, −14,2 LUFS).
Composition : `ForestEncounter3D` (code : `prototypes/src/proto3d/`). Planche : `out/forest3d_v2_contact.png`.

## Mesures
| | |
|---|---|
| Développement (session, horodatage machine) | ≈ 22 min (21:55 → 22:17), dont 5 boucles planche → correction |
| Rendu vidéo complet (558 images, concurrence 4) | 31–35 s (≈ 0,06 s/image) |
| Planche de 16 vignettes | ≈ 22 s |
| Déterminisme | même image rendue 2 fois → hash identique |
| Coût | 0 € (voix edge-tts gratuite, bruitages synthétisés) |

## Ce qui est réutilisable
- `toon.ts` : ombrage cartoon 3 tons, contour par coque inversée (compatible instances et géométries fusionnées), lueurs additives, géométrie de membre (capsule conique).
- `face.tsx` : visage paramétrique plaqué sur la sphère (yeux, paupières, pupilles, regard, sourcils, bouche, dents). Un `FaceStyle` change le look (humain / masque à yeux lumineux).
- `expressions.ts` : calme, alerte, peur, terreur, cri, grimace d'impact (mélangeables).
- `Human.tsx` : squelette FK paramétré (`HumanSpec` proportions + couleurs + accessoires), cycle de marche sans glissement (`STRIDE`).
- `Creature.tsx` : quadrumane géant (bras 3 doigts, bois récursifs à graine, mousse, crâne + museau + crocs, mâchoire).
- `keys.ts` : pistes de clés par canal avec courbes (gravité, rebond, snap).
- `Forest3D.tsx` : forêt à graine (chênes, pins, buissons, fougères, rochers, champignons, souche, tronc couché, racine-piège), sol à couleurs par sommet, feuilles et herbe en instances, rayons, poussières ; tout fusionné en ~6 appels de rendu.
- `tools/voice_lines.py` (narration placée ligne par ligne + horodatage au mot), `tools/sfx_forest.py` (bruitages synthétisés), `tools/stills_sheet.mjs` (planche de vignettes à instants choisis).

## Limites rencontrées
- Ombrage du visage blanc : la lumière d'ambiance lisse les aplats ; le rendu reste « 3D douce » plus que cel-shading strict.
- Pas de cinématique inverse : pieds et mains posés à l'œil (léger flottement possible au sol, main de la créature sur l'arbre peu lisible).
- Les corps restent des assemblages de capsules : lisible et cohérent, mais silhouette simple (jambes de la créature en « poteaux »).
- Pas de post-traitement (bloom, profondeur de champ) : nécessiterait une dépendance (ADR).
- Voix fr-FR edge-tts limitée à une seule voix masculine (Yves), neutre.
- Interaction créature → arbre faiblement cadrée.
