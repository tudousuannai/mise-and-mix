const cacheName='mise-mix-'+encodeURIComponent(self.registration.scope)+'-1'
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll([
    './','./index.html','./app.js','./data.js','./style.css','./manifest.webmanifest','./icon.png',
    'assets/1546964124-0cce460f38ef.jpg','assets/1470337458703-46ad1756a187.jpg',
    'assets/1551183053-bf91a1d81141.jpg','assets/1551538827-9c037cb4f32a.jpg',
    'assets/1512621776951-a57141f2eefd.jpg','assets/1544145945-f90425340c7e.jpg'
  ]))
))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    try{
      const res=await fetch(event.request)
      if(res.ok)await cache.put(event.request,res.clone())
      return res
    }catch{return await cache.match(event.request)||Response.error()}
  })())
})
