/* Estudo Bíblico: guarda o app no aparelho para abrir na hora, também sem internet.
   A página abre pela cópia guardada; se houver versão nova, ela é baixada por trás
   e aparece na próxima vez que o app abrir. */
const C="estudo-biblico-v1";
const PAG="/",OUTROS=["/manifest.webmanifest","/apple-touch-icon.png","/icone-512.png"];
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const c=await caches.open(C);await c.add(PAG);await Promise.all(OUTROS.map(f=>c.add(f).catch(()=>{})));await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("estudo-biblico-")&&k!==C)await caches.delete(k);await self.clients.claim()})()));
const marca=r=>r.headers.get("etag")||r.headers.get("last-modified")||"";
/* pergunta ao site se mudou; só baixa e guarda quando mudou */
async function atualiza(chave,g){
  const m=g.headers.get("etag"),d=g.headers.get("last-modified"),h=m?{"If-None-Match":m}:d?{"If-Modified-Since":d}:{};
  const n=await fetch(chave,{cache:"no-store",headers:h});
  if(n.status===200&&(!marca(n)||marca(n)!==marca(g)))await(await caches.open(C)).put(chave,n);
}
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/"))return;
  const pag=r.mode==="navigate";if(pag&&u.pathname!=="/"&&u.pathname!=="/index.html"&&u.pathname!=="/index")return;
  const chave=pag?PAG:u.pathname;if(!pag&&!OUTROS.includes(chave))return;
  const achada=caches.open(C).then(c=>c.match(chave));
  e.respondWith((async()=>{
    const g=await achada.catch(()=>null);if(g)return g;
    const n=await fetch(chave,{cache:"no-cache"});
    if(n.ok){const cp=n.clone();caches.open(C).then(c=>c.put(chave,cp)).catch(()=>{})}
    return n})());
  e.waitUntil(achada.then(g=>g&&atualiza(chave,g)).catch(()=>{}));
});
