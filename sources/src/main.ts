import Phaser from "phaser";
import { Stage } from "./stage";
import { poser, rest, Pose } from "./rig";
import { deadlines, contract, patterns, species, wildlife } from "./campaign";
import { Sound, Fx } from "./sound";
const speaker = new Sound();
let world: Stage;
const canvas = document.querySelector<HTMLCanvasElement>("#hud");
const hudPen = canvas.getContext("2d");
// Toile des effets rares du monde (onde, geyser, brume), sous l'interface.
const fxCanvas = document.querySelector<HTMLCanvasElement>("#fx"),
  fxPen = fxCanvas.getContext("2d");
let ctx = hudPen;
const ui = document.querySelector<HTMLElement>("#ui"),
  PI = Math.PI,
  { sin, cos, min, max, abs, floor, round } = Math,
  clamp = (n, a, b) => min(b, max(a, n)),
  rnd = (i) => abs(sin(i * 451.12 + 9.3) * 4531) % 1;
let W,
  H,
  S,
  portrait,
  cam = 0,
  G = 390,
  t = 0,
  state = "loading",
  lev = 0,
  p,
  plats,
  items,
  foes,
  need,
  bag,
  clock,
  fx = [],
  toast = "",
  ttl = 0,
  held = {},
  dirty = true,
  ac,
  earned,
  bonus,
  choice,
  secret,
  runCoins,
  guide,
  inv,
  pose,
  ground,
  buffer,
  coyote,
  djump,
  dead,
  zoom = 1;
const ink = "#233934",
  cream = "#fff9df",
  brown = "#482b26",
  gold = "#ffd75c",
  leaf = "#68b939",
  coral = "#f4583e";
const calmMotion =
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;
let freeze = 0,
  inked = false,
  act: Pose;
let entered = 0,
  veil = 0,
  squash = 0,
  pops: { x: number; y: number; m: string; life: number }[] = [];
let step = 0,
  dir = 0;
let save = {
  sharp: 2,
  top: 3,
  full: false,
  reputation: 3,
  expert: false,
  easy: false,
  unlock: 0,
  record: 0,
  coins: 0,
  best: [0, 0, 0, 0, 0],
  up: [false, false, false],
  audio: true,
};
try {
  let prevSave = JSON.parse(
    localStorage.patatos2 || localStorage.patatos1 || "{}",
  );
  Object.assign(
    save,
    {
      unlock: Math.min(4, prevSave.best?.filter(Boolean).length || 0),
      coins: prevSave.coins || 0,
      up: prevSave.up || save.up,
      audio: prevSave.audio ?? true,
    },
    JSON.parse(localStorage.patatos3 || "{}"),
  );
} catch {}
function persist() {
  try {
    localStorage.patatos3 = JSON.stringify(save);
  } catch {}
}
// Écran entier (monde) ; l'interface se dessine dans un cadre à l'abri des encoches.
let view = { W: 0, H: 0, G: 0, S: 1 },
  edge = { l: 0, t: 0, r: 0, b: 0 },
  frameX = 0,
  frameY = 0,
  uiScale = 1;
// Finesse du rendu : [interface, scène], du plus léger au plus net.
const tiers = [
  [1.25, 1],
  [1.5, 1.35],
  [2, 1.7],
  [3, 2.5],
];
let tier = clamp(save.sharp, 0, 3);
function density(k: number) {
  const big = max(innerWidth, innerHeight);
  return min(tiers[tier][k], devicePixelRatio || 1, 2600 / big);
}
function safeEdges() {
  let probe = document.getElementById("edges");
  if (!probe) {
    probe = document.createElement("div");
    probe.id = "edges";
    document.body.append(probe);
  }
  const c = getComputedStyle(probe),
    px = (v: string) => parseFloat(v) || 0;
  return {
    l: px(c.paddingLeft),
    t: px(c.paddingTop),
    r: px(c.paddingRight),
    b: px(c.paddingBottom),
  };
}
function resize() {
  let w = innerWidth,
    h = innerHeight,
    d = density(0);
  canvas.width = round(w * d);
  canvas.height = round(h * d);
  edge = safeEdges();
  portrait = w / h < 1.12;
  // La barre d'accueil est fine : en paysage, on ne remonte pas toute l'interface pour elle.
  if (!portrait) edge.b = max(0, edge.b - 12);
  // En paysage, le monde est un peu plus large que l'interface : tout tient sans monter la caméra.
  S = portrait ? min(w / 660, h / 700) : min(w / 700, h / 615);
  uiScale = portrait
    ? min((w - edge.l - edge.r) / 540, (h - edge.t - edge.b) / 610)
    : min(w / 610, h / 530);
  W = w / S;
  H = h / S;
  // En portrait, le sol descend juste au-dessus des commandes.
  const tall = h / uiScale;
  G = portrait
    ? (max(
        tall - 300 - edge.b / uiScale,
        min(tall - (tall < 700 ? 157 : 236), tall * 0.59 + 65),
      ) *
        uiScale) /
      S
    : (390 * uiScale) / S;
  if (portrait && tall > 900) G = min(G, H * 0.69);
  view = { W, H, G, S };
  hudPen.setTransform(S * d, 0, 0, S * d, 0, 0);
  const soft = min(d, 1.5);
  fxCanvas.width = round(w * soft);
  fxCanvas.height = round(h * soft);
  fxPen.setTransform(S * soft, 0, 0, S * soft, 0, 0);
  dirty = true;
}
function framed(draw: () => void) {
  const k = uiScale / S;
  frameX = edge.l;
  frameY = edge.t;
  ctx.save();
  ctx.translate(edge.l / S, edge.t / S);
  ctx.scale(k, k);
  W = (innerWidth - edge.l - edge.r) / uiScale;
  H = (innerHeight - edge.t - edge.b) / uiScale;
  G = (view.G * view.S - edge.t) / uiScale;
  S = uiScale;
  draw();
  ({ W, H, G, S } = view);
  frameX = frameY = 0;
  ctx.restore();
}
// Voile qui couvre tout l'écran, marges comprises.
function shade(c: string) {
  rect(
    -frameX / S - 1,
    -frameY / S - 1,
    innerWidth / S + 2,
    innerHeight / S + 2,
    0,
    c,
  );
}
resize();
function begin(x, y, s = 1, r = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r);
  ctx.scale(s, s);
}
function end() {
  ctx.restore();
}
function paint(c, b, w = 2) {
  inked = true;
  if (c) {
    ctx.fillStyle = c;
    ctx.fill();
  }
  if (b) {
    ctx.lineWidth = w;
    ctx.strokeStyle = b;
    ctx.stroke();
  }
}
function oval(x, y, a, h, c, b?, w = 2, r = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, a, h, r, 0, PI * 2);
  paint(c, b, w);
}
function rect(x, y, w, h, r, c, b?, l?) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  paint(c, b, l);
}
const traces = new Map<string, Path2D>();
function path(d, c, b?, w = 2) {
  let z = traces.get(d);
  if (!z) {
    if (traces.size > 200) traces.clear();
    traces.set(d, (z = new Path2D(d)));
  }
  inked = true;
  if (c) {
    ctx.fillStyle = c;
    ctx.fill(z);
  }
  if (b) {
    ctx.lineWidth = w;
    ctx.strokeStyle = b;
    ctx.stroke(z);
  }
}
function grad(y, a, h, b) {
  let g = ctx.createLinearGradient(0, y, 0, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function txt(
  str,
  x,
  y,
  size,
  c: string | CanvasGradient = cream,
  b = null,
  l = 4,
  font = "L",
  width = 2000,
) {
  inked = true;
  ctx.fillStyle = c;
  ctx.font = size + "px " + font + ",sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (b) {
    ctx.lineWidth = l;
    ctx.strokeStyle = b;
    ctx.strokeText(str, x, y, width);
  }
  ctx.fillText(str, x, y, width);
}
function star(x, y, r, c = gold) {
  begin(x, y, r);
  path("M0 -1 Q.1 -.14 .83 0 Q.14 .12 0 1 Q-.13 .1 -.83 0 Q-.13 -.14 0 -1", c);
  end();
}
function coin(x, y, r = 12) {
  oval(x, y, r, r, "#ffb318", "#9e521c", 2);
  oval(x, y - 1, r * 0.76, r * 0.76, "#ffc125", "#ffe98d", 2);
  star(x, y, r * 0.65, cream);
}
function heart(x, y, on = true) {
  begin(x, y);
  path(
    "M0 13 C-37 -8 -9 -22 0 -10 C10 -22 36 -8 0 13",
    on ? "#ff5362" : "#48615a",
    "#172f30",
    2,
  );
  if (on) oval(-7, -6, 3, 2, "#ffd7bc");
  end();
}
function sfx(name: Fx) {
  speaker.fxPlay(name);
}
function audio() {
  try {
    if (!ac) {
      ac = new AudioContext();
      speaker.unlock(ac);
      speaker.mute(!save.audio);
    }
    ac.resume();
  } catch {}
}
const colors = [
    "#fa4539",
    "#ffb612",
    "#348feb",
    "#f477bd",
    "#873db5",
    "#51556c",
  ],
  names = ["rouge", "doré", "bleu", "rose", "toxique", "toxique"];
function hero(x, y, h, i = 0, face = 1, r = 0) {
  begin(x, y, 1, r);
  ctx.scale(face, 1);
  let a = h * 1.335;
  // Grande image pour l'accueil et les écrans de fin, images animées ailleurs.
  const big = i < 0,
    img = world.textures
      .get(big ? "portrait" : "hero")
      .getSourceImage() as HTMLImageElement,
    k = big ? -1 - i : i,
    size = big ? 640 : 256;
  ctx.drawImage(
    img,
    (k % 8) * size,
    floor(k / 8) * size,
    size,
    size,
    -a * 0.47,
    -a * 0.875,
    a,
    a,
  );
  end();
}
// Clignement régulier, avec parfois un double.
const blinking = () => t % 3.7 < 0.13 || (t % 11.1 > 3.95 && t % 11.1 < 4.07);
const bossNear = () =>
  !count() && ["warn", "cast", "charge", "roar"].includes(boss.mode);
// Choisit l'image de Patatos selon ce qu'il vit. Voir l'ordre dans outils/patatos.mjs.
function mood() {
  if (p.faint > 0) return 22;
  if (p.trip) return 31;
  if (p.daze > 0) return p.daze > 0.18 ? 20 : 21;
  if (pose > 0) return pose > 0.2 ? 24 : 25;
  if (glee > 0) return p.on ? 26 + (floor(t * 5) % 2) : 27;
  if (!p.on) {
    if (p.w > 330) return 16;
    if (p.w > -260) return 17;
    // La peur ne vient que s'il tombe de haut ou vers un trou.
    const pit = holes.some(([a, b]) => p.x > a && p.x < b);
    return pit || p.w < -620 ? 18 + (floor(t * 9) % 2) : 17;
  }
  if (squash > 0.05) return 29;
  if (reach > 0) return 28;
  if (abs(p.v) > 20) return 8 + (floor(t * 13) % 8);
  if (p.sore > 0) return 21;
  if (bossNear()) return 23;
  const danger =
    p.hp === 1 ||
    foes.some((e) => !e.off && !e.stun && abs(e.x - p.x) < 130) ||
    closeItem()?.k >= 4;
  if (danger) return 6;
  // Sans rien faire : il regarde autour, bâille, puis fait signe.
  const wait = still % 12;
  if (still > 3) {
    if (wait > 3 && wait < 4) return 2;
    if (wait > 4 && wait < 5) return 3;
    if (wait > 6.5 && wait < 7.8) return 7;
    if (wait > 9.5 && wait < 11.5) return 4 + (floor(t * 5) % 2);
  }
  return blinking() ? 1 : 0;
}
function change(s) {
  // Voile court entre deux lieux ; pause et choix de bonus restent immédiats.
  if (
    !["pause", "perk", "basket", "offer", "install"].some(
      (a) => a === s || a === state,
    )
  )
    veil = 0.28;
  state = s;
  entered = t;
  dirty = true;
  held = {};
  step = 0;
  ui.replaceChildren();
}
function tell(m, d = 2) {
  toast = m;
  ttl = d;
}
function pop(x, y, m) {
  pops.push({ x, y, m, life: 0.95 });
}
function puff(x, y, c = gold) {
  for (let j = 0; j < 12; j++)
    fx.push({
      x,
      y,
      v: Math.random() * 240 - 120,
      w: -Math.random() * 250,
      c,
      life: 0.55,
    });
}
const levels = [
  "La clairière",
  "Les îles mouvantes",
  "La mine oubliée",
  "Les cimes gelées",
  "Le volcan écarlate",
];
const clients = ["Lila", "Roux", "Basile", "Oscar", "Rocky", "Le Roi"],
  upgrades = ["Double saut", "Cœur en plus", "Bras extensible"],
  prices = [60, 80, 100],
  times = [90, 155, 185, 235, 310];
const lessons = [
  "Marche sur les champignons demandés. Saute par-dessus les crânes.",
  "Les pontons orange bougent. Reviens livrer en plusieurs fois.",
  "Le bois fissuré cède. La frappe révèle les faux champignons.",
  "Sur la glace, freine tôt. Saute au-dessus des hérissons.",
  "Livre tout pour affronter Mycélium.",
];
const bosses = ["Gaston", "Reine Zia", "Foreuse", "Yéti", "Mycélium"];
const tips = [
  "Saute sa charge",
  "Évite son piqué",
  "Quitte le sol marqué",
  "Évite les glaçons",
  "Saute les flammes",
];
// Seconde attaque de chaque gardien, en alternance avec sa charge.
const specials = [
  { move: "pound", span: 0.85, tip: "Écarte-toi, puis saute l’onde" },
  { move: "darts", span: 1.15, tip: "Bouge, elle tire des dards" },
  { move: "rocks", span: 1.35, tip: "Ne reste pas sous les rochers" },
  { move: "snow", span: 1.7, tip: "Saute par-dessus la boule de neige" },
  { move: "geysers", span: 2.15, tip: "Glisse-toi entre les geysers" },
];
const perks = [
  "Bouclier",
  "Grand panier",
  "Éclair",
  "Bottes",
  "Diplomate",
  "Festin",
];
const effects = [
  "Absorbe deux coups",
  "+2 places",
  "Frappe toutes les 4 s",
  "+53 de vitesse",
  "Patience accrue de 25 %",
  "Récupère deux cœurs",
];
let offers: number[] = [],
  owned: number[] = [],
  shortcuts: { x: number; y: number; to: number }[] = [],
  paidSynergy = false;
let guestSlot = -1,
  guestId = 3,
  proposed = false,
  revised = false,
  guestKind = 0;
let fresh: number[] = [],
  cacheBag: number[] = [],
  eventEnd = 0,
  nextEvent = 0;
const eventText = {
  pluie: "Pluie • Sol glissant",
  brume: "Brume • Visibilité réduite",
  rafales: "Rafales • Vent de face",
  festival: "Festival • Tarif de base doublé",
  pousse: "Pousse éclair • Repousse en 4 s",
  gel: "Gel • Délais suspendus",
};
const has = (i: number) => owned.includes(i);
const clientId = (i: number) => (i === guestSlot ? guestId : i);
function resetService() {
  bonusQueue = 0;
  receipt = "";
  owned = [];
  offers = [];
  paidSynergy = false;
  guestSlot = -1;
  proposed = revised = false;
  // Rocky, qui change d'avis, n'arrive qu'au dernier monde en Normal.
  guestId =
    !expert && lev === 3
      ? Math.random() < 0.5
        ? 3
        : 5
      : 3 + floor(Math.random() * 3);
  guestKind = floor(Math.random() * 4);
  shortcuts = [];
  fresh = zeros();
  cacheBag = zeros();
  nextEvent = 13 + Math.random() * 5;
  eventEnd = 0;
}
function comboName(i: number) {
  if (!heavy() && (i === 1 || i === 3)) return "";
  return has([2, 3, 0, 1, 5, 4][i])
    ? [
        "Tempête • Frappe en 2 s",
        "Plume • Poids annulé",
        "Tempête • Frappe en 2 s",
        "Plume • Poids annulé",
        "Banquet • +60 pièces",
        "Banquet • +60 pièces",
      ][i]
    : "";
}
const choicesRemaining = () => owned.length < 4;
function draft() {
  // Sans chrono ni poids, Diplomate et la synergie Plume n'apportent rien.
  const pool = perks
    .map((_, i) => i)
    .filter((i) => !has(i) && !(easy() && i === 4));
  offers = [];
  const pair = pool.find((i) => comboName(i));
  if (pair !== undefined) offers.push(...pool.splice(pool.indexOf(pair), 1));
  while (pool.length && offers.length < 3)
    offers.push(...pool.splice(floor(Math.random() * pool.length), 1));
  change("perk");
}
const burden = () =>
  !heavy() || (has(1) && has(3))
    ? 0
    : min(9, bag[0] + bag[1] * 2 + bag[2] + bag[3] * 3);
function shortcut() {
  return shortcuts.find(
    (g) => abs(g.x - p.x) < 58 && abs(g.y - p.y) < 15 && p.on,
  );
}
function guestRecipe() {
  const a = zeros();
  a[guestKind] = guestId === 3 ? 2 : 1;
  if (guestId === 5) {
    a[(guestKind + 1) % 4]++;
    a[(guestKind + 2) % 4]++;
  }
  return a;
}
function supply(k: number) {
  const places = plats
    .filter((a) => !a.amp && a.type !== "gate" && !a.hide)
    .sort((a, b) => abs(a.x - p.x) - abs(b.x - p.x));
  const a =
    places.find((a) => !items.some((o) => o.a === a && !o.got && o.k !== 6)) ||
    places[0];
  const coin = items.find((o) => o.a === a && !o.got && o.k === 6);
  if (coin) coin.x = a.w - 27;
  items.push({ a, x: coin ? 26 : a.w / 2, k, got: false, special: "extra" });
}
function decide(yes: boolean) {
  if (!yes) {
    save.reputation = max(0, save.reputation - 1);
    persist();
    change("play");
    tell("Commande refusée • Réputation −1");
    return;
  }
  guestSlot =
    clientsNow.length < 3
      ? clientsNow.length
      : clientsNow.findIndex((c) => c.paid);
  const a = guestRecipe(),
    c = contract(a, 2, guestId === 5 ? 44 : 32);
  c.price = [100, 85, 155][guestId - 3];
  clientsNow[guestSlot] = c;
  for (let k = 0; k < 4; k++) {
    need[k] += a[k];
    for (let j = 0; j < a[k]; j++) supply(k);
  }
  if (active().paid) focusId = guestSlot;
  change("play");
  tell(clients[guestId] + " • Cherche les halos dorés", 2);
}
function liveService(dt: number) {
  if (
    invites() &&
    !proposed &&
    clock >= 7 &&
    p.on &&
    (clientsNow.length < 3 || clientsNow.some((c) => c.paid))
  ) {
    proposed = true;
    change("offer");
    return;
  }
  if (guestSlot >= 0 && guestId === 4 && !revised) {
    const c = clientsNow[guestSlot];
    if (!c.paid && c.timer < 24) {
      revised = true;
      const k = (guestKind + 1) % 4;
      need[guestKind]--;
      c.a[guestKind]--;
      need[k]++;
      c.a[k]++;
      c.timer += 5;
      supply(k);
      tell("Rocky veut du " + names[k] + " • +5 s", 3);
    }
  }
  if (clock >= eventEnd) eventKind = "";
  if (weathered() && clock >= nextEvent) {
    const all = Object.keys(eventText);
    eventKind = all[floor(Math.random() * all.length)];
    eventEnd = clock + 10;
    nextEvent = clock + 30 + Math.random() * 20;
    if (eventKind === "pousse")
      for (const a of items) if (a.grow) a.grow = min(a.grow, clock + 1);
    tell(eventText[eventKind], 2);
    sfx("event");
  }
  if (!chest()) return;
  for (const i of [1, 3])
    if (bag[i] && clock - fresh[i] >= 45) {
      bag[i]--;
      fresh[i] = clock;
      tell("Un " + names[i] + " a fané • Retourne en cueillir");
    }
}

let clientsNow: ReturnType<typeof contract>[],
  holes,
  spikes,
  doors,
  perk,
  shield,
  cool,
  wave,
  boss,
  checkpoint,
  stageEnd,
  deathCount,
  score,
  orderSeed,
  wonBoss,
  loaded,
  arrival;
const zeros = () => [0, 0, 0, 0],
  sum = (a) => a.reduce((s, n) => s + n, 0),
  cap = () => (easy() ? 12 : expert && !rush() ? 7 : 8) + (has(1) ? 2 : 0),
  health = () => (easy() ? 5 : 3) + Number(save.up[1]);
let expert = !!save.expert,
  relaxed = !!save.easy && !save.expert,
  focusId = 0,
  strikes = 0,
  mode = "story",
  eventKind = "",
  served = 0,
  combo = 0,
  lastPaid = 0,
  weather = 0,
  grace = 0,
  orbs = [],
  waveId = 0,
  starLoss = false,
  stars = 0;
const rush = () => mode === "rush",
  // Facile ne s'applique jamais au Rush : son record reste comparable.
  easy = () => relaxed && !rush(),
  // En Normal, chaque monde ajoute une seule règle. Expert et Rush les ont toutes.
  full = () => rush() || (expert && !relaxed),
  heavy = () => full() || (!relaxed && lev >= 1),
  weathered = () => full() || (!relaxed && lev >= 2),
  invites = () => !rush() && !relaxed && (expert || lev >= 3),
  chest = () => full(),
  // Facile et Normal : cueillette et livraison en marchant. Expert et Rush : au bouton.
  handsFree = () => !full(),
  active = () => clientsNow[focusId];
let bonusQueue = 0,
  receipt = "";
// One snapshot for every outstanding order, including incomplete ones.
// The chosen client gets first pick, then the shortest remaining deadline.
function splitBasket() {
  const stock = bag.slice();
  const queue = clientsNow
    .map((_, i) => i)
    .filter((i) => !clientsNow[i].paid)
    .sort(
      (i, j) =>
        Number(j === focusId) - Number(i === focusId) ||
        clientsNow[i].timer - clientsNow[j].timer,
    );
  const allocated = clientsNow.map(() => zeros());
  const missing = clientsNow.map((c) => c.a.slice());
  const ready: number[] = [];
  let units = 0;
  for (const i of queue) {
    for (let k = 0; k < 4; k++) {
      const v = Math.min(missing[i][k], stock[k]);
      stock[k] -= v;
      missing[i][k] -= v;
      allocated[i][k] = v;
      units += v;
    }
    if (!sum(missing[i])) ready.push(i);
  }
  return { allocated, missing, ready, queue, units };
}
const useful = (c) => sum(c.a.map((v, k) => min(v, bag[k])));

function selectClient(i: number) {
  if (!clientsNow[i] || clientsNow[i].paid) return;
  focusId = i;
  if (state === "play")
    tell(
      "Priorité à " + clients[clientId(i)] + " • " + active().price + " pièces",
      1.2,
    );
  sfx("tap");
}
function order(k: number, kind = "story") {
  mode = kind;
  lev = k;
  resetService();
  orderSeed = floor(Math.random() * 4);
  let recipes = [
    [
      [1, 1, 0, 0],
      [1, 0, 2, 0],
    ],
    [
      [1, 1, 0, 0],
      [1, 0, 2, 0],
      [0, 2, 0, 1],
    ],
    [
      [2, 1, 0, 0],
      [1, 0, 1, 1],
      [0, 2, 0, 2],
    ],
    [
      [1, 2, 0, 0],
      [2, 0, 1, 1],
      [0, 1, 2, 1],
    ],
    [
      [1, 1, 1, 0],
      [1, 0, 2, 1],
      [1, 1, 0, 3],
    ],
  ][k];
  let shift = 0;
  clientsNow = recipes.map((a, i) =>
    contract(
      a.map((_, j) => a[(j + (k ? orderSeed : 0)) % 4]),
      i,
      deadlines[k][(i + shift) % recipes.length],
    ),
  );
  need = zeros().map((_, i) => sum(clientsNow.map((c) => c.a[i])));
  focusId = clientsNow.findIndex((c) => c.timer === deadlines[k][0]);
  if (rush())
    clientsNow.forEach((c, i) => (c.timer = c.span = [28, 43, 59][i]));
  if (expert && !rush())
    for (let c of clientsNow) c.span = c.timer = round(c.span * 0.68);
  clock = strikes = served = combo = weather = grace = waveId = 0;
  eventKind = "";
  starLoss = false;
  orbs = [];
  change("order");
}
function setDifficulty(n: number) {
  relaxed = n === 0;
  expert = n === 2;
  save.easy = relaxed;
  save.expert = expert;
  persist();
  clientsNow.forEach((c, i) => {
    c.timer = c.span = round(
      deadlines[lev][i % clientsNow.length] * (expert ? 0.68 : 1),
    );
  });
  dirty = true;
}
function nextFocus() {
  let ids = clientsNow.map((c, i) => i).filter((i) => !clientsNow[i].paid);
  if (ids.length)
    focusId = ids.sort(
      (a, b) =>
        Number(useful(clientsNow[b]) > 0) - Number(useful(clientsNow[a]) > 0) ||
        clientsNow[a].timer - clientsNow[b].timer,
    )[0];
}
function restock(i) {
  let a = zeros();
  a[(served + i) % 4]++;
  a[floor(Math.random() * 4)]++;
  if (served > 3) a[floor(Math.random() * 4)]++;
  clientsNow[i] = contract(a, i, max(22, 52 - 2 * served) + i * 8);
  for (let j = 0; j < 4; j++) need[j] += a[j];
}
function timers(dt) {
  if (rush() && clock >= 150) return win();
  // En Facile : ni chrono, ni invité, ni météo, ni fanaison.
  if (count() === 0 || easy()) return;
  liveService(dt);
  if (state !== "play") return;
  if (eventKind === "gel") return;
  if (grace > 0) {
    grace -= dt;
    return;
  }
  for (let i = 0; i < clientsNow.length; i++) {
    let c = clientsNow[i];
    if (c.paid) continue;
    c.timer -= dt * (has(4) ? 0.8 : 1);
    if (c.timer <= 0) {
      strikes++;
      starLoss = true;
      combo = 0;
      sfx("warn");
      if (rush()) {
        for (let j = 0; j < 4; j++) need[j] -= c.a[j];
        restock(i);
        tell(clients[clientId(i)] + " est parti • Nouvelle commande", 2);
        continue;
      }
      if (strikes >= (expert ? 1 : 2)) {
        sfx("lose");
        change("timeout");
        return;
      }
      c.timer = c.span = max(25, c.span * 0.72);
      c.price = max(15, c.price - 25);
      c.newRound = true;
      tell(
        clients[clientId(i)] + " attend encore • Dernier avertissement !",
        3,
      );
    }
  }
}
function prize(c) {
  if (easy()) return c.price;
  return (
    (eventKind === "festival" ? 2 : 1) *
      (c.price +
        (clientId(clientsNow.indexOf(c)) === 1 && c.timer > c.span * 0.5
          ? 35
          : 0) +
        (save.reputation >= 5 ? 10 : 0)) +
    Math.floor((c.timer / c.span) * 20) +
    min(3, clock - lastPaid < 12 ? combo : 0) * 10
  );
}
function deliver() {
  const plan = splitBasket();
  if (!plan.units) return;
  const before = score;
  for (const i of plan.queue) {
    const c = clientsNow[i];
    for (let j = 0; j < 4; j++) {
      const v = plan.allocated[i][j];
      bag[j] -= v;
      c.a[j] -= v;
      loaded[j] += v;
    }
    if (sum(c.a)) continue;
    c.paid = true;
    served++;
    score += prize(c);
    if (i === guestSlot) {
      save.reputation = min(6, save.reputation + 2);
      persist();
    }
    combo = clock - lastPaid <= 12 ? combo + 1 : 1;
    lastPaid = clock;
  }
  // Rush replacements only enter the queue after the whole batch has settled.
  if (rush()) for (const i of plan.ready) restock(i);
  glee = 1.1;
  sfx("deliver");
  const n = plan.ready.length;
  if (score > before) pop(p.x, p.y + 118, "+" + (score - before) + " pièces");
  receipt = n
    ? (n === 1
        ? clients[clientId(plan.ready[0])] + " servi"
        : n + " commandes livrées") +
      " • +" +
      (score - before) +
      " pièces"
    : "Dépôt partiel • " + plan.units + " champignon(s)";
  tell(receipt, 2);
  if (!count()) {
    bag = zeros();
    eventKind = "";
    checkpoint = stageEnd + 60;
    arrival = 0;
    resetAt(checkpoint);
    cool = 0;
  } else if (active().paid || plan.ready.includes(focusId)) nextFocus();
  bonusQueue = min(n, 4 - owned.length);
  if (bonusQueue > 0) draft();
}

function handoff() {
  if (!sum(bag)) {
    if (arrival) {
      resetAt(arrival);
      checkpoint = arrival;
      tell("Retour en forêt");
      arrival = 0;
      return;
    }
    tell("Emporte des champignons ici");
    return;
  }
  if (splitBasket().units) return deliver();
  bag = zeros();
  tell("Panier vidé");
}
function start() {
  orbs = [];
  eventKind = "";
  grace = 1.8;
  cam =
    clock =
    inv =
    pose =
    glee =
    reach =
    still =
    ttl =
    buffer =
    coyote =
    runCoins =
    cool =
    wave =
    deathCount =
    score =
    shield =
      0;
  checkpoint = 215;
  ground = null;
  djump = 1;
  resetService();
  perk = -1;
  wonBoss = false;
  arrival = 0;
  p = {
    x: 215,
    y: 0,
    v: 0,
    w: 0,
    face: 1,
    hp: health(),
    on: true,
    daze: 0,
    sore: 0,
    faint: 0,
    away: 1,
    trip: null,
  };
  bag = zeros();
  loaded = zeros();
  fx = [];
  pops = [];
  squash = 0;
  plats = [];
  items = [];
  foes = [];
  holes = [];
  spikes = [];
  doors = [];
  const seq = patterns[lev];
  function plat(x, y, w, type = "wood", amp = 0) {
    let a = { x, y, w, type, amp, base: x, crack: 0, hide: 0 };
    plats.push(a);
    return a;
  }
  function item(x, k, a = null, special = "") {
    if (easy()) {
      if (k === 4 || k === 5) return;
      special = "";
    }
    items.push({ x, k, a, special, got: false });
  }
  let met = 0;
  function enemy(x, slot, w) {
    if (easy() && met++ % 2) return;
    // Le premier monde alterne ses deux marcheurs.
    let [kind, k] = wildlife[lev][lev ? slot : foes.length % 2];
    if (easy()) {
      if (k === 4) [kind, k] = wildlife[lev][0];
      if (k === 2) k = 0;
    }
    foes.push({ x, k, kind, w, base: x, y: 0, off: 0, stun: 0 });
  }
  let pool = [];
  let queue = clientsNow.slice().sort((a, b) => a.timer - b.timer);
  for (let c of queue) {
    let part = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < c.a[i]; j++) part.push(i);
    for (let i = part.length - 1; i > 0; i--) {
      let j = floor(Math.random() * (i + 1));
      [part[i], part[j]] = [part[j], part[i]];
    }
    pool.push(...part);
  }
  let get = () => (pool.length ? pool.shift() : floor(Math.random() * 4));
  item(334, get());
  item(480, 4);
  let x = 535;
  seq.forEach((type, i) => {
    const branch = [0, 2, 5].includes(i);
    let r = type === "raft",
      tall = type === "tower",
      breaks = type === "fall",
      icy = type === "ice",
      danger = type === "thorns";
    let a = plat(x, 92, 155, breaks ? "crack" : icy ? "ice" : "wood");
    let b = plat(
      x + 214,
      tall ? 192 : r ? 85 : breaks ? 145 : 117,
      156,
      r ? "raft" : breaks ? "crack" : icy ? "ice" : "wood",
      r ? 54 : 0,
    );
    if (r && i > 0 && !branch) {
      let sky = plat(x + 363, 199, 142, "crack");
      item(71, 6, sky);
    }
    if ((i === 1 || i === 4) && !r && !tall) {
      let sky = plat(x + 422, 185, 129, "wood");
      item(65, 6, sky);
    }
    if (tall || danger || icy) plat(x + 418, 94, 134, icy ? "ice" : "wood");
    if (tall) {
      item(78, 6, b);
      item(77, get(), a);
    } else item(78, get(), b, lev >= 1 && i % 2 === 0 ? "run" : "");
    if (r || breaks || type === "bridge")
      holes.push([x + 157, x + (r ? 402 : 328)]);
    if (icy || danger) spikes.push([x + 171, x + 267]);
    if (tall || danger) spikes.push([x + 342, x + 414]);
    if (i > 0 || lev) enemy(x + 70, (i + lev) % min(lev + 1, 5), 62);
    else enemy(x + 297, 0, 64);
    if (!lev && !rush() && i === 0) {
      item(76, get(), a);
      item(x + 160, get());
    } else if (!tall && i % 2 === 0) item(76, 6, a);
    if (tall && !branch) {
      let ledge = plat(x + 596, 178, 132);
      item(66, 6, ledge);
    }
    if (i % 2 || lev === 4)
      // En Normal un crâne blesse au contact : il laisse la place de sauter, loin des trous et des rondes.
      item(x + (handsFree() ? 640 : 463), 5, null, lev >= 2 ? "fake" : "");
    if (i === 0 || i === 2 || i === 4 || i === 6 || (i === 7 && lev === 4))
      item(x + 579, get());
    if (i > 0 && lev >= 1) {
      enemy(x + 518, (i * 2 + lev + 1) % 5, 47);
    }
    if (lev > 1 && i % 2 === 0 && !r && !branch) {
      let sky = plat(x + 401, 198, 106, "crack");
      item(53, (i + orderSeed) % 4, sky, "ghost");
    }
    if (i < 4 && (rush() || (!expert && lev > 0)))
      item(x + 16, (orderSeed + i + 1) % 4);
    if (lev >= 2 && i % 2 === 1) item(26, 4, a, "bomb");

    if (branch) {
      const upper = tall ? b : plat(x + 326, r ? 184 : 190, 149, "canopy");
      upper.type = "canopy";
      const bridge = plat(x + 517, 198, 164, "canopy");
      if (!tall) item(68, 6, upper);
      item(88, (orderSeed + i + 2) % 4, bridge);
      const jump = plat(x + 708, 195, 112, "gate");
      shortcuts.push({ x: jump.x + 56, y: jump.y, to: x + 737 + 80 });
    }
    if (i === 0) doors.push(x + 686);
    if (i === 1 || i === seq.length - 1 || i === 4 || i === 6)
      doors.push(x + 701);
    x += i === 1 || i === seq.length - 1 || i === 4 ? 860 : 737;
  });
  while (pool.length) {
    item(x + 45, get());
    x += 166;
  }
  stageEnd = x + 200;
  for (const g of shortcuts)
    g.to = doors.find((x) => x > g.x + 400) ?? stageEnd - 70;
  boss = {
    y: 0,
    round: 0,
    mark: 0,
    x: stageEnd + 470,
    hp: easy() ? 2 : 3,
    max: easy() ? 2 : 3,
    from: 0,
    to: 0,
    struck: 9,
    fallen: 0,
    turn: 1,
    old: 0,
    move: "charge",
    count: 0,
    combo: false,
    rage: false,
    fired: 0,
    rebound: false,
    span: 1,
    mode: "idle",
    time: 0,
    v: 0,
  };
  boss.old = boss.x;
  freeze = 0;
  act = null;
  change("play");
  sfx("go");
}
// L'arène occupe tout l'écran : ses bords sont ceux de l'image, sans mur invisible.
const limit = () => stageEnd + (!count() ? max(635, W) : 0),
  // Bornes et milieu des déplacements du gardien.
  west = () => stageEnd + 64,
  east = () => limit() - 87,
  middle = () => (stageEnd + limit()) / 2;
