import {it,expect,vi,afterEach} from 'vitest';
import {convexTest} from 'convex-test';
import core from '@convex-dev/auth/test';
import {mutationGeneric,componentsGeneric} from 'convex/server';
import {v} from 'convex/values';
import schema from '../convex/schema';
import {api,internal} from '../convex/_generated/api';
import {Ledger} from '../convex/domain.js';
import {mockProofDrive} from './mock-proof-drive';
const modules=import.meta.glob('../convex/**/*.{ts,js}');
const image='data:image/webp;base64,UklGRjQAAABXRUJQVlA4ICgAAABwAQCdASoCAAIAAMASJaACdAGIQAD++adHn/+6ev/9p6//2nr+SgAA';
function setup(){mockProofDrive();vi.useFakeTimers();vi.stubEnv('CUSTOMER_CODE_KEY','01'.repeat(32));const t=convexTest(schema,modules);t.registerComponent('auth',core.schema,{...core.modules,'../component/testing.ts':async()=>({create:mutationGeneric({args:{userId:v.string()},handler:async(ctx,{userId})=>ctx.db.insert('sessions',{userId,component:'authGoogle'})})})});return t;}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.useRealTimers();});
async function merchant(t:any,name='A'){
 const user=await t.run((ctx:any)=>ctx.db.insert('users',{name,email:name+'@example.com'}));const session=await t.mutation((componentsGeneric() as any).auth.testing.create,{userId:user});const client=t.withIdentity({subject:session});await client.mutation(api.store.initialize,{});await t.mutation(internal.drive.putConnection,{user,refreshToken:'refresh-'+user,folderId:'folder-'+user});
 await t.run((ctx:any)=>ctx.db.insert('subscriptions',{owner:user,expiresAt:Date.now()+31536000000,updatedAt:Date.now(),updatedBy:user}));
 const s=await client.query(api.store.snapshot,{});s.data.customers=[{id:'c1',name:'زبون '+name,phone:'07701234567',notes:''},{id:'c2',name:'زبون ثان',phone:'',notes:''}];
 const data=Ledger.openingDebt(s.data,{id:'opening',customerId:'c1',amount:1000,debtDate:'2026-12-06',at:'2026-12-06T12:00:00Z',notes:'اختبار'});await client.mutation(api.store.save,{expectedRevision:0,data});
 await client.mutation(api.customerPortal.saveSettings,{enabled:true,masterNumber:'5555444433331111',cardholderName:'تاجر تجربة',terms:'اختبار فقط. لا تحول أموالاً حقيقية.'});
 const access=await client.action(api.customerPortal.merchantAccess,{customerId:'c1'});const login=await t.action(api.customerPortal.login,{shop:access.shop,code:access.code});return {user,client,access,session:{shop:access.shop,token:login.token}};
}
async function submit(t:any,a:any,id='request-1234567890',reference='TEST-ONE',amountIqd=250){return t.action(api.customerPortal.submitPayment,{...a.session,amountIqd,reference,clientId:id,image});}

