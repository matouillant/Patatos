import Phaser from "phaser";
import { poser, Pose } from "./rig";
// Finesse de la grille qui déforme les gardiens.
const COLS = 22,
  ROWS = 22,
  WAVES = 40,
  // Le ciel s'arrête juste sous la ligne du sol.
  SINK = 26;
const skies = ["valley", "land0", "land1", "land2", "land3"];
// Brume de profondeur : sépare le décor peint du premier plan jouable.
const mists = [0xe9ffd9, 0xd5fbff, 0x3a2463, 0xe6f1ff, 0x5a1c3c];
// Fond des sous-sols, sous la terre éclairée.
const depths = [0x142738, 0x123446, 0x140d2e, 0x16294a, 0x1f0a16];
const shades = [0x416573, 0x46707e, 0x3d3a78, 0x5a7ba8, 0x5a2f3a];
// Le décor inoffensif reste pâle et en retrait : seuls les dangers ont des couleurs vives.
const faded = [0xc3d6cf, 0xd2ccd8, 0x9d9ac4, 0xc2d3ea, 0xb08a92];
// Objet propre au monde, en alternance avec les buissons : [largeur, hauteur, décalage].
const landmarks = [
  null,
  [122, 90, 30],
  [124, 97, 37],
  [112, 134, 56],
  [128, 90, 33],
];
// Image recyclée : sa profondeur suit toujours l'ordre du dessin, couche par couche.
class Sprite extends Phaser.GameObjects.Image {
  layer = 0;
  key = "";
  tag: number | string = "";
  constructor(
    scene: Phaser.Scene,
    key: string,
    frame: number | string,
    private rank: number,
  ) {
    super(scene, 0, 0, key, frame);
    scene.add.existing(this);
  }
  setDepth(layer: number) {
    this.layer = layer;
    return this;
  }
  settle() {
    const d = this.layer + (this.rank ?? 0) * 1e-4;
    if (this.depth !== d) this.depth = d;
  }
}
export class Stage extends Phaser.Scene {
  private pool: Sprite[] = [];
  private used = 0;
  private factor = 1;
  low = false;
  private body?: Phaser.GameObjects.Rope;
  private bodyUsed = false;
  private pools: Phaser.GameObjects.Rope[] = [];
  private poolsUsed = 0;
  private painted = "";
  constructor(
    private ready: (stage: Stage) => void,
    private tick: (delta: number) => void,
  ) {
    super("Forest");
  }
  preload() {
    this.load.spritesheet("atlas", "atlas.webp", {
      frameWidth: 224,
      frameHeight: 224,
    });
    this.load.spritesheet("bosses", "bosses.webp", {
      frameWidth: 384,
      frameHeight: 384,
    });
    this.load.spritesheet("guests", "guests.webp", {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet("foes", "foes.webp", {
      frameWidth: 160,
      frameHeight: 160,
    });
    this.load.spritesheet("hero", "hero.webp", {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.image("portrait", "portrait.webp");
    this.load.image("objets", "objets.webp");
    this.load.image("shop", "shop.webp");
    this.load.image("craft", "craft.webp");
    this.load.spritesheet("goods", "goods.webp", {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.image("props", "props.webp");
    this.load.image("valley", "valley.webp");
    this.load.on("loaderror", () => {
      const l = document.getElementById("loading");
      if (l) l.textContent = "Connexion interrompue. Recharge le jeu.";
    });
  }
  create() {
    const craft = this.textures.get("craft");
    craft.add("0", 0, 0, 0, 384, 384);
    craft.add("1", 0, 384, 0, 384, 384);
    craft.add("2", 0, 5, 470, 425, 237);
    craft.add("3", 0, 450, 390, 283, 348);
    // Les têtes du bas de la planche dépassent sur la rangée du haut.
    const b = this.textures.get("bosses");
    for (let i = 0; i < 4; i++)
      b.add("b" + i, 0, (i % 2) * 384, i < 2 ? 0 : 352, 384, i < 2 ? 352 : 394);
    this.cut("props");
    const o = this.textures.get("objets");
    o.add("planche", 0, 0, 0, 480, 130);
    o.add("glace", 0, 0, 130, 480, 170);
    o.add("rocher", 0, 0, 304, 160, 160);
    o.add("boule", 0, 160, 304, 160, 160);
    o.add("dard", 0, 320, 304, 160, 80);
    o.add("glacon", 0, 490, 0, 90, 170);
    o.add("ronces", 0, 600, 0, 400, 180);
    this.pour();
    const glow = this.textures.createCanvas("light", 128, 128);
    const c = glow.context,
      g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.38, "#ffffff77");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    glow.refresh();
    const rays = this.textures.createCanvas("rays", 256, 512);
    const rc = rays.context,
      rg = rc.createLinearGradient(0, 0, 0, 512);
    rg.addColorStop(0, "#fffada99");
    rg.addColorStop(1, "#ffee9900");
    rc.fillStyle = rg;
    for (const [x, w] of [
      [145, 16],
      [174, 43],
      [225, 6],
    ]) {
      rc.beginPath();
      rc.moveTo(x, 0);
      rc.lineTo(x + w, 0);
      rc.lineTo(x + w - 95, 512);
      rc.lineTo(x - 145, 512);
      rc.fill();
    }
    rays.refresh();
    this.ready(this);
    for (const key of skies.slice(1)) this.load.image(key, key + ".webp");
    for (let k = 1; k < 5; k++) {
      const key = "props" + k;
      this.load.once("filecomplete-image-" + key, () => this.cut(key, k));
      this.load.image(key, key + ".webp");
    }
    this.load.start();
  }
  private cut(key: string, k = 0) {
    const a = this.textures.get(key);
    a.add("leaf", 0, 520, 81, 501, 390);
    a.add("rock", 0, 0, 661, 511, 220);
    a.add("tree", 0, 521, 511, 502, 510);
    const size = [null, [501, 390], [384, 300], [320, 384], [384, 270]][k];
    if (size) a.add("thing", 0, 0, 0, size[0], size[1]);
  }
  // Planche de décors du monde ; celle de la clairière sert en attendant le chargement.
  props(k: number) {
    return k && this.textures.exists("props" + k) ? "props" + k : "props";
  }
  impact() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      this.cameras.main.shake(150, 0.005);
  }
  update(_now: number, delta: number) {
    this.used = 0;
    this.bodyUsed = false;
    this.poolsUsed = 0;
    this.tick(delta / 1000);
    for (let i = 0; i < this.used; i++) this.pool[i].settle();
    for (let i = this.used; i < this.pool.length; i++)
      this.pool[i].setVisible(false);
    if (!this.bodyUsed) this.body?.setVisible(false);
    for (let i = this.poolsUsed; i < this.pools.length; i++)
      this.pools[i].setVisible(false);
  }
  // Colonnes d'eau et de lave : écume, liseré, puis dégradé vers le fond.
  private pour() {
    for (const [key, foam, edge, top, deep] of [
      ["eau", "#d6fff5", "#63e6d7", "#28b9c9", "#103456"],
      ["lave", "#ffef7e", "#ffae22", "#ff6727", "#711637"],
    ]) {
      const tex = this.textures.createCanvas(key, 6, 250),
        c = tex.context,
        g = c.createLinearGradient(0, 16, 0, 250);
      g.addColorStop(0, top);
      g.addColorStop(1, deep);
      for (const [color, y] of [
        [foam, 2],
        [edge, 9],
        [g, 16],
      ] as [string | CanvasGradient, number][]) {
        c.fillStyle = color;
        c.fillRect(0, y, 6, 250 - y);
      }
      tex.refresh();
    }
  }
  water(
    x: number,
    width: number,
    y: number,
    H: number,
    t: number,
    lava: boolean,
  ) {
    const s = this.factor,
      deep = 142;
    this.image(
      "__WHITE",
      0,
      x + width / 2,
      (y + deep + H) / 2 + 10,
      width,
      Math.max(1, H - y - deep + 24),
      lava ? 0x711637 : 0x103456,
    ).setDepth(2.4);
    if (this.renderer.type !== Phaser.WEBGL) {
      this.image(
        "__WHITE",
        0,
        x + width / 2,
        y + deep / 2,
        width,
        deep,
        lava ? 0xd84a28 : 0x1f8497,
      ).setDepth(2.4);
      return;
    }
    let rope = this.pools[this.poolsUsed];
    if (!rope) {
      rope = this.pools[this.poolsUsed] = this.add
        .rope(0, 0, "eau", undefined, [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ])
        .setDepth(2.5);
      rope.resizeArrays(WAVES + 1);
      rope.colors.fill(0xffffff);
      rope.alphas.fill(1);
    }
    this.poolsUsed++;
    rope.setVisible(true).setTexture(lava ? "lave" : "eau");
    for (let i = 0; i <= WAVES; i++) {
      const q = (i / WAVES) * width,
        top =
          y + Math.sin(q * 0.06 + t * 3) * 3 + Math.sin(q * 0.107 - t * 4) * 2,
        n = i * 4;
      rope.vertices[n] = rope.vertices[n + 2] = (x + q) * s;
      rope.vertices[n + 1] = (top - 1) * s;
      rope.vertices[n + 3] = (y + deep) * s;
      rope.uv[n] = rope.uv[n + 2] = 0.5;
      rope.uv[n + 1] = 0;
      rope.uv[n + 3] = 0.985;
    }
    rope.dirty = false;
  }
  image(
    key: string,
    frame: number | string,
    x: number,
    y: number,
    w: number,
    h: number,
    tint = 0xffffff,
    alpha = 1,
    angle = 0,
    flip = false,
  ) {
    const i = this.used++,
      s = this.factor;
    const a = this.pool[i] ?? (this.pool[i] = new Sprite(this, key, frame, i));
    a.layer = 0;
    // Le décor peint change de taille avec l'écran : lui seul est toujours relu.
    if (a.key !== key || a.tag !== frame || key === "backdrop") {
      a.setTexture(key, frame);
      a.key = key;
      a.tag = frame;
    }
    return a
      .setVisible(true)
      .setPosition(x * s, y * s)
      .setDisplaySize(w * s, h * s)
      .setFlip(flip, false)
      .setRotation(angle)
      .setTint(tint)
      .setAlpha(alpha)
      .setBlendMode(0);
  }
  // Gardien articulé : grille déformée par son squelette, coupée au niveau du sol.
  guardian(
    k: number,
    key: string,
    frame: number | string,
    x: number,
    y: number,
    width: number,
    pose: Pose,
    ground: number,
    tint: number,
    flash: boolean,
  ) {
    const at = poser(k, width, pose);
    if (this.renderer.type !== Phaser.WEBGL) {
      const f = this.textures.getFrame(key, frame),
        h = (width * f.height) / f.width,
        [cx, cy] = at(0.5, 0.5);
      this.image(
        key,
        frame,
        x + cx,
        y + cy,
        width * (1 + pose.sq * 0.75),
        h * (1 - pose.sq),
        tint,
        1,
        (pose.lean + pose.spin) * Math.sign(pose.face),
        pose.face < 0,
      ).setDepth(1);
      return;
    }
    if (!this.body) {
      this.body = this.add
        .rope(0, 0, key, frame, [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ])
        .setDepth(1);
      this.body.resizeArrays(ROWS * (COLS + 2));
    }
    const rope = this.body,
      s = this.factor;
    this.bodyUsed = true;
    rope.setVisible(true).setTexture(key, frame);
    const f = rope.frame,
      pts: [number, number][] = [];
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= COLS; i++) pts.push(at(i / COLS, j / ROWS));
    let n = 0;
    const put = (i: number, j: number) => {
      const [a, b] = pts[j * (COLS + 1) + i];
      rope.vertices[n * 2] = (x + a) * s;
      rope.vertices[n * 2 + 1] = (y + b) * s;
      rope.uv[n * 2] = f.u0 + ((f.u1 - f.u0) * i) / COLS;
      rope.uv[n * 2 + 1] = f.v0 + ((f.v1 - f.v0) * j) / ROWS;
      rope.alphas[n] = Phaser.Math.Clamp((ground - y - b) / 6 + 1, 0, 1);
      rope.colors[n] = tint;
      n++;
    };
    for (let j = 0; j < ROWS; j++) {
      put(0, j);
      for (let i = 0; i <= COLS; i++) {
        put(i, j);
        put(i, j + 1);
      }
      put(COLS, j + 1);
    }
    rope.tintFill = flash;
    rope.dirty = false;
  }
  light(x: number, y: number, r: number, color: number, opacity: number) {
    this.image("light", 0, x, y, r * 2, r * 2, color, opacity).setBlendMode(
      Phaser.BlendModes.ADD,
    );
  }
  // Ciel, brume et grande lumière réunis en une seule image, coupée sous le sol :
  // autant de couches transparentes en moins à calculer à chaque image.
  private backdrop(
    k: number,
    key: string,
    w: number,
    h: number,
    top: number,
    G: number,
  ) {
    const id = [k, key, Math.round(w), Math.round(top), Math.round(G)].join();
    if (id === this.painted) return true;
    this.painted = id;
    const source = this.textures.get(key).getSourceImage() as HTMLImageElement,
      width = Math.min(source.width, Math.ceil(w * this.factor)),
      s = width / w,
      height = Math.ceil((G + SINK - top) * s);
    const tex = this.textures.exists("backdrop")
      ? (this.textures.get("backdrop") as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas("backdrop", width, height);
    tex.setSize(width, height);
    const c = tex.context,
      tone = (n: number) => "#" + n.toString(16).padStart(6, "0");
    c.drawImage(source, 0, 0, width, h * s);
    const mist = c.createLinearGradient(0, -top * s, 0, (G - top) * s);
    mist.addColorStop(0, tone(mists[k]) + "00");
    mist.addColorStop(0.35, tone(mists[k]) + "31");
    mist.addColorStop(1, tone(mists[k]) + "76");
    c.fillStyle = mist;
    c.fillRect(0, 0, width, height);
    const x = width * 0.46,
      y = (G * 0.24 - top) * s,
      r = G * 0.58 * s,
      sun = c.createRadialGradient(x, y, 0, x, y, r),
      glow = tone(k > 1 ? 0x9caaff : 0xffe6ac);
    sun.addColorStop(0, glow + "3b");
    sun.addColorStop(0.38, glow + "1b");
    sun.addColorStop(1, glow + "00");
    c.globalCompositeOperation = "lighter";
    c.fillStyle = sun;
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = "source-over";
    tex.refresh();
    return true;
  }
  landscape(
    k: number,
    W: number,
    H: number,
    G: number,
    cam: number,
    t: number,
    mode: "home" | "panel" | "play",
  ) {
    this.factor = this.scale.width / W;
    const home = mode === "home",
      panel = mode === "panel";
    const h = Math.max(
        G * 1.25,
        W * 0.5,
        home ? G : H > G * 1.45 && !panel ? 0 : H,
      ),
      w = h * 2,
      key = this.textures.exists(skies[k]) ? skies[k] : "valley";
    const shift = cam * 0.08 + (w - W) * 0.5;
    const middle = Math.max(G * 0.5, home ? 0 : Math.min(H - h / 2, h / 2)),
      baked = mode === "play" && this.backdrop(k, key, w, h, middle - h / 2, G);
    for (let j = Math.floor(shift / w); j <= (W + shift) / w; j++)
      this.image(
        baked ? "backdrop" : key,
        0,
        w * (j + 0.5) - shift,
        baked ? (middle - h / 2 + G + SINK) / 2 : middle,
        w + 1,
        baked ? G + SINK - middle + h / 2 : h,
        0xffffff,
        1,
        0,
        !!(j % 2),
      );
    if (!baked && !this.low)
      this.light(
        W * 0.46 + Math.sin(t * 0.3) * 90,
        G * 0.24,
        G * 0.58,
        k > 1 ? 0x9caaff : 0xffe6ac,
        0.23,
      );
    for (let j = 0; j < 2; j++) {
      const x = j * W + (j ? 1 : -1) * 36 * Math.sin(cam * 0.003);
      this.image(
        this.props(k),
        "tree",
        x,
        48,
        345,
        312,
        0xffffff,
        0.95,
        0.018 * Math.sin(t + j),
        j % 2 === 0,
      );
    }
    for (let j = 0; j < (this.low ? 12 : 34); j++) {
      const x = (((j * 211 + Math.cos(j + t) * 18 - cam * 0.52) % W) + W) % W;
      this.light(
        x,
        (((j * 79 + Math.sin(t + j) * 22 + t * (k === 3 ? 33 : 5)) % G) + G) %
          G,
        4 + (j % 6),
        k === 4 ? 0xff8024 : 0xffec94,
        0.65 + 0.32 * Math.sin(j + t * 2),
      );
    }
    if (!this.low && k < 2)
      this.image(
        "rays",
        0,
        W * 0.42 + Math.sin(t * 0.25) * 61,
        G * 0.4,
        340,
        G,
        0xffebae,
        0.36,
      ).setBlendMode(Phaser.BlendModes.ADD);
    if (home) this.floor(0, W, G, H, 0, k, t, -900);
  }
  floor(
    left: number,
    right: number,
    G: number,
    H: number,
    cam: number,
    k: number,
    t: number,
    player: number,
  ) {
    const a = Math.max(0, left - cam),
      b = Math.min(right - cam, this.scale.width / this.factor);
    if (b <= a) return;
    this.image(
      "__WHITE",
      0,
      (a + b) / 2,
      (H + G) / 2 + 12,
      b - a,
      H - G + 20,
      depths[k],
    );
    const props = this.props(k),
      thing = props === "props" ? null : landmarks[k];
    const n = Math.ceil((right - left) / 200),
      size = (right - left) / n;
    for (let j = Math.max(0, Math.floor((cam - left) / size) - 1); j < n; j++) {
      const x = left + (j + 0.5) * size - cam;
      if (x > b + size) break;
      const bend = Math.max(0, 1 - Math.abs(x + 58 + cam - player) / 100);
      this.image(
        props,
        thing && j % 2 ? "thing" : "leaf",
        x + 58,
        G - (thing && j % 2 ? thing[2] : 30),
        thing && j % 2 ? thing[0] : 122,
        thing && j % 2 ? thing[1] : 90,
        faded[k],
        0.8,
        // Pierres et sapins ne plient pas comme l'herbe.
        (0.06 * Math.sin(t + j) + bend * 0.38) *
          (thing && j % 2 && k > 1 ? 0.08 : 1),
        j % 4 < 2,
      );
      this.image(
        props,
        "rock",
        x,
        G + 48,
        size * 1.12,
        125,
        0xffffff,
        1,
        0,
        j % 2 === 0,
      );
      this.image(
        props,
        "leaf",
        x - 24 - ((cam * 0.16) % size),
        G + 141,
        272,
        168,
        shades[k],
        0.83,
        0.03 * Math.cos(t + j),
        !!(j % 2),
      );
      // En portrait, le sous-bois continue jusqu'au bas de l'écran.
      for (let d = 1; G + 141 + d * 105 < H + 60; d++)
        this.image(
          props,
          "leaf",
          x + (d % 2 ? 62 : -30) - ((cam * (0.16 + d * 0.05)) % size),
          G + 141 + d * 105,
          290 + d * 14,
          180,
          k ? depths[k] * 1 + 0x101010 : d % 2 ? 0x2f5363 : 0x263f52,
          0.9,
          0.03 * Math.sin(t + j + d),
          !((j + d) % 2),
        );
    }
  }
}
