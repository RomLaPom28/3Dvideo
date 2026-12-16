"""Planche de validation des corrections de la direction B : avant (commit des tests d'images fixes) / après (out/b actuel).

Les images « avant » sont lues dans git (commit AVANT), les « après » dans out/b. Chaque ligne = un point corrigé,
avec sous chaque vignette la mesure utile (vide haut + bas, ΔE vêtement/fond, hauteur, défauts du contrôle).
Usage : python3 tests/planche_validation_b.py  ->  deliveries/tests_images_fixes/planche_validation_corrections.jpg
"""
import io, json, os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
SRC = os.path.join(ROOT, 'out', 'b')
DST = os.path.join(REPO, 'deliveries', 'tests_images_fixes')
AVANT = '5acdc47'
FT = os.path.join(REPO, 'library', 'fonts', 'Poppins-ExtraBold.ttf')
FN = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG, FG, MUTED, AV, AP = (24, 22, 20), (242, 236, 224), (170, 162, 150), (200, 90, 70), (90, 180, 100)
W, LEFT, GAP = 1440, 300, 10


def f(p, s):
    return ImageFont.truetype(p, s)


def charge(i, avant):
    if avant:
        g = lambda ext: subprocess.run(['git', 'show', f'{AVANT}:stylestills/out/b/{i}.{ext}'], cwd=REPO, capture_output=True, check=True).stdout
        return Image.open(io.BytesIO(g('jpg'))).convert('RGB'), json.loads(g('json'))
    return Image.open(os.path.join(SRC, i + '.jpg')).convert('RGB'), json.load(open(os.path.join(SRC, i + '.json')))


def mesure(res, quoi):
    m, iss = res['qa']['mesures'], res['qa']['issues']
    e = sum(1 for k in iss if k['level'] == 'erreur')
    qa = '✓' if not iss else f'{e} E · {len(iss) - e} A'
    if quoi == 'vide':
        return f"vide {round(100 * (m.get('vide_haut', 0) + m.get('vide_bas', 0)))} % · {qa}" if 'vide_haut' in m else qa
    if quoi == 'de':
        d = [(p['nom'], p['ecart_couleur']) for p in m.get('personnages', []) if 'ecart_couleur' in p]
        n, v = min(d, key=lambda x: x[1]) if d else ('–', 0)
        return f'ΔE min {v} ({n}) · {qa}'
    if quoi == 'taille':
        p = res['params']
        return f"{p.get('hauteur_m', '?')} m · {p.get('tetes', '?')} têtes"
    return qa


def ligne(titre, texte, tuiles, h=380):
    """tuiles : liste de (id, avant?, légende|mesure)."""
    imgs = []
    for i, av, quoi in tuiles:
        im, res = charge(i, av)
        w = round(im.width * h / im.height)
        imgs.append((im.resize((w, h), Image.LANCZOS), av, mesure(res, quoi) if quoi in ('vide', 'de', 'taille', 'qa') else quoi))
    H = h + 80
    L = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(L)
    d.text((18, 6), titre, font=f(FT, 30), fill=FG)
    y = 52
    for t in textwrap.wrap(texte, 26):
        d.text((20, y), t, font=f(FN, 19), fill=MUTED)
        y += 25
    x = LEFT
    prev = None
    for im, av, cap in imgs:
        if prev is not None and prev != av:
            x += 14
        if x + im.width > W - 8:
            break
        L.paste(im, (x, 40))
        col = AV if av else AP
        d.rectangle([x, 40, x + im.width - 1, 40 + h - 1], outline=col, width=4)
        tag = 'AVANT' if av else 'APRÈS'
        tw = d.textlength(tag, font=f(FB, 17))
        d.rectangle([x, 40, x + tw + 14, 66], fill=col)
        d.text((x + 7, 43), tag, font=f(FB, 17), fill=(255, 255, 255))
        fo = f(FN, 16)
        while d.textlength(cap, font=fo) > im.width - 4 and len(cap) > 4:
            cap = cap[:-2]
        d.text((x + 2, 46 + h), cap, font=fo, fill=FG)
        x += im.width + GAP
        prev = av
    return L