function ix(o) {
  return (
    o.x + (o.a ? o.a.x : 0) + (o.special === "run" ? 48 * sin(clock * 3.7) : 0)
  );
}
function iy(o) {
  return o.a ? o.a.y : 0;
}
function visible(o) {
  return o.special !== "ghost" || sin(clock * 2.6) > -0.38;
}
function closeItem() {
  let target = null,
    best = save.up[2] ? 93 : 57;
  for (let o of items)
    if (
      !o.got &&
      visible(o) &&
      o.k < 6 &&
      !o.a?.hide &&
      abs(iy(o) - p.y) < 46
    ) {
      let d = abs(ix(o) - p.x);
      if (d < best) {
        best = d;
        target = o;
      }
    }
  return target;
}
function nearShop() {
  return p.x <= 193 && p.y < 45;
}
function count() {
  return sum(need) - sum(loaded);
}
function remaining(i) {
  return need[i] - loaded[i] - bag[i];
}
function portal() {
  return p.y < 38 && doors.find((x) => abs(x - p.x) < 53);
}
function target() {
  return items.find((o) => !o.got && o.k < 4 && remaining(o.k) > 0);
}
function resetAt(x) {
  p.x = x;
  p.v = p.w = p.y = 0;
  p.on = true;
  ground = null;
  cam = clamp(x - W * 0.4, 0, max(0, limit() - W));
  if (!count()) cam = clamp(x - W / 2, stageEnd, limit() - W);
  inv = 2;
}
// Recul du côté opposé au coup, sauf s'il pousserait Patatos dans un trou.
function recoil(from: number, force: number) {
  p.away = Math.sign(p.x - from) || -p.face;
  const land = p.x + p.away * 110;
  const pit =
    p.y < 60 && holes.some(([a, b]) => land > a - 12 && land < b + 12);
  p.v = pit ? 0 : p.away * force;
  p.w = force * 1.35;
  p.on = false;
  ground = null;
  coyote = buffer = 0;
  freeze = 0.075;
}
function hit(msg: string, from = p.x + p.face, light = false) {
  if (inv > 0 || state !== "play" || p.faint > 0) return;
  world.impact();
  inv = 1.25;
  pose = 0;
  if (shield) {
    shield--;
    recoil(from, 170);
    tell("Bouclier !");
    sfx("shield");
    return;
  }
  starLoss = true;
  p.hp--;
  p.sore = 1.25;
  // Une onde bouscule sans faire perdre la fenêtre d'attaque.
  p.daze = light ? 0.16 : 0.38;
  recoil(from, light ? 130 : 260);
  if (burden() >= 6 && msg !== "Poison !") {
    const k = bag.findIndex((n) => n > 0);
    if (k >= 0) {
      bag[k]--;
      supply(k);
      msg = "Choc • Récolte lâchée !";
    }
  }

  tell(msg + "   −1 ♥");
  sfx("hurt");
  puff(p.x, p.y + 42, coral);
  if (!p.hp) {
    p.faint = 1.25;
    p.w = 420;
  }
}
// La culbute est terminée : on affiche seulement maintenant l'écran de défaite.
function defeat() {
  p.faint = 0;
  deathCount++;
  sfx("lose");
  if (rush()) win();
  else change(!easy() && deathCount >= (expert ? 1 : 3) ? "timeout" : "lost");
}
function tumble(dt: number) {
  p.faint -= dt;
  p.sore = max(0, p.sore - dt);
  ttl -= dt;
  p.x = clamp(p.x + p.v * dt, 42, limit() - 38);
  p.w -= 1500 * dt;
  const last = p.y;
  p.y += p.w * dt;
  const floor = holes.some(([a, b]) => p.x > a && p.x < b) ? -400 : 0;
  const shelf = plats.find(
    (a) => !a.hide && p.x > a.x && p.x < a.x + a.w && last >= a.y && p.y < a.y,
  );
  const base = shelf ? shelf.y : floor;
  if (p.w < 0 && p.y <= base && (shelf || last >= base)) {
    p.y = base;
    p.w = p.w < -260 ? -p.w * 0.35 : 0;
    p.v *= 0.5;
  }
  if (p.faint <= 0) defeat();
}
// Après une chute, une bulle ramène Patatos au portail au lieu de le téléporter.
function ride(dt: number) {
  const r = p.trip;
  r.u = min(1, r.u + dt / r.span);
  const e = r.u * r.u * (3 - 2 * r.u);
  p.x = r.x + (r.to - r.x) * e;
  p.y = r.y * (1 - e) + sin(PI * r.u) * 175;
  p.sore = max(0, p.sore - dt);
  ttl -= dt;
  follow(dt);
  if (r.u < 1) return;
  p.trip = null;
  p.v = p.w = p.y = 0;
  p.on = true;
  inv = 1.4;
  squash = 0.16;
  puff(p.x, 20, "#c8fbff");
}
function follow(dt: number) {
  // En portrait, l'écran étroit regarde plus loin devant.
  const room = W < 800 ? 108 : 54;
  let target = clamp(
    p.x + clamp(p.v * 0.36, -room, room) - W * 0.43,
    0,
    max(0, limit() - W),
  );
  if (!count()) target = clamp(p.x - W / 2, stageEnd, limit() - W);
  cam += (target - cam) * min(1, dt * 6);
}
function win() {
  if (rush()) {
    earned = score + runCoins;
    save.record = max(save.record || 0, earned);
    save.coins += earned;
    persist();
    change("result");
    return;
  }
  bonus = !easy() && !strikes && clock <= times[lev] * 0.77 ? 20 : 0;
  stars = 1 + (bonus ? 1 : 0) + Number(!starLoss);
  earned = score + bonus + runCoins + (lev === 4 ? 100 : 0) + (expert ? 75 : 0);
  save.unlock = min(4, max(save.unlock || 0, lev + 1));
  save.coins += earned;
  save.best[lev] = max(save.best[lev], stars);
  persist();
  sfx("win");
  change("win");
}
function collect() {
  if (state !== "play" || !count() || p.faint > 0 || p.trip) return;
  if (shortcut()) {
    const g = shortcut();
    resetAt(g.to);
    checkpoint = g.to;
    return tell("Raccourci • Portail violet pour livrer");
  }
  if (nearShop()) return handoff();
  if (portal()) {
    arrival = portal();
    checkpoint = 215;
    resetAt(125);
    tell("Boutique • Dépose ta récolte");
    sfx("portal");
    return;
  }
  if (handsFree()) return;
  let o = closeItem();
  if (!o) {
    tell("Approche-toi pour cueillir", 1);
    return;
  }
  if (o.k >= 4) {
    if (inv <= 0) {
      o.got = true;
      hit("Poison !");
      if (state === "play" && !shield) {
        let j = bag.findIndex((n) => n > 0);
        if (j >= 0) {
          bag[j]--;
          items.push({ x: o.x, k: j, a: o.a, got: false });
          tell("Poison • Récupère ta récolte !");
        }
      }
    }
    return;
  }
  if (sum(bag) >= cap()) {
    tell("Panier plein • Retour à la boutique");
    return;
  }
  take(o);
}
function take(o) {
  o.got = true;
  o.grow = clock + (eventKind === "pousse" ? 4 : 15);
  reach = 0.28;
  if (!bag[o.k]) fresh[o.k] = clock;
  bag[o.k]++;
  puff(ix(o), iy(o) + 22);
  pop(ix(o), iy(o) + 58, "+1");
  sfx("pick");
  ttl = 0;
  if (remaining(o.k) < 0) tell("En trop ! Dépose-le à la boutique");
  else if (splitBasket().ready.length > 1)
    tell(
      splitBasket().ready.length + " commandes prêtes • Une seule livraison",
    );
  else if (
    splitBasket().ready.length === 1 &&
    sum(bag) < cap() &&
    sum(bag) < count()
  )
    tell("Une prête • Continue pour les autres", 1.3);
  else if (!target() || sum(bag) === cap())
    tell("Retour par un portail ou à gauche");
}
// Facile et Normal : marcher sur un champignon demandé le cueille, jamais un surplus.
// La livraison part dès l'arrivée à la boutique. Toucher un crâne blesse.
function assist() {
  if (!count()) return;
  if (handsFree())
    for (const o of items) {
      if (o.got || o.k > 5 || o.a?.hide || !visible(o)) continue;
      const dx = abs(ix(o) - p.x),
        dy = p.y - iy(o);
      if (o.k > 3) {
        // Les crânes à mèche explosent d'eux-mêmes.
        if (o.special === "bomb" || dx > 25 || dy < -8 || dy > 34 || inv > 0)
          continue;
        o.got = true;
        puff(ix(o), iy(o) + 18, "#a45cff");
        hit(o.special === "fake" ? "Faux champignon !" : "Crâne !", ix(o));
        if (state !== "play") return;
      } else if (
        sum(bag) < cap() &&
        remaining(o.k) > 0 &&
        dx < (save.up[2] ? 62 : 42) &&
        abs(dy) < 46
      )
        take(o);
    }
  if (handsFree() && nearShop() && p.on && splitBasket().units) deliver();
}
function power() {
  if (cool > 0) return;
  cool = has(2) ? (has(0) ? 2 : 4) : 9;
  wave = 0.48;
  sfx("strike");
  for (let o of items)
    if (abs(ix(o) - p.x) < 226) {
      if (o.special === "fake") o.revealed = true;
      if (o.special === "bomb") o.got = true;
    }
  for (let e of foes) if (abs(e.x - p.x) < 240) e.stun = 1.85;
  if (
    (boss.mode === "charge" ||
      (boss.mode === "cast" && boss.move !== "pound")) &&
    abs(boss.x - p.x) < 240
  ) {
    boss.combo = false;
    boss.mode = "stun";
    boss.struck = 0;
    freeze = 0.06;
    boss.time = 2.9;
  }
  puff(p.x, p.y + 5);
  pose = 0.36;
  tell("Frappe ! Ennemis étourdis", 1);
}
// Appui très bref : petit saut. En Facile, le saut reste toujours entier.
let hop = -9,
  hopping = false,
  from = 0,
  pressed = 0,
  glee = 0,
  reach = 0,
  still = 0;
