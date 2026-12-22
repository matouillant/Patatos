# Assemble les rendus en une planche : une ligne par ennemi, huit images par cycle.
# Usage : python3 outils/creatures-planche.py <dossier>
import re, sys
from PIL import Image
noms = re.findall(r'^  \["(\w+)"', open("outils/creatures.mjs").read(), re.M)
t = 160
planche = Image.new("RGBA", (8 * t, len(noms) * t))
for i, nom in enumerate(noms):
    planche.paste(Image.open(f"{sys.argv[1]}/{nom}.png"), (0, i * t))
planche.save("public/foes.webp", quality=86, method=6)
print(noms, planche.size)
