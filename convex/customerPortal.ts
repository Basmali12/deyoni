import {hasSubscription,requirePayments} from './subscriptions';
import {action,query,mutation,internalAction,internalQuery,internalMutation} from './_generated/server';
import {v,ConvexError} from 'convex/values';
import {internal} from './_generated/api';
import {owner} from './identity';
import {hash,randomHex,normalizeCode,encrypt,decrypt,customerSession} from './customerSecurity';
import {Ledger} from './domain.js';
import {releaseAsset} from './driveAssets';
import {uploadProof,removeProof,readProof} from './proofDrive';
import {access as driveAccess} from './drive';
import {enqueuePayment,pendingReminders} from './receipts';
import {revokeSession} from './push';

const getStore=(ctx:any,user:any)=>ctx.db.query('stores').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
const getCustomer=(ctx:any,user:any,id:string)=>ctx.db.query('records').withIndex('by_owner_kind_id',(q:any)=>q.eq('owner',user).eq('kind','customers').eq('recordId',id)).unique();
const paymentConfig=(ctx:any,user:any)=>ctx.db.query('electronicPayments').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
async function ledger(ctx:any,user:any){const rows=await ctx.db.query('records').withIndex('by_owner_kind',(q:any)=>q.eq('owner',user).eq('kind','transactions')).collect();return rows.sort((a:any,b:any)=>a.position-b.position);}
const requestView=(r:any)=>({id:r._id,amountIqd:r.amountIqd,reference:r.reference,status:r.status,createdAt:r.createdAt,reviewedAt:r.reviewedAt??null,reason:r.reason??'',paymentId:r.paymentId??null});

