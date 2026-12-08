import {internalQuery} from './_generated/server';
import {v,ConvexError} from 'convex/values';
export async function hasSubscription(ctx:any,user:any){
 const sub=await ctx.db.query('subscriptions').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
 return (sub?.expiresAt||0)>Date.now();
}
export const whatsappAllowed=hasSubscription;
export async function requirePayments(ctx:any,user:any){if(!await hasSubscription(ctx,user))throw new ConvexError('التسديد الإلكتروني من مزايا الاشتراك. خلي المحل يفعّل اشتراكه حتى تشتغل الخدمة.');}
export async function requireWhatsApp(ctx:any,user:any){if(!await whatsappAllowed(ctx,user))throw new ConvexError('الواتساب من مزايا الاشتراك. فعّل اشتراك محلك حتى تربط رقمك وتدز الوصولات تلقائيًا.');}
export const requireAccess=internalQuery({args:{user:v.id('users')},handler:async(ctx,{user})=>{await requireWhatsApp(ctx,user);return true;}});