function release(held: number) {
  // Appui très bref (en ms) : petit saut. Un appui normal garde toute sa hauteur.
  if (easy() || held >= 60) return;
  if (buffer > 0) hopping = true;
  else if (t - hop < 0.2 && !p.on)
    p.w = min(p.w, Math.sqrt(3400 * max(4, 68 - p.y + from)));
}
function leap() {
  if (p.daze > 0 || p.faint > 0 || p.trip) return;
  if (coyote > 0 || p.on || (save.up[0] && djump)) {
    if (!p.on && coyote <= 0) djump = 0;
    p.w = hopping ? 480 : 729 - burden() * 8;
    hopping = false;
    hop = t;
    from = p.y;
    ground = null;
    p.on = false;
    buffer = coyote = 0;
    sfx("jump");
  }
}
const calm = () => (easy() ? 0.6 : 0);
// Prépare l'attaque suivante. Enragé, le gardien enchaîne ses deux attaques.
function prepare(b, time: number, follow = false) {
  b.mode = "warn";
  b.time = time + calm();
  b.mark = p.x;
  b.move = follow || b.count % 2 === 0 ? "charge" : specials[lev].move;
  if (b.rage && !follow) b.move = specials[lev].move;
  b.combo = b.rage && !follow;
  if (!follow) b.count++;
}
// Fin d'attaque : enchaînement si le gardien est enragé, sinon il est essoufflé.
function finish(b) {
  if (b.combo) return prepare(b, lev === 2 ? 1.25 : 0.95, true);
  b.mode = "stun";
  b.time = (b.rage ? 2.6 : 2.2) + calm() * 2;
  b.struck = 0;
  b.x = clamp(b.x, west(), east());
}
function thud(b, wave = 0) {
  world.impact();
  sfx("slam");
  puff(b.x, 14, "#e8d5a8");
  if (wave)
    for (const side of [-1, 1])
      orbs.push({
        kind: "wave",
        x: b.x + side * 40,
        y: 0,
        vx: side * wave,
        vy: 0,
      });
}
// Lance les projectiles de l'attaque spéciale au fil de son déroulé.
function cast(b, dt: number) {
  const done = b.span - b.time,
    soft = easy() ? 0.75 : 1;
  const due = (n: number, first: number, gap: number) =>
    b.fired < n && done >= first + b.fired * gap;
  if (b.move === "pound") {
    const u = clamp(done / b.span, 0, 1);
    b.x = b.from + (b.to - b.from) * u;
    b.y = sin(PI * u) * 215;
    if (b.y < 90 && u > 0.6 && abs(b.x - p.x) < 58 && p.y < b.y + 70)
      hit(bosses[lev] + " !", b.x);
    if (u === 1) {
      b.y = 0;
      thud(b, (expert ? 265 : 225) * soft);
      finish(b);
    }
    return;
  }
  if (b.move === "darts") {
    b.y += (118 - b.y) * min(1, dt * 6);
    if (due(b.rage ? 4 : 3, 0.12, b.rage ? 0.24 : 0.34)) {
      b.fired++;
      const y = b.y + 45,
        dx = p.x - b.x,
        dy = p.y + 34 - y,
        d = max(60, Math.hypot(dx, dy)),
        v = (b.rage ? 305 : 325) * soft;
      orbs.push({
        kind: "dart",
        x: b.x,
        y,
        vx: (dx / d) * v,
        vy: (dy / d) * v,
      });
      sfx("shoot");
    }
  } else if (b.move === "rocks") {
    if (due(b.rage ? 5 : 3, 0.05, b.rage ? 0.24 : 0.4)) {
      b.fired++;
      // Chaque rocher vise la position du moment : il suffit de ne pas s'arrêter.
      orbs.push({
        kind: "rock",
        x: p.x,
        y: 345,
        vx: 0,
        vy: 0,
        wait: 0.62 / soft,
      });
      sfx("dig");
    }
  } else if (b.move === "snow") {
    if (due(b.rage ? 2 : 1, 0.3, 1.05)) {
      b.fired++;
      const side = p.x < b.x ? -1 : 1;
      orbs.push({
        kind: "snow",
        x: b.x + side * 55,
        y: 0,
        vx: side * 270 * soft,
        vy: 0,
        r: 20,
      });
      sfx("slam");
    }
  } else if (due(2, 0.02, 1.12)) {
    // Deux rangées décalées : l'intervalle de la première devient la cible de la seconde.
    const shift = b.fired++ ? 85 : 0;
    for (let j = -3; j <= 3; j++) {
      const x = b.mark + shift + j * 170;
      if (x > stageEnd + 20 && x < limit() - 20)
        orbs.push({
          kind: "geyser",
          x,
          y: 0,
          vx: 0,
          vy: 0,
          wait: 0.72 / soft,
          life: 0.36,
        });
    }
  }
  if (b.time <= 0) finish(b);
}
function missiles(dt: number) {
  for (const a of orbs) {
    if (a.wait > 0) {
      a.wait -= dt;
      if (a.wait <= 0) sfx(a.kind === "geyser" ? "fire" : "shoot");
      continue;
    }
    a.x += a.vx * dt;
    const near = abs(a.x - p.x);
    if (a.kind === "wave") {
      if (near < 25 && p.y < 38 && inv <= 0) {
        hit("Onde de choc !", a.x, true);
        a.used = true;
      }
    } else if (a.kind === "ice") {
      a.y -= dt * 285;
      if (a.y < 0) {
        a.used = true;
        sfx("ice");
        puff(a.x, 10, "#d8f6ff");
      } else if (near < 30 && abs(a.y - p.y - 35) < 44) {
        hit("Glaçon !", a.x);
        a.used = true;
      }
    } else if (a.kind === "dart") {
      a.y += a.vy * dt;
      if (a.y < 4) {
        a.used = true;
        puff(a.x, 8);
      } else if (near < 24 && a.y > p.y - 4 && a.y < p.y + 76) {
        hit("Dard !", a.x, true);
        a.used = true;
      }
    } else if (a.kind === "rock") {
      a.vy -= 1500 * dt;
      a.y += a.vy * dt;
      if (a.y < 8) {
        a.used = true;
        sfx("slam");
        puff(a.x, 12, "#b89678");
      } else if (near < 36 && a.y > p.y - 10 && a.y < p.y + 86) {
        hit("Rocher !", a.x);
        a.used = true;
      }
    } else if (a.kind === "snow") {
      // Elle grossit en roulant.
      a.r = min(33, a.r + dt * 14);
      if (near < a.r + 13 && p.y < a.r * 1.75 && inv <= 0) {
        hit("Boule de neige !", a.x);
        a.used = true;
        puff(a.x, 30, "#ffffff");
      }
    } else if (a.kind === "geyser") {
      a.life -= dt;
      if (near < 36 && p.y < 120) hit("Geyser !", a.x);
      if (a.life <= 0) a.used = true;
    }
  }
  orbs = orbs.filter(
    (a) => !a.used && a.x > stageEnd - 80 && a.x < limit() + 80,
  );
}
function fight(dt, last) {
  let b = boss;
  if (count() || wonBoss) return;
  if (b.mode === "idle") {
    if (p.x < stageEnd) return;
    checkpoint = stageEnd + 60;
    prepare(b, 1.55);
    sfx("roar");
    tell(tips[lev] + " • Saute sur les étoiles", 2);
  }
  b.time -= dt;
  b.struck += dt;
  b.x = clamp(b.x, west(), east());
  if (b.mode === "warn") {
    if (b.time > 0.72) b.mark = p.x;
    if (lev === 1) b.y += (101 + 12 * sin(clock * 4) - b.y) * min(1, dt * 5);
    else if (lev === 2 && b.move === "charge") {
      // Foreuse creuse, puis suit sa cible sous terre.
      if (b.y === 0) sfx("dig");
      b.y = max(-165, b.y - dt * 330);
      if (b.y <= -160) b.x += (b.mark - b.x) * min(1, dt * 9);
    } else b.y = 0;
  } else if (b.mode === "stun") b.y = max(0, b.y - dt * 620);
  else if (b.mode === "roar") {
    if (b.time <= 0) prepare(b, 0.85);
    return;
  } else if (b.mode === "hurt") {
    // Encaisse sur place, puis bondit en arrière jusqu'à l'autre bout de l'arène.
    const u = clamp((1.2 - b.time - 0.32) / 0.68, 0, 1),
      flying = b.y > 0;
    if (b.to !== b.from) {
      b.x = b.from + (b.to - b.from) * u;
      b.y = sin(PI * u) * 165;
      if (flying && u === 1) {
        b.y = 0;
        b.struck = 0.12;
        thud(b);
      }
    }
    if (b.time <= 0) {
      if (b.hp === 1 && !easy()) {
        // Dernier cœur : il enrage.
        b.rage = true;
        b.mode = "roar";
        b.time = 1;
        sfx("roar");
        world.impact();
        tell(
          bosses[lev] +
            (lev === 1 || lev === 2 ? " est furieuse !" : " est furieux !"),
          1.6,
        );
      } else prepare(b, 1.12);
    }
    return;
  } else if (b.mode === "die") {
    // S'envole, retombe sur le dos et y reste jusqu'à l'écran de victoire.
    b.fallen += dt;
    b.v -= 1250 * dt;
    b.y += b.v * dt;
    b.x = clamp(b.x + b.to * dt, west(), east());
    if (b.y < 0) {
      b.y = 0;
      if (b.v < -200) thud(b);
      b.v = b.v < -200 ? -b.v * 0.32 : 0;
      b.to *= 0.4;
    }
    if (b.time <= 0) {
      wonBoss = true;
      win();
    }
    return;
  }
  if (
    b.mode === "charge" &&
    lev === 2 &&
    b.time > -0.35 &&
    abs(b.mark - p.x) < 58 &&
    p.y < 65
  )
    hit("Forage !", b.mark);
  missiles(dt);
  if (b.mode === "cast") return cast(b, dt);
  if (b.mode === "warn" && b.time <= 0) {
    b.round++;
    if (b.move !== "charge") {
      b.mode = "cast";
      b.span = b.time = specials[lev].span;
      b.fired = 0;
      b.from = b.x;
      b.to = clamp(clamp(b.mark, b.x - 480, b.x + 480), west(), east());
      return;
    }
    b.mode = "charge";
    b.time = 0;
    b.rebound = lev === 0 && b.rage && expert;
    if (lev === 3 || (lev === 4 && b.hp < b.max))
      for (let j = -1; j <= 1; j++)
        orbs.push({
          kind: "ice",
          x: b.mark + j * 112,
          y: 280 + abs(j) * 68,
          vx: 0,
        });
    if (lev === 4)
      orbs.push({ kind: "wave", x: b.x, y: 0, vx: b.x > p.x ? -310 : 310 });
    if (lev === 2) {
      b.x = b.mark;
      puff(b.x, 8, "#c08a55");
      sfx("blast");
    }
    const side = p.x < b.x ? -1 : 1;
    // Il fonce à travers Patatos et s'arrête un peu plus loin, ou au bord.
    b.goal = clamp(p.x + side * 300, west(), east());
    b.v =
      side *
      clamp(abs(p.x - b.x) / 520, 1, 1.5) *
      (lev ? 405 + 67 * (b.max - b.hp) : 370 + 35 * (b.max - b.hp)) *
      (easy() ? 0.72 : 1);
  } else if (b.mode === "charge") {
    if (lev === 1) b.y = max(0, 105 + b.time * 345);
    // Prise d'élan : la vitesse monte sur le premier quart de seconde.
    if (lev !== 2) b.x += b.v * dt * min(1, 0.3 - b.time * 2.8);
    else if (b.time > -0.5) {
      b.y = min(15, b.y + dt * 1150);
      return;
    }

    if (lev === 2 || (b.goal - b.x) * b.v <= 0) {
      if (b.rebound) {
        // Gaston enragé fait demi-tour une fois.
        b.rebound = false;
        b.v = -b.v * 0.85;
        b.goal = clamp(p.x + Math.sign(b.v) * 300, west(), east());
        b.time = 0;
        b.struck = 0.05;
        thud(b);
        return;
      }
      const edge = b.x;
      b.combo = false;
      finish(b);
      if (lev !== 2) thud(b);
      if ((lev === 4 || lev === 0 || expert) && (b.hp < b.max || expert))
        orbs.push({
          kind: "wave",
          x: edge,
          y: 0,
          vx: p.x > edge ? 242 : -242,
          // L'onde se forme d'abord sur place : le temps de la voir venir.
          wait: lev === 4 ? 0 : 0.45,
        });
    }
  } else if (b.mode === "stun" && b.time <= 0) prepare(b, 1.3);
  touch(b, dt);
}
// Hauteur du crâne de chaque gardien, mesurée sur son dessin.
const crests = [88, 104, 98, 112, 108];
// Recul du gardien après un coup, réglé pour garder la même difficulté dans l'arène large.
const leapBack = [420, 460, 0, 420, 460];
// Contact avec le gardien : la charge blesse, la tête fait rebondir, le corps étourdi arrête.
function touch(b, dt: number) {
  const gap = p.x - b.x,
    reach = abs(gap);
  if (b.mode === "charge") {
    if (reach < 61 && p.y < 79 + b.y && p.y + 64 > b.y)
      hit(bosses[lev] + " !", b.x);
    return;
  }
  if (
    !["warn", "stun", "roar", "cast"].includes(b.mode) ||
    p.trip ||
    p.faint > 0
  )
    return;
  const stunned = b.mode === "stun",
    top = b.y + crests[lev];
  if (b.y < -20 || (!stunned && b.y > 30)) return;
  if (reach < 70 && p.w < 0 && p.y <= top && p.y > b.y + crests[lev] * 0.42) {
    if (stunned) {
      p.w = 530;
      b.hp--;
      world.impact();
      puff(b.x, 85);
      sfx("hit");
      glee = 0.9;
      b.struck = 0;
      freeze = 0.1;
      orbs = [];
      pop(b.x, 150, b.hp ? "Touché !" : "K.-O. !");
      b.from = b.to = b.x;
      if (!b.hp) {
        b.mode = "die";
        b.time = 1.9;
        b.v = 520;
        b.to = b.x < middle() ? 95 : -95;
        inv = 3;
        return;
      }
      b.mode = "hurt";
      b.time = 1.2;
      inv = 1.45;
      if (lev !== 2)
        b.to = clamp(
          b.x + (b.x < middle() ? leapBack[lev] : -leapBack[lev]),
          west(),
          east(),
        );
      return;
    }
    // Pas encore étourdi : on rebondit sans le blesser.
    p.w = 430;
    p.v = (gap < 0 ? -1 : 1) * 200;
    b.struck = 0.1;
    sfx("land");
    tell("Trop tôt • Attends les étoiles", 1);
    return;
  }
  const edge = 86;
  if (stunned && reach < edge && p.y < b.y + crests[lev] * 0.42) {
    // Corps plein : on glisse vers l'extérieur, du côté où il reste de la place.
    let side = gap < 0 ? -1 : 1;
    if (b.x + side * edge < stageEnd + 50) side = 1;
    if (b.x + side * edge > limit() - 50) side = -1;
    p.x += side * min(edge - side * gap, 460 * dt);
    if (p.v * side < 0) p.v = 0;
  }
}
function update(dt: number) {
  if (p.faint > 0) return tumble(dt);
  if (p.trip) return ride(dt);
  clock += dt;
  timers(dt);
  if (state !== "play") return;
  for (let o of items) {
    if (o.grow && clock >= o.grow) {
      o.got = false;
      o.grow = 0;
    }
    if (o.special === "bomb" && !o.got) {
      let dist = Math.hypot(p.x - ix(o), p.y - iy(o));
      if (dist < 119 && !o.fuse) o.fuse = clock + 1.55;
      if (o.fuse && o.fuse <= clock) {
        o.got = true;
        puff(ix(o), iy(o) + 18, coral);
        sfx("blast");
        if (dist < 108) hit("Explosion !", ix(o));
      }
    }
  }
  if (state !== "play") return;
  ttl -= dt;
  pose -= dt;
  inv = max(0, inv - dt);
  coyote -= dt;
  buffer -= dt;
  glee = max(0, glee - dt);
  reach = max(0, reach - dt);
  still = p.on && abs(p.v) < 20 ? still + dt : 0;
  cool = max(0, cool - dt);
  wave = max(0, wave - dt);
  for (let a of plats) {
    let old = a.x;
    a.x = a.base + a.amp * sin(clock * 1.7);
    if (ground === a) p.x += a.x - old;
    if (a.hide) a.hide = max(0, a.hide - dt);
    else if (a.crack) {
      a.crack -= dt;
      if (a.crack <= 0) {
        a.hide = 2;
        a.crack = 0;
        puff(a.x + 72, a.y, "#e19457");
      }
    }
  }
  p.daze = max(0, p.daze - dt);
  p.sore = max(0, p.sore - dt);
  let move =
    Number(Object.values(held).includes("right")) -
    Number(Object.values(held).includes("left"));
  if (!move && step > 0) move = dir;
  step -= dt;
  if (p.daze > 0) move = 0;
  if (move) p.face = move;
  let speed = (has(3) ? 336 : 283) - burden() * 8,
    acc =
      p.daze > 0
        ? 260
        : ground?.type === "ice"
          ? 570
          : eventKind === "pluie" && p.on
            ? 960
            : 2400;
  p.v += clamp(move * speed - p.v, -dt * acc, dt * acc);
  p.x = clamp(
    p.x + dt * (p.v - (!p.on && eventKind === "rafales" ? 26 : 0)),
    boss.mode !== "idle" ? stageEnd + 50 : 42,
    limit() - (count() ? 38 : 50),
  );
  if (buffer > 0 && p.daze <= 0) leap();
  let last = p.y,
    flying = !p.on,
    fall = p.w;
  p.w -= 1700 * dt;
  p.y += p.w * dt;
  p.on = false;
  ground = null;
  if (p.w <= 0)
    for (let a of plats)
      if (
        !a.hide &&
        p.x > a.x - 11 &&
        p.x < a.x + a.w + 11 &&
        last >= a.y &&
        p.y <= a.y
      ) {
        p.y = a.y;
        ground = a;
        p.on = true;
        if (a.type === "crack" && !a.crack)
          a.crack = easy() ? 2 : expert ? 0.78 : 1.1;
      }
  if (p.y <= 0 && !holes.some(([a, b]) => p.x > a && p.x < b) && last >= 0) {
    p.y = 0;
    p.on = true;
  }
  squash = max(0, squash - dt);
  if (p.on) {
    if (flying && fall < -250) {
      squash = 0.16;
      sfx("land");
    }
    coyote = 0.105;
    p.w = 0;
    djump = 1;
  }
  if (p.y < -62) {
    hit("Chute !");
    sfx("splash");
    puff(p.x, 0, "#c8fbff");
    if (p.faint > 0) p.faint = 0.6;
    else
      p.trip = {
        x: p.x,
        y: p.y,
        to: checkpoint,
        u: 0,
        span: clamp(abs(p.x - checkpoint) / 900, 0.7, 1.3),
      };
    return;
  }
  if (p.y < 23 && spikes.some(([a, b]) => p.x > a && p.x < b)) {
    hit("Épines !");
    if (!p.faint) p.w = 425;
  }
  if (state !== "play") return;
  if (portal()) checkpoint = portal();
  for (let o of items)
    if (!o.got && o.k === 6 && abs(p.x - ix(o)) < 39 && abs(p.y - iy(o)) < 40) {
      o.got = true;
      runCoins += 10;
      pop(ix(o), iy(o) + 50, "+10");
      puff(ix(o), iy(o) + 16);
      sfx("coin");
    }
  for (let e of foes) {
    if (e.off) continue;
    if (e.stun > 0) {
      e.stun -= dt;
      continue;
    }
    const pace = (e.k === 1 ? 2.2 : 1.15 + e.k * 0.4) * species[e.kind].pace;
    e.x = e.base + e.w * sin(clock * pace);
    e.dir = cos(clock * pace);
    e.y =
      e.k === 1
        ? 50 + 36 * sin(clock * 3)
        : e.k === 3
          ? 115 * max(0, sin(clock * 4))
          : 0;
    if (e.k === 1) {
      let attack = clock % 3.8;
      e.y =
        attack < 2
          ? 85 + 10 * sin(clock * 4)
          : 85 - 76 * sin(((attack - 2) * PI) / 1.8);
    }
    if (abs(e.x - p.x) < 39 && p.y < e.y + 39 && p.y + 63 > e.y) {
      if (e.k !== 4 && p.w < 0 && last >= e.y + 23) {
        e.off = 1;
        e.gone = clock;
        p.w = 452;
        puff(e.x, e.y + 20);
        sfx("stomp");
        glee = 0.35;
      } else if (e.k === 2 && inv <= 0 && sum(bag)) {
        let lost = bag.findIndex((v) => v > 0);
        bag[lost]--;
        e.off = 1;
        e.gone = clock;
        e.fled = true;
        inv = 1.5;
        p.daze = 0.3;
        recoil(e.x, 170);
        items.push({ x: e.x + 45, k: lost, got: false });
        tell("Vol ! Récupère le champignon au sol");
        sfx("warn");
      } else hit(species[e.kind].name + " !", e.x);
    }
    if (state !== "play") return;
  }
  assist();
  if (state !== "play") return;
  fight(dt, last);
  if (state !== "play") return;
  follow(dt);
}
let padMiddle = 0;
function steer(now: string, x: number) {
  if (now === "left") return x > padMiddle + 6 ? "right" : "left";
  return x < padMiddle - 6 ? "left" : "right";
}
function area(a, x, y, w, h, label?) {
  if (!dirty || !a) return;
  // Une zone déjà posée est déplacée, pas recréée : le doigt qui l'appuie n'est pas perdu.
  const old = ([...ui.children] as any[]).find(
    (e) => e.stale && e.dataset.action === a,
  );
  let el: any = old || document.createElement("button");
  el.stale = false;
  el.setAttribute("aria-label", label || a);
  el.dataset.action = a;
  Object.assign(el.style, {
    left: frameX + (x - w / 2) * S + "px",
    top: frameY + (y - h / 2) * S + "px",
    width: w * S + "px",
    height: h * S + "px",
  });
  if (old) return;
  el.onpointerdown = (e) => {
    audio();
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    held[e.pointerId] = a;
    if (a === "jump") pressed = e.timeStamp;
    if (["left", "right", "jump", "pick", "power"].includes(a)) action(a);
  };
  // Le pouce glisse d'une flèche à l'autre sans se lever.
  if (a === "left" || a === "right")
    el.onpointermove = (e) => {
      const now = held[e.pointerId];
      if (!now) return;
      const next = steer(now, e.clientX);
      if (next === now) return;
      held[e.pointerId] = next;
      dir = next === "left" ? -1 : 1;
    };
  el.onpointerup = (e) => {
    delete held[e.pointerId];
    if (a === "jump") release(e.timeStamp - pressed);
    if (
      !["left", "right", "jump", "pick", "power"].includes(a) &&
      document.elementFromPoint(e.clientX, e.clientY) === el
    )
      action(a);
  };
  el.onlostpointercapture = el.onpointercancel = (e) =>
    delete held[e.pointerId];
  el.onclick = (e) => {
    if (
      !e.detail &&
      (e as PointerEvent).pointerType !== "touch" &&
      (e as PointerEvent).pointerType !== "mouse"
    ) {
      audio();
      action(a);
    }
  };
  ui.append(el);
}
function pill(x, y, w, h, c: string | CanvasGradient = ink, b = "#122a2a") {
  rect(x - w / 2, y - h / 2 + 5, w, h, h / 2, b);
  rect(x - w / 2, y - h / 2, w, h, h / 2, c, b, 3);
}
const tones = {
  [gold]: ["#ffe98f", "#ffb02e"],
  [ink]: ["#3f7466", "#1b3a35"],
  "#305464": ["#4d7f90", "#23424f"],
  "#ff9e7d": ["#ffc09c", "#f5775a"],
};
function button(a, x, y, w, label, c = gold, h = 56) {
  let dark = c === ink || c === "#305464",
    tone = tones[c];
  pill(
    x,
    y,
    w,
    h,
    tone ? grad(y - h / 2, tone[0], y + h / 2, tone[1]) : c,
    dark ? "#112e2c" : brown,
  );
  rect(
    x - w / 2 + 7,
    y - h / 2 + 4,
    w - 14,
    h * 0.36,
    h * 0.18,
    dark ? "#ffffff1f" : "#ffffff66",
  );
  txt(label, x, y + 1, h * 0.45, dark ? cream : brown, null, 0, "L", w - 20);
  area(a, x, y, w, h + 6, label);
}
// Étoile à cinq branches, pleine ou vide.
function medal(x, y, r, on = true) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5,
      d = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + cos(a) * d, y + sin(a) * d);
  }
  ctx.closePath();
  paint(
    on ? grad(y - r, "#fff2a0", y + r, "#ffa51f") : "#00000038",
    on ? "#8a4a17" : "#ffffff40",
    max(1.5, r * 0.12),
  );
}
// Illustration recadrée dans un rectangle arrondi.
function scenery(k, x, y, w, h, radius, focus = 0.5) {
  const key = ["valley", "land0", "land1", "land2", "land3"][k];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (world.textures.exists(key)) {
    ctx.clip();
    const img = world.textures.get(key).getSourceImage() as HTMLImageElement,
      z = max(w / img.width, h / img.height),
      sw = w / z,
      sh = h / z;
    ctx.drawImage(
      img,
      (img.width - sw) * focus,
      (img.height - sh) * 0.6,
      sw,
      sh,
      x,
      y,
      w,
      h,
    );
  } else paint(grad(y, themes[k][3], y + h, themes[k][5]), null);
  ctx.restore();
}
function icon(a, x, y) {
  pill(x, y, 54, 54, grad(y - 27, "#3f7466", y + 27, "#1b3a35"));
  begin(x, y);
  if (a === "sound") {
    path("M-15 -5 H-9 L0 -13 V13 L-9 5 H-15Z", cream);
    path(
      save.audio
        ? "M6 -6 Q12 0 6 6 M11 -11 Q21 0 11 11"
        : "M5 -6 L16 6 M16 -6 L5 6",
      null,
      cream,
      3,
    );
  }
  if (a === "full")
    path(
      "M-12 -5 V-12 H-5 M5 -12 H12 V-5 M12 5 V12 H5 M-5 12 H-12 V5",
      null,
      cream,
      3,
    );
  if (a === "pause")
    for (let f of [-1, 1]) rect(f * 6 - 3, -11, 6, 22, 2, cream);
  if (a === "home") path("M-14 0 L0 -14 L14 0 H10 V11 H-10 V0Z", cream);
  end();
  area(
    a,
    x,
    y,
    58,
    58,
    {
      sound: save.audio ? "Couper le son" : "Activer le son",
      full: "Plein écran",
      pause: "Pause",
      home: "Accueil",
    }[a],
  );
}
function cash(x, y) {
  pill(x, y, 104, 42);
  coin(x - 29, y, 13);
  txt(save.coins, x + 15, y, 22);
}
function title() {
  let x = W / 2,
    y = G;
  forest(true);
  let sc = portrait ? 1 : min(1.13, W / 920),
    cx = portrait ? x : x - 154 * sc;
  let ty = portrait ? max(122, y - 425) : 151;
  if (portrait && y < 520) {
    ty = 127;
    sc = 0.73;
  }
  begin(cx, ty, sc, -0.045);
  let word = "PATATOS";
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < 7; i++) {
      let n = i - 3,
        a = n * 61;
      begin(a, n * n * 1.95, 1, n * 0.065);
      txt(
        word[i],
        0,
        pass ? 0 : 8,
        112,
        pass === 2 ? grad(-44, "#ffffff", 36, "#ffae22") : brown,
        pass === 0 ? brown : pass === 1 ? "#753b25" : null,
        pass === 0 ? 21 : 15,
      );
      end();
    }
  rect(-204, 56, 408, 61, 24, "#962751", brown, 6);
  rect(-205, 51, 410, 58, 23, "#ed3558", brown, 4);
  txt("MISSION CHAMPIGNONS", 0, 82, 33, cream, "#ae311d", 3);
  star(-226, 56, 21);
  star(229, -40, 24);
  end();
  let px = portrait ? x : x + 214 * sc,
    hh = portrait ? min(270, max(144, y - ty - 130)) : 260 * sc;
  oval(px, y, hh * 0.45, 12, "#29352766");
  hero(
    px,
    y - 3 + 4 * sin(3 * t),
    hh,
    blinking() ? -2 : t % 6 > 4.6 && sin(t * 11) > 0 ? -3 : -1,
    1,
    0.04 * sin(t * 2),
  );
  for (let f of [-1, 1]) {
    let a = px + hh * 0.44 * f;
    mushroom(a, y + 2, f === 1 ? 0 : 1, 1.35);
    star(a, y - 92 + sin(3 * t + f) * 9, 12, cream);
  }
  let by = portrait ? min(H - 162, y + 54) : 317;
  button(
    "go",
    cx,
    by,
    256,
    save.unlock || save.best[0] ? "Continuer  ▶︎" : "Jouer  ▶︎",
    gold,
    69,
  );
  let sy = portrait ? by + 70 : 397;
  button("map", cx - 93, sy, 176, "Niveaux", ink, 52);
  button("store", cx + 93, sy, 176, "Boutique", ink, 52);
  button("rush", cx, sy + 63, 247, "Rush  •  150 s", "#ff9e7d", 46);
  cash(70, 42);
  txt("V5.8", 155, 42, 21, cream, brown, 4);
  if (installed()) icon("sound", W - 42, 41);
  else if (onTouch() && !fullscreen()) {
    button("full", W - 99, 41, 174, "Plein écran", gold, 46);
    icon("sound", W - 222, 41);
  } else {
    icon("sound", W - 108, 41);
    icon("full", W - 42, 41);
  }
}
function avatar(x, y, k, s = 1) {
  if (k >= 3) {
    const n = k - 3;
    ctx.drawImage(
      world.textures.get("guests").getSourceImage() as HTMLImageElement,
      (n % 2) * 256,
      floor(n / 2) * 256,
      256,
      256,
      x - 40 * s,
      y - 43 * s,
      80 * s,
      80 * s,
    );
    return;
  }
  model(6 + k, x, y - 5 * s, 100 * s);
}
function mushroom(x, y, k, s = 1) {
  begin(x, y, s);
  oval(0, 0, 23, 5, "#20103962");
  model(k, 0, -24, 61);
  if (k >= 4) {
    oval(0, -37, 10, 8, cream);
    rect(-6, -34, 12, 8, 3, cream);
    for (let f of [-1, 1]) oval(f * 4, -36, 3, 3, ink);
  }
  end();
}
function glow(x, y, r, c) {
  let q = ctx.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, c.slice(0, 7) + "00");
  oval(x, y, r, r, q);
}
// Petits dessins fixes, peints une fois puis affichés par la carte graphique : [largeur, hauteur, dessin].
const stamps: Record<string, [number, number, () => void]> = {
  star: [28, 34, () => star(0, 0, 16, "#ffffff")],
  dot: [22, 22, () => oval(0, 0, 10, 10, "#ffffff")],
  coin: [38, 38, () => coin(0, 0, 17)],
  ring: [74, 70, () => oval(0, 0, 34, 32, null, "#fff7c0", 3)],
  ringbad: [74, 70, () => oval(0, 0, 34, 32, null, "#ff5543", 3)],
  bubble: [106, 112, () => oval(0, 0, 50, 53, "#73effd30", cream, 2)],
  bang: [20, 36, () => txt("!", 0, 0, 27, coral, cream, 3)],
  n1: [24, 34, () => txt("1", 0, 0, 23, coral, cream, 3)],
  n2: [24, 34, () => txt("2", 0, 0, 23, coral, cream, 3)],
  doubt: [22, 28, () => txt("?", 0, 0, 19, brown, cream, 2)],
  swing: [66, 34, () => txt("‹   ›", 0, 0, 24, cream, brown, 3)],
  sway: [52, 28, () => txt("‹   ›", 0, 0, 18, gold, brown, 3)],
  marker: [32, 22, () => path("M-12 -7 H12 L0 6Z", gold, brown, 3)],
  livrer: [112, 32, () => sign("LIVRER")],
  boutique: [112, 32, () => sign("BOUTIQUE")],
  portal: [
    114,
    34,
    () => {
      rect(-54, -14, 108, 28, 14, "#372450", "#ebcaff", 2);
      txt("Boutique", 0, 0, 17);
    },
  ],
  skull: [
    28,
    30,
    () => {
      oval(0, 0, 11, 9, cream, ink);
      rect(-6, 4, 12, 8, 3, cream);
      for (const f of [-1, 1]) oval(f * 4, 0, 3, 3, ink);
    },
  ],
  arrows: [
    40,
    36,
    () => {
      for (const [c, w] of [
        [ink, 10],
        ["#aaffee", 5],
      ] as [string, number][])
        path("M-13 -10 L-2 0 L-13 10 M1 -10 L12 0 L1 10", null, c, w);
    },
  ],
  crown: [
    56,
    40,
    () => {
      ctx.translate(0, 27);
      path(
        "M-16 -14 L-23 -34 L-8 -25 L0 -41 L9 -25 L22 -34 L16 -14Z",
        gold,
        brown,
        2.5,
      );
    },
  ],
  wall: [30, 104, () => rect(-11.5, -49, 23, 98, 6, brown, gold, 4)],
};
function sign(label: string) {
  rect(-53, -13, 106, 26, 8, "#46271d", "#f0b655", 2);
  txt(label, 0, 0, 17, cream);
}
function bake() {
  const k = 3,
    sheet = world.textures.createCanvas("stamps", 1024, 1024);
  let x = 0,
    y = 0,
    row = 0;
  ctx = sheet.context;
  for (const [name, [w, h, draw]] of Object.entries(stamps)) {
    if (x + w * k > 1024) {
      x = 0;
      y += row + 2;
      row = 0;
    }
    ctx.save();
    ctx.setTransform(k, 0, 0, k, x + (w * k) / 2, y + (h * k) / 2);
    ctx.lineJoin = ctx.lineCap = "round";
    draw();
    ctx.restore();
    sheet.add(name, 0, x, y, w * k, h * k);
    x += w * k + 2;
    row = max(row, h * k);
  }
  sheet.refresh();
  ctx = hudPen;
}
function put(
  name: string,
  x: number,
  y: number,
  s = 1,
  depth = 0,
  r = 0,
  a = 1,
) {
  const [w, h] = stamps[name],
    image = world.image(
      "stamps",
      name,
      x - cam,
      y,
      w * s,
      h * s,
      0xffffff,
      a,
      r,
    );
  if (depth) image.setDepth(depth);
  return image;
}
const tints = new Map<string, number>();
function tinted(c: string) {
  let n = tints.get(c);
  if (n === undefined) tints.set(c, (n = parseInt(c.slice(1, 7), 16)));
  return n;
}
function spark(x: number, y: number, size: number, c = gold, depth = 2) {
  put("star", x, y, size / 16, depth).setTint(tinted(c));
}
function market(base: number) {
  const x = 111 - cam;
  world.image("shop", 0, x, base - 103, 220, 220);
  for (const f of [-1, 1])
    world.light(x + 87 * f, base - 92, 35, 0xffab2f, 0.47 + 0.09 * sin(5 * t));
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.36 + i * 0.25) % 1;
    world.image(
      "light",
      0,
      x + 60 + sin(u * 6) * 10,
      base - 206 - 49 * u,
      14 + 31 * u,
      19 + 36 * u,
      0xfff6df,
      (1 - u) * 0.55,
    );
  }
  if (chest()) world.image("guests", 3, x + 69, base - 18, 51, 51);
  const id = clientId(focusId);
  world.image(
    id < 3 ? "atlas" : "guests",
    id < 3 ? id + 19 : id - 3,
    x,
    base - 79 + sin(t * 3) * 1.5,
    id < 3 ? 74 : 61,
    id < 3 ? 74 : 61,
  );
  if (abs(p.x - 111) < 75 && p.y < 45) return;
  put(nearShop() && sum(bag) ? "livrer" : "boutique", 111, G - 23);
}
function gate(x: number, y: number) {
  const distance = abs(p.x - x),
    open = clamp((155 - distance) / 74, 0, 1);
  const a = x - cam,
    b = y;
  if (open < 1) world.image("craft", "0", a, b - 61, 141, 148);
  if (open > 0) world.image("craft", "1", a, b - 61, 141, 148, 0xffffff, open);
  world.light(a, b - 51, 68, 0x985aff, 0.16 + open * 0.49);
  for (const f of [-1, 1]) world.light(a + f * 49, b - 70, 24, 0xffba39, 0.52);
  for (let j = 0; j < 7; j++) {
    let u = t * 1.6 + j * 2.4;
    spark(x + cos(u) * 31, y - 57 + sin(u) * 39, 2 + open * 3, "#ffe7ff", 0);
  }
  if (open > 0.48 && p.y < 45) put("portal", x, y - 142 + sin(t * 3) * 2);
}
function storefront(x: number, y: number, s: number) {
  forest(true);
  shade("#08222a70");
  begin(x, y, s);
  rect(-280, -214, 560, 443, 32, "#321c1b");
  rect(
    -280,
    -220,
    560,
    440,
    32,
    grad(-210, "#864428", 204, "#4c291e"),
    "#f3bb64",
    4,
  );
  rect(
    -268,
    -207,
    536,
    414,
    23,
    grad(-207, "#fff6d8", 206, "#ebbc78"),
    "#422921",
    3,
  );
  rect(-266, -205, 532, 83, 21, grad(-205, "#236554", -119, "#103737"));
  const shop = world.textures.get("shop").getSourceImage() as HTMLImageElement;
  ctx.drawImage(shop, -270, -231, 122, 122);
  txt("La boutique", 0, -176, 34, cream);
  txt("Améliorations permanentes", 0, -143, 17, "#b5efca");
  cash(196, -166);
  for (let i = 0; i < 3; i++) {
    const v = -71 + 84 * i,
      acquired = save.up[i],
      ok = save.coins >= prices[i] && !acquired;
    rect(-247, v - 37, 494, 76, 15, "#ce9650");
    rect(
      -247,
      v - 38,
      494,
      73,
      15,
      acquired ? "#e1f4cb" : "#fff7dd",
      "#dca45d",
      1.5,
    );
    oval(-204, v - 2, 31, 31, "#f5daa1", "#ebbc67", 2);
    spriteUI("goods", i, -204, v - 4 + sin(t * 3 + i) * 1.8, 62);
    txt(upgrades[i], -58, v - 13, 23, ink, null, 0, "L", 213);
    txt(
      [
        "Un deuxième saut en l’air",
        "Un cœur en plus au départ",
        "Cueille de plus loin",
      ][i],
      -58,
      v + 13,
      17,
      "#855734",
      null,
      0,
      "N",
      217,
    );
    rect(
      78,
      v - 25,
      153,
      49,
      22,
      acquired ? "#237858" : ok ? "#ffc244" : "#ecd6ab",
      ok ? "#a15e21" : "#cea05f",
      2,
    );
    if (acquired) txt("✓ Acquis", 154, v, 20, cream);
    else {
      coin(113, v, 12);
      txt(prices[i] + " pièces", 170, v, 19, brown);
    }
  }
  end();
  for (let i = 0; i < 3; i++)
    if (!save.up[i] && save.coins >= prices[i])
      area(
        "buy" + i,
        x,
        y + (-71 + 84 * i) * s,
        493 * s,
        74 * s,
        "Acheter " + upgrades[i],
      );
  button("home", x - 109 * s, y + 167 * s, 194 * s, "Accueil", ink, 48 * s);
  button("map", x + 109 * s, y + 167 * s, 194 * s, "Niveaux", gold, 48 * s);
}