export const credential=internalQuery({args:{user:v.id('users'),customerId:v.string()},handler:async(ctx,a)=>{
 const store=await getStore(ctx,a.user),customer=await getCustomer(ctx,a.user,a.customerId);if(!store||!customer||customer.data.archived)throw new ConvexError('الزبون مو موجود أو متوقف.');
 const access=await ctx.db.query('customerAccess').withIndex('by_owner_customer',q=>q.eq('owner',a.user).eq('customerId',a.customerId)).unique();return {shop:store._id,access};
}});
export const putCredential=internalMutation({args:{user:v.id('users'),customerId:v.string(),codeHash:v.string(),encryptedCode:v.string(),expectedVersion:v.number(),reset:v.boolean()},handler:async(ctx,a)=>{
 const store=await getStore(ctx,a.user),customer=await getCustomer(ctx,a.user,a.customerId);if(!store||!customer||customer.data.archived)throw new ConvexError('الزبون مو موجود أو متوقف.');
 const old=await ctx.db.query('customerAccess').withIndex('by_owner_customer',q=>q.eq('owner',a.user).eq('customerId',a.customerId)).unique();
 if(old&&!a.reset&&!old.disabled)return old;
 if((old?.version||0)!==a.expectedVersion)throw new ConvexError('تغيّر الرمز. افتح بيانات الدخول من جديد.');
 if(await ctx.db.query('customerAccess').withIndex('by_shop_hash',q=>q.eq('shop',store._id).eq('codeHash',a.codeHash)).first())return null;
 const value={owner:a.user,shop:store._id,customerId:a.customerId,codeHash:a.codeHash,encryptedCode:a.encryptedCode,version:(old?.version||0)+1,disabled:false};
 if(old){await ctx.db.replace('customerAccess',old._id,value);return {...value,_id:old._id};}
 const id=await ctx.db.insert('customerAccess',value);return {...value,_id:id};
}});
async function ensureCode(ctx:any,user:any,customerId:string,reset=false):Promise<any>{
 const {shop,access}=await ctx.runQuery(internal.customerPortal.credential,{user,customerId});
 if(access&&!access.disabled&&!reset)return {shop,code:await decrypt(access.encryptedCode,shop+':'+customerId)};
 for(let tries=0;tries<5;tries++){
  const code=randomHex(12).toUpperCase();
  const saved=await ctx.runMutation(internal.customerPortal.putCredential,{user,customerId,reset,expectedVersion:access?.version||0,codeHash:await hash(shop+'|'+code),encryptedCode:await encrypt(code,shop+':'+customerId)});
  if(saved)return {shop,code:await decrypt(saved.encryptedCode,shop+':'+customerId)};
 }
 throw new ConvexError('ما گدرنا نسوّي الرمز. جرّب من جديد.');
}
export const provision=internalAction({args:{user:v.id('users'),customerId:v.string()},handler:async(ctx,a):Promise<void>=>{await ensureCode(ctx,a.user,a.customerId);}});
export const merchantAccess=action({args:{customerId:v.string(),reset:v.optional(v.boolean())},handler:async(ctx,a):Promise<any>=>ensureCode(ctx,await owner(ctx),a.customerId,!!a.reset)});
export async function syncAccess(ctx:any,user:any,customers:any[]){
 const current=await ctx.db.query('customerAccess').withIndex('by_owner_customer',(q:any)=>q.eq('owner',user)).collect();
 const valid=new Set(customers.filter(c=>!c.archived).map(c=>c.id));
 for(const row of current)if(!valid.has(row.customerId)&&!row.disabled)await ctx.db.patch('customerAccess',row._id,{disabled:true,version:row.version+1});
 for(const customer of customers.filter(c=>!c.archived))if(!current.some((row:any)=>row.customerId===customer.id&&!row.disabled))await ctx.scheduler.runAfter(0,internal.customerPortal.provision,{user,customerId:customer.id});
}
export const shopInfo=query({args:{shop:v.string()},handler:async(ctx,{shop})=>{const id=ctx.db.normalizeId('stores',shop);if(!id)return null;const store=await ctx.db.get('stores',id);return store?{id,name:String(store.settings.name).slice(0,120)}:null;}});
export const authenticate=internalMutation({args:{shop:v.id('stores'),codeHash:v.string(),tokenHash:v.string()},handler:async(ctx,a)=>{
 const now=Date.now();let rate=await ctx.db.query('customerLoginLimits').withIndex('by_shop',q=>q.eq('shop',a.shop)).unique();
 if(rate&&now-rate.window<60000&&rate.count>=120)return {error:'حاولت هواي مرات. انتظر دقيقة وجرب.'};
 if(rate)await ctx.db.patch('customerLoginLimits',rate._id,now-rate.window>=60000?{window:now,count:1}:{count:rate.count+1});else await ctx.db.insert('customerLoginLimits',{shop:a.shop,window:now,count:1});
 const access=await ctx.db.query('customerAccess').withIndex('by_shop_hash',q=>q.eq('shop',a.shop).eq('codeHash',a.codeHash)).unique();
 if(!access||access.disabled)return {error:'رمز الدخول مو صحيح لهذا المحل.'};
 const c=await getCustomer(ctx,access.owner,access.customerId);if(!c||c.data.archived)return {error:'حساب الزبون متوقف. راجع المحل.'};
 const expiresAt=now+30*86400000;
 await ctx.db.insert('customerSessions',{shop:a.shop,customerId:access.customerId,accessId:access._id,version:access.version,tokenHash:a.tokenHash,expiresAt});return {expiresAt};
}});
export const login=action({args:{shop:v.id('stores'),code:v.string()},handler:async(ctx,a):Promise<any>=>{
 const code=normalizeCode(a.code);if(!/^[A-F0-9]{24}$/.test(code))throw new ConvexError('اكتب رمز الدخول الكامل الذي أعطاك إياه المحل.');
 const token=randomHex();const result=await ctx.runMutation(internal.customerPortal.authenticate,{shop:a.shop,codeHash:await hash(a.shop+'|'+code),tokenHash:await hash(token)});
 if(result.error)throw new ConvexError(result.error);return {token,expiresAt:result.expiresAt};
}});
export const logout=mutation({args:{shop:v.id('stores'),token:v.string()},handler:async(ctx,a)=>{const {session}=await customerSession(ctx,a.shop,a.token);await revokeSession(ctx,session._id);await ctx.db.delete('customerSessions',session._id);}});
export const sessionData=internalQuery({args:{shop:v.id('stores'),token:v.string()},handler:async(ctx,a)=>customerSession(ctx,a.shop,a.token)});
export const sessionStatus=query({args:{shop:v.id('stores'),token:v.string()},handler:async(ctx,a)=>{const s=await customerSession(ctx,a.shop,a.token);return {name:s.customer.name,expiresAt:s.session.expiresAt};}});
export const account=query({args:{shop:v.id('stores'),token:v.string()},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token),rows=await ledger(ctx,s.store.owner),transactions=rows.map((r:any)=>r.data).filter((t:any)=>t.customerId===s.customer.id);
 const config=await paymentConfig(ctx,s.store.owner);

 return {name:s.customer.name,storeName:s.store.settings.name,balanceIqd:Ledger.balance({transactions},s.customer.id)/100,expiresAt:s.session.expiresAt,transactions:transactions.map((t:any)=>({id:t.id,type:t.type,at:t.at,amountIqd:t.totalCents/100,lines:(t.lines||[]).map((l:any)=>({name:l.name,quantity:l.quantity,totalIqd:l.totalCents/100}))})),payments:!await hasSubscription(ctx,s.store.owner)?{enabled:false,locked:true,masterNumber:'',cardholderName:'',terms:''}:config?.enabled&&config.cardholderName?.trim()?{enabled:true,cardholderName:config.cardholderName,masterNumber:config.masterNumber,terms:config.terms,referenceMode:config.referenceMode||'optional'}:{enabled:false,notReady:!!config?.enabled}};
}});
export const products=query({args:{shop:v.id('stores'),token:v.string()},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token);
 const rows=await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',s.store.owner).eq('kind','products')).collect();
 const categories=await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',s.store.owner).eq('kind','categories')).collect();const names=new Map(categories.map(r=>[r.recordId,r.data.name]));
 return rows.sort((a,b)=>a.position-b.position).map(r=>({id:r.recordId,name:r.data.name,priceIqd:r.data.price,hasImage:!!r.data.imageStorageId,quantity:Math.max(0,Number(r.data.quantity)||0),categoryId:r.data.categoryId||'',category:names.get(r.data.categoryId)||'بدون تصنيف'}));
}});
export const productFile=internalQuery({args:{shop:v.id('stores'),token:v.string(),productId:v.string(),expectedFileId:v.optional(v.string())},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token);const product=await ctx.db.query('records').withIndex('by_owner_kind_id',q=>q.eq('owner',s.store.owner).eq('kind','products').eq('recordId',a.productId)).unique();
 if(a.expectedFileId&&product?.data.imageStorageId!==a.expectedFileId)throw new ConvexError('تغيّرت صورة المنتج. حدّث المنتجات.');
 if(!product?.data.imageStorageId)throw new ConvexError('الصورة مو متوفرة.');
 const owned=await ctx.db.query('productImages').withIndex('by_owner_file',q=>q.eq('owner',s.store.owner).eq('fileId',product.data.imageStorageId)).first();if(!owned)throw new ConvexError('الصورة مو متوفرة.');return {owner:s.store.owner,fileId:owned.fileId};
}});
export const productImage=action({args:{shop:v.id('stores'),token:v.string(),productId:v.string(),expectedFileId:v.optional(v.string())},handler:async(ctx,a):Promise<string>=>{
 const p=await ctx.runQuery(internal.customerPortal.productFile,a);const {token}=await driveAccess(ctx,p.owner);
 const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(p.fileId)+'?alt=media',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});if(!r.ok)throw new ConvexError('ما گدرنا نحمّل صورة المنتج.');
 const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length>165000)throw new ConvexError('الصورة كبيرة.');let text='';for(const b of bytes)text+=String.fromCharCode(b);return 'data:image/webp;base64,'+btoa(text);
}});

