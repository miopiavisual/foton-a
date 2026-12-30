const C='fotonca-diag-v5',A=['./','index.html','app.js','manifest.webmanifest','icon-192.png','icon-512.png','mediabunny.min.mjs','LICENSE-mediabunny.txt'];
/* só os arquivos do app ficam em cache; resultados (localStorage) e mídias (OPFS) nunca são tocados */
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('message',e=>{if(e.data==='atualizar')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k==='diag-1'||k==='fotonca-lib'||(k.startsWith('fotonca-diag-')&&k!==C)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(C).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))});
