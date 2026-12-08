import {mutation,query,internalMutation} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {internal} from './_generated/api';
import {customerSession,hash} from './customerSecurity';
import {reserveNotification} from './notificationQuota';

const auth={shop:v.id('stores'),token:v.string()},day=86400000;
async function validDevice(ctx:any,device:any){
 if(!device?.active||device.expiresAt<=Date.now())return false;
 const session=await ctx.db.get('customerSessions',device.sessionId);if(!session||session.expiresAt<=Date.now()||session.shop!==device.shop||session.customerId!==device.customerId)return false;
 const access=await ctx.db.get('customerAccess',session.accessId),store=await ctx.db.get('stores',device.shop);
 if(!store||!access||access.disabled||access.version!==session.version||access.shop!==device.shop||access.owner!==store.owner||access.customerId!==device.customerId)return false;
 const customer=await ctx.db.query('records').withIndex('by_owner_kind_id',(q:any)=>q.eq('owner',store.owner).eq('kind','customers').eq('recordId',device.customerId)).unique();return !!customer&&!customer.data.archived;
}
export const register=mutation({args:{...auth,deviceId:v.string(),registrationToken:v.string()},handler:async(ctx,a)=>{
 const {session,customer}=await customerSession(ctx,a.shop,a.token);
 if(!process.env.FCM_SERVICE_ACCOUNT_JSON||!process.env.FCM_PROJECT_ID)throw new ConvexError('إشعارات المشتريات بعد ما تجهّزت بالمحل. جرّب بوقت ثاني.');
 if(!/^[a-f0-9]{32}$/.test(a.deviceId)||a.registrationToken.length<20||a.registrationToken.length>4096||/\s/.test(a.registrationToken))throw new ConvexError('ما گدرنا نفعّل إشعارات هذا الجهاز.');
 const old=await ctx.db.query('pushDevices').withIndex('by_device',q=>q.eq('shop',a.shop).eq('deviceId',a.deviceId)).unique();
 const data={shop:a.shop,customerId:customer.id,sessionId:session._id,deviceId:a.deviceId,registrationToken:a.registrationToken,tokenHash:await hash(a.registrationToken),active:true,expiresAt:session.expiresAt,updatedAt:Date.now()};
 for(const duplicate of await ctx.db.query('pushDevices').withIndex('by_token',q=>q.eq('shop',a.shop).eq('tokenHash',data.tokenHash)).collect())if(duplicate.deviceId!==a.deviceId&&duplicate.active)await ctx.db.patch('pushDevices',duplicate._id,{active:false});
 if(old?.active&&old.customerId===customer.id&&old.sessionId===session._id&&old.tokenHash===data.tokenHash&&old.expiresAt===data.expiresAt)return {enabled:true};
 if(old)await ctx.db.replace('pushDevices',old._id,data);else await ctx.db.insert('pushDevices',data);return {enabled:true};
}});
export const unregister=mutation({args:{...auth,deviceId:v.string()},handler:async(ctx,a)=>{
 const {session}=await customerSession(ctx,a.shop,a.token);const d=await ctx.db.query('pushDevices').withIndex('by_device',q=>q.eq('shop',a.shop).eq('deviceId',a.deviceId)).unique();if(d&&d.sessionId===session._id)await ctx.db.patch('pushDevices',d._id,{active:false});
}});
export async function revokeSession(ctx:any,sessionId:any){for(const d of await ctx.db.query('pushDevices').withIndex('by_session',(q:any)=>q.eq('sessionId',sessionId)).collect())if(d.active)await ctx.db.patch('pushDevices',d._id,{active:false});}