export const merchantSettings=query({args:{},handler:async(ctx)=>{const user=await owner(ctx),store=await getStore(ctx,user),c=await paymentConfig(ctx,user);return {shop:store?._id,enabled:!!c?.enabled,masterNumber:c?.masterNumber||'',cardholderName:c?.cardholderName||'',terms:c?.terms||'',referenceMode:c?.referenceMode||'optional'};}});
export const saveSettings=mutation({args:{enabled:v.boolean(),masterNumber:v.string(),terms:v.string(),cardholderName:v.optional(v.string()),referenceMode:v.optional(v.union(v.literal('hidden'),v.literal('optional'),v.literal('required')))},handler:async(ctx,a)=>{
 const user=await owner(ctx);await requirePayments(ctx,user);const masterNumber=a.masterNumber.replace(/[\s-]/g,'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)),terms=a.terms.trim(),c=await paymentConfig(ctx,user),cardholderName=(a.cardholderName??c?.cardholderName??'').trim();
 if(a.enabled&&cardholderName.length<2)throw new ConvexError('اكتب اسم صاحب البطاقة مثل ما يطلع وقت التحويل.');if(cardholderName.length>120)throw new ConvexError('اسم صاحب البطاقة لازم ما يزيد عن ١٢٠ حرف.');
 if(a.enabled&&(!/^\d{12,19}$/.test(masterNumber)||terms.length<10))throw new ConvexError('اكتب رقم البطاقة وشروط التحويل قبل التفعيل.');if(masterNumber.length>19||terms.length>3000)throw new ConvexError('تأكد من طول الرقم والشروط.');
 const data={owner:user,enabled:a.enabled,masterNumber,terms,cardholderName,referenceMode:a.referenceMode??c?.referenceMode??'optional'};if(c)await ctx.db.replace('electronicPayments',c._id,data);else await ctx.db.insert('electronicPayments',data);
}});
export const existingRequest=internalQuery({args:{shop:v.id('stores'),token:v.string(),clientId:v.string()},handler:async(ctx,a)=>{const s=await customerSession(ctx,a.shop,a.token);return ctx.db.query('paymentRequests').withIndex('by_shop_customer_client',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('clientId',a.clientId)).unique();}});
export const createRequest=internalMutation({args:{shop:v.id('stores'),token:v.string(),amountIqd:v.number(),reference:v.string(),clientId:v.string(),proof:v.optional(v.id('_storage')),proofDriveFileId:v.optional(v.string()),proofMimeType:v.optional(v.string())},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token);
 const old=await ctx.db.query('paymentRequests').withIndex('by_shop_customer_client',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('clientId',a.clientId)).unique();if(old){if(old.amountIqd!==a.amountIqd||old.reference!==a.reference)throw new ConvexError('هالطلب مندز من قبل بتفاصيل مختلفة. شوف طلباتك.');return {id:old._id,created:false};}
 if((a.reference&&await ctx.db.query('deletedPaymentRequests').withIndex('by_owner_reference',q=>q.eq('owner',s.store.owner).eq('reference',a.reference)).first())||await ctx.db.query('deletedPaymentRequests').withIndex('by_shop_customer_client',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('clientId',a.clientId)).first())throw new ConvexError('هذا الطلب أو رقم الحوالة مسجل من قبل وانحذف من القائمة.');
 await requirePayments(ctx,s.store.owner);const c=await paymentConfig(ctx,s.store.owner);if(c?.enabled&&!c.cardholderName?.trim())throw new ConvexError('المحل بعده ما كمّل اسم صاحب البطاقة. خلي التاجر يكمّل الإعدادات.');if(!c?.enabled)throw new ConvexError('التسديد الإلكتروني متوقف هسه.');
 if(!Number.isSafeInteger(a.amountIqd)||a.amountIqd<=0||!Number.isSafeInteger(a.amountIqd*100))throw new ConvexError('اكتب مبلغ مضبوط بالدينار العراقي.');
 if(!a.proof&&!a.proofDriveFileId)throw new ConvexError('ارفع صورة الوصل.');
 const mode=c.referenceMode||'optional';if(mode==='required'&&!a.reference.trim())throw new ConvexError('رقم الحوالة مطلوب حسب إعدادات المحل.');if(mode==='hidden'&&a.reference)throw new ConvexError('حقل الحوالة مخفي بهالمحل.');
 const rows=await ledger(ctx,s.store.owner);if(a.amountIqd*100>Ledger.balance({transactions:rows.map((r:any)=>r.data)},s.customer.id))throw new ConvexError('المبلغ أكبر من الدين الباقي.');
 if(a.reference&&await ctx.db.query('paymentRequests').withIndex('by_owner_reference',q=>q.eq('owner',s.store.owner).eq('reference',a.reference)).first())throw new ConvexError('رقم الحوالة مسجل من قبل عند المحل.');
 const id=await ctx.db.insert('paymentRequests',{customerHidden:false,owner:s.store.owner,shop:a.shop,customerId:s.customer.id,customerName:s.customer.name,amountIqd:a.amountIqd,reference:a.reference,clientId:a.clientId,...(a.proof?{proof:a.proof}:{}),...(a.proofDriveFileId?{proofDriveFileId:a.proofDriveFileId,proofMimeType:a.proofMimeType}:{}),status:'PENDING',createdAt:Date.now()});return {id,created:true};
}});
export const submitPayment=action({args:{shop:v.id('stores'),token:v.string(),amountIqd:v.number(),reference:v.string(),clientId:v.string(),image:v.string()},handler:async(ctx,a):Promise<any>=>{
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(a.clientId))throw new ConvexError('طلب مو صالح.');
 const session=await ctx.runQuery(internal.customerPortal.sessionData,{shop:a.shop,token:a.token});const settings=await ctx.runQuery(internal.customerPortal.configForProof,{user:session.store.owner});
 const mode=settings?.referenceMode||'optional',reference=mode==='hidden'?'':a.reference.trim().toUpperCase().replace(/\s+/g,' ');if(settings?.enabled&&!settings.cardholderName?.trim())throw new ConvexError('المحل بعده ما كمّل اسم صاحب البطاقة. خلي التاجر يكمّل الإعدادات.');if(!settings?.enabled)throw new ConvexError('التسديد الإلكتروني متوقف هسه.');if(mode==='required'&&!reference)throw new ConvexError('رقم الحوالة إجباري حسب إعدادات المحل.');if(reference.length>100)throw new ConvexError('رقم الحوالة لازم ما يزيد عن ١٠٠ حرف.');
 const existing=await ctx.runQuery(internal.customerPortal.existingRequest,{shop:a.shop,token:a.token,clientId:a.clientId});if(existing){if(existing.amountIqd!==a.amountIqd||existing.reference!==reference)throw new ConvexError('هالطلب مندز من قبل بتفاصيل مختلفة. شوف طلباتك.');return {id:existing._id};}
 if(a.image.length>800000||!/^data:image\/(jpeg|png|webp);base64,/.test(a.image))throw new ConvexError('اختار صورة JPG أو PNG أو WebP واضحة، أصغر من 600 كيلوبايت بعد الضغط.');
 let bytes:Uint8Array;try{bytes=Uint8Array.from(atob(a.image.split(',')[1]),c=>c.charCodeAt(0));}catch{throw new ConvexError('الصورة مو صالحة.');}
 const mime=a.image.slice(5,a.image.indexOf(';'));const valid=mime==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:mime==='image/png'?bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10':new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';
 if(mime!=='image/webp')throw new ConvexError('حدّث التطبيق حتى تتحول الصورة لصيغة WebP قبل الإرسال.');
 if(!valid||bytes.length>600000)throw new ConvexError('الصورة مو صالحة.');
 const fileId=await uploadProof(ctx,session.store.owner,bytes,mime);let keep=true;
 try{const result=await ctx.runMutation(internal.customerPortal.createRequest,{shop:a.shop,token:a.token,amountIqd:a.amountIqd,reference,clientId:a.clientId,proofDriveFileId:fileId,proofMimeType:mime});keep=result.created;return {id:result.id};}catch(error){try{const saved=await ctx.runQuery(internal.customerPortal.existingRequest,{shop:a.shop,token:a.token,clientId:a.clientId});keep=saved?.proofDriveFileId===fileId;}catch{/* Preserve the file if commit status cannot be checked. */}throw error;}finally{await releaseAsset(ctx,session.store.owner,fileId);if(!keep)await ctx.scheduler.runAfter(0,internal.driveAssets.cleanup,{user:session.store.owner,fileId,attempt:0});}
}});
const cursorArg=v.optional(v.union(v.string(),v.null()));
export const merchantRequests=query({args:{cursor:cursorArg},handler:async(ctx,a)=>{
 const user=await owner(ctx),result=await ctx.db.query('paymentRequests').withIndex('by_owner',q=>q.eq('owner',user)).order('desc').paginate({numItems:10,cursor:a.cursor??null});
 const pending=await ctx.db.query('paymentRequests').withIndex('by_owner_status',q=>q.eq('owner',user).eq('status','PENDING')).first();
 return {...result,reminders:await pendingReminders(ctx,user),hasPending:!!pending,page:result.page.map(r=>({...requestView(r),customerName:r.customerName}))};
}});
export const customerRequests=query({args:{shop:v.id('stores'),token:v.string(),cursor:cursorArg},handler:async(ctx,a)=>{
 const s=await customerSession(ctx,a.shop,a.token),result=await ctx.db.query('paymentRequests').withIndex('by_customer_visible',q=>q.eq('shop',a.shop).eq('customerId',s.customer.id).eq('customerHidden',false)).order('desc').paginate({numItems:10,cursor:a.cursor??null});
 return {...result,page:result.page.map(requestView)};
}});
async function removeRequestOnly(ctx:any,row:any){const user=row.owner;
 const tombstone=await ctx.db.insert('deletedPaymentRequests',{...(row.proofDriveFileId?{proofDriveFileId:row.proofDriveFileId}:{}),owner:user,shop:row.shop,customerId:row.customerId,clientId:row.clientId,reference:row.reference});
 if(row.proof)await ctx.storage.delete(row.proof);if(row.proofDriveFileId)await ctx.scheduler.runAfter(0,internal.customerPortal.cleanupDriveProof,{id:tombstone,attempt:0});await ctx.db.delete('paymentRequests',row._id);
}
export const deleteRequest=mutation({args:{id:v.id('paymentRequests')},handler:async(ctx,a)=>{
 const user=await owner(ctx),row=await ctx.db.get('paymentRequests',a.id);if(!row)return;if(row.owner!==user)throw new ConvexError('الطلب مو إلك.');
 if(row.status==='PENDING')throw new ConvexError('دقّق الطلب ووافق عليه أو ارفضه قبل الحذف.');
 await removeRequestOnly(ctx,row);
}});
export const review=mutation({args:{id:v.id('paymentRequests'),decision:v.union(v.literal('APPROVED'),v.literal('REJECTED')),reason:v.optional(v.string())},handler:async(ctx,a)=>{
 const user=await owner(ctx),row=await ctx.db.get('paymentRequests',a.id);if(!row||row.owner!==user)throw new ConvexError('الطلب مو موجود أو مو إلك.');
 if(row.status!=='PENDING'){if(row.status===a.decision)return {status:row.status,paymentId:row.paymentId||null};throw new ConvexError('الطلب محسوم من قبل.');}
 const reason=String(a.reason||'').trim().slice(0,500);if(a.decision==='REJECTED'){await ctx.db.patch('paymentRequests',row._id,{status:'REJECTED',reason,reviewedAt:Date.now()});return {status:'REJECTED',paymentId:null};}
 const store=await getStore(ctx,user);if(!store)throw new ConvexError('المحل مو موجود.');
 const customers=await ctx.db.query('records').withIndex('by_owner_kind',q=>q.eq('owner',user).eq('kind','customers')).collect(),transactions=await ledger(ctx,user);
 const data={store:store.settings,customers:customers.map(r=>r.data),transactions:transactions.map((r:any)=>r.data)};
 const paymentId='electronic-'+row._id,at=new Date().toISOString();const next=Ledger.payment(data,{customerId:row.customerId,amount:row.amountIqd,notes:'تسديد إلكتروني — حوالة '+row.reference,id:paymentId,at});const payment=next.transactions[next.transactions.length-1];
 await ctx.db.insert('records',{owner:user,kind:'transactions',recordId:paymentId,position:transactions.reduce((max:number,r:any)=>Math.max(max,r.position),-1)+1,data:payment});
 await ctx.db.patch('stores',store._id,{revision:store.revision+1});
 await ctx.db.patch('paymentRequests',row._id,{status:'APPROVED',paymentId,reason:'',reviewedAt:Date.now()});
 await enqueuePayment(ctx,user,next,payment);return {status:'APPROVED',paymentId};
}});
export const proofData=internalQuery({args:{id:v.id('paymentRequests'),user:v.optional(v.id('users')),shop:v.optional(v.id('stores')),token:v.optional(v.string())},handler:async(ctx,a)=>{
 const row=await ctx.db.get('paymentRequests',a.id);if(!row)throw new ConvexError('الطلب مو موجود أو مو إلك.');
 if(a.user){if(row.owner!==a.user)throw new ConvexError('الطلب مو موجود أو مو إلك.');}
 else{if(!a.shop||!a.token)throw new ConvexError('سجّل الدخول.');const s=await customerSession(ctx,a.shop,a.token);if(row.shop!==a.shop||row.customerId!==s.customer.id)throw new ConvexError('الطلب مو موجود أو مو إلك.');}
 return {owner:row.owner,storageId:row.proof||null,driveFileId:row.proofDriveFileId||null,mimeType:row.proofMimeType||'image/jpeg'};
}});
export const proofImage=action({args:{id:v.id('paymentRequests'),shop:v.optional(v.id('stores')),token:v.optional(v.string())},handler:async(ctx,a):Promise<string>=>{
 const user=a.token?undefined:await owner(ctx);const proof=await ctx.runQuery(internal.customerPortal.proofData,{...a,...(user?{user}:{})});if(proof.driveFileId)return readProof(ctx,proof.owner,proof.driveFileId,proof.mimeType);if(!proof.storageId)throw new ConvexError('الصورة مو متوفرة.');const blob=await ctx.storage.get(proof.storageId);if(!blob)throw new ConvexError('الصورة مو متوفرة.');const bytes=new Uint8Array(await blob.arrayBuffer());let text='';for(const b of bytes)text+=String.fromCharCode(b);return 'data:'+blob.type+';base64,'+btoa(text);
}});

