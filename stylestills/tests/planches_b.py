"""Planches comparatives des tests d'images fixes « 3D simplifiée » (lisibles sur téléphone : 1440 px de large).

Lit out/b/<id>.jpg et out/b/<id>.json (paramètres, contrôle automatique, temps) et écrit deliveries/tests_images_fixes/ :
  - une planche par série (rotations, coiffures, vêtements, expressions, scènes, décors, robustesse),
    chaque vignette porte un badge : ✓ (aucun défaut détecté) ou « n E · m A » (erreurs, alertes) ;
  - planche_defauts_*.jpg : les images avec erreurs, défauts encadrés et numérotés, avec la liste ;
  - rapport.md : défauts par test, mesures (taille des visages en px, part visible, contraste), temps de rendu.
Usage : python3 tests/planches_b.py
"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'out', 'b')
DST = os.path.join(os.path.dirname(ROOT), 'deliveries', 'tests_images_fixes')
FONT_T = os.path.join(os.path.dirname(ROOT), 'library', 'fonts', 'Poppins-ExtraBold.ttf')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG, FG, MUTED = (24, 22, 20), (242, 236, 224), (170, 162, 150)
RED, ORANGE, GREEN = (230, 60, 50), (240, 150, 30), (90, 180, 100)
SHEET_W = 1440


def f(path, size):
    return ImageFont.truetype(path, size)


def load(i):
    p = os.path.join(SRC, i + '.json')
    if not os.path.exists(p):
        return None, None
    return Image.open(os.path.join(SRC, i + '.jpg')).convert('RGB'), json.load(open(p))


def badge(d, x, y, res, size=26):
    iss = res['qa']['issues']
    e = sum(1 for k in iss if k['level'] == 'erreur')
    a = len(iss) - e
    txt, col = ('✓', GREEN) if not iss else (f'{e} E · {a} A' if e else f'{a} A', RED if e else ORANGE)
    fo = f(FONT_B, size)
    w = d.textlength(txt, font=fo) + 20
    d.rounded_rectangle([x, y, x + w, y + size + 14], radius=10, fill=col)
    d.text((x + 10, y + 5), txt, font=fo, fill=(255, 255, 255))


def grid(name, title, subtitle, rows, cols, col_labels=None, row_labels=None, tile_w=None, label_fn=None):
    """rows : liste de listes d'ids (None = case vide)."""
    lab_w = 190 if row_labels else 0
    tile_w = tile_w or (SHEET_W - lab_w - 20 - 10 * (cols - 1)) // cols
    # hauteur de vignette d'après la première image trouvée de chaque ligne
    head_h = 150 + (50 if col_labels else 0)
    imgs, heights = [], []
    for r in rows:
        line = []
        h = 0
        for i in r:
            im, res = load(i) if i else (None, None)
            if im is not None:
                th = round(im.height * tile_w / im.width)
                h = max(h, th)
            line.append((i, im, res))
        imgs.append(line)
        heights.append(h or tile_w)
    cap = 44 if label_fn else 0
    H = head_h + sum(h + cap + 14 for h in heights) + 20
    S = Image.new('RGB', (SHEET_W, H), BG)
    d = ImageDraw.Draw(S)
    d.text((20, 18), title, font=f(FONT_T, 46), fill=FG)
    y0 = 84
    for line in textwrap.wrap(subtitle, 95):
        d.text((22, y0), line, font=f(FONT, 24), fill=MUTED)
        y0 += 30
    head_h = max(head_h, y0 + (50 if col_labels else 0) + 10)
    if col_labels:
        for c, lab in enumerate(col_labels):
            x = lab_w + 10 + c * (tile_w + 10)
            fo = f(FONT_T, 28)
            d.text((x + tile_w / 2 - d.textlength(lab, font=fo) / 2, head_h - 50), lab, font=fo, fill=(255, 200, 70))
    y = head_h
    for r, line in enumerate(imgs):
        if row_labels:
            yy = y + heights[r] // 2 - 40
            for k, part in enumerate(row_labels[r].split('\n')):
                d.text((14, yy + k * 34), part, font=f(FONT_T if k == 0 else FONT, 28 if k == 0 else 21), fill=FG if k == 0 else MUTED)
        for c, (i, im, res) in enumerate(line):
            x = lab_w + 10 + c * (tile_w + 10)
            if im is None:
                continue
            th = round(im.height * tile_w / im.width)
            S.paste(im.resize((tile_w, th), Image.LANCZOS), (x, y))
            badge(d, x + 8, y + 8, res, 22 if tile_w < 300 else 26)
            if label_fn:
                t = label_fn(i, res)
                fo = f(FONT, 22)
                while d.textlength(t, font=fo) > tile_w and len(t) > 4:
                    t = t[:-2]
                d.text((x + 4, y + th + 8), t, font=fo, fill=FG)
        y += heights[r] + cap + 14
    os.makedirs(DST, exist_ok=True)
    S.save(os.path.join(DST, name + '.jpg'), quality=88)
    return name


