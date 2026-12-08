import {action,mutation,internalMutation} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {internal} from './_generated/api';
const TTL=8*3600000,WINDOW=15*60000;
export async function digest(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
function equal(a:string,b:string){if(a.length!==64||b.length!==64)return false;let difference=0;for(let i=0;i<64;i++)difference|=a.charCodeAt(i)^b.charCodeAt(i);return difference===0;}
export async function admin(ctx:any,token?:string){
 const deny=()=>new ConvexError('هذي اللوحة خاصة بالإدارة. ادخل برمز الإدارة.');
 if(!token||!/^[a-f0-9]{96}$/.test(token)||!process.env.DEYONI_ADMIN_CODE_HASH||!process.env.DEYONI_ADMIN_USER_ID)throw deny();
 const tokenHash=await digest(token),session=await ctx.db.query('adminSessions').withIndex('by_token',(q:any)=>q.eq('tokenHash',tokenHash)).unique();
 if(!session||session.expiresAt<=Date.now()||session.keyVersion!==process.env.DEYONI_ADMIN_CODE_HASH)throw deny();
 const id=ctx.db.normalizeId('users',process.env.DEYONI_ADMIN_USER_ID);if(!id||session.owner!==id||!await ctx.db.get('users',id))throw deny();return id;
}
export const attempt=internalMutation({args:{},handler:async ctx=>{
 const row=await ctx.db.query('adminLoginAttempts').withIndex('by_key',q=>q.eq('key','admin')).unique(),now=Date.now();
 if(row&&row.windowStart+WINDOW>now&&row.count>=5)return false;
 const value={key:'admin',windowStart:row&&row.windowStart+WINDOW>now?row.windowStart:now,count:row&&row.windowStart+WINDOW>now?row.count+1:1};
 if(row)await ctx.db.patch('adminLoginAttempts',row._id,value);else await ctx.db.insert('adminLoginAttempts',value);return true;
}});
export const createSession=internalMutation({args:{tokenHash:v.string(),keyVersion:v.string()},handler:async(ctx,a)=>{
 // Keep sessions bounded; these records never contain the access code or the bearer token.
 for(const row of await ctx.db.query('adminSessions').withIndex('by_expiry',q=>q.lte('expiresAt',Date.now())).take(100))await ctx.db.delete('adminSessions',row._id);
 if(a.keyVersion!==process.env.DEYONI_ADMIN_CODE_HASH)throw new ConvexError('تغيّر رمز الإدارة. ارجع ادخل من جديد.');
 const owner=ctx.db.normalizeId('users',process.env.DEYONI_ADMIN_USER_ID||'');if(!owner||!await ctx.db.get('users',owner))throw new ConvexError('دخول الإدارة بعده ما تجهّز.');
 const expiresAt=Date.now()+TTL,id=await ctx.db.insert('adminSessions',{...a,owner,expiresAt});await ctx.scheduler.runAt(expiresAt,internal.adminAccess.expireSession,{id});const attempt=await ctx.db.query('adminLoginAttempts').withIndex('by_key',q=>q.eq('key','admin')).unique();if(attempt)await ctx.db.patch('adminLoginAttempts',attempt._id,{count:0,windowStart:Date.now()});return expiresAt;
}});
export const expireSession=internalMutation({args:{id:v.id('adminSessions')},handler:async(ctx,{id})=>{const row=await ctx.db.get('adminSessions',id);if(row&&row.expiresAt<=Date.now())await ctx.db.delete('adminSessions',id);}});
export const login=action({args:{code:v.string()},handler:async(ctx,{code}):Promise<{token:string,expiresAt:number}>=>{
 if(!await ctx.runMutation(internal.adminAccess.attempt,{}))throw new ConvexError('صارت محاولات هواية. انتظر ربع ساعة وجرّب.');
 const expected=process.env.DEYONI_ADMIN_CODE_HASH||'';
 if(code.length>128||!process.env.DEYONI_ADMIN_USER_ID||!equal(await digest(code),expected))throw new ConvexError('رمز الإدارة مو صحيح.');
 const token=Array.from(crypto.getRandomValues(new Uint8Array(48))).map(b=>b.toString(16).padStart(2,'0')).join(''),expiresAt:number=await ctx.runMutation(internal.adminAccess.createSession,{tokenHash:await digest(token),keyVersion:expected});return {token,expiresAt};
}});
export const logout=mutation({args:{token:v.string()},handler:async(ctx,{token})=>{if(!/^[a-f0-9]{96}$/.test(token))return;const tokenHash=await digest(token),row=await ctx.db.query('adminSessions').withIndex('by_token',q=>q.eq('tokenHash',tokenHash)).unique();if(row)await ctx.db.delete('adminSessions',row._id);}});
