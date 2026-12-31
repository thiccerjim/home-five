const prefix='home-five:'+self.registration.scope+':'
const name=prefix+'__BUILD__'
const assets=__ASSETS__
const url=path=>new URL(path,self.registration.scope).href
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name)
    await cache.addAll(assets.map(path=>new Request(url(path),{cache:'reload'})))
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim()
    // Existing documents still have their own JS. Keep only this scope's active bundle.
    await Promise.all((await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==name).map(key=>caches.delete(key)))
  })())
})
self.addEventListener('message',event=>{
  if(event.data==='apply-update') self.skipWaiting()
  if(event.data==='verify-offline') event.waitUntil((async()=>{
    const cache=await caches.open(name)
    const ready=(await Promise.all(assets.map(path=>cache.match(url(path))))).every(Boolean)
    event.ports[0]?.postMessage(ready)
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return
  const path=new URL(request.url).pathname
  if(request.mode==='navigate') {
    event.respondWith(caches.open(name).then(async cache=>(await cache.match(url('index.html')))??fetch(request)))
  } else if(assets.some(asset=>new URL(url(asset)).pathname===path)) {
    event.respondWith(caches.open(name).then(async cache=>(await cache.match(url(path.slice(new URL(self.registration.scope).pathname.length))))??fetch(request)))
  }
})