it('generates strong distinct encrypted codes; resetting revokes old code and sessions without changing shop link',async()=>{
 const t=setup(),a=await merchant(t);const b=await a.client.action(api.customerPortal.merchantAccess,{customerId:'c2'});
 expect(a.access.code).toMatch(/^[A-F0-9]{24}$/);expect(a.access.code).not.toBe(b.code);expect(b.shop).toBe(a.access.shop);
 const row=await t.query(internal.customerPortal.credential,{user:a.user,customerId:'c1'});expect(row.access.encryptedCode).not.toContain(a.access.code);expect(row.access.codeHash).not.toBe(a.access.code);
 const replacement=await a.client.action(api.customerPortal.merchantAccess,{customerId:'c1',reset:true});expect(replacement.shop).toBe(a.access.shop);expect(replacement.code).not.toBe(a.access.code);
 await expect(t.action(api.customerPortal.login,{shop:a.access.shop,code:a.access.code})).rejects.toThrow('مو صحيح');await expect(t.query(api.customerPortal.account,a.session)).rejects.toThrow('تغيّر رمز');
 const login=await t.action(api.customerPortal.login,{shop:replacement.shop,code:replacement.code});expect((await t.query(api.customerPortal.account,{shop:replacement.shop,token:login.token})).balanceIqd).toBe(1000);
});
it('isolates customers, shops, catalog costs and private receipt images at the server',async()=>{
 const t=setup(),a=await merchant(t),b=await merchant(t,'B');
 await expect(t.query(api.customerPortal.account,{...a.session,shop:b.access.shop})).rejects.toThrow();
 const c2=await a.client.action(api.customerPortal.merchantAccess,{customerId:'c2'});const login=await t.action(api.customerPortal.login,{shop:c2.shop,code:c2.code});expect((await t.query(api.customerPortal.account,{shop:c2.shop,token:login.token})).transactions).toEqual([]);
 const request=await submit(t,a);await expect(b.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'})).rejects.toThrow('مو إلك');await expect(b.client.action(api.customerPortal.proofImage,{id:request.id})).rejects.toThrow('مو إلك');
 await expect(t.action(api.customerPortal.proofImage,{id:request.id,shop:c2.shop,token:login.token})).rejects.toThrow('مو إلك');expect(await a.client.action(api.customerPortal.proofImage,{id:request.id})).toMatch(/^data:image\/webp/);
 await t.run((ctx:any)=>ctx.db.insert('records',{owner:a.user,kind:'products',recordId:'p',position:0,data:{name:'منتج',price:1500,cost:800,quantity:10}}));const products=await t.query(api.customerPortal.products,a.session);expect(products[0]).toEqual({id:'p',name:'منتج',priceIqd:1500,hasImage:false,quantity:10,categoryId:'',category:'بدون تصنيف'});
});
it('keeps the balance unchanged until approval and records one payment under concurrent double approval',async()=>{
 const t=setup(),a=await merchant(t);const old=await a.client.query(api.store.snapshot,{});const request=await submit(t,a);expect((await t.query(api.customerPortal.account,a.session)).balanceIqd).toBe(1000);
 const results=await Promise.all([a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'}),a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'})]);expect(results[0].paymentId).toBe(results[1].paymentId);
 const account=await t.query(api.customerPortal.account,a.session);expect(account.balanceIqd).toBe(750);expect((await t.query(api.customerPortal.customerRequests,a.session)).page[0].status).toBe('APPROVED');expect(account.transactions.filter((x:any)=>x.type==='debt_payment')).toHaveLength(1);
 await expect(a.client.mutation(api.store.save,{expectedRevision:old.revision,data:old.data})).rejects.toThrow('تغيّرت البيانات');
});
it('deduplicates submission and bank references; rejection does not change the balance',async()=>{
 const t=setup(),a=await merchant(t);const first=await submit(t,a);const again=await submit(t,a);expect(again.id).toBe(first.id);
 await expect(submit(t,a,'request-1234567890','TEST-ONE',251)).rejects.toThrow('بتفاصيل مختلفة');
 const proof=await t.run(ctx=>ctx.storage.store(new Blob(['synthetic'])));
 await expect(t.mutation(internal.customerPortal.createRequest,{...a.session,amountIqd:251,reference:'TEST-ONE',clientId:'request-1234567890',proof})).rejects.toThrow('بتفاصيل مختلفة');
 await expect(submit(t,a,'request-other-12345','test-one')).rejects.toThrow('مسجل من قبل');
 await a.client.mutation(api.customerPortal.review,{id:first.id,decision:'REJECTED',reason:'لم تصل الحوالة التجريبية'});const account=await t.query(api.customerPortal.account,a.session);expect(account.balanceIqd).toBe(1000);expect((await t.query(api.customerPortal.customerRequests,a.session)).page[0].status).toBe('REJECTED');expect((await t.query(api.customerPortal.customerRequests,a.session)).page[0].reason).toBe('لم تصل الحوالة التجريبية');
});
it('rechecks remaining balance on approval and rejects fractional amounts or disabled payments',async()=>{
 const t=setup(),a=await merchant(t);await expect(submit(t,a,'request-fraction-123','FRACTION',1.5)).rejects.toThrow('مبلغ مضبوط');const request=await submit(t,a,'request-large-12345','LARGE',800);
 const s=await a.client.query(api.store.snapshot,{});const next=Ledger.payment(s.data,{customerId:'c1',id:'manual',amount:500,at:new Date().toISOString(),notes:''});await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:next});
 await expect(a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'})).rejects.toThrow('أكبر من الدين');expect((await t.query(api.customerPortal.customerRequests,a.session)).page[0].status).toBe('PENDING');
 await a.client.mutation(api.customerPortal.saveSettings,{enabled:false,masterNumber:'',terms:''});expect((await t.query(api.customerPortal.account,a.session)).payments.enabled).toBe(false);await expect(submit(t,a,'request-disabled-123','DISABLED')).rejects.toThrow('متوقف');
});

