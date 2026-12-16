# Planche comparative de l'étude de direction artistique : Référence | A | B | C × 3 situations.
# python3 stylestills/tests/planche_da.py <dossier images étude> <dossier images référence> <sortie.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
src, ref, out = sys.argv[1:4]
F = '/home/user/3Dvideo/library/fonts/Poppins-ExtraBold.ttf'
f1, f2, f3 = ImageFont.truetype(F, 34), ImageFont.truetype(F, 22), ImageFont.truetype(F, 27)
TW, TH, G, LW, HH = 405, 720, 12, 200, 130
sits = [('gros_plan', 'Gros plan\némotionnel', 'full_54.png'), ('table', 'Repas\nà table', 'full_16.png'), ('dehors', 'Extérieur\nà plusieurs', 'full_6.png')]
cols = [('RÉFÉRENCE', 'vidéo fournie (analyse)', None), ('A · 2,5D', 'personnages dessinés 2D,\ndécor toon à traits', 'A'),
        ('B · 3D simplifiée', 'rig 3D en aplats + contour,\ndécor 3D à lumière douce', 'B'), ('C · moteur actuel', 'toon éclairé, liseré,\nAO, bloom, ACES', 'C')]
W, H = LW + 4 * (TW + G) + G, HH + 3 * (TH + G) + G
im = Image.new('RGB', (W, H), (24, 22, 20)); d = ImageDraw.Draw(im)
for j, (t, sub, m) in enumerate(cols):
    x = LW + G + j * (TW + G)
    d.text((x + TW / 2, 38), t, font=f1, fill=(255, 214, 80) if m else (200, 200, 200), anchor='mm')
    d.multiline_text((x + TW / 2, 92), sub, font=f2, fill=(220, 215, 205), anchor='mm', align='center')
for i, (s, lab, rf) in enumerate(sits):
    y = HH + G + i * (TH + G)
    d.multiline_text((LW / 2, y + TH / 2), lab, font=f3, fill=(240, 236, 228), anchor='mm', align='center')
    for j, (_, _, m) in enumerate(cols):
        p = f'{ref}/{rf}' if m is None else f'{src}/{s}_{m}.png'
        im.paste(Image.open(p).convert('RGB').resize((TW, TH), Image.LANCZOS), (LW + G + j * (TW + G), y))
im.save(out, quality=92)
print(out, im.size)
