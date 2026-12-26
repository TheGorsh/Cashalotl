// Cashalotl Service Worker: offline-fähig, holt bei Verbindung immer die neueste Version.
const CACHE='cashalotl';
const FILES=['./','index.html','manifest.webmanifest','xlsx.full.min.js','jspdf.umd.min.js','jspdf.plugin.autotable.min.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.pathname.endsWith('version.json'))return; // nie aus dem Cache
  if(url.origin===location.origin){
    // Erst Netz (immer aktuell), sonst Cache (offline)
    e.respondWith(fetch(url.href,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return r})
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
  }else{
    // Schriften: Cache zuerst
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res}).catch(()=>new Response('',{status:504}))));
  }
});