def defects_sheets(ids):
    """Images avec au moins une erreur : défauts encadrés et numérotés, liste à côté."""
    bad = []
    for i in ids:
        im, res = load(i)
        if res and any(k['level'] == 'erreur' for k in res['qa']['issues']):
            bad.append((i, im, res))
    pages, per = [], 6
    for p in range(0, len(bad), per):
        chunk = bad[p:p + per]
        tile_w = 420
        blocks = []
        for i, im, res in chunk:
            sc = tile_w / im.width
            th = round(im.height * sc)
            t = im.resize((tile_w, th), Image.LANCZOS)
            dd = ImageDraw.Draw(t)
            for n, k in enumerate(res['qa']['issues']):
                if k.get('box'):
                    x0, y0, x1, y1 = [v * sc for v in k['box']]
                    col = RED if k['level'] == 'erreur' else ORANGE
                    dd.rectangle([x0, y0, x1, y1], outline=col, width=4)
                    dd.rectangle([max(0, x0), max(0, y0 - 26), max(0, x0) + 34, max(0, y0)], fill=col)
                    dd.text((max(0, x0) + 6, max(0, y0) - 25), str(n + 1), font=f(FONT_B, 20), fill=(255, 255, 255))
            lines = []
            for n, k in enumerate(res['qa']['issues']):
                for j, w in enumerate(textwrap.wrap(f"{n + 1}. {k['msg']}", 62)):
                    lines.append((w, RED if k['level'] == 'erreur' else ORANGE, j == 0))
            blocks.append((i, t, res, lines))
        H = 120 + sum(max(b[1].height, 60 + 30 * len(b[3])) + 30 for b in blocks)
        S = Image.new('RGB', (SHEET_W, H), BG)
        d = ImageDraw.Draw(S)
        d.text((20, 18), f'Défauts détectés automatiquement ({p // per + 1}/{(len(bad) + per - 1) // per})', font=f(FONT_T, 44), fill=FG)
        d.text((22, 80), 'Rouge : erreur (à corriger avant production) · orange : alerte (à juger). Cadres = position dans l’image.', font=f(FONT, 22), fill=MUTED)
        y = 120
        for i, t, res, lines in blocks:
            S.paste(t, (20, y))
            d.text((460, y), res['titre'], font=f(FONT_T, 28), fill=FG)
            d.text((460, y + 38), i, font=f(FONT, 19), fill=MUTED)
            yy = y + 70
            for w, col, first in lines:
                d.text((460, yy), w, font=f(FONT, 21), fill=col if first else FG)
                yy += 29
            y += max(t.height, yy - y) + 30
        name = f'planche_defauts_{p // per + 1}'
        S.save(os.path.join(DST, name + '.jpg'), quality=88)
        pages.append(name)
    return pages


def report(ids, sheets):
    L = ['# Tests d’images fixes « 3D simplifiée » : rapport automatique', '',
         'Généré par `stylestills/tests/planches_b.py` à partir de `stylestills/out/b/*.json`.', '']
    tot_t = 0
    n_e = n_a = 0
    phases = {}
    for i in ids:
        _, res = load(i)
        if not res:
            continue
        phases.setdefault(res['phase'], []).append(res)
    for ph in sorted(phases):
        L += [f'## Phase {ph}', '', '| Test | Erreurs | Alertes | Rendu (s) | Visages (rayon px) | Défauts |', '|---|---|---|---|---|---|']
        for res in phases[ph]:
            iss = res['qa']['issues']
            e = sum(1 for k in iss if k['level'] == 'erreur')
            a = len(iss) - e
            n_e += e
            n_a += a
            t = res['temps_ms']['total_page'] / 1000
            tot_t += t
            pers = res['qa']['mesures'].get('personnages', [])
            faces = ', '.join(f"{m['nom']} {m.get('tete_px', '–')}" for m in pers)
            msgs = '<br>'.join(('**E** ' if k['level'] == 'erreur' else 'A ') + k['msg'] for k in iss) or '✓'
            L.append(f"| `{res['id']}` {res['titre']} | {e} | {a} | {t:.1f} | {faces} | {msgs} |")
        L.append('')
    L = L[:4] + [f'**{len(ids)} images**, {n_e} erreurs et {n_a} alertes détectées, temps de rendu cumulé {tot_t:.0f} s '
                 f'(moyenne {tot_t / max(1, len(ids)):.1f} s par image, 3 rendus en parallèle).', '',
                 'Planches : ' + ', '.join(f'`{s}.jpg`' for s in sheets), ''] + L[4:]
    open(os.path.join(DST, 'rapport.md'), 'w').write('\n'.join(L))


