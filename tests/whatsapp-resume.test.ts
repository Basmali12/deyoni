import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {it,expect,vi} from 'vitest';

function setup(ready=true){
 const dom=new JSDOM('<main></main>',{url:'http://127.0.0.1:5196/#settings/whatsapp',pretendToBeVisual:true});
 const call=vi.fn(async()=>({status:'WORKING',phone:'9647773307755'}));
 const cloud={enabled:true,isReady:()=>ready,whatsapp:call};(dom.window as any).Cloud=cloud;
 const context:any={window:dom.window,document:dom.window.document,location:dom.window.location,Cloud:cloud,state:{customers:[]},head:()=>'',icon:()=>'',escapeHtml:String,refreshIcons(){},ReceiptSettings:{refresh:vi.fn()},setTimeout:()=>1,clearTimeout(){}};
 vm.createContext(context);vm.runInContext(readFileSync('whatsapp-settings.js','utf8')+'\nglobalThis.subject=WhatsAppSettings;',context);
 const mount=()=>{dom.window.document.querySelector('main')!.innerHTML=context.subject.render();context.subject.bind();};
 return {dom,context,cloud,call,mount};
}
it('checks the existing session on opening and after a fresh page load without relinking',async()=>{
 for(let reload=0;reload<2;reload++){
  const {dom,call,mount}=setup();mount();await vi.waitFor(()=>expect(dom.window.document.querySelector('#whatsapp-status')?.textContent).toContain('واتساب مربوط'));
  expect(call.mock.calls.map((args:any)=>args[0])).toEqual(['status']);expect(dom.window.document.querySelector<HTMLInputElement>('[name=phone]')!.readOnly).toBe(true);dom.window.close();
 }
});
it('waits for authentication, refreshes on return, and ignores other sections',async()=>{
 const {dom,cloud,call,mount}=setup(false);mount();await Promise.resolve();expect(call).not.toHaveBeenCalled();
 cloud.isReady=()=>true;mount();await vi.waitFor(()=>expect(dom.window.document.querySelector('#whatsapp-link-form button')?.textContent).toBe('واتساب مربوط'));expect(call).toHaveBeenCalledTimes(1);
 dom.window.dispatchEvent(new dom.window.Event('focus'));await vi.waitFor(()=>expect(call).toHaveBeenCalledTimes(2));
 dom.window.history.replaceState(null,'','#settings/store');dom.window.dispatchEvent(new dom.window.Event('focus'));await Promise.resolve();expect(call).toHaveBeenCalledTimes(2);dom.window.close();
});
it('shows a failed check without relinking or repeating requests in a loop',async()=>{
 const {dom,call,mount}=setup();call.mockRejectedValueOnce(Error('الاتصال بالخدمة مو متوفر'));mount();await vi.waitFor(()=>expect(dom.window.document.querySelector('[role=alert]')?.textContent).toContain('الاتصال بالخدمة مو متوفر'));expect(call.mock.calls.map((args:any)=>args[0])).toEqual(['status']);dom.window.close();
});
it('does not apply a previous account status after sign-out',async()=>{
 const {dom,context,call,mount}=setup();let resolve:any;call.mockImplementation(()=>new Promise(r=>{resolve=r;}));mount();await vi.waitFor(()=>expect(call).toHaveBeenCalledTimes(1));
 context.subject.reset();resolve({status:'WORKING',phone:'9647773307755'});await Promise.resolve();await Promise.resolve();expect(context.subject.render()).not.toContain('+9647773307755');dom.window.close();
});