export const configForProof=internalQuery({args:{user:v.id('users')},handler:async(ctx,a)=>{await requirePayments(ctx,a.user);return paymentConfig(ctx,a.user);}});
export const cleanupRecord=internalQuery({args:{id:v.id('deletedPaymentRequests')},handler:async(ctx,a)=>ctx.db.get('deletedPaymentRequests',a.id)});
export const cleanupDone=internalMutation({args:{id:v.id('deletedPaymentRequests')},handler:async(ctx,a)=>{if(await ctx.db.get('deletedPaymentRequests',a.id))await ctx.db.patch('deletedPaymentRequests',a.id,{proofDriveFileId:undefined});}});
export const cleanupDriveProof=internalAction({args:{id:v.id('deletedPaymentRequests'),attempt:v.number()},handler:async(ctx,a):Promise<void>=>{
 const row=await ctx.runQuery(internal.customerPortal.cleanupRecord,{id:a.id});if(!row?.proofDriveFileId)return;
 try{const delay=await removeProof(ctx,row.owner,row.proofDriveFileId);if(delay){await ctx.scheduler.runAfter(delay,internal.customerPortal.cleanupDriveProof,a);return;}await ctx.runMutation(internal.customerPortal.cleanupDone,{id:a.id});}catch{await ctx.scheduler.runAfter(Math.min(86400000,30000*2**Math.min(a.attempt,12)),internal.customerPortal.cleanupDriveProof,{id:a.id,attempt:Math.min(a.attempt+1,12)});}
}});
export const legacyProofs=internalQuery({args:{user:v.id('users'),cursor:v.union(v.string(),v.null())},handler:async(ctx,a)=>{const page=await ctx.db.query('paymentRequests').withIndex('by_owner',q=>q.eq('owner',a.user)).paginate({numItems:20,cursor:a.cursor});return {...page,page:page.page.filter(r=>r.proof&&!r.proofDriveFileId)};}});
export const attachDriveProof=internalMutation({args:{id:v.id('paymentRequests'),storageId:v.id('_storage'),fileId:v.string(),mimeType:v.string()},handler:async(ctx,a)=>{const row=await ctx.db.get('paymentRequests',a.id);if(!row||row.proof!==a.storageId||row.proofDriveFileId)return false;await ctx.db.patch('paymentRequests',a.id,{proof:undefined,proofDriveFileId:a.fileId,proofMimeType:a.mimeType,customerHidden:row.createdAt<=Date.now()-30*86400000});await ctx.storage.delete(a.storageId);return true;}});
export const migrateProofs=internalAction({args:{user:v.id('users'),cursor:v.union(v.string(),v.null())},handler:async(ctx,a):Promise<any>=>{const page=await ctx.runQuery(internal.customerPortal.legacyProofs,a);let moved=0;for(const row of page.page){const blob=await ctx.storage.get(row.proof!);if(!blob)continue;const fileId=await uploadProof(ctx,a.user,new Uint8Array(await blob.arrayBuffer()),blob.type);let kept;try{kept=await ctx.runMutation(internal.customerPortal.attachDriveProof,{id:row._id,storageId:row.proof!,fileId,mimeType:blob.type});}finally{await releaseAsset(ctx,a.user,fileId);}if(kept)moved++;else await removeProof(ctx,a.user,fileId);}return {moved,isDone:page.isDone,continueCursor:page.continueCursor};}});

