# Décline les illustrations de props.webp pour les mondes 2 à 5 et range les objets 3D.
# Usage : python3 outils/decors-planche.py <dossier des rendus>
import sys
import numpy as np
from PIL import Image
d = sys.argv[1]
src = np.asarray(Image.open("public/props.webp").convert("RGBA")).astype(float) / 255
smooth = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def ramp(x, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(x, xs, [s[1][i] for s in stops]) for i in range(3)], -1)
def cells(h, w, n, seed):  # bruit doux
    g = np.random.default_rng(seed).random((n, n))
    im = Image.fromarray((g * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
    return np.asarray(im).astype(float) / 255
def split(a):
    c = a[..., :3]
    hi, lo = c.max(-1), c.min(-1)
    # part de verdure : le vert dépasse nettement le bleu et suit ou domine le rouge
    green = smooth(0.0, 0.07, (c[..., 1] - c[..., 0] * 0.8)) * smooth(0.12, 0.3, (hi - lo) / np.maximum(hi, 0.05))
    return c, c @ [0.3, 0.59, 0.11], green
def tone(a, leaves, stone, k=1.0):
    c, l, g = split(a)
    out = ramp(np.clip(l * k, 0, 1), leaves) * g[..., None] + stone(c, l) * (1 - g[..., None])
    return np.dstack([np.clip(out, 0, 1), a[..., 3]])
def crisp(a):  # retire le halo clair autour des feuillages
    a = a.copy()
    a[..., 3] = smooth(0.8, 0.99, a[..., 3])
    return a
tint = lambda mul, grey=0.0: lambda c, l: (c * (1 - grey) + l[..., None] * grey) * np.array(mul)
rock, leaf, tree = src[661:881, 0:511], crisp(src[81:471, 520:1021]), crisp(src[511:1021, 521:1023])
pink = [(0, (0.28, 0.05, 0.2)), (0.3, (0.78, 0.2, 0.46)), (0.6, (1, 0.6, 0.76)), (1, (1, 0.93, 0.95))]
snow = [(0, (0.2, 0.33, 0.55)), (0.2, (0.5, 0.67, 0.87)), (0.42, (0.83, 0.92, 1)), (0.7, (1, 1, 1)), (1, (1, 1, 1))]
moss = [(0, (0.07, 0.03, 0.2)), (0.3, (0.32, 0.16, 0.6)), (0.6, (0.62, 0.42, 0.95)), (1, (0.93, 0.82, 1))]
neon = [(0, (0.02, 0.06, 0.18)), (0.3, (0.05, 0.36, 0.5)), (0.58, (0.2, 0.85, 0.85)), (1, (0.85, 1, 0.95))]
ash = [(0, (0.05, 0.02, 0.04)), (0.35, (0.24, 0.11, 0.12)), (0.55, (0.62, 0.2, 0.08)), (0.75, (1, 0.55, 0.13)), (1, (1, 0.9, 0.5))]
fire = [(0, (0.1, 0.02, 0.05)), (0.3, (0.52, 0.09, 0.07)), (0.55, (0.95, 0.36, 0.08)), (0.8, (1, 0.74, 0.22)), (1, (1, 0.95, 0.7))]
def lava(c, l):  # basalte, lave dans les creux
    base = (c * 0.25 + l[..., None] * 0.75) * np.array([0.62, 0.5, 0.56])
    glow = smooth(0.2, 0.06, l)[..., None]
    return base * (1 - glow) + np.array([1.0, 0.42, 0.08]) * glow
def patches(a, b, n, seed):
    m = smooth(0.42, 0.6, cells(*a.shape[:2], n, seed))[..., None]
    return np.dstack([a[..., :3] * (1 - m) + b[..., :3] * m, a[..., 3]])
obj = lambda n: np.asarray(Image.open(f"{d}/{n}.png").convert("RGBA")).astype(float) / 255
cherry = lambda a: tone(a, pink, tint((0.95, 0.85, 0.9)))
keep = lambda c, l: c
def frost(a):  # neige posée sur les faces tournées vers le haut
    t = tone(a, snow, tint((0.72, 0.86, 1.12), 0.6))
    return t
worlds = {
    1: (tone(rock, [(0, (0.02, 0.16, 0.12)), (0.35, (0.1, 0.52, 0.3)), (0.65, (0.5, 0.86, 0.36)), (1, (0.93, 1, 0.7))], tint((1.32, 1.24, 1.2), 0.35)),
        patches(leaf, cherry(leaf), 9, 3), cherry(tree), cherry(leaf)),
    2: (tone(rock, moss, tint((0.68, 0.7, 1.12), 0.75)), tone(leaf, neon, tint((0.75, 0.8, 1.2), 0.4)),
        tone(tree, neon, tint((0.6, 0.55, 0.95), 0.4), 0.9), obj("cristaux")),
    3: (frost(rock), frost(leaf), frost(tree), obj("sapin")),
    4: (tone(rock, ash, lava, 0.95), tone(leaf, fire, tint((0.7, 0.3, 0.25), 0.4), 0.95), tone(tree, fire, tint((0.5, 0.36, 0.4), 0.6), 0.9), obj("braises")),
}
for k, (r, l, t, o) in worlds.items():
    p = np.zeros((1024, 1024, 4))
    for a, x, y in [(o, 0, 0), (r, 0, 661), (l, 520, 81), (t, 521, 511)]:
        p[y : y + a.shape[0], x : x + a.shape[1]] = a[: 1024 - y, : 1024 - x]
    Image.fromarray((p * 255).round().astype("uint8")).save(f"public/props{k}.webp", quality=80, method=4)
# Plateformes et projectiles : mêmes positions que dans stage.ts
s = Image.new("RGBA", (1024, 512))
for n, x, y in [("planche", 0, 0), ("glace", 0, 130), ("rocher", 0, 304), ("boule", 160, 304), ("dard", 320, 304), ("glacon", 490, 0), ("ronces", 600, 0)]:
    s.paste(Image.open(f"{d}/{n}.png"), (x, y))
s.save("public/objets.webp", quality=88, method=6)
