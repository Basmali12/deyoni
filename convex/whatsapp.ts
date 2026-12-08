import {action,internalQuery} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {owner} from './store';
import {internal} from './_generated/api';

export function normalizePhone(value:string){let n=value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()+-]/g,'');if(n.startsWith('00'))n=n.slice(2);if(/^07\d{9}$/.test(n))n='964'+n.slice(1);else if(/^7\d{9}$/.test(n))n='964'+n;if(!/^[1-9]\d{7,14}$/.test(n))throw new ConvexError('اكتب رقم صحيح ويا رمز الدولة، مثل +9647XXXXXXXXX.');return n;}
async function bridge(ctx:any,operation:string,data:any={}):Promise<any>{
  const merchant=await owner(ctx),base=process.env.WHATSAPP_BRIDGE_URL?.trim(),secret=process.env.WHATSAPP_BRIDGE_SECRET?.trim();
  await ctx.runQuery(internal.subscriptions.requireAccess,{user:merchant});
  if(!base||!secret)throw new ConvexError('خدمة واتساب غير مهيأة لهذا الإصدار بعد.');
  if(['activate','pair','qr'].includes(operation)&&!await ctx.runQuery(internal.receipts.activationEnabled,{user:merchant}))throw new ConvexError('فعّل إرسال الوصولات التلقائية بالأول، وبعدين اربط واتساب محلك.');
  let r:Response;try{r=await fetch(base+'/'+operation,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({...data,merchant}),signal:AbortSignal.timeout(55000)});}catch{throw new ConvexError('انقطع الاتصال بخدمة واتساب. لا تعيد الإرسال إذا كانت نتيجة التجربة مو معروفة.');}
  const result=await r.json();if(!r.ok)throw new ConvexError(result.error||'ما گدرنا نتصل بواتساب.');
  if(result.status==='WORKING'&&result.phone)await ctx.runMutation(internal.receipts.enableAfterLink,{user:merchant,phone:normalizePhone(result.phone)});
  return result;
}
export const status=action({args:{},handler:async(ctx)=>bridge(ctx,'status')});
export const activate=action({args:{phone:v.string(),relink:v.optional(v.boolean())},handler:async(ctx,a)=>bridge(ctx,'activate',{phone:normalizePhone(a.phone),relink:a.relink===true})});
export const pair=action({args:{phone:v.string()},handler:async(ctx,a)=>bridge(ctx,'pair',{phone:normalizePhone(a.phone)})});
export const qr=action({args:{},handler:async(ctx)=>bridge(ctx,'qr')});
export const storeName=internalQuery({args:{user:v.id('users')},handler:async(ctx,a)=>(await ctx.db.query('stores').withIndex('by_owner',q=>q.eq('owner',a.user)).unique())?.settings.name||'متجري'});
export const test=action({args:{recipient:v.string(),requestId:v.string()},handler:async(ctx,a):Promise<any>=>{
  const user=await owner(ctx),recipient=normalizePhone(a.recipient);if(!/^[a-zA-Z0-9-]{16,80}$/.test(a.requestId))throw new ConvexError('طلب تجربة مو صالح.');
  const name:string=await ctx.runQuery(internal.whatsapp.storeName,{user});
  return bridge(ctx,'test',{recipient,requestId:a.requestId,text:'رسالة تجربة من '+name+'. تم ربط واتساب بنظام ديوني بنجاح. هذه رسالة اختبار فقط.'});
}});
