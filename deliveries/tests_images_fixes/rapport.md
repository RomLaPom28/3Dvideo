# Tests d’images fixes « 3D simplifiée » : rapport automatique

Généré par `stylestills/tests/planches_b.py` à partir de `stylestills/out/b/*.json`.

**169 images**, 0 erreurs et 20 alertes détectées, temps de rendu cumulé 4070 s (moyenne 24.1 s par image, 3 rendus en parallèle).

Planches : `1a_rotations.jpg`, `1b_coiffures_1.jpg`, `1b_coiffures_2.jpg`, `1c_vetements.jpg`, `1d_visage_rotation.jpg`, `2a_expressions_gros_plan.jpg`, `2b_expressions_plan_moyen.jpg`, `2c_expressions_morphologies.jpg`, `3_scenes.jpg`, `4a_decors.jpg`, `4b_matieres.jpg`, `5a_valeurs_de_plan.jpg`, `5b_eclairages_distances.jpg`, `6_personnage_supplementaire.jpg`

## Phase 1

| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |
|---|---|---|---|---|---|
| `p1_bernard_dos` Bernard (Adulte corpulent) · Dos | 0 | 0 | 24.4 | Bernard 160 | ✓ |
| `p1_bernard_face` Bernard (Adulte corpulent) · Face | 0 | 0 | 21.5 | Bernard 160 | ✓ |
| `p1_bernard_profil` Bernard (Adulte corpulent) · Profil | 0 | 0 | 24.2 | Bernard 160 | ✓ |
| `p1_bernard_trois_quarts` Bernard (Adulte corpulent) · Trois-quarts | 0 | 0 | 21.8 | Bernard 160 | ✓ |
| `p1_coif_bonnet_dos` Coiffure « bonnet » · Dos | 0 | 0 | 21.3 | bonnet 290 | ✓ |
| `p1_coif_bonnet_face` Coiffure « bonnet » · Face | 0 | 0 | 22.3 | bonnet 290 | ✓ |
| `p1_coif_bonnet_profil` Coiffure « bonnet » · Profil | 0 | 0 | 18.8 | bonnet 290 | ✓ |
| `p1_coif_bonnet_trois_quarts` Coiffure « bonnet » · Trois-quarts | 0 | 0 | 21.6 | bonnet 290 | ✓ |
| `p1_coif_boucles_dos` Coiffure « boucles » · Dos | 0 | 0 | 29.8 | boucles 290 | ✓ |
| `p1_coif_boucles_face` Coiffure « boucles » · Face | 0 | 0 | 29.0 | boucles 290 | ✓ |
| `p1_coif_boucles_profil` Coiffure « boucles » · Profil | 0 | 0 | 28.4 | boucles 290 | ✓ |
| `p1_coif_boucles_trois_quarts` Coiffure « boucles » · Trois-quarts | 0 | 0 | 27.6 | boucles 290 | ✓ |
| `p1_coif_carre_dos` Coiffure « carre » · Dos | 0 | 0 | 23.0 | carre 290 | ✓ |
| `p1_coif_carre_face` Coiffure « carre » · Face | 0 | 0 | 21.6 | carre 290 | ✓ |
| `p1_coif_carre_profil` Coiffure « carre » · Profil | 0 | 0 | 22.4 | carre 290 | ✓ |
| `p1_coif_carre_trois_quarts` Coiffure « carre » · Trois-quarts | 0 | 0 | 25.4 | carre 290 | ✓ |
| `p1_coif_chauve_dos` Coiffure « chauve » · Dos | 0 | 0 | 25.7 | chauve 290 | ✓ |
| `p1_coif_chauve_face` Coiffure « chauve » · Face | 0 | 0 | 20.6 | chauve 290 | ✓ |
| `p1_coif_chauve_profil` Coiffure « chauve » · Profil | 0 | 0 | 21.8 | chauve 290 | ✓ |
| `p1_coif_chauve_trois_quarts` Coiffure « chauve » · Trois-quarts | 0 | 0 | 24.1 | chauve 290 | ✓ |
| `p1_coif_chignon_dos` Coiffure « chignon » · Dos | 0 | 0 | 24.7 | chignon 290 | ✓ |
| `p1_coif_chignon_face` Coiffure « chignon » · Face | 0 | 0 | 26.0 | chignon 290 | ✓ |
| `p1_coif_chignon_profil` Coiffure « chignon » · Profil | 0 | 0 | 24.6 | chignon 290 | ✓ |
| `p1_coif_chignon_trois_quarts` Coiffure « chignon » · Trois-quarts | 0 | 0 | 23.4 | chignon 290 | ✓ |
| `p1_coif_longs_dos` Coiffure « longs » · Dos | 0 | 0 | 26.6 | longs 290 | ✓ |
| `p1_coif_longs_face` Coiffure « longs » · Face | 0 | 0 | 27.0 | longs 290 | ✓ |
| `p1_coif_longs_profil` Coiffure « longs » · Profil | 0 | 0 | 26.0 | longs 290 | ✓ |
| `p1_coif_longs_trois_quarts` Coiffure « longs » · Trois-quarts | 0 | 0 | 23.1 | longs 290 | ✓ |
| `p1_coif_piques_dos` Coiffure « piques » · Dos | 0 | 0 | 26.5 | piques 290 | ✓ |
| `p1_coif_piques_face` Coiffure « piques » · Face | 0 | 0 | 28.0 | piques 290 | ✓ |
| `p1_coif_piques_profil` Coiffure « piques » · Profil | 0 | 0 | 27.3 | piques 290 | ✓ |
| `p1_coif_piques_trois_quarts` Coiffure « piques » · Trois-quarts | 0 | 0 | 26.6 | piques 290 | ✓ |
| `p1_coif_queue_dos` Coiffure « queue » · Dos | 0 | 0 | 21.2 | queue 290 | ✓ |
| `p1_coif_queue_face` Coiffure « queue » · Face | 0 | 0 | 16.8 | queue 290 | ✓ |
| `p1_coif_queue_profil` Coiffure « queue » · Profil | 0 | 0 | 22.8 | queue 290 | ✓ |
| `p1_coif_queue_trois_quarts` Coiffure « queue » · Trois-quarts | 0 | 0 | 21.9 | queue 290 | ✓ |
| `p1_coif_raie_dos` Coiffure « raie » · Dos | 0 | 0 | 23.6 | raie 290 | ✓ |
| `p1_coif_raie_face` Coiffure « raie » · Face | 0 | 0 | 19.6 | raie 290 | ✓ |
| `p1_coif_raie_profil` Coiffure « raie » · Profil | 0 | 0 | 24.2 | raie 290 | ✓ |
| `p1_coif_raie_trois_quarts` Coiffure « raie » · Trois-quarts | 0 | 0 | 20.4 | raie 290 | ✓ |
| `p1_gaspard_dos` Gaspard (Colosse (morphologie originale)) · Dos | 0 | 0 | 25.6 | Gaspard 137 | ✓ |
| `p1_gaspard_face` Gaspard (Colosse (morphologie originale)) · Face | 0 | 0 | 30.2 | Gaspard 140 | ✓ |
| `p1_gaspard_profil` Gaspard (Colosse (morphologie originale)) · Profil | 0 | 0 | 25.5 | Gaspard 138 | ✓ |
| `p1_gaspard_trois_quarts` Gaspard (Colosse (morphologie originale)) · Trois-quarts | 0 | 0 | 28.8 | Gaspard 139 | ✓ |
| `p1_hugo_dos` Hugo (Adulte mince) · Dos | 0 | 0 | 23.8 | Hugo 155 | ✓ |
| `p1_hugo_face` Hugo (Adulte mince) · Face | 0 | 0 | 23.6 | Hugo 155 | ✓ |
| `p1_hugo_profil` Hugo (Adulte mince) · Profil | 0 | 0 | 23.8 | Hugo 155 | ✓ |
| `p1_hugo_trois_quarts` Hugo (Adulte mince) · Trois-quarts | 0 | 0 | 23.6 | Hugo 155 | ✓ |
| `p1_lea_dos` Léa (Enfant) · Dos | 0 | 0 | 25.9 | Léa 198 | ✓ |
| `p1_lea_face` Léa (Enfant) · Face | 0 | 0 | 25.8 | Léa 198 | ✓ |
| `p1_lea_profil` Léa (Enfant) · Profil | 0 | 0 | 25.9 | Léa 198 | ✓ |
| `p1_lea_trois_quarts` Léa (Enfant) · Trois-quarts | 0 | 0 | 25.9 | Léa 198 | ✓ |
| `p1_odette_dos` Odette (Personne âgée) · Dos | 0 | 0 | 24.2 | Odette 157 | ✓ |
| `p1_odette_face` Odette (Personne âgée) · Face | 0 | 0 | 22.1 | Odette 170 | ✓ |
| `p1_odette_profil` Odette (Personne âgée) · Profil | 0 | 0 | 23.7 | Odette 163 | ✓ |
| `p1_odette_trois_quarts` Odette (Personne âgée) · Trois-quarts | 0 | 0 | 21.7 | Odette 168 | ✓ |
| `p1_rot_fixe_0` Malo à 0° · Visage fixe | 0 | 0 | 19.0 | Malo 179 | ✓ |
| `p1_rot_fixe_135` Malo à 135° · Visage fixe | 0 | 0 | 20.8 | Malo 179 | ✓ |
| `p1_rot_fixe_30` Malo à 30° · Visage fixe | 0 | 0 | 20.1 | Malo 179 | ✓ |
| `p1_rot_fixe_45` Malo à 45° · Visage fixe | 0 | 0 | 20.8 | Malo 179 | ✓ |
| `p1_rot_fixe_60` Malo à 60° · Visage fixe | 0 | 0 | 21.7 | Malo 179 | ✓ |
| `p1_rot_fixe_90` Malo à 90° · Visage fixe | 0 | 0 | 20.9 | Malo 179 | ✓ |
| `p1_rot_glisse_0` Malo à 0° · Calque qui glisse (ancien) | 0 | 0 | 20.8 | Malo 179 | ✓ |
| `p1_rot_glisse_135` Malo à 135° · Calque qui glisse (ancien) | 0 | 0 | 20.8 | Malo 179 | ✓ |
| `p1_rot_glisse_30` Malo à 30° · Calque qui glisse (ancien) | 0 | 0 | 20.2 | Malo 179 | ✓ |
| `p1_rot_glisse_45` Malo à 45° · Calque qui glisse (ancien) | 0 | 0 | 21.6 | Malo 179 | ✓ |
| `p1_rot_glisse_60` Malo à 60° · Calque qui glisse (ancien) | 0 | 0 | 21.8 | Malo 179 | ✓ |
| `p1_rot_glisse_90` Malo à 90° · Calque qui glisse (ancien) | 0 | 0 | 21.9 | Malo 179 | ✓ |
| `p1_rot_tete_0` Malo à 0° · Tête qui tourne (nouveau) | 0 | 0 | 22.3 | Malo 179 | ✓ |
| `p1_rot_tete_135` Malo à 135° · Tête qui tourne (nouveau) | 0 | 0 | 24.8 | Malo 179 | ✓ |
| `p1_rot_tete_30` Malo à 30° · Tête qui tourne (nouveau) | 0 | 0 | 21.7 | Malo 179 | ✓ |
| `p1_rot_tete_45` Malo à 45° · Tête qui tourne (nouveau) | 0 | 0 | 22.0 | Malo 179 | ✓ |
| `p1_rot_tete_60` Malo à 60° · Tête qui tourne (nouveau) | 0 | 0 | 21.8 | Malo 179 | ✓ |
| `p1_rot_tete_90` Malo à 90° · Tête qui tourne (nouveau) | 0 | 0 | 21.6 | Malo 179 | ✓ |
| `p1_vet_costume_dos` Vêtement « costume » · Dos | 0 | 0 | 17.2 | costume 155 | ✓ |
| `p1_vet_costume_face` Vêtement « costume » · Face | 0 | 0 | 17.9 | costume 155 | ✓ |
| `p1_vet_costume_trois_quarts` Vêtement « costume » · Trois-quarts | 0 | 0 | 15.2 | costume 155 | ✓ |
| `p1_vet_gilet_dos` Vêtement « gilet » · Dos | 0 | 0 | 17.7 | gilet 155 | ✓ |
| `p1_vet_gilet_face` Vêtement « gilet » · Face | 0 | 0 | 16.4 | gilet 155 | ✓ |
| `p1_vet_gilet_trois_quarts` Vêtement « gilet » · Trois-quarts | 0 | 0 | 20.3 | gilet 155 | ✓ |
| `p1_vet_manteau_dos` Vêtement « manteau » · Dos | 0 | 0 | 16.1 | manteau 155 | ✓ |
| `p1_vet_manteau_face` Vêtement « manteau » · Face | 0 | 0 | 16.7 | manteau 155 | ✓ |
| `p1_vet_manteau_trois_quarts` Vêtement « manteau » · Trois-quarts | 0 | 0 | 12.4 | manteau 155 | ✓ |
| `p1_vet_pull_dos` Vêtement « pull » · Dos | 0 | 0 | 15.5 | pull 155 | ✓ |
| `p1_vet_pull_face` Vêtement « pull » · Face | 0 | 0 | 15.8 | pull 155 | ✓ |
| `p1_vet_pull_trois_quarts` Vêtement « pull » · Trois-quarts | 0 | 0 | 15.9 | pull 155 | ✓ |
| `p1_vet_robe_dos` Vêtement « robe » · Dos | 0 | 0 | 17.5 | robe 155 | ✓ |
| `p1_vet_robe_face` Vêtement « robe » · Face | 0 | 0 | 17.5 | robe 155 | ✓ |
| `p1_vet_robe_trois_quarts` Vêtement « robe » · Trois-quarts | 0 | 0 | 17.0 | robe 155 | ✓ |
| `p1_vet_salopette_dos` Vêtement « salopette » · Dos | 0 | 0 | 17.2 | salopette 155 | ✓ |
| `p1_vet_salopette_face` Vêtement « salopette » · Face | 0 | 0 | 18.6 | salopette 155 | ✓ |
| `p1_vet_salopette_trois_quarts` Vêtement « salopette » · Trois-quarts | 0 | 0 | 16.6 | salopette 155 | ✓ |
| `p1_yasmine_dos` Yasmine (Adulte mince) · Dos | 0 | 0 | 17.4 | Yasmine 151 | ✓ |
| `p1_yasmine_face` Yasmine (Adulte mince) · Face | 0 | 0 | 19.0 | Yasmine 151 | ✓ |
| `p1_yasmine_profil` Yasmine (Adulte mince) · Profil | 0 | 0 | 18.3 | Yasmine 151 | ✓ |
| `p1_yasmine_trois_quarts` Yasmine (Adulte mince) · Trois-quarts | 0 | 0 | 18.3 | Yasmine 151 | ✓ |

