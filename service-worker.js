const CACHE_NAME = "market-inmobiliario-v18";
const CACHE_PREFIX = "market-inmobiliario-";
const ARCHIVOS = [
  "./","./index.html","./publicar.html","./inmobiliarias.html","./asesores.html",
  "./compradores.html","./registro-interesados.html","./notificaciones.html","./propiedad.html","./subir-propiedad.html","./propietario.html","./asesor.html","./catalogo.html",
  "./manifest.webmanifest","./asesores/index.json",
  "./asesores/rodrigo-maldonado/index.json","./asesores/rodrigo-maldonado/propiedades/plantilla-propiedad.json",
  "./images/icon-192.png","./images/icon-512.png",
  "./images/market-hero.jpg","./images/inmobiliarias-banner.jpg",
  "./images/asesores-banner.jpg","./images/propiedades-bg.jpg",
  "./images/logo-barrio-digital.png","./images/asesores-bg.jpg","./images/inmobiliarias-bg.jpg","./images/banner-rodrigo.jpg","./images/banner-torrez.jpg"
];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(ARCHIVOS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const requestUrl=new URL(request.url),scopeUrl=new URL(self.registration.scope);
 if(requestUrl.origin!==scopeUrl.origin||!requestUrl.pathname.startsWith(scopeUrl.pathname))return;
 event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type!=="opaque"){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}return response;}).catch(async()=>{const cached=await caches.match(request);if(cached)return cached;if(request.mode==="navigate")return caches.match("./index.html");return Response.error();}));
});

self.addEventListener("push",event=>{
 let data={};
 try{data=event.data?event.data.json():{};}catch{}
 const title=data.title||"Nuevas propiedades en Market";
 const body=data.body||"Hay nuevas publicaciones disponibles.";
 event.waitUntil(self.registration.showNotification(title,{
  body,
  icon:"./images/icon-192.png",
  badge:"./images/icon-192.png",
  tag:data.tag||"market-inmobiliario-nuevas-propiedades",
  renotify:false,
  data:{url:data.url||"./catalogo.html"}
 }));
});

self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||"./catalogo.html",self.registration.scope).href;
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
  for(const client of list){if(new URL(client.url).origin===location.origin){client.navigate(target);return client.focus();}}
  return clients.openWindow(target);
 }));
});
