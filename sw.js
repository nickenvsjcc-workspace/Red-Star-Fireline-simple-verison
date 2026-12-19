/* 赤星火線 service worker
   網路優先：有網路時每次都抓最新版，所以「安裝到桌面」的遊戲和網頁永遠是同一個版本；
   沒有網路時才用上次存下來的快取，讓桌面版也能離線打開。
   世界排位（Firebase）和線上對戰（PeerJS）是別的網站，不經過這裡。 */
var CACHE='rsf-cache-6',MEDIA='rsf-media-2';   /* 開頭動畫和音樂另外存，換版本時不用重新下載（v3.1 影片重新編碼，所以換成 media-2 重新下載一次） */
var CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE);}).catch(function(){}));
});
/* 只清自己（rsf- 開頭）的舊快取，不刪同一個網域上 Ultra 版（rsfu- 開頭）的快取 */
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return /^rsf-(cache|media)-/.test(k)&&k!==CACHE&&k!==MEDIA;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);if(u.origin!==self.location.origin)return;
  if(/\.(mp4|m4a|bin)$/i.test(u.pathname)){   /* 影片和音樂：先用存好的，沒有才下載 */
    if(r.headers.has('range'))return;
    e.respondWith(caches.open(MEDIA).then(function(c){return c.match(r.url).then(function(m){return m||fetch(r.url).then(function(res){if(res&&res.ok)c.put(r.url,res.clone());return res;});});}));
    return;
  }
  e.respondWith(
    fetch(new Request(r.url,{cache:'no-store',credentials:'same-origin'})).then(function(res){
      if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(r,cp);});}
      return res;
    }).catch(function(){
      return caches.match(r).then(function(m){
        if(m)return m;
        if(r.mode==='navigate')return caches.match('./index.html').then(function(m2){return m2||caches.match('./');});
        return Response.error();
      });
    })
  );
});
