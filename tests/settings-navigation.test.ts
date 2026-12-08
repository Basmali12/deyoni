import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {describe,it,expect,vi} from 'vitest';

function setup(hash='#settings',paid=true){
 const dom=new JSDOM('<main></main>',{url:'http://127.0.0.1:5196/'+hash});const {window}=dom;
 const card=(name:string)=>()=>`<section data-test="${name}">${name}</section>`;
 const cloud={enabled:true,whatsappAllowed:()=>paid,accountId:()=> 'merchant-public-id',panel:card('account')};(window as any).Cloud=cloud;(window as any).AppUpdate={panel:card('updates')};window.scrollTo=vi.fn();
 const ctx:any={window,document:window.document,history:window.history,location:window.location,state:{store:{name:'متجري'}},escapeHtml:String,icon:(name:string)=>`<i>${name}</i>`,head:(title:string)=>`<h2>${title}</h2>`,Cloud:cloud,WhatsAppSettings:{render:card('whatsapp')},ReceiptSettings:{render:card('receipts')},CustomerPortal:{render:card('customer')},BannerSettings:{render:card('banners')},NAV:[{id:'settings'},{id:'pos'}]};
 ctx.AppDialog={notice:vi.fn()};vm.createContext(ctx);vm.runInContext(readFileSync('app.js','utf8').match(/function route\(\)\{[^\n]+/)![0],ctx);
 vm.runInContext(readFileSync('settings.js','utf8')+'\nglobalThis.settings=Settings;',ctx);
 ctx.render=()=>{window.document.querySelector('main')!.innerHTML=ctx.settings.render();};
 window.addEventListener('hashchange',ctx.render);ctx.settings.init();ctx.render();return {ctx,window,dom};
}
describe('Settings sections and native Back',()=>{
 it('shows account ID, subscription state, and benefits; locks both WhatsApp sections for unpaid merchants',()=>{
  const {window,ctx,dom}=setup('#settings',false);expect(window.document.querySelector<HTMLInputElement>('[data-account-id]')!.value).toBe('merchant-public-id');expect(window.document.querySelector('[data-settings=subscription-status]')!.textContent).toBe('غير مشترك');
  for(const section of ['whatsapp','receipts']){window.document.querySelector<HTMLAnchorElement>('[data-settings-section='+section+']')!.click();expect(window.location.hash).toBe('#settings');}expect(ctx.AppDialog.notice).toHaveBeenCalledTimes(2);expect(ctx.AppDialog.notice.mock.calls[0][0].title).toBe('مزايا الاشتراك');dom.window.close();
 });
 it('does not render a paid form from an unpaid direct link',()=>{const {window,dom}=setup('#settings/whatsapp',false);expect(window.document.querySelector('[data-test=whatsapp]')).toBeNull();expect(window.document.querySelector('[data-settings=subscription-benefits]')).not.toBeNull();dom.window.close();});
 it('shows compact horizontal menu rows without exposing all forms',()=>{
  const {window,dom}=setup();expect(window.document.querySelectorAll('[data-settings-section]')).toHaveLength(10);expect(window.document.querySelector('form')).toBeNull();expect(window.document.querySelector('[data-test]')).toBeNull();dom.window.close();
 });
 it('opens only the chosen section and the arrow returns to the menu',async()=>{
  const {window,ctx,dom}=setup();window.document.querySelector<HTMLAnchorElement>('[data-settings-section=whatsapp]')!.click();expect(ctx.route()).toBe('settings');expect(window.location.hash).toBe('#settings/whatsapp');expect(window.document.querySelectorAll('[data-test]')).toHaveLength(1);expect(window.document.querySelector('[data-test=receipts]')).toBeNull();
  window.document.querySelector<HTMLButtonElement>('[data-settings-back]')!.click();await vi.waitFor(()=>expect(window.location.hash).toBe('#settings'));expect(window.document.querySelector('.settings-menu')).not.toBeNull();dom.window.close();
 });
 it('supports phone/browser Back and Forward without exiting the app',async()=>{
  const {window,dom}=setup();window.document.querySelector<HTMLAnchorElement>('[data-settings-section=receipts]')!.click();window.history.back();await vi.waitFor(()=>expect(window.location.hash).toBe('#settings'));window.history.forward();await vi.waitFor(()=>expect(window.document.querySelector('[data-test=receipts]')).not.toBeNull());dom.window.close();
 });
 it('returns direct section links to settings without leaving the app',async()=>{
  const {window,dom}=setup('#settings/store');expect(window.document.querySelector('#store-settings')).not.toBeNull();window.document.querySelector<HTMLButtonElement>('[data-settings-back]')!.click();await vi.waitFor(()=>expect(window.location.hash).toBe('#settings'));dom.window.close();
 });
});