def main():
    L = []
    L.append(ligne('1 · Groupes 9:16', 'Étagement en profondeur, plongée, plan américain ; seules les têtes contraignent les bords. Règle ajoutée : sol + plafond vides ≤ 35 %.',
                   [('p3_cinq', True, 'vide'), ('p5_foule_9x16', True, 'vide'), ('p3_cinq', False, 'vide'), ('p5_foule_9x16', False, 'vide'), ('p3_discussion', False, 'vide'), ('p3_table', False, 'vide')], 340))
    L.append(ligne('2 · Contact', 'Main sur l’épaule PROCHE seulement (mainSurEpaule), poussée hors de la sphère de la tête. Testé de face, 3/4 et à deux.',
                   [('p3_epaule_loin', True, 'qa'), ('p3_epaule_face', False, 'qa'), ('p3_epaule_trois_quarts', False, 'qa'), ('p3_epaule_mutuel', False, 'qa')], 420))
    L.append(ligne('3 · Assise', 'Chaise libre, rien entre caméra et bassin (contrôle par rayon), vue de 3/4 du côté ouvert ou presque de profil.',
                   [('p3_assis', True, 'qa'), ('p3_assis', False, 'qa'), ('p3_assis_profil', False, 'qa')], 420))
    L.append(ligne('4a · Chauve', 'Couronne continue de l’oreille à la nuque, bord haut festonné, au lieu de touffes séparées.',
                   [('p1_coif_chauve_profil', True, 'Profil'), ('p1_coif_chauve_dos', True, 'Dos'), ('p1_coif_chauve_profil', False, 'Profil'), ('p1_coif_chauve_dos', False, 'Dos')], 300))
    L.append(ligne('4b · Franges', 'Calotte modelée : bord effilé, pattes, nuque ; frange découpée en mèches pointues.',
                   [('p1_coif_carre_face', True, 'Carré'), ('p1_coif_piques_profil', True, 'Piques, profil'), ('p1_coif_carre_face', False, 'Carré'), ('p1_coif_piques_profil', False, 'Piques, profil')], 300))
    L.append(ligne('5 · Dégoût', 'Yeux plissés qui se détournent, nez froncé, rictus d’un côté sur dents serrées, teint verdâtre. Plus de langue.',
                   [('p2_gp_degout', True, 'qa'), ('p2_gp_degout', False, 'qa')], 300))
    L.append(ligne('6 · Contraste', 'Mesure sur les pixels de vêtement ; sous ΔE 16 la valeur du vêtement s’éloigne de celle du fond puis nouveau rendu.',
                   [('p3_cinq', True, 'de'), ('p5_foule_9x16', True, 'de'), ('p3_cinq', False, 'de'), ('p5_foule_9x16', False, 'de')], 420))
    L.append(ligne('7 · Hugo', 'Jambe, tronc et bras raccourcis (fiche seule) : de 3,7 à moins de 3,3 têtes.',
                   [('p1_hugo_face', True, 'taille'), ('p1_bernard_face', True, 'taille'), ('p1_hugo_face', False, 'taille'), ('p1_bernard_face', False, 'taille')], 360))
    L.append(ligne('8 · Rotation', 'Avant : calque qui glisse (profil). Après : la tête entière tourne (34° max), sans décoller le visage de la coiffure. Grille complète : planche 1d.',
                   [('p1_profil_triche_profil', True, 'Profil, calque glissé'), ('p1_rot_glisse_60', False, '60°, calque'), ('p1_rot_tete_60', False, '60°, tête'),
                    ('p1_rot_glisse_90', False, '90°, calque'), ('p1_rot_tete_90', False, '90°, tête')], 260))
    head = 130
    S = Image.new('RGB', (W, head + sum(x.height for x in L) + 10 * len(L)), BG)
    d = ImageDraw.Draw(S)
    d.text((18, 16), 'Direction B · validation des corrections', font=f(FT, 44), fill=FG)
    d.text((20, 78), 'Rouge : avant (tests du 16/12). Vert : après. Sous chaque image : mesure du contrôle automatique (✓ = aucun défaut).', font=f(FN, 21), fill=MUTED)
    y = head
    for x in L:
        S.paste(x, (0, y))
        y += x.height + 10
    os.makedirs(DST, exist_ok=True)
    out = os.path.join(DST, 'planche_validation_corrections.jpg')
    S.save(out, quality=88)
    print(out)


if __name__ == '__main__':
    main()
