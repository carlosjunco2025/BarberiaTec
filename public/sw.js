const cacheName="trimly-offline-v2"
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.add("/sin-conexion.html")).then(()=>self.skipWaiting()))
})
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith("barberiatec-offline-")||k.startsWith("trimly-offline-"))&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener("fetch",event=>{
 const r=event.request
 if(r.method!=="GET"||r.mode!=="navigate"||new URL(r.url).origin!==self.location.origin)return
 event.respondWith(fetch(r).catch(async()=>await caches.match("/sin-conexion.html",{cacheName})||Response.error()))
})
