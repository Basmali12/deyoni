import {it,expect,vi} from 'vitest';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

it('requests a pairing code once when startup reaches the linking stage',async()=>{
  const call=vi.fn(async(operation:string)=>operation==='activate'?{status:'STARTING'}:operation==='pair'?{code:'ABCD-EFGH'}:{status:'SCAN_QR_CODE'});
  const cloud={enabled:true,isReady:()=>true,whatsapp:call};
  const context=vm.createContext({Cloud:cloud,window:{Cloud:cloud,addEventListener(){}},location:{hash:'#settings/whatsapp'},document:{addEventListener(){},querySelector:()=>null},setTimeout:()=>1,clearTimeout(){}});
  const source=readFileSync('whatsapp-settings.js','utf8').replace('return {render:renderCard','return {activate,render:renderCard');
  vm.runInContext(source+'\nthis.subject=WhatsAppSettings;',context);
  await context.subject.activate();
  expect(call.mock.calls.map(x=>x[0])).toEqual(['activate']);
  await context.subject.refresh();
  await context.subject.refresh();
  expect(call.mock.calls.map(x=>x[0])).toEqual(['activate','status','pair','status']);
});

it('waits for fresh QR after an expired session restarts',async()=>{
 const call=vi.fn(async(operation:string)=>operation==='status'?{status:'SCAN_QR_CODE'}:call.mock.calls.filter(x=>x[0]==='qr').length===1?{status:'STARTING'}:{qr:'data:image/png;base64,test'});
 const cloud={enabled:true,isReady:()=>true,whatsapp:call};
 const context=vm.createContext({Cloud:cloud,window:{Cloud:cloud,addEventListener(){}},location:{hash:'#settings/whatsapp'},document:{addEventListener(){},querySelector:()=>null},setTimeout:()=>1,clearTimeout(){}});
 const source=readFileSync('whatsapp-settings.js','utf8').replace('return {render:renderCard','return {requestQr,render:renderCard');
 vm.runInContext(source+'\nthis.subject=WhatsAppSettings;',context);
 await context.subject.requestQr();await context.subject.refresh();await context.subject.refresh();
 expect(call.mock.calls.map(x=>x[0])).toEqual(['qr','status','qr','status','qr']);
});

it('uses phone code first and clears it on provider failure without inventing an expiry',async()=>{
 let failed=false;const delays:number[]=[];
 const call=vi.fn(async(operation:string)=>operation==='pair'?{code:'ABCD-EFGH'}:{status:failed?'FAILED':'SCAN_QR_CODE'});
 const cloud={enabled:true,isReady:()=>true,whatsapp:call};
 const context=vm.createContext({Cloud:cloud,window:{Cloud:cloud,addEventListener(){}},head:()=>'',icon:()=>'',escapeHtml:String,state:{customers:[]},location:{hash:'#settings/whatsapp'},document:{addEventListener(){},querySelector:()=>null},setTimeout:(_fn:any,delay:number)=>{delays.push(delay);return delays.length;},clearTimeout(){}});
 const source=readFileSync('whatsapp-settings.js','utf8').replace('return {render:renderCard','return {activate,render:renderCard');
 vm.runInContext(source+'\nthis.subject=WhatsAppSettings;',context);
 await context.subject.activate();
 const html=context.subject.render();
 expect(html).toContain('ABCD-EFGH');expect(html).toContain('من نفس الموبايل');expect(html).toContain('حسب واتساب');expect(html).toContain('انسخ الكود');expect(html).toContain('ما ضبط الكود؟ استخدم QR');
 expect(call.mock.calls.map(x=>x[0])).toEqual(['activate','pair']);expect(delays.every(x=>x===5000)).toBe(true);
 failed=true;await context.subject.refresh();expect(context.subject.render()).not.toContain('ABCD-EFGH');
});
