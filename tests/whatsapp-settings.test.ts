import {it,expect,vi} from 'vitest';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

it('requests a pairing code once when startup reaches the linking stage',async()=>{
  const call=vi.fn(async(operation:string)=>operation==='activate'?{status:'STARTING'}:operation==='pair'?{code:'ABCD-EFGH'}:{status:'SCAN_QR_CODE'});
  const cloud={enabled:true,whatsapp:call};
  const context=vm.createContext({Cloud:cloud,window:{Cloud:cloud},location:{hash:'#settings'},document:{querySelector:()=>null},setTimeout:()=>1,clearTimeout(){}});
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
 const cloud={enabled:true,whatsapp:call};
 const context=vm.createContext({Cloud:cloud,window:{Cloud:cloud},location:{hash:'#settings'},document:{querySelector:()=>null},setTimeout:()=>1,clearTimeout(){}});
 const source=readFileSync('whatsapp-settings.js','utf8').replace('return {render:renderCard','return {requestQr,render:renderCard');
 vm.runInContext(source+'\nthis.subject=WhatsAppSettings;',context);
 await context.subject.requestQr();await context.subject.refresh();await context.subject.refresh();
 expect(call.mock.calls.map(x=>x[0])).toEqual(['qr','status','qr','status','qr']);
});
