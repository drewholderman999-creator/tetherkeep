/* Lets the game open without a connection. Always tries the network first, so updates arrive on the next open. */
var CACHE="tetherkeep-1",FILES=["./","style.css","engine.js","art.js","app.js","manifest.webmanifest","icons/icon-192.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf("tetherkeep-")===0&&x!==CACHE}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  e.respondWith(fetch(e.request).then(function(r){
    if(r.ok||r.type==="opaque"){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(m){return m||(e.request.mode==="navigate"?caches.match("./"):Response.error())})}));
});
