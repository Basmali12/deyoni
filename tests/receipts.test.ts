import {describe,it,expect,vi,afterEach} from 'vitest';
import {convexTest} from 'convex-test';
import core from '@convex-dev/auth/test';
import {mutationGeneric,componentsGeneric} from 'convex/server';
import {v} from 'convex/values';
import schema from '../convex/schema';
import {api,internal} from '../convex/_generated/api';
import {Ledger} from '../convex/domain.js';
const modules=import.meta.glob('../convex/**/*.{ts,js}');
function setup(){
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-06T18:00:00Z'));
  const t=convexTest(schema,modules);
  t.registerComponent('auth',core.schema,{...core.modules,'../component/testing.ts':async()=>({create:mutationGeneric({args:{userId:v.string()},handler:async(ctx,{userId})=>ctx.db.insert('sessions',{userId,component:'authGoogle'})})})});
  return t;
}
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.useRealTimers();});
async function merchant(t:any,name='A',enabled=true,number='9647701234567'){
  const id=await t.run((ctx:any)=>ctx.db.insert('users',{name,email:name+'@example.com'}));
  await t.run((ctx:any)=>ctx.db.insert('subscriptions',{owner:id,expiresAt:Date.now()+31536000000,updatedAt:Date.now(),updatedBy:id}));
  const session=await t.mutation((componentsGeneric() as any).auth.testing.create,{userId:id});
  const client=t.withIdentity({subject:session});await client.mutation(api.store.initialize,{});
  const snapshot=await client.query(api.store.snapshot,{});const data=snapshot.data;
  data.customers=[{id:'customer',name:'زبون تجربة',phone:'9647801234567',notes:''}];
  const withDebt=Ledger.openingDebt(data,{customerId:'customer',amount:1000,debtDate:'2026-12-06',notes:'',id:'debt',at:new Date().toISOString()});
  await client.mutation(api.store.save,{expectedRevision:0,data:withDebt});
  await t.mutation(internal.receipts.configure,{user:id,enabled,phone:number});return {id,client};
}
async function payment(m:any,id='pay-1',restore=false){
  const snapshot=await m.client.query(api.store.snapshot,{});
  const data=Ledger.payment(snapshot.data,{customerId:'customer',amount:100,notes:'',id,at:new Date().toISOString()});
  await m.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data,restore});return data;
}
async function claim(t:any,m:any){const c=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',m.id)).unique());return t.mutation(internal.receipts.claim,{user:m.id,token:c.wakeToken});}
describe('Automatic settlement receipts',()=>{
 it('atomically records one receipt and isolates merchant queues',async()=>{
  const t=setup(),a=await merchant(t),b=await merchant(t,'B');await payment(a);
  const s=await a.client.query(api.store.snapshot,{});await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:s.data});
  const r=await a.client.query(api.receipts.settings,{});expect(r.recent).toHaveLength(1);expect(r.recent[0].status).toBe('PENDING');
  expect((await b.client.query(api.receipts.settings,{})).recent).toEqual([]);
  const row=await claim(t,a);expect(row.text).toContain('100 د.ع');expect(row.text).toContain('900 د.ع');
  expect(await claim(t,a)).toBeNull();
 });
 it('spaces each merchant sends by three minutes while other merchants proceed',async()=>{
  const t=setup(),a=await merchant(t),b=await merchant(t,'B',true,'9647709999999');await payment(a);await payment(a,'pay-2');await payment(b);
  const first=await claim(t,a);await t.mutation(internal.receipts.finish,{id:first._id,status:'ACCEPTED',messageId:'one'});
  expect(await claim(t,a)).toBeNull();expect(await claim(t,b)).not.toBeNull();
  const config=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',a.id)).unique());vi.setSystemTime(config.nextSendAt+10);expect((await claim(t,a)).paymentId).toBe('pay-2');
 });
 it('does not send imported history or payments recorded while disabled',async()=>{
  const t=setup(),a=await merchant(t);await payment(a,'imported',true);
  await t.mutation(internal.receipts.configure,{user:a.id,enabled:false});await payment(a,'disabled');
  expect((await a.client.query(api.receipts.settings,{})).recent).toEqual([]);
 });
 it('cancels removed pending payments and keeps their deduplication history',async()=>{
  const t=setup(),a=await merchant(t);const data=await payment(a);let s=await a.client.query(api.store.snapshot,{});
  await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:{...s.data,transactions:s.data.transactions.filter((x:any)=>x.id!=='pay-1')}});
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('CANCELED');
  s=await a.client.query(api.store.snapshot,{});await a.client.mutation(api.store.save,{expectedRevision:s.revision,data});
  expect((await a.client.query(api.receipts.settings,{})).recent).toHaveLength(1);expect(await claim(t,a)).toBeNull();
 });
 it('recovers crashed work with the same receipt id and never retries UNKNOWN as a new send',async()=>{
  const t=setup(),a=await merchant(t);await payment(a);const first=await claim(t,a);
  const config=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',a.id)).unique());vi.setSystemTime(config.wakeAt+10);const recovered=await claim(t,a);expect(recovered._id).toBe(first._id);
  await t.mutation(internal.receipts.finish,{id:first._id,status:'UNKNOWN'});
  vi.setSystemTime(Date.now()+180000);expect(await claim(t,a)).toBeNull();
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('UNKNOWN');
 });
 it('retains offline work, and requires authentication for settings',async()=>{
  const t=setup(),a=await merchant(t);await payment(a);const first=await claim(t,a);
  await t.mutation(internal.receipts.finish,{id:first._id,status:'WAITING',retryAfterMs:30000,reason:'NOT_LINKED'});
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('PENDING');
  await expect(t.query(api.receipts.settings,{})).rejects.toThrow('ادخل لحسابك');
 });
 it('dispatches the saved receipt through the bridge using a stable id across interrupted calls',async()=>{
  const t=setup(),a=await merchant(t);await payment(a);
  vi.stubEnv('WHATSAPP_BRIDGE_URL','https://bridge.example');vi.stubEnv('WHATSAPP_BRIDGE_SECRET','test-only');
  const fetcher=vi.fn().mockRejectedValueOnce(Error('connection lost')).mockResolvedValueOnce(new Response(JSON.stringify({status:'ACCEPTED',messageId:'receipt-message'}),{status:200}));vi.stubGlobal('fetch',fetcher);
  let c=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',a.id)).unique());
  await t.action(internal.receipts.dispatch,{user:a.id,token:c.wakeToken});
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('PENDING');
  c=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',a.id)).unique());vi.setSystemTime(c.nextSendAt+10);
  await t.action(internal.receipts.dispatch,{user:a.id,token:c.wakeToken});
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('ACCEPTED');
  expect(fetcher).toHaveBeenCalledTimes(2);const bodies=fetcher.mock.calls.map(c=>JSON.parse(c[1].body));
  expect(bodies[0].requestId).toBe(bodies[1].requestId);expect(bodies[0].merchant).toBe(a.id);expect(bodies[0].recipient).toBe('9647801234567');expect(fetcher.mock.calls[0][0]).toBe('https://bridge.example/receipt');
 });
 it('does not resume a crashed send after its payment has been removed',async()=>{
  const t=setup(),a=await merchant(t);await payment(a);await claim(t,a);
  let s=await a.client.query(api.store.snapshot,{});await a.client.mutation(api.store.save,{expectedRevision:s.revision,data:{...s.data,transactions:s.data.transactions.filter((x:any)=>x.id!=='pay-1')}});
  const c=await t.run((ctx:any)=>ctx.db.query('whatsapp').withIndex('by_owner',(q:any)=>q.eq('owner',a.id)).unique());vi.setSystemTime(c.wakeAt+10);expect(await claim(t,a)).toBeNull();
  expect((await a.client.query(api.receipts.settings,{})).recent[0].status).toBe('UNKNOWN');
 });
});

