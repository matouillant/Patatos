import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true }).filter(
  (x) => x.includes(".") && !x.endsWith(".txt"),
);
const h = createHash("sha256");
for (const x of files) h.update(readFileSync("dist/" + x));
writeFileSync(
  "dist/sw.js",
  `
const id='patatos-'+ '${h.digest("hex").slice(0, 12)}', files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('patatos-')&&k!==id).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})||fetch(e.request)))}
`,
);
