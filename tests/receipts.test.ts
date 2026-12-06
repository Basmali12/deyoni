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
  await expect(t.query(api.receipts.settings,{})).rejects.toThrow('سجّل الدخول');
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
