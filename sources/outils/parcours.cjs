// Parcours réel au doigt, en paysage et en portrait, sur la version compilée (npm run build avant).
// node outils/parcours.cjs [dossier des captures]. Nécessite Playwright et Chromium.
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs"),
  path = require("path");
const dist = path.join(__dirname, "../dist"),
  shots = process.argv[2];
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const server = http.createServer((q, r) => {
  const f = path.join(
    dist,
    path
      .normalize(new URL(q.url, "http://x").pathname)
      .replace(/\/$/, "/index.html"),
  );
  if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, {
    "content-type": mime[path.extname(f)] || "application/octet-stream",
  });
  r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const url = "http://127.0.0.1:" + server.address().port + "/",
    b = await chromium.launch({
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    });
  let errors = 0;
  await Promise.all(
    [
      [844, 390],
      [390, 844],
    ].map(async ([width, height]) => {
      const c = await b.newContext({
          viewport: { width, height },
          hasTouch: true,
          isMobile: true,
        }),
        p = await c.newPage(),
        tap = (a) => p.locator(`[data-action=${a}]`).tap(),
        snap = async (n) => {
          await p.waitForTimeout(350);
          if (shots) await p.screenshot({ path: `${shots}/${n}${width}.png` });
        };
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => (errors++, console.log(e.stack.slice(0, 300))));
      p.on(
        "console",
        (m) =>
          m.type() === "error" &&
          (errors++, console.log(m.text().slice(0, 200))),
      );
      await p.goto(url);
      await p.waitForSelector("[data-action=go]");
      await snap("accueil");
      // Plein écran, puis retour
      await tap("full");
      await p.waitForFunction(() => document.fullscreenElement);
      await snap("plein");
      await tap("full");
      await p.waitForFunction(() => !document.fullscreenElement);
      await tap("store");
      await snap("atelier");
      await tap("home");
      await tap("go");
      // Facile : démarrer, bouger, frapper, trier le panier
      await tap("diff0");
      await tap("start");
      await snap("facile");
      await tap("power");
      await tap("pause");
      await tap("map");
      await p.locator("[data-action=home]").tap();
      await tap("go");
      await tap("diff1");
      await snap("normal");
      await tap("start");
      // Facile et Normal cueillent en marchant : pas de bouton permanent
      if (await p.locator("[data-action=pick]").count())
        throw Error("bouton Cueillir en Normal");
      await tap("trim");
      await snap("panier");
      await tap("resume");
      await tap("pause");
      await tap("map");
      await tap("home");
      await tap("go");
      // Expert : saut en marchant, puis commande d'un invité
      await tap("diff2");
      await tap("focus1");
      await tap("start");
      await tap("pause");
      await tap("resume");
      await tap("focus0");
      await p.waitForSelector("[data-action=pick]");
      const cdp = await c.newCDPSession(p),
        spot = async (a, id) => {
          const r = await p.locator(`[data-action=${a}]`).boundingBox();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2, id };
        },
        touch = (...touchPoints) =>
          cdp.send("Input.dispatchTouchEvent", {
            type: touchPoints.length ? "touchStart" : "touchEnd",
            touchPoints,
          });
      const r = await spot("right", 1),
        j = await spot("jump", 2);
      await touch(r);
      await p.waitForTimeout(240);
      await touch(r, j);
      await p.waitForTimeout(130);
      await snap("saut");
      await touch();
      // Le pouce glisse de la flèche droite à la gauche sans se lever
      const l = await spot("left", 1);
      await touch(r);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [l],
      });
      await snap("glisse");
      await touch();
      await p.waitForSelector("[data-action=accept]", { timeout: 28000 });
      await snap("invite");
      await tap("accept");
      await tap("pause");
      await tap("map");
      await tap("home");
      await tap("rush");
      await tap("start");
      await snap("rush");
      await p.setViewportSize({ width: height, height: width });
      await snap("rotation");
      await tap("pause");
      await tap("resume");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await c.setOffline(true);
      await p.reload();
      await p.waitForSelector("[data-action=go]");
      console.log(
        width + "×" + height + " : parcours et hors connexion validés",
      );
    }),
  );
  await b.close();
  server.close();
  if (errors) process.exit(1);
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
