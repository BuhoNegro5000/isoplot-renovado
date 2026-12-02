const CACHE='isoplot-offline-0.4.0';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);if(!['GET','HEAD'].includes(request.method)||url.origin!==location.origin)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(request);if(response.ok&&request.method==='GET')await cache.put(request,response.clone());return response}catch{const cached=await cache.match(url.href,{ignoreSearch:true});if(cached){if(request.method==='HEAD'){const headers=new Headers(cached.headers);headers.set('Content-Length',String((await cached.arrayBuffer()).byteLength));return new Response(null,{status:200,headers})}return cached}if(request.mode==='navigate'){const path=url.pathname.startsWith('/project')?'/project.html':'/index.html';const shell=await cache.match(path);if(shell)return shell}return new Response('Recurso no disponible sin conexión. Prepara el uso offline desde ISOPLOT.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}})());
});
self.addEventListener('message',event=>{
 if(event.data?.type!=='prepare-offline')return;
 event.waitUntil((async()=>{try{const response=await fetch('/offline-manifest.json',{cache:'reload'});if(!response.ok)throw Error('No se pudo obtener el índice offline');const manifest=await response.json(),cache=await caches.open(CACHE),pending=[...manifest.files];let done=0;await Promise.all(Array.from({length:6},async()=>{while(pending.length){const path=pending.shift(),r=await fetch(path,{cache:'reload'});if(!r.ok)throw Error('No se pudo preparar '+path);await cache.put(path,r);done++;event.source?.postMessage({type:'offline-progress',done,total:manifest.files.length})}}));event.source?.postMessage({type:'offline-ready',count:done,version:manifest.version})}catch(error){event.source?.postMessage({type:'offline-error',message:error.message})}})());
});
