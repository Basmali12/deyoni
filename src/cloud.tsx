import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ConvexReactClient,useConvexAuth} from 'convex/react';
import {ConvexAuthProvider,useAuthActions} from '@convex-dev/auth/react';
import {useSignInWithGoogle,useOauth} from '@convex-dev/auth/methods/google/react';
import {api} from '../convex/_generated/api';
import {patchMerchantPhoto} from './merchant-photos';
import {cachedMerchant,clearMerchantCache} from './merchant-cache';
import {listenForPurchasePush} from './push-client';

declare const escapeHtml:(s:any)=>string;
declare const toast:(s:string)=>void;
declare const render:()=>void;
declare const BackupData:any;
declare const WhatsAppSettings:any;
declare const ReceiptSettings:any;
declare const CustomerPortal:any;
declare const BannerSettings:any;
declare const __CONVEX_URL__:string;
const client=new ConvexReactClient(__CONVEX_URL__);
let hooks:any,user:any=null,revision=-1,ready=false,signOutAction:any,drive:any={connected:false},uiDefaults:any={},unsubscribe:(()=>void)|undefined,unsubscribeUser:(()=>void)|undefined;
const images=new Map<string,string>(),uploads=new Map<string,string>();
const message=(e:any)=>typeof e?.data==='string'?e.data:(e?.message||'ما گدرنا نتصل. جرّب مرة ثانية.');
function decorate(data:any){const copy=structuredClone(data);copy.ui={...uiDefaults,...hooks.read().ui};copy.cart=hooks.read().cart;copy.drafts=hooks.read().drafts;return copy;}
let photoGeneration=0,cacheScope="";
const pendingPhotos=new Map<string,Promise<string>>();
async function hydrate(data:any){const generation=photoGeneration;for(const p of data.products??[]){if(generation!==photoGeneration)return;const id=p.imageStorageId;if(!id||images.has(id))continue;let pending=pendingPhotos.get(id);if(!pending){pending=(async()=>{const scope=cacheScope,cached=await cachedMerchant(scope,"photo:"+id);if(cached)return cached;const image=await client.action(api.drive.image,{fileId:id});if(generation===photoGeneration)await cachedMerchant(scope,"photo:"+id,image);return image;})();pendingPhotos.set(id,pending);}try{const image=await pending;if(generation!==photoGeneration)return;if(!images.has(id)){images.set(id,image);uploads.set(image,id);patchMerchantPhoto(id,image);}}catch{/* Keep the product usable when Drive is unavailable. */}finally{if(pendingPhotos.get(id)===pending)pendingPhotos.delete(id);}}}
function installSnapshot(snapshot:any){if(!snapshot||document.querySelector('dialog[open]')||(ready&&snapshot.revision<=revision))return;const changed=revision!==snapshot.revision;revision=snapshot.revision;ready=true;if(changed)hooks.write(decorate(snapshot.data));void cachedMerchant(cacheScope,"snapshot",snapshot);hydrate(snapshot.data);document.querySelector('#save-state span')!.textContent='محفوظ سحابياً';}
function Auth(){
  const {isLoading,isAuthenticated}=useConvexAuth();const {signIn}=useSignInWithGoogle(api.auth);const {flowError}=useOauth();const {signOut}=useAuthActions();const [error,setError]=useState('');const [connecting,setConnecting]=useState(false);
  const [needsDrive,setNeedsDrive]=useState(false),[attempt,setAttempt]=useState(0);
  async function connectDrive(){setError('');setConnecting(true);try{location.assign(await client.action(api.drive.start,{redirect:location.origin+location.pathname}));}catch(e){setError(message(e));setConnecting(false);}}
  useEffect(()=>{signOutAction=signOut;},[signOut]);
  useEffect(()=>{
    if(isLoading)return;let active=true;photoGeneration++;pendingPhotos.clear();unsubscribe?.();unsubscribeUser?.();ready=false;revision=-1;
    document.body.classList.toggle('cloud-locked',!isAuthenticated);
    if(!isAuthenticated){void clearMerchantCache(cacheScope);cacheScope="";user=null;drive={connected:false};setNeedsDrive(false);images.clear();uploads.clear();WhatsAppSettings.reset();ReceiptSettings.reset();CustomerPortal.reset();BannerSettings.reset();hooks.clear();return;}
    document.body.classList.add('cloud-locked');
    (async()=>{try{
      const account=await client.query(api.users.current,{});if(!active)return;if(!account)throw Error("ما كمل التحقق من حسابك.");user=account;cacheScope=account.id?__CONVEX_URL__+"|"+account.id:"";
      const connection=await client.query(api.drive.status,{});if(!active)return;drive=connection;
      if(drive.connected){const cached=await cachedMerchant(cacheScope,"snapshot");if(!active)return;if(cached?.data&&Number.isSafeInteger(cached.revision)){revision=cached.revision;hooks.write(decorate(cached.data));document.body.classList.remove("cloud-locked");document.querySelector("#save-state span")!.textContent="دا نحدّث الحسابات…";hydrate(cached.data);}}
      const url=new URL(location.href),result=url.searchParams.get('drive');
      if(result){url.searchParams.delete('drive');history.replaceState(null,'',url);}
      if(!drive.connected){document.body.classList.add("cloud-locked");
        setNeedsDrive(true);
        if(result==='failed'){setError('ربط درايف ما كمل. وافق على صلاحية الملفات وبنفس الإيميل حتى نفتح محلك.');return;}
        setConnecting(true);const next=await client.action(api.drive.start,{redirect:location.origin+location.pathname});if(active)location.assign(next);return;
      }
      // Re-check saved consent on entry so revoked permission can be renewed here.
      try{await client.action(api.drive.verify,{});}catch(e){if(active)setNeedsDrive(true);throw e;}
      if(!active)return;setNeedsDrive(false);setConnecting(false);
      await client.mutation(api.store.initialize,{});const snapshot=await client.query(api.store.snapshot,{});if(!active)return;
      const accountWatch=client.watchQuery(api.users.current,{});unsubscribeUser=accountWatch.onUpdate(()=>{const next=accountWatch.localQueryResult();if(active&&next){const changed=user?.subscriptionExpiresAt!==next.subscriptionExpiresAt||user?.notificationQuota?.used!==next.notificationQuota?.used||user?.notificationQuota?.unlimited!==next.notificationQuota?.unlimited;user=next;if(changed)window.dispatchEvent(new Event('deyoni-subscription'));}});
      installSnapshot(snapshot);const watch=client.watchQuery(api.store.snapshot,{});unsubscribe=watch.onUpdate(()=>{try{installSnapshot(watch.localQueryResult());}catch{toast('المزامنة ما كملت. تأكد من النت وجرب.');}});setError('');document.body.classList.remove('cloud-locked');
    }catch(e){if(active){document.body.classList.add('cloud-locked');setConnecting(false);setError(message(e));}}})();
    return()=>{active=false;photoGeneration++;pendingPhotos.clear();unsubscribe?.();unsubscribeUser?.();};
  },[isLoading,isAuthenticated,attempt]);
  if(isAuthenticated&&needsDrive)return <section className="cloud-login-card"><div className="cloud-login-mark">د</div><h1>نربط صور محلك</h1><p>نحفظ صور المنتجات والوصولات بدرايفك، على نفس إيميل دخولك.</p><p className="drive-account" dir="ltr">{user?.email}</p><button className="primary-button" disabled={connecting} onClick={connectDrive}>{connecting?'دا نفتح إذن Google…':'كمّل ربط درايف'}</button>{error&&<p role="alert" className="form-error">{error}</p>}<button className="outline-button" disabled={connecting} onClick={()=>signOut()}>ادخل بحساب ثاني</button></section>;
  if(isAuthenticated&&error)return <section className="cloud-login-card"><h1>ما كمل فتح المحل</h1><p role="alert" className="form-error">{error}</p><button className="primary-button" onClick={()=>{setError('');setAttempt(n=>n+1);}}>جرّب مرة ثانية</button><button className="outline-button" onClick={()=>signOut()}>اطلع من الحساب</button></section>;
  if(isAuthenticated&&!error)return <div className="cloud-login-card cloud-loading">دا نفتح حساب محلك…</div>;
  return <section className="cloud-login-card"><div className="cloud-login-mark">د</div><h1>ديوني</h1><p>حسابات محلك، محفوظة إلك.</p><button className="primary-button" disabled={isLoading||connecting} onClick={async()=>{setError('');setConnecting(true);try{const result=await signIn({redirectTo:location.origin+location.pathname});if(result.status!=='redirect')setError('ما گدرنا نبدي تسجيل Google.');}catch(e){setError(message(e));}finally{setConnecting(false);}}}>{isLoading||connecting?'دا نتصل…':'ادخل بحساب Google'}</button><p className="note">بعد الدخول نفتح إذن درايف بنفس إيميلك، حتى تنحفظ صور محلك بحسابك.</p>{(error||flowError)&&<p role="alert" className="form-error">{error||'ما گدرنا نكمّل تسجيل Google. جرّب مرة ثانية.'}</p>}</section>;
}

