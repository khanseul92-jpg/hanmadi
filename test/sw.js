// 인터넷이 되면 항상 최신 파일을, 안 되거나 서버가 오류를 돌려주면 저장해 둔 파일을 보여줍니다.
const C='hanmadi-test-1', F=['./','index.html','app.js','phone.js','share.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const mine=new URL(e.request.url).origin===location.origin;
  e.respondWith(fetch(e.request,mine?{cache:'no-cache'}:undefined).then(async r=>{
    if(mine&&!r.ok){const old=await caches.match(e.request);if(old)return old}
    if(r.ok){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,x)))}
    return r;
  }).catch(async()=>await caches.match(e.request)||Response.error()));
});
