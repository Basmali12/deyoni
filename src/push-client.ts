import {initializeApp,getApps} from 'firebase/app';
import {getMessaging,getToken,isSupported,onMessage} from 'firebase/messaging';
import {bind,unbind} from './push-store';
import {installConsentKey} from './notification-install';
declare const __FIREBASE_CONFIG__:Record<string,string>;
declare const __FIREBASE_VAPID__:string;
const preference=(shop:string)=>'deyoni-push-opt-in:'+shop;
let supported=false;
async function fingerprint(token:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(v=>v.toString(16).padStart(2,'0')).join('');}
export function deviceId(){let id=localStorage.getItem('deyoni-push-device');if(!id){id=[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem('deyoni-push-device',id);}return id;}
async function messaging(){if(!__FIREBASE_CONFIG__.projectId||!await isSupported())return null;const app=getApps().find(a=>a.name==='deyoni-push')||initializeApp(__FIREBASE_CONFIG__,'deyoni-push');return getMessaging(app);}
export async function listenForPurchasePush(){const instance=await messaging();if(!instance)return ()=>{};return onMessage(instance,async payload=>{const registration=await navigator.serviceWorker.ready;registration.active?.postMessage({type:'DEYONI_PURCHASE_PUSH',data:payload.data});});}
export const PushClient={
 configured:!!__FIREBASE_CONFIG__.projectId&&!!__FIREBASE_VAPID__,
 async supported(){supported=this.configured&&await isSupported();return supported;},
 async optedIn(shop:string,token:string){return Notification.permission==='granted'&&localStorage.getItem(preference(shop))===await fingerprint(token);},
 async adoptInstallConsent(shop:string,token:string){if(Notification.permission==='granted'&&localStorage.getItem(installConsentKey(shop))==='yes'){localStorage.setItem(preference(shop),await fingerprint(token));localStorage.removeItem(installConsentKey(shop));}},
 async enable(shop:string,token:string,register:(data:any)=>Promise<any>,ask=true,current=()=>true){
  // Capability checking happens before the click so permission remains in the
  // user's click handler, including browsers with strict gesture requirements.
  if(!supported)throw Error('الإشعارات مو متاحة بهذا المتصفح. جرّب تثبّت التطبيق وافتحه من أيقونته.');
  const permission=ask?await Notification.requestPermission():Notification.permission;if(permission!=='granted')throw Error('الإشعارات بعد ما تفعّلت. تگدر تسمح إلها من إعدادات المتصفح.');
  try{localStorage.setItem(installConsentKey(shop),'yes');}catch{}
  const registration=await navigator.serviceWorker.register('./customer-sw.js');await navigator.serviceWorker.ready;
  if(!registration.active)await new Promise<void>((resolve,reject)=>{const worker=registration.installing||registration.waiting;if(!worker)return reject(Error('PUSH_WORKER'));worker.addEventListener('statechange',()=>{if(worker.state==='activated')resolve();if(worker.state==='redundant')reject(Error('PUSH_WORKER'));});});
  const instance=await messaging();if(!instance)throw Error('الإشعارات مو متاحة بهذا المتصفح.');const registrationToken=await getToken(instance,{serviceWorkerRegistration:registration,vapidKey:__FIREBASE_VAPID__}),id=deviceId();
  if(!current())throw Error('PUSH_CANCELED');await register({shop,token,deviceId:id,registrationToken});if(!current())throw Error('PUSH_CANCELED');await bind({shop,token,deviceId:id});localStorage.setItem(preference(shop),await fingerprint(token));return true;
 },
 async clear(shop:string,token:string){try{await unbind(shop,token);if(localStorage.getItem(preference(shop))===await fingerprint(token))localStorage.removeItem(preference(shop));}catch{/* A denied browser store cannot grant notification access. */}},
};