const Cloud={
  enabled:true,
  canAdd(kind:'products'|'customers'){return Cloud.whatsappAllowed()||hooks.read()[kind].length<(50);},
  notificationQuota(){return user?.notificationQuota||{unlimited:false,used:0,limit:25};},
  accountId(){return user?.id||'';},
  subscriptionExpiresAt(){return user?.subscriptionExpiresAt||0;},
  whatsappAllowed(){return (user?.subscriptionExpiresAt||0)>Date.now();},
  async start(options:any){listenForPurchasePush().catch(()=>{});hooks=options;uiDefaults=structuredClone(hooks.read().ui);document.body.classList.add('cloud-locked');const root=document.createElement('div');root.id='cloud-auth-root';document.body.append(root);createRoot(root).render(<ConvexAuthProvider client={client} storageNamespace={'deyoni:'+__CONVEX_URL__} api={{refreshSession:api.auth.refreshSession,signOut:api.auth.signOut,isAuthenticated:api.auth.isAuthenticated}}><Auth/></ConvexAuthProvider>);},
  saveUI(){return true;},
  isReady(){return ready;},
  async bannerList(){return client.query(api.banners.list,{});},
  async bannerImage(id:any){return client.action(api.banners.image,{id});},
  async bannerRemove(id:any){return client.action(api.banners.remove,{id});},
  async bannerUpload(dataUrl:string){return client.action(api.banners.upload,{dataUrl});},
  async compressBanner(file:File){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('اختار صورة JPG أو PNG أو WebP أصغر من ١٢ ميغابايت.');const image=await createImageBitmap(file);try{const canvas=document.createElement('canvas');canvas.width=1410;canvas.height=600;const scale=Math.max(canvas.width/image.width,canvas.height/image.height),w=image.width*scale,h=image.height*scale;canvas.getContext('2d')!.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h);for(const quality of [.88,.8,.7,.6]){const data=canvas.toDataURL('image/webp',quality);if(!data.startsWith('data:image/webp;'))throw Error('حدّث المتصفح حتى يدعم WebP.');if(data.length<400000)return data;}throw Error('الصورة ثقيلة. اختار صورة أبسط.');}finally{image.close();}},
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
    hooks.write(next);void cachedMerchant(cacheScope,'snapshot',{revision,data:{...next,cart:[],drafts:{}}});document.querySelector('#save-state span')!.textContent='محفوظ سحابياً';
  },
  async compressWebP(file:File){
    if(!drive.connected)throw Error('كمّل ربط درايف من شاشة الدخول قبل رفع الصور.');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('اختار صورة JPG أو PNG أو WebP أصغر من 10 ميغابايت.');
    const image=await createImageBitmap(file);let data='';try{for(const size of [960,800,640]){const factor=Math.min(1,size/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*factor));canvas.height=Math.max(1,Math.round(image.height*factor));canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/webp',.85);if(data.length<=210000)break;}}finally{image.close();}
    if(data.length>210000)throw Error('ما گدرنا نقلّل حجم الصورة.');const result=await client.action(api.drive.upload,{dataUrl:data});uploads.set(data,result.fileId);images.set(result.fileId,data);return data;
  },
  panel(){return `<section class="card settings-card cloud-account-card"><div class="card-head"><div><h2>حساب المحل</h2><p>${escapeHtml(user?.email||'')}</p></div></div><p class="backup-description">درايف مربوط بنفس حسابك. صور المنتجات والوصولات تنحفظ بدرايفك.</p><div class="backup-actions"><button class="outline-button" data-cloud-action="logout">اطلع من الحساب</button></div></section>`;},
  async prepareAccountReset(){if(!ready)throw Error('ادخل لحسابك بالأول.');const s=await client.query(api.store.snapshot,{});return {data:s!.data,revision:s!.revision};},
  async resetAccounts(prepared:any){if(prepared.revision!==revision)throw Error('تغيّرت الحسابات. نزّل نسخة جديدة.');await Cloud.commit((data:any)=>BackupData.resetAccounts(data));},
  async changeAdminPassword(){return {success:false,message:'حسابك يدخل عن طريق Google. إدارة كلمة السر من حساب Google.'};},
};
(window as any).Cloud=Cloud;
document.addEventListener('click',async(event)=>{const button=(event.target as Element).closest('[data-cloud-action]') as HTMLButtonElement|null;if(!button)return;button.disabled=true;try{if(button.dataset.cloudAction==='logout')await signOutAction?.();}catch(e){toast(message(e));}finally{button.disabled=false;}});