it('automatically provisions new customers and revokes archived customers',async()=>{
 const t=setup(),a=await merchant(t);let s=await a.client.query(api.store.snapshot,{});
 s.data.customers.push({id:'c3',name:'زبون جديد',phone:'',notes:''});await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:s.data});
 await t.finishAllScheduledFunctions(()=>vi.runAllTimers());
 const credential=await t.query(internal.customerPortal.credential,{user:a.user,customerId:'c3'});expect(credential.access).not.toBeNull();expect(credential.access.disabled).toBe(false);
 s=await a.client.query(api.store.snapshot,{});s.data.customers=s.data.customers.map((c:any)=>c.id==='c1'?{...c,archived:true}:c);await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:s.data});
 await expect(t.query(api.customerPortal.account,a.session)).rejects.toThrow();await expect(t.action(api.customerPortal.login,{shop:a.access.shop,code:a.access.code})).rejects.toThrow();
});

it('reads only ten newest requests, then an older page, for the correct merchant and customer',async()=>{
 const t=setup(),a=await merchant(t),b=await merchant(t,'B');
 await t.run(async(ctx:any)=>{const proof=await ctx.storage.store(new Blob(['test']));for(let i=0;i<23;i++)await ctx.db.insert('paymentRequests',{customerHidden:false,owner:a.user,shop:a.access.shop,customerId:'c1',customerName:'QA',amountIqd:1,reference:'PAGE-'+i,clientId:'page-request-'+i,proof,status:'PENDING',createdAt:i});});
 const first=await a.client.query(api.customerPortal.merchantRequests,{});expect(first.page).toHaveLength(10);expect(first.isDone).toBe(false);expect(first.page[0].reference).toBe('PAGE-22');
 const older=await a.client.query(api.customerPortal.merchantRequests,{cursor:first.continueCursor});expect(older.page).toHaveLength(10);expect(older.page.some((r:any)=>first.page.some((f:any)=>f.id===r.id))).toBe(false);
 expect((await b.client.query(api.customerPortal.merchantRequests,{})).page).toHaveLength(0);expect((await t.query(api.customerPortal.customerRequests,a.session)).page).toHaveLength(10);
});
it('deletes decided requests and their private image while preserving the payment and preventing replay',async()=>{
 const t=setup(),a=await merchant(t),b=await merchant(t,'B'),request=await submit(t,a);
 await expect(a.client.mutation(api.customerPortal.deleteRequest,{id:request.id})).rejects.toThrow('قبل الحذف');await a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'});
 await expect(b.client.mutation(api.customerPortal.deleteRequest,{id:request.id})).rejects.toThrow();const proof=await t.query(internal.customerPortal.proofData,{id:request.id,user:a.user});
 await a.client.mutation(api.customerPortal.deleteRequest,{id:request.id});await a.client.mutation(api.customerPortal.deleteRequest,{id:request.id});
 await t.finishAllScheduledFunctions(()=>vi.runAllTimers());await expect(a.client.action(api.customerPortal.proofImage,{id:request.id})).rejects.toThrow();expect((await t.run(ctx=>ctx.db.query('deletedPaymentRequests').first())).proofDriveFileId).toBeUndefined();expect((await t.query(api.customerPortal.customerRequests,a.session)).page).toHaveLength(0);
 const account=await t.query(api.customerPortal.account,a.session);expect(account.balanceIqd).toBe(750);expect(account.transactions.filter((x:any)=>x.type==='debt_payment')).toHaveLength(1);
 await expect(submit(t,a)).rejects.toThrow('من قبل');await expect(submit(t,a,'different-request-12345')).rejects.toThrow('من قبل');
});

it('queues one WhatsApp receipt when an electronic payment is approved twice',async()=>{
 const t=setup(),a=await merchant(t);const snapshot=await a.client.query(api.store.snapshot,{});snapshot.data.customers[0].phone='07701234567';await a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data:snapshot.data});
 await t.mutation(internal.receipts.configure,{user:a.user,enabled:true,phone:'9647773307755'});const request=await submit(t,a);
 await Promise.all([a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'}),a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'})]);
 const receipts=await a.client.query(api.receipts.settings,{});expect(receipts.recent).toHaveLength(1);expect(receipts.recent[0].recipient).toBe('9647701234567');expect(receipts.recent[0].status).toBe('PENDING');
});

