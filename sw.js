/* Raise VERSION with every change you publish, so installed copies update. */
const VERSION='v1';
const CACHE='loadpath-'+VERSION;
const FILES=['./','index.html','manifest.webmanifest','css/app.css','js/core.js','js/figures.js','js/content/lessons-1.js','js/content/lessons-2.js','js/content/lessons-3.js','js/content/projects-1.js','js/content/projects-2.js','js/content/reference.js','js/sim.js','js/labs-calc.js','js/labs-sim.js','js/app.js','icons/icon.svg','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('loadpath-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('index.html'))||fetch(e.request)));
});