// ---- Plein écran
let back = "home";
const fullscreen = () =>
  !!(document.fullscreenElement || (document as any).webkitFullscreenElement);
function canFill() {
  const root = document.documentElement as any;
  return !!(root.requestFullscreen || root.webkitRequestFullscreen);
}
function fill() {
  if (fullscreen() || !canFill()) return;
  const root = document.documentElement as any;
  try {
    (root.requestFullscreen || root.webkitRequestFullscreen)
      .call(root, { navigationUI: "hide" })
      ?.catch?.(() => {});
  } catch {}
}
// Lancé depuis l'écran d'accueil du téléphone : déjà sans barre de navigateur.
const installed = () =>
  !fullscreen() &&
  ((navigator as any).standalone ||
    matchMedia("(display-mode: standalone), (display-mode: fullscreen)")
      .matches);
const onTouch = () => matchMedia("(pointer: coarse)").matches;
function action(a: string) {
  if (a === "left" || a === "right") {
    dir = a === "left" ? -1 : 1;
    step = 0.135;
    return;
  }
  if (a === "jump") {
    buffer = 0.14;
    leap();
    return;
  }
  if (a === "pick") {
    collect();
    return;
  }
  if (a === "power") {
    power();
    return;
  }
  if (a === "sound") {
    save.audio = !save.audio;
    speaker.mute(!save.audio);
    persist();
    dirty = true;
  }
  if (a === "full") {
    if (fullscreen()) {
      save.full = false;
      (document.exitFullscreen || (document as any).webkitExitFullscreen)?.call(
        document,
      );
    } else if (canFill()) {
      save.full = true;
      fill();
    } else {
      back = state;
      change("install");
    }
    persist();
    return;
  }
  if (a === "back") {
    change(back);
    return;
  }
  // Le mode plein écran choisi une fois est repris à chaque partie.
  if (save.full && ["go", "map", "rush", "start", "resume"].includes(a)) fill();
  if (a.startsWith("focus")) {
    selectClient(+a.slice(-1));
    return;
  }
  if (a.startsWith("diff")) {
    setDifficulty(+a.slice(-1));
    return;
  }
  if (a === "trim") {
    if (count()) change("basket");
    return;
  }
  if (a === "accept" || a === "decline") {
    decide(a === "accept");
    return;
  }
  if (!chest() && /^(stash|take)/.test(a)) return;
  if (a.startsWith("drop") || a.startsWith("stash") || a.startsWith("take")) {
    const k = +a.slice(-1);
    if (a.startsWith("take")) {
      if (cacheBag[k] && sum(bag) < cap()) {
        cacheBag[k]--;
        if (!bag[k]) fresh[k] = clock;
        bag[k]++;
      }
    } else if (bag[k]) {
      bag[k]--;
      if (a.startsWith("stash")) cacheBag[k]++;
    }
    dirty = true;
    return;
  }
  if (a === "rush") order(1, "rush");
  if (a === "restart") order(lev, mode);
  if (a === "go") {
    if (save.best[4]) change("map");
    else order(save.unlock || 0);
  }
  if (a === "map") change("map");
  if (a === "home") {
    cam = 0;
    change("home");
  }
  if (a === "store") change("store");
  if (a === "start") start();
  if (a === "pause") change("pause");
  if (a === "resume") change("play");
  if (a === "retry") {
    grace = 1.6;
    p.hp = health();
    resetAt(checkpoint);
    change("play");
  }
  if (a.startsWith("level")) order(+a.slice(-1));
  if (a.startsWith("perk")) {
    perk = offers[+a.slice(-1)];
    owned.push(perk);
    sfx("bonus");
    if (perk === 0) shield += 2;
    if (perk === 5) p.hp = min(health(), p.hp + 2);
    if (has(4) && has(5) && !paidSynergy) {
      paidSynergy = true;
      score += 60;
    }
    if (--bonusQueue > 0) {
      draft();
      return;
    }
    change("play");
    tell(
      !count()
        ? bosses[lev] + " • " + tips[lev]
        : comboName(perk) || perks[perk],
      2,
    );
  }
  if (a.startsWith("buy")) {
    let i = +a.slice(-1);
    if (!save.up[i] && save.coins >= prices[i]) {
      save.up[i] = true;
      save.coins -= prices[i];
      persist();
      dirty = true;
      sfx("bonus");
    }
  }
  if (a !== "start") sfx("tap");
}
function ticket(x, y, a, s = 1) {
  let list = a.map((v, i) => [v, i]).filter(([v]) => v);
  begin(x, y, s);
  for (let j = 0; j < list.length; j++) {
    let [v, i] = list[j],
      u = (j - (list.length - 1) / 2) * 68;
    mushroom(u - 14, 16, i, 0.73);
    txt("×" + v, u + 16, 0, 22, brown);
  }
  end();
}
function panel() {
  let x = W / 2,
    y = H / 2,
    s = min(1, (W - 24) / 580, (H - 16) / 482);
  if (state === "pause" && !count()) {
    forest(false);
    shade("#06162bba");
    txt(bosses[lev], x, y - 112, 36, cream, brown);
    txt(tips[lev], x, y - 50, 24, gold);
    txt(
      "Saute sur sa tête quand les étoiles apparaissent.",
      x,
      y - 8,
      20,
      cream,
      null,
      0,
      "L",
      W - 40,
    );
    button("resume", x, y + 65, 250, "Reprendre");
    button("map", x, y + 135, 205, "Quitter", ink);
    return;
  }
  if (state === "map") return levelMap();
  if (state === "store") {
    storefront(x, y, s);
    return;
  }
  if (state === "order" || state === "pause") {
    forest(false);
    shade("#06162b66");
    servicePanel();
    // Mesure discrète, utile pour régler la fluidité sur un téléphone précis.
    if (state === "pause" && fps)
      txt(
        round(fps) + " images/s • netteté " + (tier + 1) + "/4",
        portrait ? W / 2 : 104,
        H - 14,
        14,
        cream,
        ink,
        3,
        "N",
      );
    return;
  }
  forest(true);
  shade("#0c373974");
  begin(x, y, s);
  rect(-286, -227, 572, 461, 36, "#452e25");
  rect(-286, -231, 572, 459, 36, "#ffedbc", brown, 5);
  rect(-273, -219, 546, 435, 29, "#fff7dd", "#ecc781", 3);
  end();
  function text(m, v, size, c = brown, w = 495, u = 0) {
    txt(m, x + u * s, y + v * s, size * s, c, null, 0, "L", w * s);
  }
  function btn(a, u, v, w, l, c = gold, h = 53) {
    button(a, x + u * s, y + v * s, w * s, l, c, h * s);
  }
  function row(v, h = 55) {
    rect(x - 242 * s, y + (v - h / 2) * s, 484 * s, h * s, 17 * s, "#f9eac5");
  }
  if (state === "install") {
    text("Jouer en plein écran", -181, 34);
    text("Sur iPhone, installe Patatos sur ton écran d’accueil :", -138, 19);
    const steps = [
      "Touche Partager dans ton navigateur",
      "Choisis « Sur l’écran d’accueil »",
      "Ouvre Patatos avec sa nouvelle icône",
    ];
    steps.forEach((m, i) => {
      const v = -78 + i * 66;
      row(v, 58);
      oval(x - 207 * s, y + v * s, 19 * s, 19 * s, gold, brown, 2);
      text(i + 1 + "", v + 1, 22, brown, 40, -207);
      text(m, v, 20, ink, 330, -5);
      begin(x + 205 * s, y + v * s, s);
      if (i === 0) {
        path("M-7 -6 H-13 V17 H13 V-6 H7", null, "#2a7de1", 3);
        path("M0 8 V-19 M-7 -12 L0 -19 L7 -12", null, "#2a7de1", 3);
      } else if (i === 1) {
        rect(-14, -14, 28, 28, 7, "#fff", ink, 3);
        path("M0 -7 V7 M-7 0 H7", null, ink, 3);
      } else {
        rect(-18, -18, 36, 36, 9, "#8ed36a", brown, 2);
        hero(0, 15, 27, 30);
      }
      end();
    });
    text("La progression y est séparée de celle du navigateur.", 117, 17);
    btn("back", 0, 172, 218, "Compris");
    return;
  }
  if (state === "offer") {
    text("Commande surprise", -179, 34);
    avatar(x - 158 * s, y - 84 * s, guestId, 1.14 * s);
    text(
      clients[guestId] + "  •  " + [100, 85, 155][guestId - 3] + " pièces",
      -117,
      26,
      ink,
      314,
      46,
    );
    begin(x + 45 * s, y - 67 * s, s);
    ticket(0, 0, guestRecipe());
    end();
    text(
      [
        "Deux identiques en 32 s",
        "Rocky peut changer d’avis • 32 s",
        "Trois variétés en 44 s",
      ][guestId - 3],
      -14,
      22,
    );
    text(
      "Réputation " + save.reputation + "/6   •   À 5, +10 pièces par client",
      37,
      19,
      ink,
    );
    text("Livrée +2   •   Refusée −1   •   Temps suspendu", 76, 18);
    btn("decline", -122, 155, 203, "Refuser", ink);
    btn("accept", 118, 155, 213, "Accepter");
    return;
  }
  if (state === "basket") {
    const access = !!portal() || nearShop();
    text(
      "Panier " +
        sum(bag) +
        "/" +
        cap() +
        (heavy() ? "   •   Poids " + burden() + "/9" : ""),
      -191,
      28,
    );
    text(
      !chest()
        ? "Jette un champignon pour faire de la place"
        : access
          ? "Coffre partagé • Mets tes récoltes à l’abri"
          : "Coffre disponible au portail ou à la boutique",
      -155,
      18,
    );
    for (let i = 0; i < 4; i++) {
      let v = -98 + i * 58;
      row(v, 54);
      mushroom(x - 208 * s, y + (v + 19) * s, i, 0.74 * s);
      text(
        "×" +
          bag[i] +
          (heavy() ? "  •  " + [1, 2, 1, 3][i] + " kg" : "  " + names[i]),
        chest() ? v - 7 : v,
        17,
        ink,
        104,
        -133,
      );
      text(
        !chest()
          ? ""
          : i % 2 && bag[i]
            ? Math.ceil(45 - clock + fresh[i]) + " s"
            : "Coffre " + cacheBag[i],
        v + 12,
        14,
        brown,
        103,
        -133,
      );
      btn(
        bag[i] ? "drop" + i : null,
        chest() ? -28 : 160,
        v,
        89,
        "Jeter",
        bag[i] ? "#ffa08a" : "#d4c9b4",
        38,
      );
      if (!chest()) continue;
      btn(
        access && bag[i] ? "stash" + i : null,
        72,
        v,
        94,
        "Stocker",
        access && bag[i] ? gold : "#d4c9b4",
        38,
      );
      btn(
        access && cacheBag[i] && sum(bag) < cap() ? "take" + i : null,
        178,
        v,
        102,
        "Prendre",
        access && cacheBag[i] && sum(bag) < cap() ? gold : "#d4c9b4",
        38,
      );
    }
    text(
      !heavy()
        ? "Ici, rien ne pèse dans le panier"
        : "Plus lourd = saut plus court" +
            (chest() ? " • Dorés et roses fanent en 45 s" : ""),
      122,
      17,
    );
    btn("resume", 0, 175, 218, "Reprendre");
    return;
  }
  if (state === "timeout" || state === "result") {
    let R = state === "result";
    text(R ? "Fin du rush" : "Service perdu", -170, 43);
    avatar(x, y - 78 * s, focusId, 1.3 * s);
    text(
      R
        ? earned + " pièces   •   Record " + save.record
        : strikes >= (expert ? 1 : 2)
          ? "Délai dépassé"
          : "Plus de vies",
      21,
      26,
    );
    text(served + " commande(s) servie(s)", 70, 22);
    text("Choisis ton client avant de livrer ta récolte.", 113, 19);
    btn("home", -123, 167, 191, "Accueil", ink);
    btn("restart", 99, 167, 216, "Rejouer");
  } else if (state === "perk") {
    let temp = state === "perk";
    text(
      temp
        ? "Choisis un bonus" + (bonusQueue > 1 ? "  (×" + bonusQueue + ")" : "")
        : "La boutique",
      -192,
      31,
    );
    text(receipt, -155, 19, ink);
    if (!temp) cash(x + 190 * s, y - 180 * s);
    for (let i = 0; i < offers.length; i++) {
      let v = i * 88 - 100;
      row(v, 74);
      perkIcon(offers[i], x - 199 * s, y + v * s, s);
      text(temp ? perks[offers[i]] : upgrades[i], v - 10, 23, ink, 225, -45);
      text(
        temp
          ? comboName(offers[i]) || effects[offers[i]]
          : [
              "Saute encore en plein vol",
              "Commence avec 4 cœurs",
              "Cueille de plus loin",
            ][i],
        v + 15,
        17,
        "#886035",
        222,
        -45,
      );
      let ok = temp || (!save.up[i] && save.coins >= prices[i]);
      btn(
        ok ? (temp ? "perk" : "buy") + i : null,
        163,
        v,
        126,
        temp ? "Choisir" : save.up[i] ? "Acquis" : prices[i] + " pièces",
        ok ? gold : "#d5c9ab",
        46,
      );
    }
    if (temp) {
      text(
        "Équipés • " + (owned.map((i) => perks[i]).join(" + ") || "aucun"),
        147,
        19,
      );
      text("Les bonus se cumulent jusqu’au boss.", 181, 19);
    } else {
      btn("home", -113, 166, 193, "Accueil", ink);
      btn("map", 110, 166, 193, "Niveaux");
    }
  } else {
    let win = state === "win";
    text(
      win
        ? wonBoss
          ? bosses[lev] + " • Victoire !"
          : "Commandes livrées !"
        : "Ouille, Patatos !",
      -174,
      40,
    );
    if (win) {
      hero(
        x - 125 * s,
        y + 2 * s - 9 * s * abs(sin(t * 5)),
        118 * s,
        26 + (floor(t * 3.2) % 2),
        1,
        0.05 * sin(t * 4),
      );
      for (let j = 0; j < 3; j++) {
        const u = clamp((t - entered - 0.25 - j * 0.28) * 4, 0, 1),
          on = j < stars;
        medal(
          x + (j * 78 - 5) * s,
          y - (j === 1 ? 74 : 62) * s,
          33 * s * (on ? u * (1 + 0.5 * sin(u * PI)) : 1),
          on,
        );
      }
      confetti();
    } else
      hero(x, y - 8 * s, 112 * s, t % 2.4 < 1.2 ? 21 : 6, 1, 0.03 * sin(t * 3));
    text(
      win ? "+" + earned + " pièces" : "Ta récolte est conservée.",
      29,
      31,
      "#964421",
    );
    text(
      win
        ? Math.ceil(clock) +
            " s   •   " +
            score +
            " en livraisons   •   " +
            runCoins +
            " en trésors"
        : "Repars du dernier portail atteint.",
      72,
      21,
    );
    text(
      win
        ? lev === 4
          ? "Les cinq défis sont terminés !"
          : bonus
            ? "Bonus de vitesse +20"
            : easy()
              ? "Troisième étoile à gagner en Normal ou Expert"
              : "Livraison réussie !"
        : easy()
          ? "Tes essais sont illimités, prends ton temps."
          : lessons[lev],
      111,
      19,
    );
    btn(
      win ? "store" : "map",
      -132,
      166,
      183,
      win ? "Boutique" : "Niveaux",
      ink,
    );
    btn(
      win ? (lev === 4 ? "map" : "level" + (lev + 1)) : "retry",
      99,
      166,
      247,
      win ? (lev === 4 ? "Niveaux" : "Défi suivant") : "Réessayer",
    );
  }
}
function perkIcon(k: number, x: number, y: number, s: number) {
  oval(x, y, 29 * s, 29 * s, "#ffe9b5", "#e0a551", 2);
  if (k === 0) spriteUI("goods", 3, x, y, 50 * s);
  else if (k === 1) spriteUI("craft", "3", x, y, 38 * s, 46 * s);
  else if (k === 4) avatar(x, y + 4 * s, 0, 0.5 * s);
  else {
    begin(x, y, s);
    if (k === 2) path("M5 -21 L-13 4 H-2 L-6 21 L13 -5 H2Z", gold, brown, 3);
    else if (k === 3)
      for (const j of [-9, 5]) {
        path(`M${j - 4} -12 L${j + 8} 0 L${j - 4} 12`, null, brown, 9);
        path(`M${j - 4} -12 L${j + 8} 0 L${j - 4} 12`, null, "#4fd0b4", 5);
      }
    else heart(0, 3);
    end();
  }
}
function confetti() {
  if (calmMotion) return;
  const age = t - entered;
  for (let j = 0; j < 46; j++) {
    const u = age * (0.22 + rnd(j) * 0.2) - rnd(j + 60) * 0.35;
    if (u < 0 || u > 1) continue;
    begin(
      rnd(j + 120) * W + sin(age * 3 + j) * 18,
      u * (H + 40) - 20,
      1,
      age * 3 + j,
    );
    rect(-5, -3, 10, 6 * abs(cos(age * 5 + j)) + 1, 1, colors[j % 5]);
    end();
  }
}
function levelMap() {
  forest(true);
  shade("#06222ba8");
  const gap = 14,
    top = 86,
    foot = 98,
    tall = !portrait,
    cw = tall ? min(208, (W - 40 - gap * 4) / 5) : min(500, W - 32),
    ch = tall
      ? min(390, H - top - foot)
      : min(180, (H - top - foot - gap * 4) / 5),
    x0 = tall ? W / 2 - (cw * 5 + gap * 4) / 2 : (W - cw) / 2,
    y0 = top + (H - top - foot - (tall ? ch : ch * 5 + gap * 4)) / 2;
  txt("Choisis ton monde", W / 2 - (tall ? 0 : 55), 44, 34, cream, ink, 6);
  cash(W - 68, 44);
  levels.forEach((name, i) => {
    const ok = i <= (save.unlock || 0) || !!save.best[i - 1],
      x = x0 + (tall ? i * (cw + gap) : 0),
      y = y0 + (tall ? 0 : i * (ch + gap)),
      next = ok && !save.best[i];
    rect(x, y + 6, cw, ch, 22, "#04141bb0");
    scenery(i, x, y, cw, ch, 22, tall ? 0.62 : 0.5);
    rect(
      x,
      y,
      cw,
      ch,
      22,
      tall
        ? grad(y + ch * 0.35, themes[i][5] + "00", y + ch * 0.78, themes[i][5])
        : themes[i][5] + "78",
      next ? gold : "#fff1c9",
      next ? 5 : 3,
    );
    // Le gardien reste une silhouette tant que le monde est fermé.
    const bw = tall ? min(cw * 0.86, ch * 0.5) : ch * 0.95,
      bx = tall ? x + cw / 2 : x + ch * 0.6,
      by = tall ? y + ch * 0.4 : y + ch / 2;
    if (ok) {
      glow(bx, by, bw * 0.62, "#fff3b8aa");
      const art = guardian(i, bw);
      spriteUI(art.key, art.frame, bx, by + 3 * sin(t * 2 + i), bw, art.h);
    }
    oval(x + 25, y + 25, 16, 16, next ? gold : cream, brown, 2.5);
    txt(i + 1, x + 25, y + 26, 20, brown);
    const tx = tall ? x + cw / 2 : x + ch * 1.15 + (cw - ch * 1.15) / 2,
      ty = tall ? y + ch - 108 : y + ch / 2 - min(36, ch * 0.3);
    txt(
      name,
      tx,
      ty,
      tall ? 21 : 25,
      cream,
      themes[i][5],
      5,
      "L",
      tall ? cw - 18 : cw - ch * 1.2 - 8,
    );
    for (let j = 0; j < 3; j++)
      medal(
        tx + (j - 1) * 30,
        ty + (tall ? 29 : min(29, ch * 0.27)),
        12,
        j < save.best[i],
      );
    if (ok)
      button(
        null,
        tx,
        tall ? y + ch - 34 : y + ch - min(30, ch * 0.19),
        tall ? cw - 28 : 160,
        "Jouer",
        gold,
        tall ? 44 : min(42, ch * 0.31),
      );
    else {
      rect(x, y, cw, ch, 22, "#07131f94");
      begin(bx, by, tall ? 1.35 : 1);
      path("M-13 -2 V-13 C-13 -31 13 -31 13 -13 V-2", null, cream, 6);
      rect(-20, -4, 40, 31, 8, cream, ink, 2);
      oval(0, 9, 4, 4, ink);
      rect(-2, 10, 4, 9, 2, ink);
      end();
      txt(
        "Finis le monde " + i,
        tx,
        tall ? y + ch - 34 : y + ch - min(30, ch * 0.19),
        17,
        cream,
        null,
        0,
        "N",
        tall ? cw - 20 : 200,
      );
    }
    area(
      ok ? "level" + i : null,
      x + cw / 2,
      y + ch / 2,
      cw,
      ch,
      "Jouer " + name,
    );
  });
  button("home", W / 2 - 103, H - 48, 190, "Accueil", ink, 52);
  button("store", W / 2 + 103, H - 48, 190, "Boutique", gold, 52);
}
function pickLabel() {
  if (shortcut()) return "Avancer";
  if (nearShop()) {
    if (!sum(bag)) return arrival ? "Repartir" : "Déposer";
    return splitBasket().units ? "Livrer" : "Vider";
  }
  return portal() ? "Retour" : "Cueillir";
}
// Le bouton d'action : permanent en Expert et en Rush, sinon seulement quand il sert.
function contextual() {
  if (!count()) return false;
  const label = pickLabel();
  return !handsFree() || !["Cueillir", "Déposer"].includes(label);
}
function servicePanel() {
  let x = W / 2,
    y = H / 2,
    s = min((W - 20) / 576, (H - 12) / 504, portrait ? 1.14 : 1.04);
  let pause = state === "pause",
    choose = !pause && !rush();
  begin(x, y, s);
  rect(-278, -239, 556, 490, 34, "#2b1614cc");
  rect(
    -278,
    -246,
    556,
    486,
    34,
    grad(-246, "#8d4a2b", 240, "#4c291e"),
    "#f3bb64",
    4,
  );
  rect(
    -266,
    -234,
    532,
    462,
    25,
    grad(-234, "#fff8df", 228, "#efc98a"),
    "#422921",
    3,
  );
  scenery(rush() ? 1 : lev, -264, -232, 528, 66, 23);
  rect(-264, -232, 528, 66, 23, themes[rush() ? 1 : lev][5] + "8c");
  txt(
    pause ? "Pause" : rush() ? "Rush • 150 s" : levels[lev],
    0,
    -198,
    35,
    cream,
    themes[rush() ? 1 : lev][5],
    6,
    "L",
    390,
  );
  if (!choose)
    txt(
      easy()
        ? "Prends ton temps, les clients t’attendent"
        : "Le client choisi est servi en premier",
      0,
      -145,
      19,
      "#7a4526",
      null,
      0,
      "L",
      500,
    );
  clientsNow.forEach((c, i) => {
    let v = -81 + i * 70 + (3 - clientsNow.length) * 34,
      sel = focusId === i && !c.paid;
    rect(-249, v - 28, 498, 62, 17, "#b9793c66");
    rect(
      -249,
      v - 31,
      498,
      62,
      17,
      sel
        ? grad(v - 31, "#ffeda6", v + 31, "#ffd061")
        : c.paid
          ? "#cbeabf"
          : "#fffaea",
      sel ? "#f08a24" : "#d9a662",
      sel ? 4 : 2,
    );
    avatar(-214, v + 3, clientId(i), 0.7);
    txt(clients[clientId(i)], -146, easy() ? v : v - 11, 20, ink);
    if (!easy())
      txt(
        c.paid ? "Servi" : Math.ceil(c.timer) + " s",
        -146,
        v + 12,
        18,
        c.timer < 12 ? "#af213c" : "#714527",
      );
    if (c.paid) txt("Commande livrée", 54, v, 21, ink);
    else {
      if (pause) {
        const plan = splitBasket();
        drawRecipe(i, 12, v, 202, plan.allocated[i], 37);
      } else ticket(12, v, c.a, 0.86);
      coin(149, v, 12);
      txt(prize(c), 184, v, 22, brown);
      oval(222, v, 13, 13, sel ? "#237858" : "#ecd3a2", "#a7712f", 1.5);
      if (sel) txt("✓", 222, v, 18, cream);
    }
    if (!c.paid)
      area(
        "focus" + i,
        x,
        y + v * s,
        505 * s,
        64 * s,
        clients[clientId(i)] + " en priorité",
      );
  });
  txt(
    pause
      ? "Temps suspendu • Change de client avant de repartir."
      : rush()
        ? "Enchaîne les livraisons pour battre ton record !"
        : easy()
          ? "Sans chrono • Essais illimités • Pas de crânes"
          : expert
            ? "7 places • Un retard ou une défaite élimine • +75 pièces"
            : [
                "8 places • 2 retards ou 3 défaites et le service est perdu",
                "Nouveau : doré 2 kg, rose 3 kg, le poids freine tes sauts",
                "Nouveau : la météo, avec pluie, brume, rafales…",
                "Nouveau : des invités proposent des commandes surprises",
                "Nouveau : Rocky, l’invité qui change d’avis en route",
              ][lev],
    0,
    113,
    19,
    !pause && !full() && !easy() && lev ? "#b8262c" : "#5b3221",
    null,
    0,
    "N",
    505,
  );
  txt(
    easy()
      ? "Marche sur un champignon pour le cueillir, reviens pour livrer."
      : pause
        ? chest()
          ? "Touche le panier en jeu pour jeter ou stocker."
          : "Touche le panier en jeu pour y faire de la place."
        : lessons[lev],
    0,
    140,
    18,
    "#9a5426",
    null,
    0,
    "N",
    500,
  );
  if (choose)
    ["Facile", "Normal", "Expert"].forEach((name, i) => {
      const on = i === (relaxed ? 0 : expert ? 2 : 1),
        u = (i - 1) * 166;
      rect(
        u - 80,
        -161,
        160,
        40,
        20,
        on
          ? grad(
              -161,
              ["#a5ea78", "#ffe98f", "#ffae8c"][i],
              -121,
              ["#55b13c", "#ffb02e", "#ee5a41"][i],
            )
          : "#e9d2a4",
        on ? brown : "#c79a5c",
        on ? 3.5 : 1.5,
      );
      txt(name, u, -140, 21, on ? brown : "#8a6038");
    });
  end();
  if (choose)
    for (let i = 0; i < 3; i++)
      area(
        "diff" + i,
        x + (i - 1) * 166 * s,
        y - 141 * s,
        164 * s,
        50 * s,
        "Difficulté " + ["facile", "normale", "experte"][i],
      );
  if (pause) {
    icon("sound", x + 229 * s, y - 199 * s);
    if (!installed()) icon("full", x - 229 * s, y - 199 * s);
  }
  button(
    "map",
    x - 153 * s,
    y + 192 * s,
    174 * s,
    pause ? "Quitter" : "Niveaux",
    ink,
    52 * s,
  );
  button(
    pause ? "resume" : "start",
    x + 90 * s,
    y + 192 * s,
    290 * s,
    pause ? "Reprendre" : "En forêt  ▶︎",
    gold,
    52 * s,
  );
}
// Découpe et recalage du boss d'un monde pour une largeur donnée.
function guardian(k: number, w: number) {
  if (!k) return { key: "atlas", frame: 22, h: w, dy: 0 };
  const low = k > 2;
  return {
    key: "bosses",
    frame: "b" + (k - 1),
    h: (w * (low ? 394 : 352)) / 384,
    dy: (w * (low ? -27 : -16)) / 384,
  };
}
function spriteUI(
  key: string,
  index: number | string,
  x: number,
  y: number,
  w: number,
  h = w,
) {
  const frame = world.textures.getFrame(key, index);
  ctx.drawImage(
    frame.source.image as HTMLImageElement,
    frame.cutX,
    frame.cutY,
    frame.cutWidth,
    frame.cutHeight,
    x - w / 2,
    y - h / 2,
    w,
    h,
  );
}
function board() {
  const narrow = W < 755,
    small = W < 965,
    mid = W / 2,
    y = 35,
    bg = "#0c2531ed";
  const bubble = (x: number, w: number, h = 42) =>
    rect(x - w / 2, y - h / 2, w, h, h / 2, bg, "#ffedb5aa", 1.5);
  const hpX = narrow ? 38 : small ? 63 : 78;
  bubble(hpX, 2 * hpX - 14);
  if (narrow || health() > 4) {
    const hx = narrow ? 25 : hpX - 14;
    heart(hx, y, true);
    txt(p.hp, hx + 27, y, 23);
  } else
    for (let j = 0; j < health(); j++) {
      begin(
        hpX + (j - (health() - 1) / 2) * (small ? 24 : 29),
        y,
        small ? 0.78 : 0.92,
      );
      heart(0, 0, j < p.hp);
      end();
    }
  const pauseX = W - 34;
  bubble(pauseX, 45, 45);
  for (const f of [-1, 1]) rect(pauseX + f * 6 - 3, y - 10, 6, 20, 2, cream);
  area("pause", pauseX, y, 62, 68, "Pause");
  const bx = W - (narrow ? 110 : small ? 126 : 144),
    bw = narrow ? 84 : small ? 112 : 148;
  if (!count()) {
    bubble(bx, bw);
    spriteUI("goods", 3, bx - 16, y, 33);
    txt("×" + shield, bx + 15, y, 20);
    bubble(mid, narrow ? 210 : 272);
    txt(bosses[lev], mid - 44, y, 20, cream, null, 0, "L", 106);
    for (let j = 0; j < boss.max; j++) {
      begin(mid + 24 + j * 26, y, 0.78);
      heart(0, 0, j < boss.hp);
      end();
    }
    return;
  }
  bubble(bx, bw);
  const left = bx - bw / 2;
  spriteUI("craft", 3, left + 20, y - 1, 32, 39);
  txt(
    sum(bag) + "/" + cap(),
    left + 57,
    y - 1,
    19,
    burden() > 5 ? "#ffb888" : cream,
  );
  if (!narrow && !easy())
    txt(
      rush()
        ? Math.ceil(150 - clock) + "s"
        : small
          ? "! " + strikes
          : "! " + strikes + "/" + (expert ? 1 : 2),
      bx + (small ? 36 : 38),
      y,
      small ? 15 : 17,
      strikes ? coral : gold,
      null,
      0,
      "L",
      bw - 80,
    );
  else if (rush() || strikes)
    txt(
      rush() ? Math.ceil(150 - clock) + " s" : "Retard " + strikes,
      W / 2,
      y,
      24,
      cream,
      ink,
      5,
    );
  if (sum(bag))
    rect(
      left + 16,
      y + 13,
      ((bw - 32) * burden()) / 9,
      4,
      2,
      burden() > 5 ? coral : gold,
    );
  area("trim", bx, y, bw + 4, 66, chest() ? "Panier et coffre" : "Panier");
  const plan = splitBasket();
  const stacked = W < 800,
    edge = stacked ? 6 : hpX * 2 + 4;
  const span = stacked ? W - 12 : left - edge - 6;
  const width = min(207, span / clientsNow.length);
  const origin = edge + (span - width * clientsNow.length) / 2;
  const cy = stacked ? 97 : 36;
  clientsNow.forEach((c, i) => {
    const x = origin + (i + 0.5) * width,
      selected = i === focusId && !c.paid,
      ready = plan.ready.includes(i);
    const border = selected
      ? gold
      : ready
        ? "#52eeb0"
        : c.paid
          ? "#91bda4"
          : "#8caca9";
    const inner = width - 7;
    rect(
      x - inner / 2,
      cy - 27,
      inner,
      54,
      18,
      c.paid ? "#193937bd" : ready ? "#0c5042f5" : "#0d2430f0",
      border,
      selected ? 3 : 1.6,
    );
    const face = x - inner / 2 + 24;
    avatar(face, cy - 7, clientId(i), 0.51);
    rect(
      face - 20,
      cy + 4,
      40,
      20,
      10,
      c.paid
        ? "#32725a"
        : c.timer < 10 && !easy()
          ? "#ad293d"
          : selected
            ? gold
            : "#254852",
    );
    txt(
      c.paid
        ? "✓"
        : easy()
          ? sum(plan.allocated[i]) + "/" + sum(c.a)
          : Math.ceil(c.timer) + "s",
      face,
      cy + 14,
      16,
      selected && c.timer >= 10 ? brown : cream,
    );
    const w = inner - 52,
      center = x + 21;
    if (c.paid) txt("Livré", center, cy, 18, "#b5f6da");
    else {
      drawRecipe(i, center, cy - 2, w, plan.allocated[i], 36);
      rect(center - w * 0.44, cy + 19, w * 0.88, 3.8, 2, "#ffffff32");
      rect(
        center - w * 0.44,
        cy + 19,
        max(
          1,
          w *
            0.88 *
            (easy() ? sum(plan.allocated[i]) / sum(c.a) : c.timer / c.span),
        ),
        3.8,
        2,
        c.timer < 10 ? coral : ready ? "#75ffb5" : selected ? gold : "#80dbd0",
      );
    }
    area("focus" + i, x, cy, width, 62, clients[clientId(i)] + " en priorité");
  });
}
function drawRecipe(
  i: number,
  x: number,
  y: number,
  width: number,
  reserved: number[],
  size: number,
) {
  const a = clientsNow[i].a;
  const types = a.map((n, k) => k).filter((k) => a[k]);
  const step = min(50, width / types.length);
  types.forEach((k, j) => {
    const cx = x + (j - (types.length - 1) / 2) * step;
    const n = a[k] - reserved[k];
    const fit = min(size, step * 0.87);
    model(k, cx - 3, y - 1, fit);
    const dx = cx + fit * 0.3,
      dy = y + 8;
    oval(
      dx,
      dy,
      10,
      10,
      n ? "#172133" : "#147343",
      n ? "#fff1c4" : "#81ffc3",
      1.4,
    );
    if (n) txt(n, dx, dy, 16, cream);
    else {
      begin(dx, dy);
      path("M-5 0 L-1 4 L5 -4", null, "#deffe5", 3);
      end();
    }
  });
}

