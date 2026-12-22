export const deadlines = [
  [24, 43],
  [24, 41, 66],
  [21, 39, 62],
  [22, 40, 64],
  [22, 39, 63],
];
export function contract(a: number[], i: number, time: number) {
  return {
    a,
    paid: false,
    span: time,
    timer: time,
    price: 25 + a.reduce((x, y) => x + y, 0) * 8 + [0, 15, 32][i],
    newRound: false,
  };
}
export const patterns = [
  ["hill", "bridge", "tower", "hill"],
  ["raft", "hill", "raft", "tower", "raft", "hill"],
  ["tower", "fall", "thorns", "fall", "raft", "tower", "fall"],
  ["ice", "raft", "tower", "ice", "thorns", "raft", "fall", "tower"],
  ["fall", "thorns", "tower", "ice", "raft", "thorns", "fall", "tower", "raft"],
];

// Ennemis, dans l'ordre des lignes de foes.webp.
export const species = [
  { name: "Escargot", pace: 1 },
  { name: "Coccinelle", pace: 1.5 },
  { name: "Crabe", pace: 1.2 },
  { name: "Abeille", pace: 1 },
  { name: "Grenouille", pace: 1 },
  { name: "Scarabée", pace: 1.1 },
  { name: "Chauve-souris", pace: 1 },
  { name: "Rat voleur", pace: 1 },
  { name: "Pingouin", pace: 1.3 },
  { name: "Lièvre des neiges", pace: 1 },
  { name: "Hérisson de glace", pace: 1 },
  { name: "Slime de lave", pace: 1 },
  { name: "Oiseau de braise", pace: 1 },
  { name: "Diablotin voleur", pace: 1 },
  { name: "Tortue de lave", pace: 1 },
];
// Comportements : 0 marcheur, 1 volant en piqué, 2 voleur, 3 sauteur, 4 piquant.
// Pour chaque monde et chaque emplacement du parcours : [espèce, comportement].
export const wildlife = [
  [
    [0, 0],
    [1, 0],
    [0, 0],
    [1, 0],
    [0, 0],
  ],
  [
    [2, 0],
    [3, 1],
    [2, 0],
    [4, 3],
    [4, 3],
  ],
  [
    [5, 0],
    [6, 1],
    [7, 2],
    [5, 0],
    [6, 1],
  ],
  [
    [8, 0],
    [9, 3],
    [8, 0],
    [9, 3],
    [10, 4],
  ],
  [
    [11, 3],
    [12, 1],
    [13, 2],
    [11, 3],
    [14, 4],
  ],
];
