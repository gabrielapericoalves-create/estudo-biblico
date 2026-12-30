/* Estudo Bíblico: guarda o app no aparelho para abrir também sem internet.
   Com internet, busca sempre a versão mais nova; sem internet (ou muito lenta), usa a guardada. */
const C="estudo-biblico-v1";
const PAG="/",OUTROS=["/manifest.webmanifest","/apple-touch-icon.png","/icone-512.png"];
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const c=await caches.open(C);await c.add(PAG);await Promise.all(OUTROS.map(f=>c.add(f).catch(()=>{})));await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("estudo-biblico-")&&k!==C)await caches.delete(k);await self.clients.claim()})()));
const marca=r=>r&&(r.headers.get("etag")||r.headers.get("last-modified")||"");
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return;
  const pag=r.mode==="navigate";if(pag&&u.pathname!=="/"&&u.pathname!=="/index.html"&&u.pathname!=="/index")return;
  const chave=pag?PAG:u.pathname;if(!pag&&!OUTROS.includes(chave))return;
  const rede=(async()=>{const n=await fetch(pag?PAG:r,pag?{cache:"no-cache"}:undefined);
    if(n.ok){const c=await caches.open(C),v=await c.match(chave);if(!v||!marca(n)||marca(v)!==marca(n)){const cp=n.clone();e.waitUntil(c.put(chave,cp).catch(()=>{}))}}
    return n})();
  e.respondWith((async()=>{
    const guardada=await(await caches.open(C)).match(chave);
    if(!guardada)return rede;
    try{const n=await Promise.race([rede,new Promise(ok=>setTimeout(()=>ok(null),6000))]);return n&&n.ok?n:guardada}catch(_){return guardada}
  })());
  e.waitUntil(rede.then(()=>{},()=>{}));
});
