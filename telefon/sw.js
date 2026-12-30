const C='kasa-e63fbabed98f',F=['manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()&&caches.open(C).then(c=>c.add(new Request('./',{cache:'reload'})).then(()=>Promise.all(F.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>0)))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kasa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;e.respondWith(caches.open(C).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)))});
