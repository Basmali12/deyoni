const fs=require('node:fs'),path=require('node:path');
const begin='<!-- app-entry-redirect -->',end='<!-- /app-entry-redirect -->';
function strip(html){const first=html.indexOf(begin),last=html.indexOf(end);return first<0?html:html.slice(0,first)+html.slice(last+end.length);}
const merchant=strip(fs.readFileSync('index.html','utf8')),customer=strip(fs.readFileSync('customer.html','utf8')).replaceAll('href="app-icon.svg"','href="customer-icon.svg"').replaceAll('href="apple-touch-icon.png"','href="customer-apple-touch-icon.png"');
const files=fs.readdirSync('.',{withFileTypes:true}).filter(f=>f.isFile()&&/\.(js|css|png|svg)$/.test(f.name)).map(f=>f.name);
for(const app of ['merchant','customer']){fs.mkdirSync(app,{recursive:true});for(const file of files)fs.copyFileSync(file,path.join(app,file));fs.copyFileSync('version.json',path.join(app,'version.json'));fs.cpSync('assets',path.join(app,'assets'),{recursive:true});}
fs.writeFileSync('merchant/index.html',merchant.replace('href="manifest.webmanifest"','href="../manifest.webmanifest"'));
function adminRedirect(relative){
 return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>إدارة اشتراكات ديوني</title><a id="admin-link" href="${relative}">افتح تطبيق الإدارة</a><script>const link=document.getElementById('admin-link');if(location.hostname==='cashier.iraqaistudio.com')link.href='https://basmali12.github.io/deyoni/admin/';location.replace(link.href);</script></html>\n`;
}
fs.writeFileSync('admin.html',adminRedirect('./admin/'));
fs.writeFileSync('merchant/admin.html',adminRedirect('../admin/'));
fs.writeFileSync('customer/index.html',customer);fs.writeFileSync('customer/customer.html',customer);
// The cashier worker has its own scope and only caches its public application shell.
fs.writeFileSync('merchant/customer-sw.js',`const CACHE='deyoni-merchant-shell-v1';self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{const u=new URL(e.request.url),base=new URL('./',self.location.href);if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||!(u.pathname===base.pathname||u.pathname===base.pathname+'index.html'||/\\.(js|css|png|svg)$/.test(u.pathname)))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(async()=>await caches.match(e.request)||new Response('اتصل بالنت وافتح التطبيق من جديد.',{status:503})));});`);
function redirect(html,target){const script=begin+`<script>if(!location.pathname.includes('/qa-push/')){const next=new URL('${target}/',location.href);next.search=location.search;next.hash=location.hash;location.replace(next.href);}</script>`+end;return html.replace('<head>','<head>'+script);}
fs.writeFileSync('index.html',redirect(merchant,'merchant'));fs.writeFileSync('customer.html',redirect(customer,'customer'));
