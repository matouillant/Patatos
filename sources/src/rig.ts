// Squelettes des gardiens : chaque os entraîne une zone souple de l'illustration.
// Coordonnées en fraction de l'image, personnages tournés vers la gauche.
export type Pose = {
  t: number; // horloge
  walk: number; // phase de marche
  amp: number; // ampleur de la marche, 0 à 1
  lean: number; // inclinaison du corps, négatif = vers l'avant
  arm: number; // bras levés
  sag: number; // tête qui tombe
  shake: number; // tremblement de rage
  sq: number; // écrasement (>0) ou étirement (<0)
  spin: number; // rotation complète autour du centre
  face: number; // -1 à 1, 1 = image d'origine
};
type Bone = {
  role: "leg" | "arm" | "head" | "wing" | "tail" | "pack" | "shell";
  side: number;
  px: number;
  py: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
};
const bone = (
  role: Bone["role"],
  side: number,
  px: number,
  py: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
): Bone => ({ role, side, px, py, x, y, rx, ry });
export const rigs: { ratio: number; foot: number; bones: Bone[] }[] = [
  {
    ratio: 1,
    foot: 0.81,
    bones: [
      bone("head", 0, 0.36, 0.68, 0.19, 0.55, 0.25, 0.3),
      bone("shell", 0, 0.6, 0.78, 0.6, 0.46, 0.36, 0.36),
    ],
  },
  {
    ratio: 352 / 384,
    foot: 0.965,
    bones: [
      bone("leg", 1, 0.37, 0.7, 0.29, 0.84, 0.16, 0.21),
      bone("leg", -1, 0.62, 0.76, 0.69, 0.88, 0.13, 0.17),
      bone("arm", 1, 0.31, 0.64, 0.17, 0.6, 0.18, 0.15),
      bone("arm", -1, 0.67, 0.53, 0.63, 0.66, 0.12, 0.17),
      bone("wing", 0, 0.58, 0.48, 0.8, 0.28, 0.3, 0.34),
      bone("tail", 0, 0.55, 0.66, 0.82, 0.85, 0.2, 0.2),
      bone("head", 0, 0.43, 0.56, 0.32, 0.26, 0.34, 0.36),
    ],
  },
  {
    ratio: 352 / 384,
    foot: 0.93,
    bones: [
      bone("leg", 1, 0.32, 0.78, 0.29, 0.9, 0.17, 0.14),
      bone("leg", -1, 0.76, 0.78, 0.8, 0.9, 0.18, 0.14),
      bone("arm", 1, 0.29, 0.6, 0.14, 0.7, 0.21, 0.21),
      bone("arm", -1, 0.77, 0.56, 0.68, 0.73, 0.2, 0.25),
      bone("pack", 0, 0.78, 0.45, 0.79, 0.33, 0.17, 0.2),
      bone("head", 0, 0.45, 0.55, 0.33, 0.33, 0.34, 0.33),
    ],
  },
  {
    ratio: 394 / 384,
    foot: 0.975,
    bones: [
      bone("leg", 1, 0.37, 0.7, 0.33, 0.88, 0.22, 0.23),
      bone("leg", -1, 0.73, 0.71, 0.78, 0.88, 0.22, 0.23),
      bone("arm", 1, 0.22, 0.46, 0.12, 0.67, 0.2, 0.24),
      bone("arm", -1, 0.87, 0.42, 0.79, 0.68, 0.24, 0.26),
      bone("head", 0, 0.38, 0.5, 0.34, 0.27, 0.32, 0.33),
    ],
  },
  {
    ratio: 394 / 384,
    foot: 0.975,
    bones: [
      bone("leg", 1, 0.32, 0.86, 0.3, 0.97, 0.13, 0.12),
      bone("leg", -1, 0.55, 0.86, 0.58, 0.97, 0.13, 0.12),
      bone("arm", 1, 0.25, 0.7, 0.11, 0.63, 0.19, 0.18),
      bone("arm", -1, 0.73, 0.66, 0.64, 0.71, 0.14, 0.14),
      bone("tail", 0, 0.7, 0.75, 0.88, 0.93, 0.22, 0.2),
      bone("head", 0, 0.42, 0.58, 0.45, 0.24, 0.54, 0.38),
    ],
  },
];
export const rest = (): Pose => ({
  t: 0,
  walk: 0,
  amp: 0,
  lean: 0,
  arm: 0,
  sag: 0,
  shake: 0,
  sq: 0,
  spin: 0,
  face: 1,
});
const soft = (d: number) => {
  const q = Math.min(1, Math.max(0, (1 - d) / 0.5));
  return q * q * (3 - 2 * q);
};
function motion(b: Bone, p: Pose) {
  const s = Math.sin,
    swing = s(p.walk + (b.side > 0 ? 0 : Math.PI));
  switch (b.role) {
    case "leg":
      return {
        a: 0.42 * p.amp * swing,
        y:
          -0.055 *
          p.amp *
          Math.max(0, Math.cos(p.walk + (b.side > 0 ? 0 : Math.PI))),
      };
    case "arm":
      return {
        a:
          0.07 * s(p.t * 2.3 + b.side) -
          0.26 * p.amp * swing +
          p.arm * 0.75 +
          p.shake * 0.1 * s(p.t * 41 + b.side),
        y: -0.05 * p.arm,
      };
    case "head":
      return {
        a:
          0.035 * s(p.t * 2.3 - 0.7) +
          0.05 * p.amp * s(p.walk * 2 + 0.6) -
          p.lean * 0.5 -
          p.sag * (0.16 + 0.12 * s(p.t * 5)),
        y: p.sag * 0.035 + 0.008 * s(p.t * 2.3 - 0.5),
      };
    case "wing":
      return { a: 0.34 * s(p.t * (p.sag > 0.5 ? 9 : 46)) + p.sag * 0.5, y: 0 };
    case "tail":
      return {
        a: 0.1 * s(p.t * 2.9 + 1) + 0.16 * p.amp * s(p.walk + 1.2),
        y: 0,
      };
    case "pack":
      return { a: 0.05 * s(p.t * 31) * (0.3 + p.shake + p.amp), y: 0 };
    default:
      // Coquille : elle suit le corps avec un temps de retard.
      return {
        a:
          0.09 * p.amp * s(p.walk - 0.9) -
          p.lean * 0.35 +
          p.sag * 0.05 * s(p.t * 5),
        y: 0.012 * s(p.t * 2.3),
      };
  }
}
// Renvoie une fonction (u, v) -> position en pixels, l'origine étant sous les pieds.
export function poser(k: number, width: number, p: Pose) {
  const { ratio, foot, bones } = rigs[k],
    h = width * ratio;
  const moves = bones.map((b) => {
    const m = motion(b, p);
    return { b, c: Math.cos(m.a), s: Math.sin(m.a), y: m.y };
  });
  const breath = 1 + 0.018 * Math.sin(p.t * 2.3),
    bob = 0.028 * p.amp * Math.abs(Math.sin(p.walk)),
    sx = 1 + p.sq * 0.75,
    sy = (1 - p.sq) * breath,
    lc = Math.cos(p.lean),
    ls = Math.sin(p.lean),
    rc = Math.cos(p.spin),
    rs = Math.sin(p.spin),
    mid = -h * foot * 0.45;
  return (u: number, v: number): [number, number] => {
    let x = u,
      y = v;
    for (const { b, c, s, y: lift } of moves) {
      const w = soft(Math.hypot((u - b.x) / b.rx, (v - b.y) / b.ry));
      if (!w) continue;
      const dx = u - b.px,
        dy = (v - b.py) * ratio;
      x += w * (dx * c - dy * s - dx);
      y += w * ((dx * s + dy * c - dy) / ratio + lift);
    }
    // Le ventre de l'escargot ondule pour ramper.
    if (!k) x += 0.035 * p.amp * Math.sin(p.walk * 1.4 + u * 7);
    const high = Math.max(0, foot - v);
    y -= bob * Math.min(1, high * 5);
    let X = (x - 0.5) * width * sx,
      Y = (y - foot) * h * sy;
    // Le corps se penche davantage que les pieds.
    const q = Math.min(1, high * 3);
    const bx = X * lc - Y * ls,
      by = X * ls + Y * lc;
    X += (bx - X) * q;
    Y += (by - Y) * q;
    const X2 = X * rc - (Y - mid) * rs,
      Y2 = X * rs + (Y - mid) * rc + mid;
    return [X2 * p.face, Y2];
  };
}
