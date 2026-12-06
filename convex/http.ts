import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { internal,api } from './_generated/api';
import { hash } from './drive';

const http=httpRouter();
http.route({path:'/customer/manifest',method:'GET',handler:httpAction(async(ctx,request)=>{
 const url=new URL(request.url),base=url.searchParams.get('base')||'',shop=url.searchParams.get('shop')||'';
 if(!['http://127.0.0.1:5196/','https://basmali12.github.io/deyoni/'].includes(base))return new Response('Invalid origin',{status:400});
 const info=await ctx.runQuery(api.customerPortal.shopInfo,{shop});if(!info)return new Response('Shop not found',{status:404});
 return new Response(JSON.stringify({id:base+'customer.html?shop='+shop,name:info.name+' — ديوني',short_name:info.name.slice(0,20),description:'حسابك ومنتجات المحل',lang:'ar',dir:'rtl',start_url:base+'customer.html?shop='+shop,scope:base,display:'standalone',theme_color:'#176b52',background_color:'#f5f8f5',icons:[{src:base+'app-icon-192.png',sizes:'192x192',type:'image/png'},{src:base+'app-icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}),{headers:{'Content-Type':'application/manifest+json','Access-Control-Allow-Origin':'*','Cache-Control':'no-cache'}});
})});
http.route({path:'/drive/callback',method:'GET',handler:httpAction(async(ctx,request)=>{
  const u=new URL(request.url),state=u.searchParams.get('state');if(!state)return new Response('Invalid state',{status:400});
  const flow=await ctx.runMutation(internal.drive.consumeFlow,{stateHash:await hash(state)});if(!flow)return new Response('Expired or invalid request',{status:400});
  const target=new URL(flow.redirect);target.hash='settings';
  try{
    const code=u.searchParams.get('code');if(!code)throw Error('denied');
    const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:process.env.AUTH_GOOGLE_CLIENT_ID!,client_secret:process.env.AUTH_GOOGLE_CLIENT_SECRET!,code,code_verifier:flow.verifier,grant_type:'authorization_code',redirect_uri:process.env.CONVEX_SITE_URL+'/drive/callback'}),signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('token');const tokens=await r.json();
    const profileResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+tokens.access_token},signal:AbortSignal.timeout(20000)});if(!profileResponse.ok)throw Error('profile');
    const profile=await profileResponse.json(),email=await ctx.runQuery(internal.drive.userEmail,{user:flow.owner});
    if(!profile.email_verified||profile.email!==email)throw Error('account');
    if(!tokens.scope?.split(' ').includes('https://www.googleapis.com/auth/drive.file'))throw Error('scope');
    const previous=await ctx.runQuery(internal.drive.connection,{user:flow.owner});const refreshToken=tokens.refresh_token||previous?.refreshToken;if(!refreshToken)throw Error('refresh');
    let folderId=previous?.folderId;
    if(!folderId){const folder=await fetch('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:{Authorization:'Bearer '+tokens.access_token,'Content-Type':'application/json'},body:JSON.stringify({name:'Deyoni - صور المنتجات',mimeType:'application/vnd.google-apps.folder'}),signal:AbortSignal.timeout(20000)});if(!folder.ok)throw Error('folder');folderId=(await folder.json()).id;}
    await ctx.runMutation(internal.drive.putConnection,{user:flow.owner,refreshToken,folderId:folderId!});target.searchParams.set('drive','connected');
  }catch{target.searchParams.set('drive','failed');}
  return Response.redirect(target.toString(),302);
})});
export default http;