it('requires explicit receipt opt-in before binding and preserves merchant opt-out',async()=>{
 const t=setup();const user=await t.run(ctx=>ctx.db.insert('users',{name:'New merchant'}));
 await t.run(ctx=>ctx.db.query('subscriptions').withIndex('by_owner',q=>q.eq('owner',user)).unique().then(s=>s||ctx.db.insert('subscriptions',{owner:user,expiresAt:Date.now()+31536000000,updatedAt:Date.now(),updatedBy:user})));
 await t.mutation(internal.receipts.enableAfterLink,{user,phone:'07701234567'});
 expect(await t.run(ctx=>ctx.db.query('whatsapp').withIndex('by_owner',q=>q.eq('owner',user)).unique())).toBeNull();
 await t.mutation(internal.receipts.configure,{user,enabled:true});await t.mutation(internal.receipts.enableAfterLink,{user,phone:'07701234567'});
 let c=await t.run(ctx=>ctx.db.query('whatsapp').withIndex('by_owner',q=>q.eq('owner',user)).unique());expect(c.enabled).toBe(true);expect(c.phone).toBe('9647701234567');
 await t.mutation(internal.receipts.configure,{user,enabled:false});await t.mutation(internal.receipts.enableAfterLink,{user,phone:'07701234567'});
 c=await t.run(ctx=>ctx.db.query('whatsapp').withIndex('by_owner',q=>q.eq('owner',user)).unique());expect(c.enabled).toBe(false);
});
it('does not silently record a payment without a valid receipt recipient when automatic receipts are on',async()=>{
 const t=setup(),a=await merchant(t);const snapshot=await a.client.query(api.store.snapshot,{});snapshot.data.customers[0].phone='';
 const data=Ledger.payment(snapshot.data,{customerId:'customer',amount:100,notes:'',id:'missing-phone',at:new Date().toISOString()});
 await expect(a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data})).rejects.toThrow('ضيف رقم واتساب');
 expect((await a.client.query(api.store.snapshot,{})).data.transactions.some((x:any)=>x.id==='missing-phone')).toBe(false);expect((await a.client.query(api.receipts.settings,{})).recent).toHaveLength(0);
});

