// node outils/decors-rendu.cjs <dossier> [noms séparés par des virgules]
const fs = require("fs"),
  { render } = require("./sdf.cjs");
(async () => {
  const [, , out, only] = process.argv,
    { decors } = await import("./decors.mjs");
  fs.mkdirSync(out, { recursive: true });
  const list = decors.filter((d) => !only || only.split(",").includes(d.name));
  const r = await render(
    list.map((d) => ({ body: d, view: d.view, w: d.w, h: d.h, poses: [[]] })),
  );
  list.forEach((d, i) => fs.writeFileSync(`${out}/${d.name}.png`, r[i][0]));
})();
