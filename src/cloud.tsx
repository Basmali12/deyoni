import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ConvexReactClient,useConvexAuth} from 'convex/react';
import {ConvexAuthProvider,useAuthActions} from '@convex-dev/auth/react';
import {useSignInWithGoogle,useOauth} from '@convex-dev/auth/methods/google/react';
import {api} from '../convex/_generated/api';

declare const escapeHtml:(s:any)=>string;
declare const toast:(s:string)=>void;
declare const render:()=>void;
declare const BackupData:any;
declare const WhatsAppSettings:any;
declare const ReceiptSettings:any;
declare const CustomerPortal:any;
declare const __CONVEX_URL__:string;
const client=new ConvexReactClient(__CONVEX_URL__);
let hooks:any,user:any=null,revision=-1,ready=false,signOutAction:any,drive:any={connected:false},uiDefaults:any={},unsubscribe:(()=>void)|undefined;
const images=new Map<string,string>(),uploads=new Map<string,string>();
const message=(e:any)=>typeof e?.data==='string'?e.data:(e?.message||'ما گدرنا نتصل. جرّب مرة ثانية.');
function decorate(data:any){const copy=structuredClone(data);copy.ui={...uiDefaults,...hooks.read().ui};copy.cart=hooks.read().cart;copy.drafts=hooks.read().drafts;return copy;}
async function hydrate(data:any){for(const p of data.products??[]){if(!p.imageStorageId||images.has(p.imageStorageId))continue;try{const image=await client.action(api.drive.image,{fileId:p.imageStorageId});images.set(p.imageStorageId,image);uploads.set(image,p.imageStorageId);if(!document.querySelector('dialog[open]'))render();}catch{/* Keep the product usable when Drive is unavailable. */}}}
function installSnapshot(snapshot:any){if(!snapshot||document.querySelector('dialog[open]'))return;revision=snapshot.revision;ready=true;hooks.write(decorate(snapshot.data));hydrate(snapshot.data);document.querySelector('#save-state span')!.textContent='محفوظ سحابياً';}
function Auth(){
  const {isLoading,isAuthenticated}=useConvexAuth();const {signIn}=useSignInWithGoogle(api.auth);const {flowError}=useOauth();const {signOut}=useAuthActions();const [error,setError]=useState('');const [connecting,setConnecting]=useState(false);
  useEffect(()=>{signOutAction=signOut;},[signOut]);
  useEffect(()=>{
    let active=true;unsubscribe?.();ready=false;revision=-1;
    document.body.classList.toggle('cloud-locked',!isAuthenticated);
    if(!isAuthenticated){user=null;images.clear();uploads.clear();WhatsAppSettings.reset();ReceiptSettings.reset();CustomerPortal.reset();hooks.clear();return;}
    document.body.classList.add('cloud-locked');
    (async()=>{try{user=await client.query(api.users.current,{});await client.mutation(api.store.initialize,{});const snapshot=await client.query(api.store.snapshot,{});if(!active)return;drive=await client.query(api.drive.status,{});installSnapshot(snapshot);const watch=client.watchQuery(api.store.snapshot,{});unsubscribe=watch.onUpdate(()=>{try{installSnapshot(watch.localQueryResult());}catch{toast('المزامنة ما كملت. تأكد من النت وجرب.');}});setError('');document.body.classList.remove('cloud-locked');}catch(e){document.body.classList.add('cloud-locked');setError(message(e));}})();
    return()=>{active=false;unsubscribe?.();};
  },[isAuthenticated]);
  if(isAuthenticated&&!error)return <div className="cloud-login-card cloud-loading">دا نفتح حساب محلك…</div>;
  return <section className="cloud-login-card"><div className="cloud-login-mark">د</div><h1>ديوني</h1><p>حسابات محلك، محفوظة إلك.</p><button className="primary-button" disabled={isLoading||connecting} onClick={async()=>{setError('');setConnecting(true);try{const result=await signIn({redirectTo:location.origin+location.pathname});if(result.status!=='redirect')setError('ما گدرنا نبدي تسجيل Google.');}catch(e){setError(message(e));}finally{setConnecting(false);}}}>{isLoading||connecting?'دا نتصل…':'ادخل بحساب Google'}</button><p className="note">كل متجر بحساب مستقل. تربط Google Drive لحفظ صور منتجاتك من الإعدادات.</p>{(error||flowError)&&<p role="alert" className="form-error">{error||'ما گدرنا نكمّل تسجيل Google. جرّب مرة ثانية.'}</p>}</section>;
}

