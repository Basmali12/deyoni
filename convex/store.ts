import { mutation,query } from './_generated/server';
import { v,ConvexError } from 'convex/values';
import { BackupData,Ledger } from './domain.js';
import {owner} from './identity';
import {enqueuePayment,cancelMissingPayments} from './receipts';
import {syncAccess} from './customerPortal';
import {enqueuePurchase} from './push';
import {hasSubscription} from './subscriptions';
export {owner} from './identity';

const kinds=['categories','products','customers','transactions'] as const;
export const snapshot=query({args:{},handler:async(ctx)=>{
  const user=await owner(ctx);
  const store=await ctx.db.query('stores').withIndex('by_owner',q=>q.eq('owner',user)).unique();
  if(!store)return null;
  const result:any={version:1,store:store.settings,accountingEpoch:store.accountingEpoch??0,cart:[],drafts:{},ui:{category:'الكل',search:''}};
  for(const kind of kinds)result[kind]=(await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',user).eq('kind',kind)).collect()).sort((a,b)=>a.position-b.position).map(r=>r.data);
  return {revision:store.revision,data:result};
}});
export const initialize=mutation({args:{},handler:async(ctx)=>{
  const user=await owner(ctx);const existing=await ctx.db.query('stores').withIndex('by_owner',q=>q.eq('owner',user)).unique();
  if(!existing)await ctx.db.insert('stores',{owner:user,revision:0,settings:{name:'متجري',currency:'IQD',currencySymbol:'د.ع',contact:''}});
}});
export const save=mutation({args:{expectedRevision:v.number(),data:v.any(),restore:v.optional(v.boolean())},handler:async(ctx,args)=>{
  const user=await owner(ctx);const store=await ctx.db.query('stores').withIndex('by_owner',q=>q.eq('owner',user)).unique();
  if(!store||store.revision!==args.expectedRevision)throw new ConvexError('تغيّرت البيانات من جهاز ثاني. حدّث الصفحة وراجع العملية قبل إعادة المحاولة.');
  const data=args.data;
  for(const product of data.products??[]){
    if(product.imageData)throw new ConvexError('صور المنتجات تنحفظ بـ Google Drive فقط.');
    if(product.imageStorageId){const image=await ctx.db.query('productImages').withIndex('by_owner_file',q=>q.eq('owner',user).eq('fileId',product.imageStorageId)).unique();if(!image)throw new ConvexError('الصورة مو تابعة لحسابك.');}
    product.imageUrl='';
  }
  data.customers=Ledger.customerCodes(data.customers);
  BackupData.validate(data);
  const subscribed=await hasSubscription(ctx,user);
  const newPayments:any[]=[];let catalogChanged=false;const categoryNames=new Map(data.categories.map((c:any)=>[c.id,c.name]));
  for(const kind of kinds){
    const old=await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',user).eq('kind',kind)).collect();
    const limit=kind==='customers'?50:kind==='products'?50:Infinity;
    if(!subscribed&&data[kind].length>limit){const ids=new Set(old.map(r=>r.recordId));if(data[kind].some((r:any)=>!ids.has(r.id)))throw new ConvexError(kind==='customers'?'وصلت حد الحساب العادي: ٥٠ زبون. فعّل الاشتراك حتى تضيف زبائن أكثر.':'وصلت حد الحساب العادي: ٥٠ مادة. فعّل الاشتراك حتى تضيف مواد أكثر.');}
    const existing=new Map(old.map(r=>[r.recordId,r]));
    for(const [position,record] of data[kind].entries()){
      const previous=existing.get(record.id);existing.delete(record.id);
      const changed=!previous||previous.position!==position||JSON.stringify(previous.data)!==JSON.stringify(record);if(changed&&['products','categories'].includes(kind))catalogChanged=true;const fields=kind==='products'?{catalogCategory:record.categoryId||'',catalogSearch:String(record.name),catalogCategoryName:String(categoryNames.get(record.categoryId)||'بدون تصنيف')}:{};
      if(previous){if(changed||(kind==='products'&&(previous.catalogSearch!==fields.catalogSearch||previous.catalogCategoryName!==fields.catalogCategoryName||previous.catalogCategory!==fields.catalogCategory)))await ctx.db.patch('records',previous._id,{data:record,position,...fields});}
      else {await ctx.db.insert('records',{owner:user,kind,recordId:record.id,data:record,position,...fields});if(kind==='transactions'&&!args.restore){if(record.type==='debt_payment')newPayments.push(record);if(['cash_sale','credit_sale'].includes(record.type))await enqueuePurchase(ctx,user,store._id,record);}}
    }
    for(const record of existing.values()){if(['products','categories'].includes(kind))catalogChanged=true;await ctx.db.delete('records',record._id);}
  }
  await ctx.db.patch('stores',store._id,{settings:data.store,accountingEpoch:data.accountingEpoch??0,revision:store.revision+1,...(catalogChanged?{catalogVersion:(store.catalogVersion||0)+1}:{})});
  await cancelMissingPayments(ctx,user,data);
  for(const payment of newPayments)await enqueuePayment(ctx,user,data,payment);
  await syncAccess(ctx,user,data.customers);
  return store.revision+1;
}});
