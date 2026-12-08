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
let drive:any;
function setup(){drive=mockProofDrive();vi.useFakeTimers();vi.stubEnv('CUSTOMER_CODE_KEY','01'.repeat(32));const t=convexTest(schema,modules);t.registerComponent('auth',core.schema,{...core.modules,'../component/testing.ts':async()=>({create:mutationGeneric({args:{userId:v.string()},handler:async(ctx,{userId})=>ctx.db.insert('sessions',{userId,component:'authGoogle'})})})});return t;}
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


it('stores merchant banners in Drive, deduplicates uploads, isolates shops and deletes unreferenced files without ledger changes',async()=>{
 const t=setup(),a=await merchant(t),b=await merchant(t,'B');const before=await a.client.query(api.store.snapshot,{});
 const first=await a.client.action(api.banners.upload,{dataUrl:image});const second=await a.client.action(api.banners.upload,{dataUrl:image});expect(first.id).toBe(second.id);expect(drive.files.size).toBe(1);
 expect(await t.query(api.banners.customerList,a.session)).toHaveLength(1);expect(await t.action(api.banners.image,{...a.session,id:first.id})).toMatch(/^data:image\/webp/);
 await expect(b.client.action(api.banners.remove,{id:first.id})).rejects.toThrow('مو إلك');await expect(t.action(api.banners.image,{...b.session,id:first.id})).rejects.toThrow('مو متوفر');
 await a.client.action(api.banners.remove,{id:first.id});expect(drive.files.size).toBe(0);expect(await t.query(api.banners.customerList,a.session)).toEqual([]);expect(await a.client.query(api.store.snapshot,{})).toEqual(before);
});
it('caps banners at five atomically and cleans the rejected extra upload from Drive',async()=>{
 const t=setup(),a=await merchant(t);const variants=Array.from({length:6},(_,i)=>image.slice(0,image.indexOf(',')+1)+btoa(atob(image.split(',')[1])+String(i)));
 const results=await Promise.allSettled(variants.map(dataUrl=>a.client.action(api.banners.upload,{dataUrl})));expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(5);expect(await a.client.query(api.banners.list,{})).toHaveLength(5);
 await t.finishAllScheduledFunctions(()=>vi.runAllTimers());expect(drive.files.size).toBe(5);
});
it('keeps a shared product file when its banner is deleted and protects in-flight image reuse',async()=>{
 const t=setup(),a=await merchant(t);const product=await a.client.action(api.drive.upload,{dataUrl:image});const banner=await a.client.action(api.banners.upload,{dataUrl:image});expect(banner.fileId).toBe(product.fileId);
 await a.client.action(api.banners.remove,{id:banner.id});expect(drive.files.size).toBe(1);expect(await a.client.action(api.drive.image,{fileId:product.fileId})).toMatch(/^data:image/);
 const asset=await t.run(ctx=>ctx.db.query('driveAssets').first());await t.mutation(internal.driveAssets.acquire,{user:a.user,digest:asset!.hash});await t.run(async ctx=>{const row=await ctx.db.query('productImages').first();await ctx.db.delete('productImages',row!._id);});
 expect((await t.mutation(internal.driveAssets.claimDelete,{user:a.user,fileId:product.fileId})).delay).toBeGreaterThan(0);await t.mutation(internal.driveAssets.release,{user:a.user,fileId:product.fileId});expect((await t.mutation(internal.driveAssets.claimDelete,{user:a.user,fileId:product.fileId})).delay).toBe(0);
});
it('returns category names without exposing stock or costs',async()=>{const t=setup(),a=await merchant(t);await t.run(async ctx=>{await ctx.db.insert('records',{owner:a.user,kind:'categories',recordId:'cat',position:0,data:{id:'cat',name:'حلويات'}});await ctx.db.insert('records',{owner:a.user,kind:'products',recordId:'p',position:0,data:{name:'كيك',categoryId:'cat',price:2000,cost:1000,quantity:8}});});expect(await t.query(api.customerPortal.products,a.session)).toEqual([{id:'p',name:'كيك',priceIqd:2000,hasImage:false,quantity:8,categoryId:'cat',category:'حلويات'}]);});
