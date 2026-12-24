# Assemble public/hero.webp (8 colonnes de 256 px) et public/portrait.webp (accueil).
# Usage : python3 outils/patatos-planche.py <dossier>
import sys
from PIL import Image
d, t = sys.argv[1], 256
planche = Image.new("RGBA", (8 * t, 4 * t))
for i in range(32):
    planche.paste(Image.open(f"{d}/p{i}.png"), (i % 8 * t, i // 8 * t))
planche.save("public/hero.webp", quality=88, method=6)
g = Image.new("RGBA", (3 * 640, 640))
for i in range(3):
    g.paste(Image.open(f"{d}/grand{i}.png"), (i * 640, 0))
g.save("public/portrait.webp", quality=86, method=6)
