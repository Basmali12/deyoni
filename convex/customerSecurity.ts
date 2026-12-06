import {ConvexError} from 'convex/values';
export const randomHex=(length=32)=>Array.from(crypto.getRandomValues(new Uint8Array(length)),x=>x.toString(16).padStart(2,'0')).join('');
export const normalizeCode=(code:string)=>code.toUpperCase().replace(/[\s-]/g,'');
export async function hash(text:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');}
async function key(){const raw=process.env.CUSTOMER_CODE_KEY;if(!raw||!/^[0-9a-f]{64}$/i.test(raw))throw new ConvexError('خدمة رموز الزبائن بعد ما تجهّزت.');return crypto.subtle.importKey('raw',Uint8Array.from(raw.match(/../g)!,x=>parseInt(x,16)),'AES-GCM',false,['encrypt','decrypt']);}
export async function encrypt(code:string,aad:string){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(aad)},await key(),new TextEncoder().encode(code));return btoa(String.fromCharCode(...iv,...new Uint8Array(data)));}
export async function decrypt(value:string,aad:string){const bytes=Uint8Array.from(atob(value),x=>x.charCodeAt(0));return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode(aad)},await key(),bytes.slice(12)));}
export async function customerSession(ctx:any,shop:any,token:string){
 if(!/^[a-f0-9]{64}$/.test(token))throw new ConvexError('انتهى الدخول. اكتب رمزك من جديد.');
 const tokenHash=await hash(token);
 const session=await ctx.db.query('customerSessions').withIndex('by_token',(q:any)=>q.eq('tokenHash',tokenHash)).unique();
 if(!session||session.shop!==shop||session.expiresAt<=Date.now())throw new ConvexError('انتهى الدخول. اكتب رمزك من جديد.');
 const access=await ctx.db.get('customerAccess',session.accessId),store=await ctx.db.get('stores',shop);
 if(!access||!store||access.disabled||access.version!==session.version||access.shop!==shop||access.owner!==store.owner||access.customerId!==session.customerId)throw new ConvexError('تغيّر رمز الدخول. اطلب الرمز الجديد من المحل.');
 const record=await ctx.db.query('records').withIndex('by_owner_kind_id',(q:any)=>q.eq('owner',store.owner).eq('kind','customers').eq('recordId',session.customerId)).unique();
 if(!record||record.data.archived)throw new ConvexError('حساب الزبون متوقف. راجع المحل.');
 return {session,access,store,customer:record.data};
}
