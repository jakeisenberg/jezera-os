/* Lets the app open without a connection. V changes with every update (dev/stamp.mjs), which swaps in all the files together. */
const V='8fcda5352c50';
const NAME='jezera-'+V; // other pages at the same address keep their own copies
const FILES=['./','style.css','look.js','app.js','rules.js','sync.js','store.js','config.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/figtree.woff2','fonts/gabarito.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jezera-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Only the app's own files. The shared list always goes to the server.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/^\/(auth|rest|functions)\//.test(u.pathname))return;
  e.respondWith(caches.open(NAME).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