def main():
    ids = sorted(x[:-5] for x in os.listdir(SRC) if x.endswith('.json') and not x.startswith('_'))
    have = set(ids)
    V = ['face', 'trois_quarts', 'profil', 'dos']
    VL = ['Face', 'Trois-quarts', 'Profil', 'Dos']
    M = ['lea', 'hugo', 'bernard', 'odette', 'gaspard']
    sheets = []

    def lab_hauteur(f):
        _, r = load(f'p1_{f}_face')
        if not r:
            return f
        p = r['params']
        return f"{p['personnages'][0]['nom']}\n{p['personnages'][0]['morpho']}\n{p['hauteur_m']} m · {p['tetes']} têtes"

    sheets.append(grid('1a_rotations', 'Phase 1 · Morphologies sous 4 angles',
                       'Cinq morphologies (enfant, mince, corpulent, âgée, colosse), même éclairage, même échelle de cadrage par personnage. '
                       'Badge : défauts détectés automatiquement.', [[f'p1_{m}_{v}' for v in V] for m in M], 4, VL, [lab_hauteur(m) for m in M]))
    C = ['boucles', 'piques', 'chignon', 'chauve', 'carre', 'longs', 'queue', 'bonnet', 'raie']
    for k, part in enumerate([C[:5], C[5:]]):
        sheets.append(grid(f'1b_coiffures_{k + 1}', f'Phase 1 · Coiffures ({k + 1}/2)', 'Volumes fermés posés sur le crâne, front dégagé. Même tête, quatre angles.',
                           [[f'p1_coif_{c}_{v}' for v in V] for c in part], 4, VL, part))
    VT = ['manteau', 'pull', 'robe', 'gilet', 'costume', 'salopette']
    sheets.append(grid('1c_vetements', 'Phase 1 · Vêtements', 'Même morphologie adulte ; détails (boutons, bandes, col, cravate, bretelles) peints sur le tronc.',
                       [[f'p1_vet_{c}_{v}' for v in ['face', 'trois_quarts', 'dos']] for c in VT], 3, ['Face', 'Trois-quarts', 'Dos'], VT))
    RA = [0, 30, 45, 60, 90, 135]
    sheets.append(grid('1d_visage_rotation', 'Phase 1 · Visage tourné vers la caméra, 6 angles',
                       'Corps de face (0°) à trois-quarts dos (135°). Ligne 1 : rien. Ligne 2 : ancien calque qui glisse de 35 % (le visage se décolle '
                       'de la coiffure). Ligne 3 : la tête entière tourne de 50 % de l’écart, 34° au plus, pupilles compensées (méthode retenue).',
                       [[f'p1_rot_{m}_{a}' for a in RA] for m in ['fixe', 'glisse', 'tete']], 6, [f'{a}°' for a in RA],
                       ['Fixe', 'Glisse\n(ancien)', 'Tête\n(retenu)']))
    E = ['neutre', 'joie', 'tristesse', 'colere', 'peur', 'surprise', 'degout', 'rire', 'pleurs', 'mefiance', 'determination', 'panique']
    EL = ['Neutre', 'Joie', 'Tristesse', 'Colère', 'Peur', 'Surprise', 'Dégoût', 'Rire', 'Pleurs', 'Méfiance', 'Détermination', 'Panique']
    lab = lambda i, r: EL[E.index(i.split('_')[-1])] if i.split('_')[-1] in E else r['titre']
    sheets.append(grid('2a_expressions_gros_plan', 'Phase 2 · 12 expressions en gros plan', 'Yeux, sourcils, bouche, larmes, sueur, voiles de couleur (peur, dégoût).',
                       [[f'p2_gp_{e}' for e in E[k:k + 3]] for k in range(0, 12, 3)], 3, label_fn=lab))
    sheets.append(grid('2b_expressions_plan_moyen', 'Phase 2 · 12 expressions en plan moyen (9:16)', 'Même personnage dans le salon, cadrage à mi-cuisse : l’expression doit rester lisible.',
                       [[f'p2_pm_{e}' for e in E[k:k + 4]] for k in range(0, 12, 4)], 4, label_fn=lab))
    sheets.append(grid('2c_expressions_morphologies', 'Phase 2 · Mêmes expressions sur 5 morphologies', 'Joie, colère, pleurs : le visage garde ses proportions quelle que soit la taille de tête.',
                       [[f'p2_morph_{m}_{e}' for e in ['joie', 'colere', 'pleurs']] for m in M], 3, ['Joie', 'Colère', 'Pleurs'], M))
    S3 = ['p3_discussion', 'p3_table', 'p3_cinq', 'p3_epaule_face', 'p3_epaule_trois_quarts', 'p3_epaule_mutuel', 'p3_objet', 'p3_assis', 'p3_assis_profil']
    tl = lambda i, r: r['titre'].split(' (')[0]
    L3 = {'p3_discussion': '2 qui discutent', 'p3_table': '3 autour d’une table', 'p3_cinq': '5 dans une pièce',
          'p3_epaule_face': 'Épaule proche, face', 'p3_epaule_trois_quarts': 'Épaule proche, 3/4', 'p3_epaule_mutuel': 'Épaule proche, les deux',
          'p3_objet': 'Tenir un objet', 'p3_assis': 'Assise, trois-quarts', 'p3_assis_profil': 'Assise, presque profil'}
    sheets.append(grid('3_scenes', 'Phase 3 · Scènes à plusieurs personnages', 'Chevauchements, proportions entre morphologies, accessoires, poses assises et contacts (épaules, objets).',
                       [S3[:3], S3[3:6], S3[6:]], 3, label_fn=lambda i, r: L3[i] + (f" · vide {round(100 * (r['qa']['mesures'].get('vide_haut', 0) + r['qa']['mesures'].get('vide_bas', 0)))} %" if len(r['params']['personnages']) > 1 else '')))
    sheets.append(grid('4a_decors', 'Phase 4 · Décors', 'Cuisine, salon, rue, chambre, rue de nuit, chambre de nuit. Un personnage pour l’échelle.',
                       [['p4_cuisine', 'p4_salon', 'p4_rue'], ['p4_chambre', 'p4_nuit', 'p4_chambre_nuit']], 3, label_fn=tl))
    sheets.append(grid('4b_matieres', 'Phase 4 · Matières sous trois lumières', 'Bois, métal, tissu, verre, béton, plastique : rendu mat et doux, volumes chanfreinés.',
                       [['p4_matieres_interieur'], ['p4_matieres_jour'], ['p4_matieres_nuit']], 1, row_labels=['Intérieur', 'Jour', 'Nuit'], tile_w=1000))
    sheets.append(grid('5a_valeurs_de_plan', 'Phase 5 · Valeurs de plan en 9:16', 'Cadrage calculé automatiquement depuis le personnage (très gros plan → plan d’ensemble).',
                       [['p5_plan_TGP', 'p5_plan_GP', 'p5_plan_PR'], ['p5_plan_PM', 'p5_plan_PL', 'p5_plan_PE']], 3, label_fn=tl))
    sheets.append(grid('5b_eclairages_distances', 'Phase 5 · Éclairages et distances', 'Jour, intérieur, nuit (entre deux réverbères / dessous) ; personnages de 2 à 11 m ; groupe serré.',
                       [['p5_lumiere_jour', 'p5_lumiere_interieur', 'p5_lumiere_nuit', 'p5_lumiere_nuit_reverbere'], ['p5_distances_jour', 'p5_distances_nuit', 'p5_foule_9x16']], 4, label_fn=tl))
    if 'p1_yasmine_face' in have:
        sheets.append(grid('6_personnage_supplementaire', 'Coût d’un personnage supplémentaire : Yasmine',
                           'Une fiche de données (morphologie « mince » ajustée, coiffure, vêtement, couleurs) : 4 angles et 3 expressions, sans autre code.',
                           [[f'p1_yasmine_{v}' for v in V], [f'p2_morph_yasmine_{e}' for e in ['joie', 'colere', 'pleurs']] + [None]], 4, label_fn=lambda i, r: r['titre'].split(' · ')[-1].replace('« ', '').replace(' »', '')))
    sheets += defects_sheets(ids)
    report(ids, sheets)
    print('\n'.join(sheets))


if __name__ == '__main__':
    main()
