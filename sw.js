
const id='patatos-'+ 'c8832d6a5ef0', files=["atlas.webp","bosses.webp","craft.webp","foes.webp","game.webmanifest","goods.webp","guests.webp","hero.webp","icon.png","index-CwXwALDx.js","index.html","land0.webp","land1.webp","land2.webp","land3.webp","lilita-one.woff2","nunito.woff2","objets.webp","portrait.webp","props.webp","props1.webp","props2.webp","props3.webp","props4.webp","shop.webp","small.png","valley.webp"]
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('patatos-')&&k!==id).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(id).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})||fetch(e.request)))}
