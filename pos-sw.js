// 장터 계산기: 인터넷이 끊겨도 열리도록 계산기 파일만 저장 (송금 페이지에는 관여 안 함)
var C='market-pos-v18', FILES=['pos.html','pos-manifest.json','pos-icon-192.png','pos-icon-512.png','pos-banner.jpg'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(FILES)}));self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('market-pos-')===0&&k!==C}).map(function(k){return caches.delete(k)}))}));self.clients.claim()});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(!FILES.some(function(f){return u.pathname.endsWith('/'+f)}))return;
  // 인터넷 되면 최신 파일, 안 되면 저장된 파일
  e.respondWith(fetch(e.request).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)});return r}).catch(function(){return caches.match(e.request)}));
});
