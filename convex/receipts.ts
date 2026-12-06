import {query,action,internalMutation,internalAction} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {internal} from './_generated/api';
import {owner} from './identity';
import {Ledger} from './domain.js';

const GAP=180000,LEASE=90000;
const config=(ctx:any,user:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
function phone(value:any){let n=String(value||'').trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()+-]/g,'');if(n.startsWith('00'))n=n.slice(2);if(/^07\d{9}$/.test(n))n='964'+n.slice(1);return /^[1-9]\d{7,14}$/.test(n)?n:null;}

// A token makes superseded scheduled actions harmless. Scheduling is atomic with writes.
async function wake(ctx:any,user:any,at:number){
  const c=await config(ctx,user);if(!c?.enabled||c.wakeAt!==undefined&&c.wakeAt<=at)return;
  const token=(c.wakeToken||0)+1;
  await ctx.db.patch('whatsapp',c._id,{wakeAt:at,wakeToken:token});
  await ctx.scheduler.runAt(at,internal.receipts.dispatch,{user,token});
}
export async function enqueuePayment(ctx:any,user:any,data:any,payment:any){
  const c=await config(ctx,user);if(!c?.enabled||!c.phone)return;
  if(await ctx.db.query('whatsappReceipts').withIndex('by_owner_payment',(q:any)=>q.eq('owner',user).eq('paymentId',payment.id)).unique())return;
  const customer=data.customers.find((x:any)=>x.id===payment.customerId),recipient=phone(customer?.phone);
  const amount=(payment.totalCents/100).toLocaleString('en-US',{maximumFractionDigits:2});
  const balance=(Ledger.balance({...data,transactions:data.transactions.slice(0,data.transactions.findIndex((t:any)=>t.id===payment.id)+1)},payment.customerId)/100).toLocaleString('en-US',{maximumFractionDigits:2});
  const date=new Intl.DateTimeFormat('ar-IQ',{timeZone:'Asia/Baghdad',dateStyle:'short',timeStyle:'short'}).format(new Date(payment.at));
  const currency=String(data.store.currencySymbol||'د.ع').slice(0,12);
  const text=`وصل تسديد — ${String(data.store.name).slice(0,120)}\nالزبون: ${String(customer?.name||payment.customerName).slice(0,120)}\nالمبلغ المستلم: ${amount} ${currency}\nالدين المتبقي: ${balance} ${currency}\nالتاريخ: ${date}\nرقم الوصل: ${payment.id}\nتم تسجيل التسديد بنجاح.`;
  await ctx.db.insert('whatsappReceipts',{owner:user,paymentId:payment.id,senderPhone:c.phone,recipient:recipient||'',text,status:recipient?'PENDING':'SKIPPED',createdAt:Date.now(),...(recipient?{}:{reason:'NO_CUSTOMER_PHONE',finishedAt:Date.now()})});
  if(recipient)await wake(ctx,user,Math.max(Date.now(),c.nextSendAt||0));
}
export async function cancelMissingPayments(ctx:any,user:any,data:any){
  const ids=new Set(data.transactions.filter((x:any)=>x.type==='debt_payment').map((x:any)=>x.id));
  const pending=await ctx.db.query('whatsappReceipts').withIndex('by_owner_status',(q:any)=>q.eq('owner',user).eq('status','PENDING')).collect();
  for(const row of pending)if(!ids.has(row.paymentId))await ctx.db.patch('whatsappReceipts',row._id,{status:'CANCELED',reason:'PAYMENT_REMOVED',finishedAt:Date.now()});
}
export const settings=query({args:{},handler:async(ctx)=>{
  const user=await owner(ctx),c=await config(ctx,user);
  const recent=await ctx.db.query('whatsappReceipts').withIndex('by_owner',q=>q.eq('owner',user)).order('desc').take(20);
  return {enabled:!!c?.enabled,phone:c?.phone||null,recent:recent.map(r=>({id:r._id,paymentId:r.paymentId,recipient:r.recipient,status:r.status,createdAt:r.createdAt,reason:r.reason||null}))};
}});
export const configure=internalMutation({args:{user:v.id('users'),enabled:v.boolean(),phone:v.optional(v.string())},handler:async(ctx,a)=>{
  let c=await config(ctx,a.user);
  if(c)await ctx.db.patch('whatsapp',c._id,{enabled:a.enabled,...(a.phone?{phone:a.phone}:{})});
  else await ctx.db.insert('whatsapp',{owner:a.user,enabled:a.enabled,...(a.phone?{phone:a.phone}:{})});
  if(a.enabled)await wake(ctx,a.user,Date.now());
}});
export const setEnabled=action({args:{enabled:v.boolean()},handler:async(ctx,{enabled}):Promise<void>=>{
  const user=await owner(ctx);let number:string|undefined;
  if(enabled){const r=await callBridge(user,'status',{});if(r.status!=='WORKING'||!phone(r.phone))throw new ConvexError('أكمل ربط واتساب المحل قبل تفعيل الوصولات.');number=phone(r.phone)!;}
  await ctx.runMutation(internal.receipts.configure,{user,enabled,...(number?{phone:number}:{})});
}});
async function callBridge(user:any,operation:string,data:any):Promise<any>{
  const base=process.env.WHATSAPP_BRIDGE_URL,secret=process.env.WHATSAPP_BRIDGE_SECRET;
  if(!base||!secret)throw Error('BRIDGE_NOT_CONFIGURED');
  const r=await fetch(base+'/'+operation,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({...data,merchant:user}),signal:AbortSignal.timeout(55000)});
  if(!r.ok)throw Error('BRIDGE_UNAVAILABLE');return r.json();
}
export const claim=internalMutation({args:{user:v.id('users'),token:v.number()},handler:async(ctx,{user,token}):Promise<any>=>{
  let c=await config(ctx,user);if(!c||c.wakeToken!==token||c.wakeAt===undefined)return null;
  await ctx.db.patch('whatsapp',c._id,{wakeAt:undefined});
  if(!c.enabled)return null;
  const now=Date.now();let row=c.activeReceipt?await ctx.db.get('whatsappReceipts',c.activeReceipt):null;
  if(row?.status==='SENDING'){
    if((row.attemptedAt||0)+LEASE>now){await wake(ctx,user,(row.attemptedAt||0)+LEASE);return null;}
    const payment=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','transactions').eq('recordId',row!.paymentId)).unique();
    if(!payment||payment.data.type!=='debt_payment'||row.senderPhone!==c.phone){await ctx.db.patch('whatsappReceipts',row._id,{status:'UNKNOWN',reason:'PAYMENT_CHANGED_DURING_SEND',finishedAt:now});await ctx.db.patch('whatsapp',c._id,{activeReceipt:undefined});await wake(ctx,user,now);return null;}
    // Reconcile a crashed action using the exact same durable bridge request id.
  }else{
    row=await ctx.db.query('whatsappReceipts').withIndex('by_owner_status',q=>q.eq('owner',user).eq('status','PENDING')).order('asc').first();
    if(!row){await ctx.db.patch('whatsapp',c._id,{activeReceipt:undefined});return null;}
    const payment=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',user).eq('kind','transactions').eq('recordId',row!.paymentId)).unique();
    if(!payment||payment.data.type!=='debt_payment'||row.senderPhone!==c.phone){await ctx.db.patch('whatsappReceipts',row._id,{status:'CANCELED',reason:'PAYMENT_OR_SENDER_CHANGED',finishedAt:now});await wake(ctx,user,now);return null;}
    const due=Math.max(c.nextSendAt||0,row.notBefore||0);if(due>now){await wake(ctx,user,due);return null;}
    await ctx.db.patch('whatsapp',c._id,{activeReceipt:row._id,nextSendAt:now+GAP});
  }
  await ctx.db.patch('whatsappReceipts',row._id,{status:'SENDING',attemptedAt:now});
  await wake(ctx,user,now+LEASE);return row;
}});
export const finish=internalMutation({args:{id:v.id('whatsappReceipts'),status:v.union(v.literal('ACCEPTED'),v.literal('UNKNOWN'),v.literal('WAITING')),retryAfterMs:v.optional(v.number()),reason:v.optional(v.string()),messageId:v.optional(v.string())},handler:async(ctx,a)=>{
  const row=await ctx.db.get('whatsappReceipts',a.id);if(!row||row.status!=='SENDING')return;
  const now=Date.now();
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
