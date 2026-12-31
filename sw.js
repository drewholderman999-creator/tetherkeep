/* Lets the game open without a connection. Always tries the network first, so updates arrive on the next open. */
var CACHE="tetherkeep-2",FILES=["./","style.css","engine.js","art.js","finds.js","app.js","manifest.webmanifest","icons/icon-192.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf("tetherkeep-")===0&&x!==CACHE}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){
  var own=e.request.url.indexOf(self.registration.scope)===0;
  if(e.request.method!=="GET"||/\.ics$/.test(e.request.url))return; // calendar files go straight to the phone
  e.respondWith((own&&e.request.mode!=="navigate"?fetch(e.request,{cache:"no-cache"}):fetch(e.request)).then(function(r){
    if(r.ok||r.type==="opaque"){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(m){return m||(e.request.mode==="navigate"?caches.match("./"):Response.error())})}));
});