const Cloud={
  enabled:true,
  async start(options:any){hooks=options;uiDefaults=structuredClone(hooks.read().ui);document.body.classList.add('cloud-locked');const root=document.createElement('div');root.id='cloud-auth-root';document.body.append(root);createRoot(root).render(<ConvexAuthProvider client={client} storageNamespace={'deyoni:'+__CONVEX_URL__} api={{refreshSession:api.auth.refreshSession,signOut:api.auth.signOut,isAuthenticated:api.auth.isAuthenticated}}><Auth/></ConvexAuthProvider>);},
  saveUI(){return true;},
  isReady(){return ready;},
  async portalSettings(){return client.query(api.customerPortal.merchantSettings,{});},
  async savePortalSettings(data:any){return client.mutation(api.customerPortal.saveSettings,data);},
  async customerAccess(customerId:string,reset=false){return client.action(api.customerPortal.merchantAccess,{customerId,reset});},
  watchCustomerRequests(callback:any,cursor:string|null=null){const watch=client.watchQuery(api.customerPortal.merchantRequests,{cursor});const update=()=>{try{const data=watch.localQueryResult();if(data)callback(data);}catch{toast('ما گدرنا نحدّث طلبات التسديد. تأكد من النت.');}};const stop=watch.onUpdate(update);update();return stop;},
  async reviewCustomerPayment(id:any,decision:'APPROVED'|'REJECTED',reason=''){return client.mutation(api.customerPortal.review,{id,decision,reason});},
  async exportPaymentRequests(){let cursor:string|null=null,rows:any[]=[];do{const result=await client.query(api.customerPortal.exportPage,{cursor});rows.push(...result.page);cursor=result.isDone?null:result.continueCursor;}while(cursor);return rows;},
  async sendWhatsappReminder(id:any){return client.mutation(api.receipts.sendReminder,{id});},
  async deleteCustomerRequest(id:any){return client.mutation(api.customerPortal.deleteRequest,{id});},
  async customerProof(id:any){return client.action(api.customerPortal.proofImage,{id});},
  async refreshStore(){installSnapshot(await client.query(api.store.snapshot,{}));},
  async receiptSettings(){if(!ready)throw Error('انتظر اكتمال المزامنة.');return client.query(api.receipts.settings,{});},
  async setReceiptsEnabled(enabled:boolean){if(!ready)throw Error('انتظر اكتمال المزامنة.');return client.action(api.receipts.setEnabled,{enabled});},
  async whatsapp(operation:string,args:any){if(!ready)throw Error('سجّل الدخول وانتظر اكتمال المزامنة.');const calls={status:api.whatsapp.status,activate:api.whatsapp.activate,pair:api.whatsapp.pair,qr:api.whatsapp.qr,test:api.whatsapp.test};const fn=calls[operation as keyof typeof calls];if(!fn)throw Error('عملية مو متوفرة.');return client.action(fn as any,args);},
  normalizePhone(value:string){let n=String(value).trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()+-]/g,'');if(n.startsWith('00'))n=n.slice(2);if(/^07\d{9}$/.test(n))n='964'+n.slice(1);if(!/^[1-9]\d{7,14}$/.test(n))throw Error('اكتب رقم هاتف صحيح ويا رمز الدولة، مثل +9647XXXXXXXXX.');return n;},
  photo(product:any){return product.imageStorageId?images.get(product.imageStorageId)||'':'';},
  async commit(transform:any,options:any={}){
    if(!ready)throw Error('انتظر اكتمال تسجيل الدخول والمزامنة.');
    const snapshot=await client.query(api.store.snapshot,{});if(!snapshot||snapshot.revision!==revision){if(snapshot){revision=snapshot.revision;hooks.write(decorate(snapshot.data));}throw Error('تغيّرت الحسابات من جهاز ثاني. راجع البيانات وارجع العملية.');}
    const next=transform(decorate(snapshot.data));
    for(const p of next.products){if(p.imageData){const id=uploads.get(p.imageData);if(!id)throw Error('ارجع رفع صورة المنتج حتى تنحفظ بدرايف.');p.imageStorageId=id;p.imageData='';}p.imageUrl='';}
    const sent=structuredClone(next);sent.ui={category:'الكل',search:''};sent.cart=[];sent.drafts={};
    const updated=await client.mutation(api.store.save,{expectedRevision:revision,data:sent,restore:!!options.replace});revision=updated;
    // Include customer reference numbers assigned by the server on the first save.
    try{const saved=await client.query(api.store.snapshot,{});if(saved?.revision===updated)next.customers=saved.data.customers;}catch{/* The mutation is already committed; a failed refresh must not trigger a duplicate save. */}
    hooks.write(next);document.querySelector('#save-state span')!.textContent='محفوظ سحابياً';
  },
  async compressWebP(file:File){
    if(!drive.connected)throw Error('اربط Google Drive من الإعدادات قبل رفع الصور.');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('اختار صورة JPG أو PNG أو WebP أصغر من 10 ميغابايت.');
    const image=await createImageBitmap(file);let data='';try{for(const size of [960,800,640]){const factor=Math.min(1,size/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*factor));canvas.height=Math.max(1,Math.round(image.height*factor));canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/webp',.85);if(data.length<=210000)break;}}finally{image.close();}
    if(data.length>210000)throw Error('ما گدرنا نقلّل حجم الصورة.');const result=await client.action(api.drive.upload,{dataUrl:data});uploads.set(data,result.fileId);images.set(result.fileId,data);return data;
  },
  panel(){return `<section class="card settings-card cloud-account-card">${'<div class="card-head"><div><h2>حساب المحل وصور المنتجات</h2><p>'+escapeHtml(user?.email||'')+'</p></div></div>'}<p class="backup-description">${drive.connected?'Google Drive مربوط. صور منتجاتك تنحفظ بدرايفك.':'اربط Google Drive حتى تحفظ صور منتجاتك بحسابك.'}</p><div class="backup-actions"><button class="outline-button" data-cloud-action="drive">${drive.connected?'إعادة ربط Google Drive':'ربط Google Drive'}</button><button class="outline-button" data-cloud-action="logout">اطلع من الحساب</button></div></section>`;},
  async prepareAccountReset(){if(!ready)throw Error('ادخل لحسابك بالأول.');const s=await client.query(api.store.snapshot,{});return {data:s!.data,revision:s!.revision};},
  async resetAccounts(prepared:any){if(prepared.revision!==revision)throw Error('تغيّرت الحسابات. نزّل نسخة جديدة.');await Cloud.commit((data:any)=>BackupData.resetAccounts(data));},
  async changeAdminPassword(){return {success:false,message:'حسابك يدخل عن طريق Google. إدارة كلمة السر من حساب Google.'};},
};
(window as any).Cloud=Cloud;
document.addEventListener('click',async(event)=>{const button=(event.target as Element).closest('[data-cloud-action]') as HTMLButtonElement|null;if(!button)return;button.disabled=true;try{if(button.dataset.cloudAction==='drive'){const redirect=location.origin+location.pathname;location.assign(await client.action(api.drive.start,{redirect}));}if(button.dataset.cloudAction==='logout')await signOutAction?.();}catch(e){toast(message(e));}finally{button.disabled=false;}});