## Phase 2

| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |
|---|---|---|---|---|---|
| `p2_gp_colere` Expression « colere » · gros plan | 0 | 0 | 29.2 | Malo 310 | ✓ |
| `p2_gp_degout` Expression « degout » · gros plan | 0 | 0 | 29.7 | Malo 310 | ✓ |
| `p2_gp_determination` Expression « determination » · gros plan | 0 | 0 | 28.4 | Malo 310 | ✓ |
| `p2_gp_joie` Expression « joie » · gros plan | 0 | 0 | 22.4 | Malo 310 | ✓ |
| `p2_gp_mefiance` Expression « mefiance » · gros plan | 0 | 0 | 27.7 | Malo 310 | ✓ |
| `p2_gp_neutre` Expression « neutre » · gros plan | 0 | 0 | 24.6 | Malo 310 | ✓ |
| `p2_gp_panique` Expression « panique » · gros plan | 0 | 0 | 30.5 | Malo 310 | ✓ |
| `p2_gp_peur` Expression « peur » · gros plan | 0 | 0 | 30.9 | Malo 310 | ✓ |
| `p2_gp_pleurs` Expression « pleurs » · gros plan | 0 | 0 | 27.7 | Malo 310 | ✓ |
| `p2_gp_rire` Expression « rire » · gros plan | 0 | 0 | 29.8 | Malo 310 | ✓ |
| `p2_gp_surprise` Expression « surprise » · gros plan | 0 | 0 | 25.6 | Malo 310 | ✓ |
| `p2_gp_tristesse` Expression « tristesse » · gros plan | 0 | 0 | 28.7 | Malo 310 | ✓ |
| `p2_morph_bernard_colere` Bernard · « colere » | 0 | 0 | 16.7 | Bernard 300 | ✓ |
| `p2_morph_bernard_joie` Bernard · « joie » | 0 | 0 | 16.9 | Bernard 300 | ✓ |
| `p2_morph_bernard_pleurs` Bernard · « pleurs » | 0 | 0 | 16.0 | Bernard 300 | ✓ |
| `p2_morph_gaspard_colere` Gaspard · « colere » | 0 | 0 | 15.5 | Gaspard 309 | ✓ |
| `p2_morph_gaspard_joie` Gaspard · « joie » | 0 | 0 | 15.3 | Gaspard 309 | ✓ |
| `p2_morph_gaspard_pleurs` Gaspard · « pleurs » | 0 | 0 | 13.4 | Gaspard 309 | ✓ |
| `p2_morph_hugo_colere` Hugo · « colere » | 0 | 0 | 16.9 | Hugo 300 | ✓ |
| `p2_morph_hugo_joie` Hugo · « joie » | 0 | 0 | 16.1 | Hugo 300 | ✓ |
| `p2_morph_hugo_pleurs` Hugo · « pleurs » | 0 | 0 | 17.6 | Hugo 300 | ✓ |
| `p2_morph_lea_colere` Léa · « colere » | 0 | 1 | 18.0 | Léa 300 | A Léa : se détache mal du fond (écart de couleur ΔE 13 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_lea_joie` Léa · « joie » | 0 | 1 | 18.3 | Léa 300 | A Léa : se détache mal du fond (écart de couleur ΔE 13 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_lea_pleurs` Léa · « pleurs » | 0 | 1 | 21.0 | Léa 300 | A Léa : se détache mal du fond (écart de couleur ΔE 11 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_odette_colere` Odette · « colere » | 0 | 1 | 16.7 | Odette 331 | A Odette : se détache mal du fond (écart de couleur ΔE 8 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_odette_joie` Odette · « joie » | 0 | 1 | 16.6 | Odette 331 | A Odette : se détache mal du fond (écart de couleur ΔE 8 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_odette_pleurs` Odette · « pleurs » | 0 | 1 | 14.3 | Odette 331 | A Odette : se détache mal du fond (écart de couleur ΔE 5 entre le vêtement et le décor autour, seuil 15) |
| `p2_morph_yasmine_colere` Yasmine · « colere » | 0 | 0 | 18.2 | Yasmine 300 | ✓ |
| `p2_morph_yasmine_joie` Yasmine · « joie » | 0 | 0 | 16.7 | Yasmine 300 | ✓ |
| `p2_morph_yasmine_pleurs` Yasmine · « pleurs » | 0 | 0 | 13.8 | Yasmine 300 | ✓ |
| `p2_pm_colere` Expression « colere » · plan moyen (salon) | 0 | 0 | 27.9 | Malo 301 | ✓ |
| `p2_pm_degout` Expression « degout » · plan moyen (salon) | 0 | 0 | 31.6 | Malo 301 | ✓ |
| `p2_pm_determination` Expression « determination » · plan moyen (salon) | 0 | 0 | 32.8 | Malo 301 | ✓ |
| `p2_pm_joie` Expression « joie » · plan moyen (salon) | 0 | 0 | 34.2 | Malo 301 | ✓ |
| `p2_pm_mefiance` Expression « mefiance » · plan moyen (salon) | 0 | 0 | 30.4 | Malo 301 | ✓ |
| `p2_pm_neutre` Expression « neutre » · plan moyen (salon) | 0 | 0 | 33.0 | Malo 301 | ✓ |
| `p2_pm_panique` Expression « panique » · plan moyen (salon) | 0 | 0 | 31.8 | Malo 301 | ✓ |
| `p2_pm_peur` Expression « peur » · plan moyen (salon) | 0 | 0 | 31.1 | Malo 301 | ✓ |
| `p2_pm_pleurs` Expression « pleurs » · plan moyen (salon) | 0 | 0 | 34.3 | Malo 301 | ✓ |
| `p2_pm_rire` Expression « rire » · plan moyen (salon) | 0 | 0 | 27.1 | Malo 301 | ✓ |
| `p2_pm_surprise` Expression « surprise » · plan moyen (salon) | 0 | 0 | 38.0 | Malo 301 | ✓ |
| `p2_pm_tristesse` Expression « tristesse » · plan moyen (salon) | 0 | 0 | 33.7 | Malo 301 | ✓ |

## Phase 3

| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |
|---|---|---|---|---|---|
| `p3_assis` Assise sur une chaise libre, vue de trois-quarts (cuisine) | 0 | 0 | 30.7 | Odette 228 | ✓ |
| `p3_assis_profil` Assise sur une chaise libre, vue presque de profil (cuisine) | 0 | 0 | 28.5 | Odette 263 | ✓ |
| `p3_cinq` Cinq personnages sur trois plans : assis, debout derrière, debout devant (salon) | 0 | 1 | 59.9 | Bernard 139, Odette 132, Gaspard 125, Hugo 117, Léa 131 | A groupe en 9:16 : 40 % de la hauteur sans personnage (haut 7 %, bas 33 %, seuil 35 %) |
| `p3_discussion` Deux personnages qui discutent, étagés, plan américain (salon) | 0 | 0 | 39.2 | Malo 251, Inès 183 | ✓ |
| `p3_epaule_face` Main sur l’épaule proche (rue) | 0 | 0 | 41.3 | Malo 215, Hugo 198 | ✓ |
| `p3_epaule_mutuel` Main sur l’épaule proche, les deux (rue) | 0 | 0 | 44.2 | Malo 215, Hugo 198 | ✓ |
| `p3_epaule_trois_quarts` Main sur l’épaule proche, vue de trois-quarts (rue) | 0 | 0 | 46.0 | Malo 216, Hugo 185 | ✓ |
| `p3_objet` Tenir un objet : livre à deux mains, tasse (chambre) | 0 | 0 | 32.5 | Léa 183, Malo 190 | ✓ |
| `p3_table` Trois personnages autour d’une table, plongée (cuisine) | 0 | 3 | 38.3 | Odette 192, Léa 141, Bernard 204 | A groupe en 9:16 : 39 % de la hauteur sans personnage (haut 8 %, bas 31 %, seuil 35 %)<br>A Odette : corps coupé par le bord de l'image (23 % hors cadre)<br>A Bernard : corps coupé par le bord de l'image (19 % hors cadre) |

## Phase 4

| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |
|---|---|---|---|---|---|
| `p4_chambre` Décor : Chambre | 0 | 0 | 21.8 | Inès 140 | ✓ |
| `p4_chambre_nuit` Décor : Chambre de nuit | 0 | 0 | 28.8 | Inès 140 | ✓ |
| `p4_cuisine` Décor : Cuisine | 0 | 0 | 23.4 | Inès 146 | ✓ |
| `p4_matieres_interieur` Matières : bois, métal, tissu, verre, béton, plastique · lumière interieur | 0 | 0 | 18.0 |  | ✓ |
| `p4_matieres_jour` Matières : bois, métal, tissu, verre, béton, plastique · lumière jour | 0 | 0 | 18.2 |  | ✓ |
| `p4_matieres_nuit` Matières : bois, métal, tissu, verre, béton, plastique · lumière nuit | 0 | 0 | 15.1 |  | ✓ |
| `p4_nuit` Décor : Rue de nuit | 0 | 1 | 24.5 | Malo 139 | A Source lumineuse très grande à l’écran : vitrine (125 px de rayon) |
| `p4_rue` Décor : Rue (jour) | 0 | 0 | 24.6 | Malo 139 | ✓ |
| `p4_salon` Décor : Salon | 0 | 0 | 19.5 | Inès 139 | ✓ |

## Phase 5

| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |
|---|---|---|---|---|---|
| `p5_distances_jour` Personnages de 3 à 13 m de la caméra (rue, jour) | 0 | 1 | 34.9 | Léa 206, Malo 186, Inès 122, Bernard 87, Odette 60 | A Bernard : seulement 23 % du personnage est visible |
| `p5_distances_nuit` Personnages de 3 à 13 m de la caméra (rue, nuit) | 0 | 2 | 39.1 | Léa 206, Malo 186, Inès 122, Bernard 87, Odette 60 | A Bernard : seulement 23 % du personnage est visible<br>A Source lumineuse très grande à l’écran : vitrine (143 px de rayon) |
| `p5_foule_9x16` Groupe de cinq en quinconce, plongée, plan américain 9:16 (rue) | 0 | 0 | 26.8 | Gaspard 121, Hugo 136, Bernard 175, Odette 194, Léa 158 | ✓ |
| `p5_lumiere_interieur` Éclairage intérieur (salon) | 0 | 0 | 29.3 | Inès 324 | ✓ |
| `p5_lumiere_jour` Éclairage jour (rue) | 0 | 0 | 31.3 | Inès 324 | ✓ |
| `p5_lumiere_nuit` Éclairage nuit (rue, entre deux réverbères) | 0 | 2 | 39.4 | Inès 324 | A Source lumineuse très grande à l’écran : vitrine (182 px de rayon)<br>A Source lumineuse très grande à l’écran : fenetre (58 px de rayon) |
| `p5_lumiere_nuit_reverbere` Éclairage nuit (sous un réverbère) | 0 | 3 | 30.3 | Inès 324 | A Source lumineuse très grande à l’écran : vitrine (193 px de rayon)<br>A Source lumineuse très grande à l’écran : fenetre (61 px de rayon)<br>A Source lumineuse très grande à l’écran : fenetre (61 px de rayon) |
| `p5_plan_GP` Gros plan (rue, jour) | 0 | 0 | 26.2 | Malo 432 | ✓ |
| `p5_plan_PE` Plan d'ensemble (rue, jour) | 0 | 0 | 24.1 | Malo 88 | ✓ |
| `p5_plan_PL` Plan en pied (rue, jour) | 0 | 0 | 25.4 | Malo 177 | ✓ |
| `p5_plan_PM` Plan moyen (rue, jour) | 0 | 0 | 26.6 | Malo 306 | ✓ |
| `p5_plan_PR` Plan rapproché (rue, jour) | 0 | 1 | 22.9 | Malo 409 | A Malo : se détache mal du fond (écart de couleur ΔE 15 entre le vêtement et le décor autour, seuil 15) |
| `p5_plan_TGP` Très gros plan (rue, jour) | 0 | 0 | 25.8 | Malo 729 | ✓ |
