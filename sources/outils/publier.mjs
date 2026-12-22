// Compile le jeu puis copie dist à la racine du dépôt, que GitHub Pages publie.
import { execSync } from "node:child_process";
import { cpSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
const sources = fileURLToPath(new URL("..", import.meta.url)),
  racine = fileURLToPath(new URL("../..", import.meta.url));
execSync("npm run build", { cwd: sources, stdio: "inherit" });
// Seuls les anciens paquets compilés sont retirés de la racine.
for (const f of readdirSync(racine))
  if (/^index-[\w-]+\.js$/.test(f)) rmSync(racine + f);
cpSync(sources + "dist", racine, { recursive: true });
console.log("Racine à jour : vérifier, puis valider avec git.");
