// Public static files only. Auth and financial data continue to go directly to Convex.
export default {
 async fetch(request) {
  const url=new URL(request.url);
  const app=url.hostname==='cashier.iraqaistudio.com'?'merchant':url.hostname==='shop.iraqaistudio.com'?'customer':null;
  if(!app)return new Response('Not found',{status:404});
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  if(url.pathname==='/'||url.pathname==='/index.html'||(app==='customer'&&url.pathname==='/customer.html')){
   url.pathname=app==='merchant'?'/merchant/info/':'/customer/';return Response.redirect(url.href,302);
  }
  if(app==='merchant'&&url.pathname==='/merchant/info'){
   url.pathname+='/';return Response.redirect(url.href,308);
  }
  const rootAsset=app==='merchant'&&/^\/(manifest\.webmanifest|app-icon\.(svg|png)|app-icon-(192|512)\.png|robots\.txt|sitemap\.xml)$/.test(url.pathname);
  if(!url.pathname.startsWith('/'+app+'/')&&!rootAsset)return new Response('Not found',{status:404});
  const upstream=new URL('https://basmali12.github.io/deyoni'+url.pathname);
  // Never send sign-in codes, customer tokens or shop query parameters to the static origin.
  if(url.searchParams.has('v'))upstream.searchParams.set('v',url.searchParams.get('v'));
  const fresh=/\/$|\.html$|\/version\.json$|\/customer-sw\.js$|\.webmanifest$|\/robots\.txt$|\/sitemap\.xml$/.test(url.pathname);
  const response=await fetch(upstream,{method:request.method,redirect:'manual',cf:{cacheTtl:fresh?0:300}});
  const headers=new Headers(response.headers);
  headers.delete('set-cookie');headers.delete('location');
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  if(fresh)headers.set('Cache-Control','no-store');
  return new Response(response.body,{status:response.status,headers});
 }
};
