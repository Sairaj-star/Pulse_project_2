self.addEventListener('install',e=>e.waitUntil(caches.open('pulse1').then(c=>c.addAll(['/']))));
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET'||u.includes('thingspeak')||u.includes('/ws'))return;
e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||caches.match('/'))))});
