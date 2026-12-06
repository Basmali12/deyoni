import {it,expect,vi} from 'vitest';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function setup(){
 const listeners:any={},banner:any={innerHTML:'',setAttribute(){}},status={textContent:''},replace=vi.fn();let modal=false;
 const fetch=vi.fn(async()=>({ok:true,json:async()=>({version:'1.10.1',build:'222222222222'})}));
 const context=vm.createContext({URL,Date,Promise,fetch,location:{href:'https://example.com/customer.html?shop=shop123#debts',replace},navigator:{},AppDialog:{confirm:vi.fn(async()=>true),notice:vi.fn(async()=>true)},setInterval:()=>1,window:{isSecureContext:true,addEventListener(){}},document:{hidden:false,querySelector:(selector:string)=>selector.includes('app-version')?{content:'1.10.0'}:selector.includes('app-build')?{content:'111111111111'}:selector==='#app-update-status'?status:selector==='#app-update-banner'?banner:modal?{}:null,createElement:()=>banner,body:{append(){}},addEventListener:(type:string,handler:any)=>listeners[type]=handler}});
 vm.runInContext(readFileSync('app-update.js','utf8')+'\nthis.subject=AppUpdate;',context);
 return {context,banner,fetch,replace,listeners,setModal:(value:boolean)=>modal=value};
}
it('offers newer releases, ignores invalid versions and older releases, and checks a static file',async()=>{
 const t=setup();await t.context.subject.check();await vi.waitFor(()=>expect(t.banner.innerHTML).toContain('حدّث التطبيق'));
 expect(t.context.subject.newer({version:'1.9.0',build:'222222222222'})).toBe(false);expect(t.context.subject.newer({version:'1.10.0',build:'111111111111'})).toBe(false);expect(t.context.subject.newer({version:'<script>',build:'222222222222'})).toBe(false);
 expect(String(t.fetch.mock.calls[0][0])).toContain('/version.json?check=');
});
it('updates while preserving the shop link and blocks updates with an open editing dialog',async()=>{
 const t=setup();await vi.waitFor(()=>expect(t.banner.innerHTML).toContain('حدّث التطبيق'));
 const button:any={dataset:{appUpdate:'install'},disabled:false};const event={target:{closest:()=>button}};
 t.setModal(true);t.listeners.click(event);expect(t.replace).not.toHaveBeenCalled();expect(t.context.AppDialog.notice).toHaveBeenCalled();
 t.setModal(false);t.listeners.click(event);await vi.waitFor(()=>expect(t.replace).toHaveBeenCalled());const url=new URL(t.replace.mock.calls[0][0]);expect(url.searchParams.get('shop')).toBe('shop123');expect(url.hash).toBe('#debts');expect(url.searchParams.get('app_version')).toBe('222222222222');
});
