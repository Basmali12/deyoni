import {query,mutation,action,internalMutation,internalAction,internalQuery} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {internal} from './_generated/api';
import {owner} from './identity';
import {Ledger} from './domain.js';
import {customerSession} from './customerSecurity';
import {quotaInfo,reserveQuota,releaseQuota} from './whatsappQuota';

import {whatsappAllowed,requireWhatsApp} from './subscriptions';

const GAP=180000,LEASE=90000;
const config=(ctx:any,user:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
function phone(value:any){let n=String(value||'').trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()+-]/g,'');if(n.startsWith('00'))n=n.slice(2);if(/^07\d{9}$/.test(n))n='964'+n.slice(1);else if(/^7\d{9}$/.test(n))n='964'+n;return /^[1-9]\d{7,14}$/.test(n)?n:null;}

// A token makes superseded scheduled actions harmless. Scheduling is atomic with writes.
async function wake(ctx:any,user:any,at:number){
  const c=await config(ctx,user);if(!await whatsappAllowed(ctx,user)||!c?.enabled||!c.phone||c.wakeAt!==undefined&&c.wakeAt<=at)return;
  const token=(c.wakeToken||0)+1;
  await ctx.db.patch('whatsapp',c._id,{wakeAt:at,wakeToken:token});
  await ctx.scheduler.runAt(at,internal.receipts.dispatch,{user,token});
}
export async function enqueuePayment(ctx:any,user:any,data:any,payment:any){
  const c=await config(ctx,user);if(!c?.enabled||!await whatsappAllowed(ctx,user))return;
  if(await ctx.db.query('whatsappReceipts').withIndex('by_owner_payment',(q:any)=>q.eq('owner',user).eq('paymentId',payment.id)).unique())return;
  const customer=data.customers.find((x:any)=>x.id===payment.customerId),recipient=phone(customer?.phone);
  if(!recipient)throw new ConvexError('ضيف رقم واتساب صحيح للزبون قبل تثبيت التسديد حتى يوصله الوصل.');
  const amount=(payment.totalCents/100).toLocaleString('en-US',{maximumFractionDigits:2});
  const balance=(Ledger.balance({...data,transactions:data.transactions.slice(0,data.transactions.findIndex((t:any)=>t.id===payment.id)+1)},payment.customerId)/100).toLocaleString('en-US',{maximumFractionDigits:2});
  const date=new Intl.DateTimeFormat('ar-IQ',{timeZone:'Asia/Baghdad',dateStyle:'short',timeStyle:'short'}).format(new Date(payment.at));
  const currency=String(data.store.currencySymbol||'د.ع').slice(0,12);
  const text=`وصل تسديد — ${String(data.store.name).slice(0,120)}\nالزبون: ${String(customer?.name||payment.customerName).slice(0,120)}\nالمبلغ اللي استلمته: ${amount} ${currency}\nالدين الباقي: ${balance} ${currency}\nالتاريخ: ${date}\nرقم الوصل: ${payment.id}\nتم تسجيل التسديد بنجاح.`;
  await ctx.db.insert('whatsappReceipts',{owner:user,paymentId:payment.id,senderPhone:c.phone||'',recipient:recipient||'',text,status:recipient?'PENDING':'SKIPPED',createdAt:Date.now(),...(recipient?{}:{reason:'NO_CUSTOMER_PHONE',finishedAt:Date.now()})});
  if(recipient)await wake(ctx,user,Math.max(Date.now(),c.nextSendAt||0));
}
export async function cancelMissingPayments(ctx:any,user:any,data:any){
  const ids=new Set(data.transactions.filter((x:any)=>x.type==='debt_payment').map((x:any)=>x.id));
  const pending=await ctx.db.query('whatsappReceipts').withIndex('by_owner_status',(q:any)=>q.eq('owner',user).eq('status','PENDING')).collect();
  for(const row of pending)if(!ids.has(row.sourcePaymentId||row.paymentId))await ctx.db.patch('whatsappReceipts',row._id,{status:'CANCELED',reason:'PAYMENT_REMOVED',finishedAt:Date.now()});
}
export const settings=query({args:{},handler:async(ctx)=>{
  const user=await owner(ctx),c=await config(ctx,user);
  const recent=await ctx.db.query('whatsappReceipts').withIndex('by_owner',q=>q.eq('owner',user)).order('desc').take(20);
  return {enabled:!!c?.enabled,ready:!!c?.phone,phone:c?.phone||null,recent:recent.map(r=>({id:r._id,paymentId:r.sourcePaymentId||r.paymentId,kind:r.kind||'PAYMENT',recipient:r.recipient,status:r.status,createdAt:r.createdAt,notBefore:r.notBefore||null,reason:r.reason||null}))};
}});
export const configure=internalMutation({args:{user:v.id('users'),enabled:v.boolean(),phone:v.optional(v.string())},handler:async(ctx,a)=>{
  if(a.enabled)await requireWhatsApp(ctx,a.user);
  let c=await config(ctx,a.user);
  if(c)await ctx.db.patch('whatsapp',c._id,{enabled:a.enabled,...(a.phone?{phone:a.phone}:{})});
  else await ctx.db.insert('whatsapp',{owner:a.user,enabled:a.enabled,...(a.phone?{phone:a.phone}:{})});
  if(a.enabled){if(a.phone)await bindWaiting(ctx,a.user,a.phone);await wake(ctx,a.user,Date.now());}
}});
// Registration allocates no WhatsApp resources. Linking binds only explicitly enabled receipt settings.
async function bindWaiting(ctx:any,user:any,number:string){
 const rows=await ctx.db.query('whatsappReceipts').withIndex('by_owner_sender_status',(q:any)=>q.eq('owner',user).eq('senderPhone','').eq('status','PENDING')).take(50);
 for(const row of rows)await ctx.db.patch('whatsappReceipts',row._id,{senderPhone:number});
 if(rows.length===50)await ctx.scheduler.runAfter(0,internal.receipts.bindWaitingBatch,{user,phone:number});
}
export const bindWaitingBatch=internalMutation({args:{user:v.id('users'),phone:v.string()},handler:async(ctx,a)=>{const c=await config(ctx,a.user);if(c?.enabled&&c.phone===a.phone){await bindWaiting(ctx,a.user,a.phone);await wake(ctx,a.user,Date.now());}}});
export const enableAfterLink=internalMutation({args:{user:v.id('users'),phone:v.string()},handler:async(ctx,a)=>{
 const number=phone(a.phone);if(!number)throw new ConvexError('رقم واتساب المحل مو صحيح.');
 const c=await config(ctx,a.user);if(c){if(c.enabled&&c.phone!==number){await ctx.db.patch('whatsapp',c._id,{phone:number});await bindWaiting(ctx,a.user,number);await wake(ctx,a.user,Date.now());}return;}
 // Linking cannot opt a merchant into receipts; the merchant enables the feature explicitly.
}});
export const activationEnabled=internalQuery({args:{user:v.id('users')},handler:async(ctx,a)=>!!(await config(ctx,a.user))?.enabled});
export const setEnabled=action({args:{enabled:v.boolean()},handler:async(ctx,{enabled}):Promise<void>=>{
  const user=await owner(ctx);
  await ctx.runMutation(internal.receipts.configure,{user,enabled});
}});
export const resume=internalMutation({args:{user:v.id('users')},handler:async(ctx,{user})=>{await wake(ctx,user,Date.now());}});
async function callBridge(user:any,operation:string,data:any):Promise<any>{
  const base=process.env.WHATSAPP_BRIDGE_URL?.trim(),secret=process.env.WHATSAPP_BRIDGE_SECRET?.trim();
  if(!base||!secret)throw Error('BRIDGE_NOT_CONFIGURED');
  const r=await fetch(base+'/'+operation,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({...data,merchant:user}),signal:AbortSignal.timeout(55000)});
  if(!r.ok)throw Error('BRIDGE_UNAVAILABLE');return r.json();
}
export const claim=internalMutation({args:{user:v.id('users'),token:v.number()},handler:async(ctx,{user,token}):Promise<any>=>{
  let c=await config(ctx,user);if(!c||c.wakeToken!==token||c.wakeAt===undefined)return null;
  await ctx.db.patch('whatsapp',c._id,{wakeAt:undefined});
  if(!c.enabled||!await whatsappAllowed(ctx,user))return null;
  const now=Date.now();let row=c.activeReceipt?await ctx.db.get('whatsappReceipts',c.activeReceipt):null;
  if(row?.status==='SENDING'){
    if((row.attemptedAt||0)+LEASE>now){await wake(ctx,user,(row.attemptedAt||0)+LEASE);return null;}
    const payment=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','transactions').eq('recordId',row!.sourcePaymentId||row!.paymentId)).unique();
    if(!payment||payment.data.type!=='debt_payment'||row.senderPhone!==c.phone){await ctx.db.patch('whatsappReceipts',row._id,{status:'UNKNOWN',reason:'PAYMENT_CHANGED_DURING_SEND',finishedAt:now});await ctx.db.patch('whatsapp',c._id,{activeReceipt:undefined});await wake(ctx,user,now);return null;}
    // Reconcile a crashed action using the exact same durable bridge request id.
  }else{
    row=await ctx.db.query('whatsappReceipts').withIndex('by_owner_due',q=>q.eq('owner',user).eq('status','PENDING').lte('notBefore',now)).order('asc').first();
    if(!row){await ctx.db.patch('whatsapp',c._id,{activeReceipt:undefined});const next=await ctx.db.query('whatsappReceipts').withIndex('by_owner_due',q=>q.eq('owner',user).eq('status','PENDING')).order('asc').first();if(next)await wake(ctx,user,Math.max(next.notBefore||now,c.nextSendAt||0));return null;}
    const payment=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','transactions').eq('recordId',row!.sourcePaymentId||row!.paymentId)).unique();
    if(!payment||payment.data.type!=='debt_payment'||row.senderPhone!==c.phone){await ctx.db.patch('whatsappReceipts',row._id,{status:'CANCELED',reason:'PAYMENT_OR_SENDER_CHANGED',finishedAt:now});await wake(ctx,user,now);return null;}
    const due=Math.max(c.nextSendAt||0,row.notBefore||0);if(due>now){await wake(ctx,user,due);return null;}
    const retryAt=await reserveQuota(ctx,row.senderPhone,row.recipient,row._id);
    if(retryAt){await ctx.db.patch('whatsappReceipts',row._id,{notBefore:retryAt,reason:'RECIPIENT_LIMIT'});await wake(ctx,user,now);return null;}
    await ctx.db.patch('whatsapp',c._id,{activeReceipt:row._id,nextSendAt:now+GAP});
  }
  await ctx.db.patch('whatsappReceipts',row._id,{status:'SENDING',attemptedAt:now});
  await wake(ctx,user,now+LEASE);return row;
}});
export const finish=internalMutation({args:{id:v.id('whatsappReceipts'),status:v.union(v.literal('ACCEPTED'),v.literal('UNKNOWN'),v.literal('WAITING')),retryAfterMs:v.optional(v.number()),reason:v.optional(v.string()),messageId:v.optional(v.string())},handler:async(ctx,a)=>{
  const row=await ctx.db.get('whatsappReceipts',a.id);if(!row||row.status!=='SENDING')return;
  const now=Date.now();
  if(a.status==='WAITING'&&['NOT_LINKED','RATE_LIMIT'].includes(a.reason||''))await releaseQuota(ctx,row.senderPhone,row.recipient,row._id);
  await ctx.db.patch('whatsappReceipts',row._id,a.status==='WAITING'?{status:'PENDING',notBefore:now+Math.max(10000,Math.min(a.retryAfterMs||30000,600000)),reason:a.reason||'WAITING'}:{status:a.status,finishedAt:now,messageId:a.messageId||'',reason:a.reason});
  const c=await config(ctx,row.owner);if(c?.activeReceipt===row._id)await ctx.db.patch('whatsapp',c._id,{activeReceipt:undefined});
  if(c?.enabled)await wake(ctx,row.owner,Math.max(now,c.nextSendAt||0));
}});
export const dispatch=internalAction({args:{user:v.id('users'),token:v.number()},handler:async(ctx,a):Promise<void>=>{
  const row=await ctx.runMutation(internal.receipts.claim,a);if(!row)return;
  let result:any;
  try{result=await callBridge(a.user,'receipt',{recipient:row.recipient,senderPhone:row.senderPhone,text:row.text,requestId:'receipt-'+row._id});}
  catch{result={status:'WAITING',retryAfterMs:30000,reason:'BRIDGE_UNAVAILABLE'};}
  const status=['ACCEPTED','UNKNOWN','WAITING'].includes(result.status)?result.status:'UNKNOWN';
  await ctx.runMutation(internal.receipts.finish,{id:row._id,status,...(typeof result.retryAfterMs==='number'?{retryAfterMs:result.retryAfterMs}:{}),...(result.reason?{reason:String(result.reason).slice(0,100)}:{}),...(result.messageId?{messageId:String(result.messageId).slice(0,200)}:{})});
}});
// Recovers actions that failed before claiming their scheduled work. This is a batch, not a merchant cap.
export const recover=internalMutation({args:{},handler:async(ctx)=>{
  const due=await ctx.db.query('whatsapp').withIndex('by_wake',q=>q.gt('wakeAt',0).lte('wakeAt',Date.now()-LEASE)).take(100);
  for(const c of due){await ctx.db.patch('whatsapp',c._id,{wakeAt:undefined});if(c.enabled)await wake(ctx,c.owner,Date.now());}
  if(due.length===100)await ctx.scheduler.runAfter(0,internal.receipts.recover,{});
}});