it('accepts an authenticated latest-payment reminder, shows request counts, and lets only its merchant queue it once',async()=>{
 const t=setup(),a=await merchant(t),b=await merchant(t,'B');let snapshot=await a.client.query(api.store.snapshot,{});snapshot.data.customers[0].phone='07701234567';await a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data:snapshot.data});await t.mutation(internal.receipts.configure,{user:a.user,enabled:true,phone:'9647773307755'});
 const request=await submit(t,a);const approved=await a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'});const args={...a.session,paymentId:approved.paymentId,clientId:'reminder-client-12345'};
 const reminder=await t.mutation(api.receipts.requestReminder,args);expect((await t.mutation(api.receipts.requestReminder,args)).id).toBe(reminder.id);expect((await t.query(api.receipts.reminderInfo,{...a.session,paymentId:approved.paymentId})).requestCount).toBe(1);
 await expect(t.mutation(api.receipts.requestReminder,{...args,clientId:'reminder-other-12345'})).rejects.toThrow('نص دقيقة');vi.advanceTimersByTime(30001);await t.mutation(api.receipts.requestReminder,{...args,clientId:'reminder-other-12345'});expect((await a.client.query(api.customerPortal.merchantRequests,{})).reminders[0].requestCount).toBe(2);
 await expect(b.client.mutation(api.receipts.sendReminder,{id:reminder.id})).rejects.toThrow('مو إلك');await expect(t.query(api.receipts.reminderInfo,{...b.session,paymentId:approved.paymentId})).rejects.toThrow('مو تابع');
 const sent=await Promise.all([a.client.mutation(api.receipts.sendReminder,{id:reminder.id}),a.client.mutation(api.receipts.sendReminder,{id:reminder.id})]);expect(sent[0].id).toBe(sent[1].id);
 expect((await a.client.query(api.receipts.settings,{})).recent).toHaveLength(2);expect((await t.query(api.customerPortal.account,a.session)).balanceIqd).toBe(750);
 snapshot=await a.client.query(api.store.snapshot,{});await a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data:snapshot.data});expect((await a.client.query(api.receipts.settings,{})).recent.find((r:any)=>r.kind==='REMINDER').status).toBe('PENDING');
});

it('stores proof files only in the merchant Drive and supports optional, required and hidden references',async()=>{
 const t=setup(),a=await merchant(t);const first=await submit(t,a,'optional-empty-one-123','');await submit(t,a,'optional-empty-two-123','');
 const stored=await t.run(ctx=>ctx.db.get('paymentRequests',first.id));expect(stored.proof).toBeUndefined();expect(stored.proofDriveFileId).toMatch(/^proof-/);expect((await t.run(ctx=>ctx.db.system.query('_storage').collect()))).toHaveLength(0);
 await a.client.mutation(api.customerPortal.saveSettings,{enabled:true,masterNumber:'5555444433331111',cardholderName:'تاجر تجربة',terms:'شروط اختبار فقط.',referenceMode:'required'});await expect(submit(t,a,'required-empty-12345','')).rejects.toThrow('إجباري');
 await a.client.mutation(api.customerPortal.saveSettings,{enabled:true,masterNumber:'5555444433331111',cardholderName:'تاجر تجربة',terms:'شروط اختبار فقط.',referenceMode:'hidden'});const hidden=await submit(t,a,'hidden-reference-1234','SHOULD-NOT-BE-STORED');expect((await t.run(ctx=>ctx.db.get('paymentRequests',hidden.id))).reference).toBe('');
 expect(await a.client.action(api.customerPortal.proofImage,{id:first.id})).toMatch(/^data:image\/webp/);
});
it('hides a request from the customer after 30 days, purges it and its Drive proof after 60, and leaves the entire account unchanged',async()=>{
 const t=setup(),a=await merchant(t),created=Date.now(),request=await submit(t,a);await a.client.mutation(api.customerPortal.review,{id:request.id,decision:'APPROVED'});
 const before=await a.client.query(api.store.snapshot,{}),proof=await t.query(internal.customerPortal.proofData,{id:request.id,user:a.user});
 vi.setSystemTime(created+30*86400000+1000);expect((await t.mutation(internal.customerPortal.expireRequests,{})).hidden).toBe(1);
 const login=await t.action(api.customerPortal.login,{shop:a.access.shop,code:a.access.code});expect((await t.query(api.customerPortal.customerRequests,{shop:a.access.shop,token:login.token})).page).toHaveLength(0);expect((await a.client.query(api.customerPortal.merchantRequests,{})).page).toHaveLength(1);expect(await a.client.query(api.store.snapshot,{})).toEqual(before);
 vi.setSystemTime(created+60*86400000+1000);expect((await t.mutation(internal.customerPortal.expireRequests,{})).deleted).toBe(1);await t.finishAllScheduledFunctions(()=>vi.runAllTimers());
 expect((await a.client.query(api.customerPortal.merchantRequests,{})).page).toHaveLength(0);expect(await a.client.query(api.store.snapshot,{})).toEqual(before);
 expect(vi.mocked(fetch).mock.calls.some(([url,options]:any)=>String(url).endsWith('/'+proof.driveFileId)&&options?.method==='DELETE')).toBe(true);
});