export async function enqueuePurchase(ctx:any,owner:any,shop:any,transaction:any){
 if(!transaction.customerId||!['cash_sale','credit_sale'].includes(transaction.type))return;
 if(await ctx.db.query('purchaseNotifications').withIndex('by_transaction',(q:any)=>q.eq('shop',shop).eq('transactionId',transaction.id)).first())return;
 const devices=[];for(const device of await ctx.db.query('pushDevices').withIndex('by_customer',(q:any)=>q.eq('shop',shop).eq('customerId',transaction.customerId).eq('active',true)).collect())if((!process.env.FCM_TEST_DEVICE||device.deviceId===process.env.FCM_TEST_DEVICE)&&await validDevice(ctx,device))devices.push(device);
 if(!devices.length)return;
 if(!await reserveNotification(ctx,owner))return;
 const now=Date.now(),expiresAt=now+30*day,eventId=await ctx.db.insert('purchaseNotifications',{owner,shop,customerId:transaction.customerId,transactionId:transaction.id,createdAt:now,expiresAt});
 for(const device of devices){const id=await ctx.db.insert('pushDeliveries',{eventId,deviceId:device._id,tokenHash:device.tokenHash,status:'PENDING',attempts:0,dueAt:now,expiresAt});await ctx.scheduler.runAfter(0,internal.pushDelivery.dispatch,{id});}
}
export const inbox=query({args:auth,handler:async(ctx,a)=>{const {customer}=await customerSession(ctx,a.shop,a.token);const rows=await ctx.db.query('purchaseNotifications').withIndex('by_customer',q=>q.eq('shop',a.shop).eq('customerId',customer.id)).order('desc').take(20);return rows.filter(r=>r.expiresAt>Date.now()).map(r=>({id:r._id,transactionId:r.transactionId,createdAt:r.createdAt}));}});
export const resolve=query({args:{...auth,eventId:v.id('purchaseNotifications'),deviceId:v.string()},handler:async(ctx,a)=>{
 const {session,customer,store}=await customerSession(ctx,a.shop,a.token),event=await ctx.db.get('purchaseNotifications',a.eventId);
 if(!event||event.shop!==a.shop||event.owner!==store.owner||event.customerId!==customer.id||event.expiresAt<=Date.now())return null;
 const device=await ctx.db.query('pushDevices').withIndex('by_device',q=>q.eq('shop',a.shop).eq('deviceId',a.deviceId)).unique();if(!device?.active||device.sessionId!==session._id)return null;
 const transaction=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',store.owner).eq('kind','transactions').eq('recordId',event.transactionId)).unique();if(!transaction||transaction.data.customerId!==customer.id)return null;
 return {title:'مشترياتك انحفظت — '+String(store.settings.name).slice(0,60),body:'انحفظت فاتورة شراء جديدة بحسابك. افتح ديوني حتى تشوف التفاصيل.',transactionId:event.transactionId};
}});
export const claim=internalMutation({args:{id:v.id('pushDeliveries')},handler:async(ctx,{id})=>{
 if(process.env.FCM_ENABLED!=='true')return null;
 const row=await ctx.db.get('pushDeliveries',id),now=Date.now();if(!row||!['PENDING','SENDING'].includes(row.status)||row.dueAt>now||(row.status==='SENDING'&&(row.leaseUntil||0)>now))return null;
 const device=await ctx.db.get('pushDevices',row.deviceId),event=await ctx.db.get('purchaseNotifications',row.eventId);
 if(process.env.FCM_TEST_DEVICE&&device?.deviceId!==process.env.FCM_TEST_DEVICE)return null;
 if(!event||event.expiresAt<=now||!await validDevice(ctx,device)||device!.tokenHash!==row.tokenHash||device!.shop!==event.shop||device!.customerId!==event.customerId){await ctx.db.patch('pushDeliveries',id,{status:'CANCELED',reason:'ACCESS_CHANGED'});return null;}
 const transaction=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',event.owner).eq('kind','transactions').eq('recordId',event.transactionId)).unique();
 if(!transaction||transaction.data.customerId!==event.customerId){await ctx.db.patch('pushDeliveries',id,{status:'CANCELED',reason:'PURCHASE_REMOVED'});return null;}
 if(row.attempts>=4){await ctx.db.patch('pushDeliveries',id,{status:'FAILED',reason:'RETRY_LIMIT'});return null;}
 const attempt=row.attempts+1;await ctx.db.patch('pushDeliveries',id,{status:'SENDING',attempts:attempt,leaseUntil:now+60000});return {attempt,registrationToken:device!.registrationToken,tokenHash:device!.tokenHash,data:{eventId:String(event._id),shop:String(event.shop),deviceId:device!.deviceId}};
}});
export const finish=internalMutation({args:{id:v.id('pushDeliveries'),attempt:v.number(),result:v.union(v.literal('ACCEPTED'),v.literal('RETRY'),v.literal('UNREGISTERED'),v.literal('FAILED'))},handler:async(ctx,a)=>{
 const row=await ctx.db.get('pushDeliveries',a.id);if(!row||row.status!=='SENDING'||row.attempts!==a.attempt)return;
 if(a.result==='UNREGISTERED'){const device=await ctx.db.get('pushDevices',row.deviceId);if(device?.tokenHash===row.tokenHash)await ctx.db.patch('pushDevices',device._id,{active:false});}
 if(a.result==='RETRY'&&row.attempts<4){const delay=[5000,30000,120000][row.attempts-1];await ctx.db.patch('pushDeliveries',a.id,{status:'PENDING',dueAt:Date.now()+delay,leaseUntil:undefined,reason:'TEMPORARY'});await ctx.scheduler.runAfter(delay,internal.pushDelivery.dispatch,{id:a.id});return;}
 await ctx.db.patch('pushDeliveries',a.id,{status:a.result==='ACCEPTED'?'ACCEPTED':'FAILED',acceptedAt:a.result==='ACCEPTED'?Date.now():undefined,leaseUntil:undefined,reason:a.result==='ACCEPTED'?undefined:a.result});
}});
export const recover=internalMutation({args:{},handler:async(ctx)=>{
 if(process.env.FCM_ENABLED!=='true')return;
 const now=Date.now(),pending=await ctx.db.query('pushDeliveries').withIndex('by_due',q=>q.eq('status','PENDING').lte('dueAt',now)).take(100),stale=await ctx.db.query('pushDeliveries').withIndex('by_lease',q=>q.eq('status','SENDING').lte('leaseUntil',now)).take(100);
 for(const row of [...pending,...stale])await ctx.scheduler.runAfter(0,internal.pushDelivery.dispatch,{id:row._id});
}});
export const cleanup=internalMutation({args:{},handler:async(ctx)=>{
 let more=false;for(const table of ['pushDeliveries','purchaseNotifications','pushDevices'] as const){const rows=await ctx.db.query(table).withIndex('by_expiry',q=>q.lte('expiresAt',Date.now())).take(100);for(const row of rows)await ctx.db.delete(table,row._id as any);if(rows.length===100)more=true;}if(more)await ctx.scheduler.runAfter(0,internal.push.cleanup,{});
}});
