// 인터넷이 되면 항상 최신 파일을, 안 되면 저장해 둔 파일을 보여줍니다.
const C='hanmadi-1', F=['./','index.html','app.js','phone.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const mine=new URL(e.request.url).origin===location.origin;
  e.respondWith(fetch(e.request,mine?{cache:'no-cache'}:undefined).then(r=>{
    if(r.ok){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,x)))}
    return r;
  }).catch(async()=>await caches.match(e.request)||Response.error()));
});