function hud() {
  const plan = splitBasket();
  let x = W / 2,
    o = closeItem(),
    n = sum(bag),
    fightNow = !count(),
    c = active();
  // Patatos saute derrière les commandes : elles deviennent transparentes.
  ctx.globalAlpha = aloft() ? 0.3 : 1;
  board();
  ctx.globalAlpha = 1;
  let label = pickLabel(),
    activePick = label !== "Cueillir" || !!o,
    context = contextual();
  let help =
    ttl > 0
      ? toast
      : label === "Livrer"
        ? plan.ready.length >= 2
          ? "Livrer " + plan.ready.length + " commandes ensemble"
          : plan.ready.length === 1
            ? "Livrer à " +
              clients[clientId(plan.ready[0])] +
              (plan.units > sum(clientsNow[plan.ready[0]].a)
                ? " + dépôt partiel"
                : "")
            : "Déposer " + plan.units + " champignon(s)"
        : label === "Repartir"
          ? "Repartir • Retour au portail"
          : label === "Retour"
            ? "Retour à la boutique"
            : fightNow
              ? {
                  idle: "Attention • " + bosses[lev],
                  warn: boss.move === "charge" ? tips[lev] : specials[lev].tip,
                  cast: specials[lev].tip,
                  roar:
                    bosses[lev] +
                    (lev === 1 || lev === 2
                      ? " est furieuse !"
                      : " est furieux !"),
                  charge: "Saute ou utilise Frappe !",
                  stun: "Saute sur le boss étourdi !",
                }[boss.mode]
              : n >= cap() && bag.some((v, i) => remaining(i) < 0)
                ? "Touche le panier pour le trier"
                : n >= cap() || plan.units === count()
                  ? "Retour • Boutique ou portail violet"
                  : o?.special === "bomb"
                    ? "Frappe ou éloigne-toi !"
                    : o?.special === "fake" && !o.revealed
                      ? handsFree()
                        ? "Piège ! Saute ou utilise Frappe"
                        : "Doute ? Utilise Frappe"
                      : o?.k >= 4
                        ? handsFree()
                          ? "Crâne • Saute par-dessus !"
                          : "Crâne • Ne cueille pas !"
                        : o && !handsFree()
                          ? remaining(o.k) > 0
                            ? "Pour " +
                              clients[
                                clientId(
                                  plan.queue.find(
                                    (i) => plan.missing[i][o.k] > 0,
                                  ) ?? focusId,
                                )
                              ] +
                              " • Cueillir"
                            : "Déjà assez de cette variété"
                          : lev === 0 && clock < 7
                            ? "Avance à droite"
                            : "";
  if (!fightNow && ttl <= 0 && shortcut())
    help = "Avancer • Raccourci vers le portail suivant";
  else if (!fightNow && ttl <= 0 && lev === 0 && clock < 7 && !o && !nearShop())
    help = "En haut • Ponts turquoise et raccourci";
  if (!help && plan.ready.length)
    help =
      plan.ready.length > 1
        ? plan.ready.length + " commandes prêtes • Un seul retour"
        : "Une prête • Continue pour les autres";
  if (!help && rush() && !fightNow)
    help = "Score " + (score + runCoins) + "  •  Record " + save.record;
  if (clock < 3 && lev === 0 && !fightNow && ttl <= 0 && !o && !nearShop())
    help = handsFree()
      ? "Marche sur les champignons qui brillent pour les cueillir"
      : "Un panier pour tous • Touche un client pour le servir en premier";
  if (
    eventKind &&
    ttl <= 0 &&
    !fightNow &&
    !o &&
    !nearShop() &&
    !portal() &&
    !shortcut()
  )
    help = eventText[eventKind] + " • " + Math.ceil(eventEnd - clock) + " s";
  if (help) {
    const bottom = W >= 850 || (fightNow && W >= 720),
      roomy = fightNow || !context,
      available = bottom ? W - (roomy ? 480 : 600) : W - 30;
    let w = min(available, help.length * 10.4 + 30),
      v = bottom ? H - 67 : portrait && H >= 795 ? H - 268 : H - 139;
    // Tablette en portrait : l'aide se place à gauche du bouton Frappe.
    const aside = portrait && H >= 700 && H < 795;
    if (aside) {
      w = min(w, W - 190);
      v = H - 184;
    }
    const cx = bottom ? W / 2 - (roomy ? 0 : 58) : aside ? 12 + w / 2 : x;
    rect(
      cx - w / 2,
      v - 16,
      w,
      32,
      16,
      o?.k >= 4 ? "#8f2441ed" : "#102832dc",
      "#fff4c844",
      1,
    );
    txt(help, cx, v, 18, cream, null, 0, "N", w - 15);
  }
  // En portrait, Frappe passe au-dessus : plus de place entre les pouces.
  const stacked = portrait && H >= 700;
  let y = H - (portrait ? 92 : 69);
  const mid = 116.5,
    side = edge.l / S,
    under = H + edge.b / S;
  padMiddle = frameX + mid * S;
  function control(a, cx, cy, r, label, c, sign = 0) {
    let press = Object.values(held).includes(a);
    begin(cx, cy + (press ? 4 : 0));
    oval(0, 5, r, r, "#101128cc");
    oval(0, 0, r, r, c, cream, 3);
    oval(
      0,
      -2,
      r - 4,
      r - 5,
      grad(-r, "#ffffff60", r, "#00000018"),
      "#ffffff50",
      2,
    );
    if (sign) {
      ctx.scale(sign, 1);
      path("M-16 -7 H-3 V-20 L21 0 L-3 20 V7 H-16 Z", cream);
    } else if (a === "power") {
      txt(cool > 0 ? Math.ceil(cool) + " s" : "✦", 0, -8, 24, cream);
      txt("Frappe", 0, 17, 16, cream);
    } else if (a === "jump") {
      path("M-16 -10 L0 -26 L16 -10 M-16 0 L0 -16 L16 0", null, ink, 5);
      txt("Sauter", 0, 20, 17, ink);
    } else {
      path("M-17 -15 H17 L12 1 H-12Z M-10 -15 Q0 -38 10 -15", null, brown, 4);
      txt(label, 0, 19, 17, brown);
    }
    end();
    // Zones sensibles plus larges que les boutons, jusqu'aux bords de l'écran.
    let x0 = cx - r - 2,
      x1 = cx + r + 2,
      y0 = cy - r - 2,
      y1 = cy + r + 2;
    if (sign < 0) [x0, x1] = [-side, mid];
    if (sign > 0) [x0, x1] = [mid, mid + 122];
    if (a === "jump") x1 = W + edge.r / S;
    if (sign || a === "jump") {
      y0 -= sign ? 22 : 6;
      y1 = under;
    }
    area(a, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, label);
  }
  control("left", 63, y, 47, "Gauche", "#24524f", -1);
  control("right", 170, y, 47, "Droite", "#24524f", 1);
  // Sans bouton Cueillir, Frappe garde toujours la même place à côté de Sauter.
  const beside = fightNow || handsFree();
  control(
    "power",
    W - (stacked ? 121 : beside ? 178 : 277),
    y - (stacked ? 103 : 0),
    beside || stacked ? 48 : 41,
    "Frappe",
    cool ? "#555765" : "#7744ad",
  );
  if (context)
    control(
      "pick",
      W - (stacked || !handsFree() ? 181 : 291),
      y,
      48,
      label,
      activePick ? gold : "#e4d8b7",
    );
  control("jump", W - 65, y - 5, 52, "Sauter", "#99e970");
  if (portrait && H > 780)
    txt(
      fightNow
        ? "Frappe près du boss pour l’étourdir"
        : "✓ En panier    •    Cadre doré = priorité",
      x,
      H - 21,
      17,
      cream,
      null,
      0,
      "N",
    );
}
const keys = {
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyA: "left",
  KeyQ: "left",
  KeyD: "right",
  ArrowUp: "jump",
  Space: "jump",
  KeyE: "pick",
  KeyF: "power",
  KeyP: "pause",
  Escape: "pause",
};
onkeydown = (e) => {
  if (e.repeat) return;
  let a = keys[e.code];
  audio();
  if (["play", "order", "pause"].includes(state) && /^Digit[123]$/.test(e.code))
    selectClient(+e.code.slice(-1) - 1);
  else if (state === "play" && a) {
    e.preventDefault();
    held[e.code] = a;
    if (a === "jump") pressed = e.timeStamp;
    action(a);
  } else if (state === "pause" && a === "pause") action("resume");
  else if (e.code === "Enter" && document.activeElement === document.body) {
    let el = ui.querySelector<HTMLButtonElement>(
      '[data-action="go"],[data-action="start"],[data-action="resume"]',
    );
    el?.click();
  }
};
onkeyup = (e) => {
  if (keys[e.code] === "jump") release(e.timeStamp - pressed);
  delete held[e.code];
};
window.onblur = changeIfHidden;
function changeIfHidden() {
  if (state === "play") change("pause");
}
for (const e of ["fullscreenchange", "webkitfullscreenchange"])
  document.addEventListener(e, () => {
    if (!fullscreen()) changeIfHidden();
    dirty = true;
  });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    changeIfHidden();
    ac?.suspend();
  } else ac?.resume();
});
oncontextmenu = (e) => e.preventDefault();
const themes = [
  [
    "#49c7ea",
    "#ffedaa",
    "#a0d395",
    "#469c81",
    "#227568",
    "#183f49",
    "#a0da41",
    "#27804e",
  ],
  [
    "#598edb",
    "#f4e3bf",
    "#8ec9c8",
    "#438fb6",
    "#1b7385",
    "#133960",
    "#65fadc",
    "#288fa6",
  ],
  [
    "#160e3a",
    "#b67cd6",
    "#805fb1",
    "#584384",
    "#44326c",
    "#251945",
    "#dd99ff",
    "#774da7",
  ],
  [
    "#6975bd",
    "#ffcaaf",
    "#baa7cf",
    "#8d8dc7",
    "#536597",
    "#333863",
    "#fffdff",
    "#77c3e3",
  ],
  [
    "#351d58",
    "#ff9261",
    "#be5f74",
    "#893d68",
    "#62264d",
    "#281937",
    "#ffac50",
    "#bd4126",
  ],
];
function tile(i: number, x: number, y: number, size: number) {
  const sheet = world.textures
    .get("atlas")
    .getSourceImage() as HTMLImageElement;
  ctx.drawImage(
    sheet,
    (i % 6) * 224,
    floor(i / 6) * 224,
    224,
    224,
    x,
    y,
    size,
    size,
  );
}
function model(i, x, y, s) {
  tile(13 + i, x - s / 2, y - s / 2, s);
}
function forest(home = false) {
  world.landscape(
    home ? 0 : lev,
    view.W,
    view.H,
    view.G,
    home ? 0 : cam,
    t,
    state === "home" ? "home" : "panel",
  );
}
// Zone de danger au sol.
function danger(x: number, r: number) {
  const beat = 1 + 0.08 * sin(t * 16);
  oval(x, G, r * beat, r * 0.2 * beat, "#f9324588", cream, 2);
  txt("!", x, G - 32, 29, coral, cream, 4);
}
function thrown(frame, x: number, y: number, w: number, h: number, r: number) {
  world.image("objets", frame, x - cam, y, w, h, 0xffffff, 1, r).setDepth(2);
}
function drawMissile(a) {
  const y = G - a.y;
  if (a.wait > 0) {
    danger(a.x, a.kind === "geyser" ? 34 : 38);
    if (a.kind === "geyser")
      for (let j = 0; j < 4; j++) {
        const u = (t * 2.4 + j * 0.25) % 1;
        oval(
          a.x + sin(j * 9) * 22,
          G - u * 26,
          5 * (1 - u),
          5 * (1 - u),
          "#ffb03acc",
        );
      }
    return;
  }
  if (a.kind === "wave") {
    // Crête recourbée dans le sens de la marche, suivie d'une traînée de poussière.
    const side = Math.sign(a.vx) || 1,
      lift = 1 + 0.12 * sin(t * 24);
    for (let j = 0; j < 5; j++) {
      const u = (t * 2.6 + j / 5) % 1;
      oval(
        a.x - side * (14 + u * 46),
        G - 5 - u * 15,
        9 * (1 - u) + 2,
        8 * (1 - u) + 2,
        "#ffe3b0aa",
      );
    }
    glow(a.x, G - 14, 42, "#ff8040");
    begin(a.x, G + 2);
    ctx.scale(side, 1);
    path(
      `M-34 0 C-16 -4 -12 ${-34 * lift} 8 ${-37 * lift} C24 ${-37 * lift} 25 -19 12 -20 C19 -12 17 -3 24 0Z`,
      "#ff7a3d",
      "#a83312",
      2.5,
    );
    path(
      `M-20 -2 C-8 -6 -6 ${-25 * lift} 7 ${-29 * lift} C5 -18 5 -7 12 -2Z`,
      "#ffd772",
    );
    end();
  } else if (a.kind === "ice") {
    thrown("glacon", a.x, y - 6, 36, 68, 0.06 * sin(t * 12));
  } else if (a.kind === "dart") {
    begin(a.x, y, 1, Math.atan2(-a.vy, a.vx));
    for (let j = 1; j < 4; j++) oval(-20 - j * 12, 0, 8 - j, 3, "#fff3b04c");
    end();
    thrown("dard", a.x, y, 62, 31, Math.atan2(-a.vy, a.vx));
  } else if (a.kind === "rock") {
    thrown("rocher", a.x, y - 26, 76, 76, a.y * 0.02);
  } else if (a.kind === "snow") {
    const r = a.r;
    world.image("light", 0, a.x - cam, G + 2, r * 2.3, 13, 0x0b1621, 0.7);
    // Teinte froide et contour net : la boule se détache des sapins enneigés.
    world
      .image(
        "objets",
        "boule",
        a.x - cam,
        G - r,
        r * 2.25,
        r * 2.25,
        0x9fd4ff,
        1,
        a.x / r,
      )
      .setDepth(2);
    oval(a.x, G - r, r, r, "#ffffff00", "#174f96", 3.5);
    for (let j = 0; j < 4; j++)
      oval(
        a.x - Math.sign(a.vx) * (r + 6 + j * 9),
        G - 5 - 6 * abs(sin(t * 14 + j)),
        5 - j,
        5 - j,
        "#ffffffcc",
      );
  } else if (a.kind === "geyser") {
    // Langues de feu : base large, pointe effilée qui ondule, gouttes de lave.
    const u = clamp(a.life / 0.36, 0, 1),
      h = 168 * min(1, (1 - u) * 5) * min(1, u * 5);
    glow(a.x, G - h * 0.4, 74, "#ff8a30");
    for (const [w, c, k] of [
      [36, "#f4471c", 1],
      [25, "#ff9a2a", 0.8],
      [13, "#fff0a0", 0.56],
    ] as [number, string, number][]) {
      const side = (sign: number, q: number) => {
        const v = q / 12;
        ctx.lineTo(
          a.x +
            sign * w * (1 - v ** 1.7) * (1 - 0.28 * sin(PI * v)) +
            sin(t * 27 - q * 0.8) * 9 * v,
          G + 3 - h * k * v,
        );
      };
      ctx.beginPath();
      ctx.moveTo(a.x - w, G + 3);
      for (let q = 0; q <= 12; q++) side(-1, q);
      for (let q = 12; q >= 0; q--) side(1, q);
      ctx.closePath();
      paint(c, null);
    }
    for (let j = 0; j < 6; j++) {
      const v = (t * 1.9 + j / 6) % 1;
      oval(
        a.x + (j % 2 ? 1 : -1) * (10 + v * 34),
        G - h * (0.5 + 1.9 * v * (1 - v)),
        5 * (1 - v) + 1,
        5 * (1 - v) + 1,
        "#ffb63a",
      );
    }
  }
}
function drawBoss(dt: number, base: number) {
  const b = boss,
    k = min(1, dt * 11);
  act ??= rest();
  const moved = abs(b.x - b.old);
  b.old = b.x;
  const wind = b.mode === "warn" && b.time < 0.6,
    charging = b.mode === "charge",
    down = b.mode === "stun" || b.mode === "die",
    casting = b.mode === "cast" && b.move !== "pound",
    roaring = b.mode === "roar",
    leaping =
      (b.mode === "hurt" || (b.mode === "cast" && b.move === "pound")) &&
      b.y > 2;
  const aim = {
    amp: charging ? 1 : b.mode === "warn" ? (wind ? 0.15 : 0.4) : 0,
    lean: charging
      ? -0.24
      : wind
        ? 0.2
        : casting
          ? -0.12 * sin(t * 9)
          : roaring
            ? 0.16
            : b.mode === "stun"
              ? 0.11 * sin(t * 4.5)
              : b.mode === "hurt"
                ? 0.3
                : 0,
    arm: charging
      ? 0.5
      : wind || roaring
        ? 1.25
        : casting
          ? 0.7 + 0.6 * sin(t * 9)
          : leaping
            ? 1.1
            : b.mode === "stun"
              ? -0.25
              : 0.1,
    sag: down ? 1 : 0,
    shake: wind || roaring || casting ? 1 : b.rage ? 0.4 : 0,
  };
  for (const key of Object.keys(aim)) act[key] += (aim[key] - act[key]) * k;
  act.t = t;
  act.walk +=
    moved * 0.05 + (charging ? dt * 5 : b.mode === "warn" ? dt * 6 : 0);
  // Ressort amorti après chaque choc, accroupi avant l'élan, étiré en vol.
  const spring = calmMotion
    ? 0
    : 0.46 * Math.exp(-6 * b.struck) * cos(19 * b.struck);
  act.sq = clamp(
    spring +
      (wind ? 0.1 : 0) -
      (leaping ? 0.08 : 0) -
      (charging && lev === 2 ? 0.12 : 0),
    -0.3,
    0.5,
  );
  if (b.mode === "die") {
    const u = clamp(b.fallen / 0.72, 0, 1);
    act.spin = PI * u * u * (3 - 2 * u);
    act.amp = 0.75 * clamp(2 - b.fallen, 0, 1);
    act.walk += dt * 13;
  }
  // Il se retourne vers Patatos en pivotant, jamais d'un coup.
  const want = charging ? (b.v > 0 ? -1 : 1) : p.x > b.x ? -1 : 1;
  if (b.y < -100)
    b.turn = want; // sous terre, le demi-tour ne se voit pas
  else if (!down) b.turn = clamp(b.turn + want * dt * 7, -1, 1);
  act.face = abs(b.turn) < 0.18 ? (b.turn < 0 ? -0.18 : 0.18) : b.turn;

  const art = guardian(lev, 1),
    size = 152,
    x = b.x - cam,
    y = base - b.y + 2;
  const deep = b.y < -4,
    fury = b.rage && b.mode !== "die";
  if (fury && !deep) {
    // Vapeur de colère.
    world.light(x, y - 60, 130, 0xff2a1a, 0.4 + 0.18 * sin(t * 9));
    for (let j = 0; j < 6; j++) {
      const u = (t * 0.9 + j / 6) % 1;
      world.image(
        "light",
        0,
        x + (j % 2 ? 1 : -1) * (24 + u * 30),
        y - 105 - u * 55,
        20 + 34 * u,
        20 + 34 * u,
        0xfff1ea,
        (1 - u) * 0.6,
      );
    }
  }
  if (!deep)
    world.image(
      "light",
      0,
      x,
      base + 3,
      max(60, 165 - b.y * 0.45),
      22,
      0x0b1621,
      max(0.25, 0.8 - b.y / 260),
    );
  world.light(x, y - 45, 112, 0xff5421, b.mode === "warn" ? 0.5 : 0.14);
  if (b.y > -150)
    world.guardian(
      lev,
      art.key,
      art.frame,
      x,
      y,
      size,
      act,
      lev === 2 ? base + 2 : 9999,
      fury ? (sin(t * 9) > 0 ? 0xffa390 : 0xffc4b5) : 0xffffff,
      b.struck < 0.02 && (b.mode === "hurt" || b.mode === "die"),
    );
  const at = poser(lev, size, act);
  if (!lev) {
    const [cx, cy] = at(0.21, 0.42),
      r = (act.spin + act.lean) * act.face;
    put(
      "crown",
      b.x + cx + sin(r) * 36,
      G - b.y + cy + 26 - cos(r) * 36,
      1.35,
      2,
      r,
    );
  }
  // Terre soulevée quand Foreuse creuse.
  if (lev === 2 && (deep || (charging && b.time > -0.3)))
    for (let j = 0; j < 9; j++) {
      const u = (t * 2.6 + j * 0.27) % 1,
        side = j % 2 ? 1 : -1;
      oval(
        b.x + side * (12 + u * 44),
        G - sin(PI * u) * (20 + (j % 3) * 13),
        8 * (1 - u) + 2,
        6 * (1 - u) + 2,
        j % 3 ? "#8a5a38" : "#c08a55",
        "#4a2c1c",
        1.2,
      );
    }
  const [hx, hy] = at(lev ? 0.4 : 0.3, 0.12);
  if (down && b.struck > 0.12) {
    const cy = G - b.y + (b.mode === "die" ? -115 : hy - 8);
    for (let j = 0; j < 4; j++) {
      const q = t * 4.2 + (j * PI) / 2;
      spark(
        b.x + (b.mode === "die" ? 0 : hx) + cos(q) * 40,
        cy + sin(q) * 10,
        10 + 2.5 * sin(q),
      );
    }
  }
  if (b.mode === "warn" && !deep)
    txt(
      "!",
      b.x + hx,
      G - b.y + hy - 24 - 4 * abs(sin(t * 9)),
      44,
      coral,
      cream,
      5,
    );
  if (b.struck < 0.3 && (b.mode === "hurt" || b.mode === "die")) {
    const u = b.struck / 0.3;
    ctx.globalAlpha = 1 - u;
    oval(
      b.x,
      G - b.y - 95,
      30 + 95 * u,
      14 + 42 * u,
      null,
      cream,
      7 * (1 - u) + 1,
    );
    ctx.globalAlpha = 1;
  }
}
function drawFoe(e, base: number) {
  const gone = e.off ? clock - e.gone : -1;
  if (gone > 0.95) return;
  const facing = (e.dir ?? -1) > 0;
  let x = e.x - cam,
    y = e.y,
    w = 94,
    h = 94,
    angle = 0,
    alpha = 1;
  if (e.off && e.fled) {
    // La limace file avec son butin.
    x += gone * 260;
    y += abs(sin(gone * 16)) * 16;
    alpha = clamp((0.95 - gone) * 4, 0, 1);
  } else if (e.off) {
    // Aplati sous le pied, puis culbute hors du chemin.
    const flat = clamp(1 - gone / 0.16, 0, 1),
      u = max(0, gone - 0.12);
    w *= 1 + 0.45 * flat;
    h *= 1 - 0.62 * flat;
    y += u * 330 - u * u * 850;
    x += u * 85;
    angle = min(PI, u * 9);
    alpha = clamp((0.95 - gone) * 5, 0, 1);
  } else {
    // Demi-tour en pivotant.
    w *= clamp(abs(e.dir ?? 1) * 5, 0.3, 1);
    if (e.stun > 0) angle = 0.12 * sin(t * 9);
    else if (e.k === 1) angle = 0.1 * sin(clock * 2.2);
  }
  // Huit images par cycle : battement d'ailes, foulée, ou bond calé sur le saut.
  const beat =
    e.stun > 0 || (e.off && !e.fled)
      ? 0
      : e.k === 3
        ? (clock * 4) / (2 * PI)
        : clock * (e.fled ? 4 : e.k === 1 ? 3.4 : 1.7 * species[e.kind].pace);
  world.image(
    "foes",
    e.kind * 8 + (floor(beat * 8) % 8),
    x,
    base - y - 33 * (h / 94) + 2,
    w,
    h,
    0xffffff,
    alpha,
    angle,
    e.off && e.fled ? true : facing,
  );
}
function drawWorld(dt: number) {
  const base = G;
  world.landscape(lev, W, H, base, cam, t, "play");
  begin(-cam, 0);
  let from = -16;
  for (const [a, b] of [...holes, [limit() + 100, limit() + 100]]) {
    world.floor(from, a, base, H, cam, lev, t, p.x);
    if (a < cam + W && b > cam) {
      const lava = lev === 4,
        width = b - a;
      world.water(a - cam, width, G + 9, H, t, lava);
      for (let j = 0; j < 20; j++) {
        const x = a + width * (0.12 + 0.76 * rnd(j)) + sin(j + t) * 6 - cam,
          v = (rnd(j + 15) + t * 0.17) % 1;
        world
          .image(
            "light",
            0,
            x,
            G + 40 + j * 4,
            6 + 24 * cos(t + j) ** 2,
            5,
            0xfff9c6,
            0.55,
          )
          .setDepth(2.6);
        if (j % 2 === 0)
          world
            .image(
              "light",
              0,
              x,
              G + 80 - v * 60,
              9 + 4 * v,
              9 + 4 * v,
              lava ? 0xffda7c : 0xcbfff7,
              0.7,
            )
            .setDepth(2.6);
      }
      if (p.x > a && p.x < b)
        // Reflet : la même image, renversée et pâlie.
        world
          .image(
            "hero",
            mood(),
            p.x - cam + 3 * p.face,
            G + 25 + 0.54 * (p.y + 40),
            107,
            58,
            0xffffff,
            0.25,
            PI,
            p.face > 0,
          )
          .setDepth(2.6);
    }
    from = b;
  }
  for (const [a, b] of spikes)
    if (b > cam - 20 && a < cam + W + 20) {
      // Ronces : une lueur rouge et des pointes, toujours les mêmes d'un monde à l'autre.
      const width = b - a + 18;
      world.light((a + b) / 2 - cam, G - 16, width * 0.62, 0xff3020, 0.5);
      world.image(
        "objets",
        "ronces",
        (a + b) / 2 - cam,
        G - 21,
        width,
        54,
        0xffffff,
        1,
        0.012 * sin(t * 2 + a),
      );
    }
  if (cam < 245) market(base);
  for (const a of plats) {
    if (a.hide || a.x < cam - 250 || a.x > cam + W) continue;
    const x = a.x,
      y = G - a.y;
    const sky = a.type === "gate" || a.type === "canopy";
    if (sky || a.amp) {
      world.image(
        "craft",
        "2",
        x + a.w / 2 - cam,
        y - 1,
        a.w * 1.06,
        78,
        a.amp ? 0xffcc79 : 0xffffff,
      );
      if (sky) {
        for (let side of [12, a.w - 12]) {
          world.light(x + side - cam, y - 24, 20, 0x41ffe9, 0.82);
          put("dot", x + side, y - 23, 0.4).setTint(0x83fff4);
        }
        if (a.type === "gate") {
          world.light(x + 56 - cam, y - 30, 44, 0x38ffda, 0.66);
          put("arrows", x + 56 + sin(t * 4) * 4, y - 27);
        }
      }
    } else if (a.type !== "crack" && a.type !== "ice")
      world.image(
        world.props(lev),
        "rock",
        x + a.w / 2 - cam,
        y + 24,
        a.w * 1.07,
        65,
      );

    if (a.amp) put("swing", x + a.w / 2, y + 18);
    const deck = (frame: string, w: number, h: number, top: number) => {
      // La planche tremble et rougit avant de céder.
      const shake = a.crack ? sin(t * 60) * 1.6 : 0;
      world.image(
        "objets",
        frame,
        x + a.w / 2 - cam + shake,
        y + h * (0.5 - top) + abs(shake) * 0.6,
        w,
        h,
        a.crack ? (sin(t * 22) > 0 ? 0xff9a86 : 0xffc2b2) : 0xffffff,
        1,
        shake * 0.008,
      );
    };
    if (a.type === "ice") deck("glace", a.w * 1.05, a.w * 0.36, 0.2);
    if (a.type === "crack") deck("planche", a.w * 1.08, 46, 0.36);
  }
  if (count())
    for (let x of doors)
      if (abs(cam + W / 2 - x) < W / 2 + 92) {
        gate(x, G);
        if (chest()) world.image("guests", 3, x - 43 - cam, base - 17, 44, 44);
      }
  if (!rush()) {
    if (count()) put("wall", stageEnd - 16.5, G - 49);
    else {
      if (boss.mode === "warn" && lev >= 2 && boss.move === "charge")
        for (let i = -1; i <= 1; i++) {
          if ((lev === 2 && i) || (lev === 4 && boss.hp === boss.max)) continue;
          danger(boss.mark + i * 112, 46);
        }
      if (
        boss.move === "pound" &&
        (boss.mode === "cast" || boss.mode === "warn")
      )
        danger(boss.mode === "cast" ? boss.to : boss.mark, 66);
      for (const shot of orbs) drawMissile(shot);
      drawBoss(dt, base);
    }
  }
  let o = closeItem(),
    dest =
      lev === 0
        ? items.find(
            (a) => !a.got && a.k < 4 && remaining(a.k) > 0 && visible(a),
          )
        : null;
  for (const a of items) {
    const x = ix(a),
      y = G - iy(a) - 5;
    if (a.got || !visible(a) || a.a?.hide || x < cam - 45 || x > cam + W + 45)
      continue;
    if (a.k === 6) {
      put("coin", x, y - 22 + 5 * sin(4 * t));
      continue;
    }
    const fake = a.special === "fake" && !a.revealed;
    const chosen = a.k < 4 && remaining(a.k) > 0;
    const manual = !handsFree();
    if (chosen || (manual && o === a)) {
      world.light(x - cam, y - 21, 57, 0xffd535, 0.8);
      for (let j = 0; j < 3; j++)
        spark(
          x + 28 * cos(t * 2 + j * 2),
          y - 23 + 25 * sin(t * 2 + j * 2),
          4,
          gold,
          0,
        );
    }
    world.image("light", 0, x - cam, y + 4, 56, 11, 0x151323, 0.85);
    // En Normal, crânes et faux champignons blessent : même lueur rouge que les ronces.
    if (!manual && a.k >= 4)
      world.image(
        "light",
        0,
        x - cam,
        y - 20,
        104 + 8 * sin(t * 4),
        96,
        0xff2418,
        0.95,
      );
    if (o === a && (manual || (a.k >= 4 && !fake))) {
      const danger = a.k >= 4 && !fake;
      put(danger ? "ringbad" : "ring", x, y - 20);
      if (danger) put("bang", x, y - 68);
    }
    world.image(
      "atlas",
      13 + (fake ? 0 : a.k),
      x - cam,
      y - 24 + sin(t * 3 + x) * 2,
      64,
      64,
    );
    if (!fake && a.k >= 4) {
      put("skull", x, y - 33);
    }
    if (a.special === "bomb")
      put(a.fuse ? (a.fuse - clock > 1 ? "n2" : "n1") : "bang", x, y - 61);
    if (fake) put("doubt", x, y - 32);
    if (a.special === "run") put("sway", x, y - 54);
    if (a === dest && lev === 0 && clock < 12 && remaining(a.k) > 0)
      put("marker", x, y - 65 + sin(5 * t) * 4);
  }
  for (let e of foes)
    if (e.x > cam - 45 && e.x < cam + W + 45) {
      drawFoe(e, base);
      if (e.off) continue;
      if (e.k === 1 && clock % 3.8 > 1.5 && clock % 3.8 < 2)
        put("bang", e.x, G - e.y - 67);
      if (e.stun > 0) spark(e.x, G - e.y - 60, 12);
    }
  if (eventKind === "brume") {
    let haze = ctx.createRadialGradient(
      p.x,
      G - p.y - 50,
      85,
      p.x,
      G - p.y - 50,
      360,
    );
    haze.addColorStop(0, "#d7e5ff00");
    haze.addColorStop(1, "#cddcfff0");
    rect(cam, 0, W, H, 0, haze);
  }
  if (eventKind === "pluie" || eventKind === "rafales") {
    let wind = eventKind === "rafales";
    ctx.beginPath();
    for (let i = 0; i < 86; i++) {
      let x = cam + ((rnd(i) * W + W - ((t * (wind ? 340 : 120)) % W)) % W),
        y = (rnd(i + 34) * G + t * (wind ? 18 : 370)) % G;
      ctx.moveTo(x, y);
      ctx.lineTo(x - (wind ? 52 : 5), y + (wind ? 0 : 17));
    }
    paint(null, "#ffffff8a", 1.8);
  }
  if (wave)
    oval(
      p.x,
      G - p.y - 25,
      240 * (1 - wave / 0.48) + 1,
      100 * (1 - wave / 0.48) + 1,
      "#ffda5c44",
      gold,
      4,
    );
  if (p.on && !p.trip)
    world.image("light", 0, p.x - cam, base - p.y + 2, 83, 17, 0x0b1621, 0.78);
  const i = mood();
  if (p.sore > 0 && p.sore < 0.8 && !p.faint)
    ctx.globalAlpha = 0.72 + 0.28 * cos(t * 22);
  if (shield) put("bubble", p.x, G - p.y - 42, 1, 2);
  const h = 111 + (i < 8 ? 2 * sin(t * 4) : 0);
  // Écrasement à l'atterrissage, étirement en l'air ; les pieds restent au sol.
  const flex = calmMotion
    ? 0
    : squash > 0
      ? -0.16 * sin((squash / 0.16) * PI)
      : p.on
        ? 0
        : clamp(abs(p.w) / 7000, 0, 0.09);
  world.light(p.x - cam, base - p.y - 42, 74, 0xfff2c4, 0.34);
  // Basculé en arrière par le coup ; en cas de K.-O., il finit couché.
  const tilt =
    p.faint > 0
      ? p.away * min(1.45, (1.25 - p.faint) * 3.4)
      : p.trip
        ? 0.35 * sin(t * 6)
        : p.daze > 0
          ? p.away * 0.55 * sin(min(1, (0.38 - p.daze) * 4.2) * PI * 0.8)
          : 0;
  const heroImage = world.image(
    "hero",
    i,
    p.x - cam + 3 * p.face,
    base - p.y - h * 0.375 * (1 + flex),
    h * (1 - flex),
    h * (1 + flex),
    p.sore > 1.17 ? 0xff8a70 : p.sore > 1.05 ? 0xffc9b8 : 0xffffff,
    ctx.globalAlpha,
    tilt || p.on
      ? tilt || p.v * 0.00018
      : clamp(-p.w * 0.00034, -0.16, 0.16) * p.face,
    p.face < 0,
  );
  heroImage.setDepth(2);
  ctx.globalAlpha = 1;
  if (p.trip) {
    oval(p.x, G - p.y - 42, 58, 58, "#b9f4ff3a", "#eaffff", 3);
    oval(p.x - 22, G - p.y - 66, 13, 7, "#ffffffaa", null, 0, -0.6);
  }
  if (p.daze > 0 || (p.faint > 0 && p.faint < 0.95))
    for (let j = 0; j < 3; j++) {
      const q = t * 7 + (j * PI * 2) / 3;
      spark(
        p.x + (p.faint > 0 ? p.away * 38 : 0) + cos(q) * 29,
        G - p.y - (p.faint > 0 ? 52 : 102) + sin(q) * 8,
        7 + 2 * sin(q),
      );
    }
  if (pose > 0 || glee > 0)
    for (let f of [-1, 1])
      spark(p.x + f * 35, G - p.y - 70 - 6 * sin(t * 16), 7);
  if (!count() && boss.mode === "charge")
    for (let j = 0; j < 8; j++) {
      let q = (t * 2 + j * 0.125) % 1;
      oval(
        boss.x - Math.sign(boss.v) * q * 98,
        G - 9 - 17 * q,
        12 * (1 - q),
        8 * (1 - q),
        lev === 4 ? "#ffb03a66" : "#fff3d566",
      );
    }
  if (eventKind === "pluie" && t % 7 < 0.14) rect(cam, 0, W, H, 0, "#c6ebff33");
  if (p.on && abs(p.v) > 140)
    for (let j = 0; j < 5; j++) {
      let v = (t * 3 + j * 0.21) % 1;
      put(
        "dot",
        p.x - v * 42 * p.face,
        G - p.y - v * 16,
        0.38 * (1 - v),
        2,
        0,
        0.6,
      ).setTint(0xffe5a9);
    }
  fx = fx.filter((a) => {
    a.x += a.v * dt;
    a.y -= a.w * dt;
    a.w += 650 * dt;
    a.life -= dt;
    if (a.life > 0) spark(a.x, G - a.y, a.life * 13, a.c);
    return a.life > 0;
  });
  pops = pops.filter((a) => {
    a.life -= dt;
    a.y += dt * 46;
    ctx.globalAlpha = clamp(a.life * 2.5, 0, 1);
    if (a.life > 0) txt(a.m, a.x, G - a.y, 23, gold, brown, 5);
    ctx.globalAlpha = 1;
    return a.life > 0;
  });
  end();
}
// Chaque monde a son thème ; les gardiens partagent le leur, accéléré quand ils enragent.
function soundtrack() {
  const away = ["home", "map", "store", "order", "win", "result"].includes(
    state,
  );
  speaker.hurry = !away && boss?.rage ? 1.13 : 1;
  speaker.play(
    away ? "menu" : rush() ? "rush" : count() ? "world" + lev : "boss",
  );
  speaker.soften(!away && state !== "play");
  speaker.tick();
}
function frame(delta: number) {
  let dt = min(0.09, delta);
  t += dt;
  if (state === "play") {
    // Bref arrêt sur image à l'impact.
    if (freeze > 0) {
      freeze -= dt;
      dt = 0;
    }
    while (dt > 0 && state === "play") {
      let d = min(dt, 0.01);
      update(d);
      dt -= d;
    }
  }
  soundtrack();
  const playing = state === "play";
  if (playing && contextual() !== offered) {
    offered = !offered;
    dirty = true;
    for (const id in held) if (held[id] === "pick") delete held[id];
  }
  if (playing) scene(delta);
  else wipe();
  // En jeu, l'interface n'est redessinée que si ce qu'elle montre a changé.
  const now = playing && !dirty && !veil ? glance() : "";
  if (!now || now !== seen || t > seenAt + 0.5) {
    const redo = dirty;
    seen = now;
    seenAt = t;
    if (redo) for (const e of ui.children as any) e.stale = true;
    hudPen.clearRect(0, 0, W + 1, H + 1);
    hudPen.lineJoin = hudPen.lineCap = "round";
    if (state === "home") framed(title);
    else framed(playing ? hud : panel);
    veil = max(0, veil - delta);
    if (veil && !calmMotion) {
      ctx.globalAlpha = veil / 0.28;
      rect(0, 0, W + 1, H + 1, 0, "#0b2a30");
      ctx.globalAlpha = 1;
    }
    if (redo)
      for (const e of [...ui.children] as any[]) if (e.stale) e.remove();
    if (playing) {
      const b = ui.querySelector("[data-action=pick]"),
        label = pickLabel();
      if (b && b.getAttribute("aria-label") !== label)
        b.setAttribute("aria-label", label);
    }
    dirty = false;
  }
  watch(delta);
}
let offered = false,
  seen = "",
  seenAt = 0,
  soiled = false,
  spare = 0;