// Indexed, bounded lifecycle work: hide for the customer at 30 days, purge at 60.
// This helper never writes stores, ledger records, customers, codes or balances.
export const expireRequests=internalMutation({args:{},handler:async(ctx)=>{
 const now=Date.now(),hidden=await ctx.db.query('paymentRequests').withIndex('by_hidden_date',q=>q.eq('customerHidden',false).lte('createdAt',now-30*86400000)).take(50);
 for(const row of hidden)await ctx.db.patch('paymentRequests',row._id,{customerHidden:true});
 const expired=await ctx.db.query('paymentRequests').withIndex('by_created',q=>q.lte('createdAt',now-60*86400000)).take(50);
 for(const row of expired)await removeRequestOnly(ctx,row);
 if(hidden.length===50||expired.length===50)await ctx.scheduler.runAfter(0,internal.customerPortal.expireRequests,{});
 return {hidden:hidden.length,deleted:expired.length};
}});
export const exportPage=query({args:{cursor:cursorArg,shop:v.optional(v.id('stores')),token:v.optional(v.string())},handler:async(ctx,a)=>{
 let result:any;if(a.token&&a.shop){const s=await customerSession(ctx,a.shop,a.token);result=await ctx.db.query('paymentRequests').withIndex('by_customer_visible',q=>q.eq('shop',a.shop!).eq('customerId',s.customer.id).eq('customerHidden',false)).order('desc').paginate({numItems:10,cursor:a.cursor??null});}
 else{const user=await owner(ctx);result=await ctx.db.query('paymentRequests').withIndex('by_owner',q=>q.eq('owner',user)).order('desc').paginate({numItems:10,cursor:a.cursor??null});}
 return {...result,page:result.page.map((r:any)=>({...requestView(r),customerName:r.customerName}))};
}});
