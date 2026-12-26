// Cashalotl Service Worker: offline-fähig, holt bei Verbindung immer die neueste Version.
const CACHE='cashalotl-5';
const STATIC=['xlsx.full.min.js','jspdf.umd.min.js','jspdf.plugin.autotable.min.js','icons/icon-192-v3.png','icons/icon-512-v3.png','icons/icon-maskable-512-v3.png','medals/bronze.png','medals/silber.png','medals/gold.png','medals/silber-x.png','medals/gold-x.png','medals/silber-stern.png','medals/gold-stern.png','medals/silber-rosette.png','medals/gold-rosette.png'];
const PAGES=['./','index.html','manifest.webmanifest'];
const bust=u=>u+(u.includes('?')?'&':'?')+'_='+Date.now();
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(async c=>{
  await Promise.all(PAGES.map(async p=>{const r=await fetch(bust(p),{cache:'no-store'});if(r.ok)await c.put(p,r)}));
  await c.addAll(STATIC);
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.pathname.endsWith('version.json')||url.searchParams.has('v'))return;   // Update-Prüfung nie aus dem Cache
  if(url.origin===location.origin){
    const isStatic=STATIC.some(f=>url.pathname.endsWith('/'+f));
    if(isStatic){
      e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res})));
    }else{
      // Seite: am CDN-Cache vorbei frisch holen, offline aus dem Cache
      e.respondWith(fetch(bust(url.origin+url.pathname),{cache:'no-store'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return r})
        .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
    }
  }else{
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return res}).catch(()=>new Response('',{status:504}))));
  }
});
