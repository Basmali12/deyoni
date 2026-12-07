import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {it,expect,vi} from 'vitest';

it.each(['http://127.0.0.1:5196/#settings/customer','https://basmali12.github.io/deyoni/?app_version=test#settings/customer'])('copies a public customer link from merchant page %s',async address=>{
 const dom=new JSDOM('<main></main>',{url:address}),copy=vi.fn();
 const context:any={URL,window:dom.window,document:dom.window.document,location:dom.window.location,navigator:{clipboard:{writeText:copy}},Cloud:{isReady:()=>true,watchCustomerRequests:()=>()=>{},portalSettings:async()=>({shop:'shop-own-merchant',enabled:false,referenceMode:'optional',masterNumber:'',terms:''})},setInterval:()=>0,escapeHtml:String,head:()=>'',icon:()=>'',refreshIcons(){},toast:vi.fn()};
 vm.createContext(context);vm.runInContext(readFileSync('customer-portal.js','utf8')+'\nglobalThis.portal=CustomerPortal;',context);
 dom.window.document.querySelector('main')!.innerHTML=context.portal.render();context.portal.bind();
 await vi.waitFor(()=>expect(dom.window.document.querySelector<HTMLInputElement>('[aria-label="رابط تطبيق الزبون"]')?.value).toBe('https://basmali12.github.io/deyoni/customer.html?shop=shop-own-merchant'));
 dom.window.document.querySelector<HTMLButtonElement>('[data-portal="copy-link"]')!.click();
 expect(copy).toHaveBeenCalledWith('https://basmali12.github.io/deyoni/customer.html?shop=shop-own-merchant');expect(dom.window.document.querySelector<HTMLAnchorElement>('.wa-actions a')!.href).toBe(copy.mock.calls[0][0]);dom.window.close();
});
