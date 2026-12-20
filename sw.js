
const id='patatos-'+ '4f54d491f5d3', files=["atlas.webp","game.webmanifest","icon.png","index-DWdHaSk6.js","index.html","land0.webp","land1.webp","land2.webp","land3.webp","lilita-one.woff2","nunito.woff2","props.webp","small.png","valley.webp"]
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('patatos-')&&k!==id).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})||fetch(e.request)))}