function wipe() {
  if (!soiled) return;
  fxPen.clearRect(0, 0, W + 1, H + 1);
  soiled = false;
}
// Le monde passe par la carte graphique ; la toile des effets disparaît quand elle est vide.
function scene(delta: number) {
  wipe();
  inked = false;
  ctx = fxPen;
  ctx.lineJoin = ctx.lineCap = "round";
  drawWorld(delta);
  ctx = hudPen;
  soiled = inked;
  spare = soiled ? 0 : spare + delta;
  const display = spare > 1 ? "none" : "block";
  if (fxCanvas.style.display !== display) fxCanvas.style.display = display;
}
// Résumé de tout ce que montre l'interface en jeu.
const aloft = () =>
  view.G - p.y - 105 < ((portrait ? 128 : 66) * uiScale + edge.t) / view.S;
function glance() {
  const o = closeItem();
  return [
    p.hp,
    aloft(),
    shield,
    boss.hp,
    boss.mode,
    boss.move,
    bag,
    focusId,
    strikes,
    pickLabel(),
    !!shortcut(),
    o ? [o.k, o.special, o.revealed] : "",
    clientsNow.map((c) => [
      c.paid,
      c.a,
      Math.ceil(c.timer),
      round((c.timer / c.span) * 40),
    ]),
    ttl > 0 ? toast : "",
    Math.ceil(cool),
    Object.values(held),
    eventKind && Math.ceil(eventEnd - clock),
    clock < 3,
    clock < 7,
    rush() ? [Math.ceil(150 - clock), score + runCoins] : "",
  ].join("|");
}
// Surveille la fluidité : allège le rendu dès qu'il ralentit. Il ne s'affine qu'entre deux parties.
let lapse = -1.5,
  laps = 0,
  late = 0,
  smooth = 0,
  fps = 0,
  trial = null,
  locked = false;