it('limits each recipient to two attempts, defers the third for 24 hours, and keeps other numbers moving',async()=>{
 const t=setup(),a=await merchant(t);await payment(a,'one');await payment(a,'two');await payment(a,'three');
 let first=await claim(t,a);await t.mutation(internal.receipts.finish,{id:first._id,status:'ACCEPTED'});vi.setSystemTime(Date.now()+180001);
 const second=await claim(t,a);await t.mutation(internal.receipts.finish,{id:second._id,status:'ACCEPTED'});vi.setSystemTime(Date.now()+180001);const blockedAt=Date.now();
 expect(await claim(t,a)).toBeNull();let rows=(await a.client.query(api.receipts.settings,{})).recent;const third=rows.find((r:any)=>r.paymentId==='three');expect(third.reason).toBe('RECIPIENT_LIMIT');expect(third.notBefore).toBe(blockedAt+86400000);
 let snapshot=await a.client.query(api.store.snapshot,{});snapshot.data.customers[0].phone='9647809999999';await a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data:snapshot.data});await payment(a,'other-number');const other=await claim(t,a);expect(other.recipient).toBe('9647809999999');await t.mutation(internal.receipts.finish,{id:other._id,status:'ACCEPTED'});
 expect((await a.client.query(api.store.snapshot,{})).data.transactions.filter((x:any)=>x.type==='debt_payment')).toHaveLength(4);
 vi.setSystemTime(blockedAt+86400001);const resumed=await claim(t,a);expect(resumed.paymentId).toBe('three');
});
it('reconciling the same send uses one attempt and a confirmed not-linked result releases it',async()=>{
 const t=setup(),a=await merchant(t);await payment(a);const first=await claim(t,a);vi.setSystemTime(Date.now()+90001);expect((await claim(t,a))._id).toBe(first._id);
 let quota=await t.run(ctx=>ctx.db.query('whatsappRecipientQuotas').first());expect(quota.slots).toHaveLength(1);
 await t.mutation(internal.receipts.finish,{id:first._id,status:'WAITING',reason:'NOT_LINKED'});quota=await t.run(ctx=>ctx.db.query('whatsappRecipientQuotas').first());expect(quota.slots).toHaveLength(0);
});

