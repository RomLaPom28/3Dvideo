"""Non-régression visuelle : compare deux dossiers d'images (référence, nouvelle). python3 tests/compare.py REF NEW [noms...]
Les scènes avec post-traitement (GTAO, bloom, ombres VSM) ne sont pas déterministes au pixel près sous SwiftShader :
deux rendus du même code diffèrent sur ~0,3 % des pixels, de façon éparpillée. On compare donc les images réduites 4 fois
(moyenne par blocs de 4×4) : le bruit isolé s'efface, un vrai changement de forme ou de couleur reste.
Une image est « changée » si plus de 0,05 % des blocs diffèrent de plus de 8/255. Code de sortie 1 si une image a changé."""
import sys, os
from PIL import Image, ImageChops
ref, new, names = sys.argv[1], sys.argv[2], sys.argv[3:]
names = names or sorted(f[:-4] for f in os.listdir(ref) if f.endswith('.png'))
bad = 0
for n in names:
    a, b = Image.open(f'{ref}/{n}.png').convert('RGB'), Image.open(f'{new}/{n}.png').convert('RGB')
    a, b = a.reduce(4), b.reduce(4)
    d = ImageChops.difference(a, b).convert('L')
    hist = d.histogram(); tot = sum(hist); changed = sum(hist[9:]) / tot; mx = max(i for i, v in enumerate(hist) if v)
    flag = changed > 0.0005
    bad += flag
    print(f"{'CHANGÉ' if flag else 'ok    '} {n:24s} blocs modifiés {changed*100:6.3f} %  écart max {mx}")
print(f"\n{bad} image(s) modifiée(s) sur {len(names)}")
sys.exit(1 if bad else 0)