it('deduplicates WebP proof files and keeps a shared image until its last request is deleted',async()=>{
 const t=setup(),a=await merchant(t);const results=await Promise.all([submit(t,a,'dedup-photo-one-123','PHOTO-ONE'),submit(t,a,'dedup-photo-two-123','PHOTO-TWO')]);
 const files=await Promise.all(results.map(r=>t.query(internal.customerPortal.proofData,{id:r.id,user:a.user})));expect(files[0].driveFileId).toBe(files[1].driveFileId);expect(await t.run(ctx=>ctx.db.query('driveAssets').collect())).toHaveLength(1);
 await a.client.mutation(api.customerPortal.review,{id:results[0].id,decision:'REJECTED'});await a.client.mutation(api.customerPortal.review,{id:results[1].id,decision:'REJECTED'});
 await a.client.mutation(api.customerPortal.deleteRequest,{id:results[0].id});await t.finishAllScheduledFunctions(()=>vi.runAllTimers());expect(await a.client.action(api.customerPortal.proofImage,{id:results[1].id})).toMatch(/^data:image\/webp/);
 await a.client.mutation(api.customerPortal.deleteRequest,{id:results[1].id});await t.finishAllScheduledFunctions(()=>vi.runAllTimers());expect(await t.run(ctx=>ctx.db.query('driveAssets').collect())).toHaveLength(0);
});
it('reuses identical merchant WebP images for customer proofs and never deletes a live product image during request cleanup',async()=>{
 const t=setup(),a=await merchant(t);const product=await a.client.action(api.drive.upload,{dataUrl:image});const again=await a.client.action(api.drive.upload,{dataUrl:image});expect(again.fileId).toBe(product.fileId);expect(await t.run(ctx=>ctx.db.query('productImages').collect())).toHaveLength(1);
 const request=await submit(t,a);expect((await t.query(internal.customerPortal.proofData,{id:request.id,user:a.user})).driveFileId).toBe(product.fileId);await a.client.mutation(api.customerPortal.review,{id:request.id,decision:'REJECTED'});await a.client.mutation(api.customerPortal.deleteRequest,{id:request.id});await t.finishAllScheduledFunctions(()=>vi.runAllTimers());expect(await a.client.action(api.drive.image,{fileId:product.fileId})).toMatch(/^data:image\/webp/);
});
it('requires a cardholder name and returns exactly the merchant-supplied name to its customer',async()=>{
 const t=setup(),a=await merchant(t);
 await expect(a.client.mutation(api.customerPortal.saveSettings,{enabled:true,masterNumber:'5555444433331111',terms:'شروط اختبار فقط.',cardholderName:''})).rejects.toThrow('اسم صاحب البطاقة');
 await a.client.mutation(api.customerPortal.saveSettings,{enabled:true,masterNumber:'5555444433331111',terms:'شروط اختبار فقط.',cardholderName:'اسم البطاقة الحقيقي للاختبار'});expect((await t.query(api.customerPortal.account,a.session)).payments.cardholderName).toBe('اسم البطاقة الحقيقي للاختبار');
 await t.run(async ctx=>{const settings=await ctx.db.query('electronicPayments').withIndex('by_owner',q=>q.eq('owner',a.user)).unique();await ctx.db.patch('electronicPayments',settings._id,{cardholderName:undefined});});expect((await t.query(api.customerPortal.account,a.session)).payments.enabled).toBe(false);
});
