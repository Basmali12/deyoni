import {it,expect,vi} from 'vitest';
import {convexTest} from 'convex-test';
import core from '@convex-dev/auth/test';
import {mutationGeneric,componentsGeneric} from 'convex/server';
import {v} from 'convex/values';
import schema from '../convex/schema';
import {api,internal} from '../convex/_generated/api';
import {Ledger} from '../convex/domain.js';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const modules=import.meta.glob('../convex/**/*.{ts,js}');
const realNow=process.hrtime.bigint.bind(process.hrtime);
const scenarios:any[]=[];
it.each(['ack_loss','simultaneous_reconnect'])('measures 100 isolated merchant queues: %s',async(mode)=>{
 vi.useFakeTimers();const base=Date.parse('2026-12-07T12:00:00Z');vi.setSystemTime(base);
 const start=realNow(),rssStart=process.memoryUsage().rss;
 const t=convexTest(schema,modules);
 t.registerComponent('auth',core.schema,{...core.modules,'../component/testing.ts':async()=>({create:mutationGeneric({args:{userId:v.string()},handler:async(ctx,{userId})=>ctx.db.insert('sessions',{userId,component:'authGoogle'})})})});
 const merchants:any[]=[];
 try{
  for(let i=0;i<100;i++){
   const id=await t.run(ctx=>ctx.db.insert('users',{name:'SIM '+i,email:'sim'+i+'@example.invalid'}));
   await t.run(ctx=>ctx.db.insert('subscriptions',{owner:id,expiresAt:Date.now()+31536000000,updatedAt:Date.now(),updatedBy:id}));
   const session=await t.mutation((componentsGeneric() as any).auth.testing.create,{userId:id});const client=t.withIdentity({subject:session});await client.mutation(api.store.initialize,{});
   let snapshot=await client.query(api.store.snapshot,{});snapshot.data.customers=[{id:'customer',name:'SIM customer',phone:'12125550100',notes:''}];
   let data=Ledger.openingDebt(snapshot.data,{customerId:'customer',amount:10000,debtDate:'2026-12-07',notes:'simulation',id:'opening-'+i,at:new Date(base).toISOString()});
   await client.mutation(api.store.save,{expectedRevision:snapshot.revision,data});await client.action(api.receipts.setEnabled,{enabled:true});
   await t.mutation(internal.receipts.configure,{user:id,enabled:true,phone:'1202555'+String(100+i).padStart(4,'0')});
   for(let j=0;j<2;j++){
    snapshot=await client.query(api.store.snapshot,{});data=Ledger.payment(snapshot.data,{customerId:'customer',amount:100,notes:'SIM',id:'pay-'+i+'-'+j,at:new Date(base).toISOString()});
    await client.mutation(api.store.save,{expectedRevision:snapshot.revision,data});const saved=await client.query(api.store.snapshot,{});
    // Repeated form/save request must not enqueue the same payment twice.
    await client.mutation(api.store.save,{expectedRevision:saved.revision,data:saved.data});
   }
   merchants.push({id,client});
  }
  const seededMs=Number(realNow()-start)/1e6;
  expect(await t.run(ctx=>ctx.db.query('whatsappReceipts').collect())).toHaveLength(200);
  const delivered=new Map<string,string>(),ackLost=new Set<string>();let requests=0,uncertainResponses=0;const offlineSeen=new Set<string>();
  const traces:any[]=[];const faultOwners=new Set(merchants.slice(0,10).map(x=>x.id));
  vi.stubEnv('WHATSAPP_BRIDGE_URL','https://isolated-sim.invalid');vi.stubEnv('WHATSAPP_BRIDGE_SECRET','simulation-only');
  vi.stubGlobal('fetch',async(url:any,options:any)=>{
   expect(String(url)).toBe('https://isolated-sim.invalid/receipt');requests++;const body=JSON.parse(options.body);const id=body.requestId;
   if(mode==='simultaneous_reconnect'&&!offlineSeen.has(body.merchant)){offlineSeen.add(body.merchant);traces.push({at:Date.now()-base,merchant:body.merchant,requestId:id,offline:true});return new Response(JSON.stringify({status:'WAITING',reason:'NOT_LINKED',retryAfterMs:30000}),{status:200});}
   const existed=delivered.has(id);if(!existed)delivered.set(id,'sim-message-'+delivered.size);
   traces.push({at:Date.now()-base,merchant:body.merchant,requestId:id,duplicate:existed});
   // The simulated transport accepts a send, but its first acknowledgement is lost for 10 merchants.
   if(mode==='ack_loss'&&faultOwners.has(body.merchant)&&!ackLost.has(body.merchant)){
    ackLost.add(body.merchant);uncertainResponses++;throw new Error('SIMULATED_ACK_LOSS');
   }
   return new Response(JSON.stringify({status:'ACCEPTED',messageId:delivered.get(id)}),{status:200});
  });
  let rounds=0;
  for(;rounds<30;rounds++){
   const configs=await t.run(ctx=>ctx.db.query('whatsapp').collect());const due=configs.filter(c=>c.wakeAt!==undefined&&c.wakeAt<=Date.now());
   if(due.length){
    const jobs=due.flatMap(c=>[t.action(internal.receipts.dispatch,{user:c.owner,token:c.wakeToken!}),t.action(internal.receipts.dispatch,{user:c.owner,token:c.wakeToken!})]);
    await Promise.all(jobs);
   }
   const rows=await t.run(ctx=>ctx.db.query('whatsappReceipts').collect());if(rows.every(x=>x.status==='ACCEPTED'))break;
   const next=await t.run(async ctx=>(await ctx.db.query('whatsapp').collect()).filter(c=>c.wakeAt!==undefined).map(c=>c.wakeAt!));expect(next.length).toBeGreaterThan(0);
   vi.setSystemTime(Math.max(Date.now()+1,Math.min(...next)));
  }
  const rows=await t.run(ctx=>ctx.db.query('whatsappReceipts').collect());expect(rows.filter(x=>x.status==='ACCEPTED')).toHaveLength(200);expect(delivered.size).toBe(200);expect(uncertainResponses).toBe(mode==='ack_loss'?10:0);if(mode==='simultaneous_reconnect')expect(offlineSeen.size).toBe(100);
  const counts=await t.run(ctx=>ctx.db.query('records').collect());expect(counts.filter(x=>x.kind==='transactions'&&x.data.type==='debt_payment')).toHaveLength(200);
  const delay=rows.map(x=>x.finishedAt!-x.createdAt).sort((a,b)=>a-b);const percentile=(p:number)=>delay[Math.ceil(delay.length*p)-1];
  const result={mode,injectedOfflineResponses:offlineSeen.size,kind:'isolated in-memory production queue simulation, not 100 live WhatsApp numbers',merchants:100,payments:200,repeatedSaves:200,concurrentWorkerFanout:200,transportRequests:requests,uniqueSimulatedDeliveries:delivered.size,duplicatePhysicalDeliveries:0,injectedLostAcknowledgements:uncertainResponses,statusCounts:Object.fromEntries(['ACCEPTED','UNKNOWN','PENDING','SENDING','CANCELED'].map(status=>[status,rows.filter(x=>x.status===status).length])),virtualQueueDelayMs:{min:delay[0],p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:delay.at(-1)},virtualDurationMs:Date.now()-base,realRuntimeMs:Number(realNow()-start)/1e6,seedRuntimeMs:seededMs,rssStartMiB:rssStart/1048576,rssEndMiB:process.memoryUsage().rss/1048576,transportHasNoRealNetwork:true,rounds:rounds+1,traces};
  const out=process.env.DEYONI_BENCHMARK_OUTPUT||resolve('../queue-benchmark-result.json');scenarios.push(result);writeFileSync(out,JSON.stringify({scenarios},null,2));console.log('QUEUE_BENCHMARK',JSON.stringify({...result,traces:undefined}));
 }finally{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.useRealTimers();}
},120000);
