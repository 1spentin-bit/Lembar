const STORE='lembar-shell-20261228-4';
const paths=['/offline.html','/style.css','/main.js','/stories.js','/sync.js','/hero.jpg','/vendor/fflate.js','/manifest.webmanifest','/favicon.svg','/icon192.png','/icon512.png','/vendor/pdf.min.mjs','/vendor/pdf.worker.min.mjs',...Array.from({length:8},(_,i)=>'/c'+i+'.jpg')];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(STORE);await c.addAll(paths);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let key of await caches.keys())if(key.startsWith('lembar-shell-')&&key!==STORE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'&&u.pathname==='/'){
  e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')));return
 }
 if(paths.includes(u.pathname)||u.pathname.startsWith('/vendor/')){
  e.respondWith((async()=>{const c=await caches.open(STORE),saved=await c.match(e.request);if(saved)return saved;
    const r=await fetch(e.request);if(r.ok&&!r.redirected)await c.put(e.request,r.clone());return r})());
 }
});