async function paymentForCustomer(ctx:any,s:any,paymentId:string){
 const row=await ctx.db.query('records').withIndex('by_owner_kind_id',(q:any)=>q.eq('owner',s.store.owner).eq('kind','transactions').eq('recordId',paymentId)).unique();
 if(!row||row.data.type!=='debt_payment'||row.data.customerId!==s.customer.id)throw new ConvexError('هالتسديد مو تابع لحسابك.');return row;
}
export const reminderInfo=query({args:{shop:v.id('stores'),token:v.string(),paymentId:v.string()},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token);await paymentForCustomer(ctx,s,a.paymentId);
 const c=await config(ctx,s.store.owner),recipient=phone(s.customer.phone),r=await ctx.db.query('whatsappReminders').withIndex('by_shop_customer_payment',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('paymentId',a.paymentId)).unique();
 const receipt=r?.receiptId?await ctx.db.get('whatsappReceipts',r.receiptId):null;
 return {enabled:!!c?.enabled&&!!recipient&&await whatsappAllowed(ctx,s.store.owner),requestCount:r?.requestCount||0,status:r?.status||null,receiptStatus:receipt?.status||null,availableAt:receipt?.notBefore||null,quota:c?.phone&&recipient?await quotaInfo(ctx,c.phone,recipient):{used:0,limit:2,availableAt:null}};
}});
export const requestReminder=mutation({args:{shop:v.id('stores'),token:v.string(),paymentId:v.string(),clientId:v.string()},handler:async(ctx,a)=>{
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(a.clientId))throw new ConvexError('طلب التذكير مو صحيح.');
 const s=await customerSession(ctx,a.shop,a.token),payment=await paymentForCustomer(ctx,s,a.paymentId),c=await config(ctx,s.store.owner);
 await requireWhatsApp(ctx,s.store.owner);
 if(!c?.enabled||!c.phone||!phone(s.customer.phone))throw new ConvexError('خلي المحل يربط واتساب ويضيف رقمك حتى يگدر يدزلك التذكير.');
 const payments=await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',s.store.owner).eq('kind','transactions')).collect();
 const latest=payments.filter(r=>r.data.type==='debt_payment'&&r.data.customerId===s.customer.id).sort((a,b)=>b.position-a.position)[0];if(latest?._id!==payment._id)throw new ConvexError('أكو تسديد أحدث. افتح آخر تسديد واطلب التذكير من عنده.');
 const old=await ctx.db.query('whatsappReminders').withIndex('by_shop_customer_payment',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('paymentId',a.paymentId)).unique();
 if(old?.lastClientId===a.clientId)return {id:old._id};
 if(old?.status==='QUEUED'&&old.receiptId){const r=await ctx.db.get('whatsappReceipts',old.receiptId);if(r&&['PENDING','SENDING'].includes(r.status))throw new ConvexError('تذكيرك بعده بالطابور. ما تحتاج تطلبه مرة ثانية.');}
 if(old&&Date.now()-old.lastRequestedAt<30000)throw new ConvexError('طلبك وصل. انتظر نص دقيقة قبل لا تعيده.');
 const data={owner:s.store.owner,shop:a.shop,customerId:s.customer.id,customerName:s.customer.name,paymentId:a.paymentId,requestCount:(old?.requestCount||0)+1,lastClientId:a.clientId,requestedAt:old?.requestedAt||Date.now(),lastRequestedAt:Date.now(),status:'PENDING' as const};
 if(old){await ctx.db.replace('whatsappReminders',old._id,data);return {id:old._id};}return {id:await ctx.db.insert('whatsappReminders',data)};
}});
export async function pendingReminders(ctx:any,user:any){
 const rows=await ctx.db.query('whatsappReminders').withIndex('by_owner_status',(q:any)=>q.eq('owner',user).eq('status','PENDING')).order('desc').take(10),c=await config(ctx,user);
 return Promise.all(rows.map(async(r:any)=>{const customer=await ctx.db.query('records').withIndex('by_owner_kind_id',(q:any)=>q.eq('owner',user).eq('kind','customers').eq('recordId',r.customerId)).unique(),recipient=phone(customer?.data.phone);return {id:r._id,customerName:r.customerName,paymentId:r.paymentId,requestCount:r.requestCount,lastRequestedAt:r.lastRequestedAt,quota:c?.phone&&recipient?await quotaInfo(ctx,c.phone,recipient):{used:0,limit:2,availableAt:null}};}));
}
export const sendReminder=mutation({args:{id:v.id('whatsappReminders')},handler:async(ctx,a)=>{
 const user=await owner(ctx);await requireWhatsApp(ctx,user);const r=await ctx.db.get('whatsappReminders',a.id);if(!r||r.owner!==user)throw new ConvexError('طلب التذكير مو إلك.');if(r.status==='QUEUED')return {id:r.receiptId};
 const c=await config(ctx,user);if(!c?.enabled||!c.phone)throw new ConvexError('اربط واتساب وفعّل الوصولات بالأول.');
 const customer=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','customers').eq('recordId',r.customerId)).unique(),recipient=phone(customer?.data.phone);
 const payment=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','transactions').eq('recordId',r.paymentId)).unique();
 if(!customer||customer.data.archived||!recipient||!payment||payment.data.type!=='debt_payment'||payment.data.customerId!==r.customerId)throw new ConvexError('راجع حساب الزبون ورقمه والتسديد قبل الإرسال.');
 const store=await ctx.db.query('stores').withIndex('by_owner',q=>q.eq('owner',user)).unique();
 const text=`تذكير بوصل التسديد — ${String(store?.settings.name||'المحل').slice(0,120)}\nالزبون: ${String(customer.data.name).slice(0,120)}\nالمبلغ المسدّد: ${(payment.data.totalCents/100).toLocaleString('en-US')} د.ع\nرقم الوصل: ${r.paymentId}\nهذا تذكير حسب طلبك، مو تسديد جديد.`;
 const id=await ctx.db.insert('whatsappReceipts',{owner:user,paymentId:'reminder-'+r._id+'-'+r.requestCount,sourcePaymentId:r.paymentId,kind:'REMINDER',senderPhone:c.phone,recipient,text,status:'PENDING',createdAt:Date.now()});
 await ctx.db.patch('whatsappReminders',r._id,{status:'QUEUED',receiptId:id});await wake(ctx,user,Math.max(Date.now(),c.nextSendAt||0));return {id};
}});