it('keeps new receipts queued before first WhatsApp linking and binds them without recording the payment again',async()=>{
 const t=setup(),a=await merchant(t);await t.run(async ctx=>{const config=await ctx.db.query('whatsapp').withIndex('by_owner',q=>q.eq('owner',a.id)).unique();await ctx.db.delete('whatsapp',config._id);});
 await a.client.action(api.receipts.setEnabled,{enabled:true});await payment(a,'before-link');let settings=await a.client.query(api.receipts.settings,{});expect(settings.enabled).toBe(true);expect(settings.ready).toBe(false);expect(settings.recent[0].status).toBe('PENDING');
 await t.mutation(internal.receipts.enableAfterLink,{user:a.id,phone:'9647701234567'});settings=await a.client.query(api.receipts.settings,{});expect(settings.ready).toBe(true);expect((await claim(t,a)).senderPhone).toBe('9647701234567');expect((await a.client.query(api.store.snapshot,{})).data.transactions.filter((r:any)=>r.type==='debt_payment')).toHaveLength(1);
});

it('keeps merchant registration open and blocks session creation until explicit opt-in',async()=>{
 const t=setup(),fetchSpy=vi.fn();let opted:any;vi.stubGlobal('fetch',fetchSpy);vi.stubEnv('WHATSAPP_BRIDGE_URL','https://bridge.example.test');vi.stubEnv('WHATSAPP_BRIDGE_SECRET','test');
 for(let i=0;i<15;i++){
  const id=await t.run(ctx=>ctx.db.insert('users',{name:'Signup '+i}));const session=await t.mutation((componentsGeneric() as any).auth.testing.create,{userId:id});const client=t.withIdentity({subject:session});
  await client.mutation(api.store.initialize,{});expect(await client.query(api.store.snapshot,{})).not.toBeNull();
  if(i===0){opted=client;await t.run(ctx=>ctx.db.insert('subscriptions',{owner:id,expiresAt:Date.now()+31536000000,updatedAt:Date.now(),updatedBy:id}));
   await expect(client.action(api.whatsapp.activate,{phone:'07701234567'})).rejects.toThrow('فعّل إرسال الوصولات');
   await expect(client.action(api.whatsapp.qr,{})).rejects.toThrow('فعّل إرسال الوصولات');
   expect(fetchSpy).not.toHaveBeenCalled();
   await client.action(api.receipts.setEnabled,{enabled:true});expect(fetchSpy).not.toHaveBeenCalled();
   expect((await client.query(api.receipts.settings,{})).enabled).toBe(true);
  }
 }
 expect(await t.run(ctx=>ctx.db.query('stores').collect())).toHaveLength(15);
 expect(await t.run(ctx=>ctx.db.query('whatsapp').collect())).toHaveLength(1);expect(fetchSpy).not.toHaveBeenCalled();
 fetchSpy.mockResolvedValue(new Response(JSON.stringify({status:'STARTING'}),{status:200}));await opted.action(api.whatsapp.activate,{phone:'07701234567'});expect(fetchSpy).toHaveBeenCalledTimes(1);expect(JSON.parse(fetchSpy.mock.calls[0][1].body).phone).toBe('9647701234567');
});
it('records a payment without requiring WhatsApp opt-in or creating a WhatsApp queue',async()=>{
 const t=setup(),a=await merchant(t);await t.run(async ctx=>{const c=await ctx.db.query('whatsapp').withIndex('by_owner',q=>q.eq('owner',a.id)).unique();await ctx.db.delete('whatsapp',c._id);});
 const snapshot=await a.client.query(api.store.snapshot,{});snapshot.data.customers[0].phone='';await a.client.mutation(api.store.save,{expectedRevision:snapshot.revision,data:snapshot.data});await payment(a,'without-whatsapp');
 const config=await a.client.query(api.receipts.settings,{});expect(config.enabled).toBe(false);expect(config.recent).toEqual([]);
 expect((await a.client.query(api.store.snapshot,{})).data.transactions.some((x:any)=>x.id==='without-whatsapp')).toBe(true);
});
