// node outils/patatos-rendu.cjs <dossier> [images séparées par des virgules]
const fs = require("fs"),
  { render } = require("./sdf.cjs");
(async () => {
  const [, , out, only] = process.argv,
    m = await import("./patatos.mjs"),
    body = { lib: m.lib, map: m.map };
  fs.mkdirSync(out, { recursive: true });
  const list = m.poses
    .map((q, i) => [q, i])
    .filter(([, i]) => !only || only.split(",").includes("" + i));
  const jobs = [0, 1, 2, 3].map((k) => ({
    body,
    view: m.view,
    w: 256,
    h: 256,
    poses: list.filter((_, i) => i % 4 === k).map((a) => a[0]),
  }));
  if (!only)
    jobs.push({ body, view: m.view, w: 640, h: 640, poses: m.portrait });
  const r = await render(jobs);
  list.forEach(([, n], i) =>
    fs.writeFileSync(`${out}/p${n}.png`, r[i % 4][Math.floor(i / 4)]),
  );
  if (!only)
    r[4].forEach((b, i) => fs.writeFileSync(`${out}/grand${i}.png`, b));
})();