function watch(delta: number) {
  if (state !== "play" || delta > 0.5) {
    // Le départ d'une partie charge des images : on ne juge pas la première seconde et demie.
    lapse = -1.5;
    laps = late = 0;
    if (smooth >= 4 && tier < save.top && !locked) {
      smooth = 0;
      retune(tier + 1);
    }
    return;
  }
  const real = world.game.loop.rawDelta / 1000;
  lapse += real;
  if (lapse <= 0) return;
  laps++;
  if (real > 0.022) late++;
  if (lapse < 2.5) return;
  fps = laps / lapse;
  const jerky = late / laps;
  lapse = laps = late = 0;
  if (trial) {
    // Aucun gain : c'est l'écran ou l'économie d'énergie qui limite, pas le rendu.
    if (fps < trial.fps * 1.1) {
      locked = true;
      retune(trial.tier);
    } else {
      save.top = tier;
      persist();
    }
    trial = null;
    return;
  }
  if (fps < 55 || jerky > 0.1) {
    smooth = 0;
    if (tier > 0 && !locked) {
      trial = { fps, tier };
      retune(tier - 1);
    }
  } else if (fps > 58 && jerky < 0.02) smooth++;
}
function retune(next: number) {
  tier = save.sharp = next;
  persist();
  refit();
}
function refit() {
  resize();
  world.low = tier === 0;
  world.scale.resize(
    round(innerWidth * density(1)),
    round(innerHeight * density(1)),
  );
}
// Écrans 120 Hz : une image sur deux. Un rythme régulier paraît plus fluide que des à-coups.
function steady() {
  const clockwork = (Phaser.Core as any).TimeStep.prototype,
    step = clockwork.step;
  clockwork.step = function (now: number) {
    const gap = now - this.lastTime;
    if (gap >= 0 && gap < 10.5) return;
    step.call(this, now);
  };
}
function boot() {
  steady();
  const scene = new Stage((stage) => {
    world = stage;
    bake();
    document.querySelector("#loading")?.remove();
    change("home");
    refit();
    window.addEventListener("resize", () => {
      held = {};
      refit();
    });
  }, frame);
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "stage",
    width: round(innerWidth * density(1)),
    height: round(innerHeight * density(1)),
    scene,
    backgroundColor: "#142738",
    input: { touch: false, mouse: false, keyboard: false },
    render: {
      antialias: true,
      // Les images ont déjà des bords doux : lisser aussi la géométrie coûterait pour rien.
      antialiasGL: false,
      mipmapFilter: "LINEAR_MIPMAP_NEAREST",
      powerPreference: "high-performance",
    },
    banner: false,
  });
}
Promise.allSettled([
  document.fonts.load("22px L"),
  document.fonts.load("22px N"),
]).then(boot);
if (
  "serviceWorker" in navigator &&
  location.protocol !== "file:" &&
  !location.port.startsWith("517")
)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
