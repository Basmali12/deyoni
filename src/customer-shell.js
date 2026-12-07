// Only the public customer application shell is cached. Accounts, sessions, images and API responses are network-only.
const CACHE='deyoni-customer-shell-v1';
const names=['./','index.html','customer-icon-192.png','customer-icon-512.png','customer-icon.svg','assets/banner-salawat.webp','assets/banner-dhikr.webp','assets/banner-developer.webp','payment-pdf.js','app-dialog.js','app-update.js','customer.html','customer.css','customer.bundle.js','app-icon-192.png','app-icon-512.png','app-icon.svg'];
self.addEventListener('install',event=>{self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim());});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!names.some(name=>url.pathname===new URL(name,self.location.href).pathname))return;
 event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;}).catch(async()=>{const hit=await caches.match(event.request);return hit||new Response('ماكو اتصال بالإنترنت. اتصل وبعدين افتح ديوني من جديد.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}));
});
