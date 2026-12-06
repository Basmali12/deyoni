import { action,internalMutation,internalQuery,query } from './_generated/server';
import { v,ConvexError } from 'convex/values';
import { internal } from './_generated/api';
import { owner } from './store';

const scope='openid email https://www.googleapis.com/auth/drive.file';
export async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,'0')).join('');
export const status=query({args:{},handler:async(ctx)=>{const user=await owner(ctx);const c=await ctx.db.query('driveConnections').withIndex('by_owner',q=>q.eq('owner',user)).unique();return {connected:!!c,folderId:c?.folderId??null};}});
export const connection=internalQuery({args:{user:v.id('users')},handler:async(ctx,{user})=>ctx.db.query('driveConnections').withIndex('by_owner',q=>q.eq('owner',user)).unique()});
export const userEmail=internalQuery({args:{user:v.id('users')},handler:async(ctx,{user})=>(await ctx.db.get('users',user))?.email});
export const putFlow=internalMutation({args:{user:v.id('users'),stateHash:v.string(),verifier:v.string(),redirect:v.string()},handler:async(ctx,a)=>{
  await ctx.db.insert('driveFlows',{owner:a.user,stateHash:a.stateHash,verifier:a.verifier,redirect:a.redirect,expiresAt:Date.now()+600000});
}});
export const consumeFlow=internalMutation({args:{stateHash:v.string()},handler:async(ctx,a)=>{
  const f=await ctx.db.query('driveFlows').withIndex('by_state',q=>q.eq('stateHash',a.stateHash)).unique();if(!f)return null;
  await ctx.db.delete('driveFlows',f._id);return f.expiresAt>Date.now()?f:null;
}});
export const putConnection=internalMutation({args:{user:v.id('users'),refreshToken:v.string(),folderId:v.string()},handler:async(ctx,a)=>{
  const c=await ctx.db.query('driveConnections').withIndex('by_owner',q=>q.eq('owner',a.user)).unique();
  const data={owner:a.user,refreshToken:a.refreshToken,folderId:a.folderId};if(c)await ctx.db.replace('driveConnections',c._id,data);else await ctx.db.insert('driveConnections',data);
}});
export const start=action({args:{redirect:v.string()},handler:async(ctx,{redirect})=>{
  const user=await owner(ctx);const u=new URL(redirect);if(!['http://127.0.0.1:5196','https://basmali12.github.io'].includes(u.origin))throw new ConvexError('عنوان رجوع غير مسموح.');
  const state=random(),verifier=random();
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const challenge=btoa(String.fromCharCode(...digest)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  await ctx.runMutation(internal.drive.putFlow,{user,stateHash:await hash(state),verifier,redirect});
  const params=new URLSearchParams({client_id:process.env.AUTH_GOOGLE_CLIENT_ID!,redirect_uri:process.env.CONVEX_SITE_URL+'/drive/callback',response_type:'code',scope,state,access_type:'offline',prompt:'consent',code_challenge:challenge,code_challenge_method:'S256'});
  return 'https://accounts.google.com/o/oauth2/v2/auth?'+params;
}});
export async function access(ctx:any,user:any):Promise<{token:string,folder:string}>{
  const c=await ctx.runQuery(internal.drive.connection,{user});if(!c)throw new ConvexError('اربط Google Drive أولاً لحفظ الصور.');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:process.env.AUTH_GOOGLE_CLIENT_ID!,client_secret:process.env.AUTH_GOOGLE_CLIENT_SECRET!,refresh_token:c.refreshToken,grant_type:'refresh_token'}),signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new ConvexError('انتهى إذن Google Drive. أعد الربط من الإعدادات.');const tokens=await r.json();return {token:tokens.access_token,folder:c.folderId};
}
export const addImage=internalMutation({args:{user:v.id('users'),fileId:v.string(),mimeType:v.string()},handler:async(ctx,a)=>ctx.db.insert('productImages',{owner:a.user,fileId:a.fileId,mimeType:a.mimeType})});
export const ownsImage=internalQuery({args:{user:v.id('users'),fileId:v.string()},handler:async(ctx,a)=>!!await ctx.db.query('productImages').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).unique()});
export const upload=action({args:{dataUrl:v.string()},handler:async(ctx,{dataUrl}):Promise<{fileId:string}>=>{
  const user=await owner(ctx);if(dataUrl.length>220000||!dataUrl.startsWith('data:image/webp;base64,'))throw new ConvexError('الصورة غير صالحة أو كبيرة.');
  const bytes=Uint8Array.from(atob(dataUrl.split(',')[1]),c=>c.charCodeAt(0));if(new TextDecoder().decode(bytes.slice(0,4))!=='RIFF'||new TextDecoder().decode(bytes.slice(8,12))!=='WEBP')throw new ConvexError('صيغة الصورة غير صالحة.');
  const {token,folder}=await access(ctx,user);const boundary='deyoni-'+random();
  const metadata={name:random()+'.webp',mimeType:'image/webp',parents:[folder]};
  const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: image/webp\r\n\r\n`,bytes,`\r\n--${boundary}--`]);
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},body,signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw new ConvexError('تعذّر حفظ الصورة في Google Drive.');const file=await r.json();await ctx.runMutation(internal.drive.addImage,{user,fileId:file.id,mimeType:'image/webp'});return {fileId:file.id};
}});
export const image=action({args:{fileId:v.string()},handler:async(ctx,{fileId})=>{
  const user=await owner(ctx);if(!await ctx.runQuery(internal.drive.ownsImage,{user,fileId}))throw new ConvexError('الصورة غير متاحة لحسابك.');
  const {token}=await access(ctx,user);const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new ConvexError('تعذّر تحميل الصورة.');const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length>165000)throw new ConvexError('الصورة كبيرة.');let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return 'data:image/webp;base64,'+btoa(binary);
}});
