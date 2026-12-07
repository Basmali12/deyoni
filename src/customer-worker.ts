/// <reference lib="webworker" />
import './customer-shell.js';
import {displayPurchase} from './push-display';
import {initializeApp} from 'firebase/app';
import {getMessaging,onBackgroundMessage} from 'firebase/messaging/sw';
declare const __FIREBASE_CONFIG__:Record<string,string>;
declare const self:ServiceWorkerGlobalScope;
// Handle our data before FCM's focused-window forwarding. A focused merchant
// window must not swallow a customer's background purchase notification.
self.addEventListener('push',event=>{let payload:any;try{payload=event.data?.json();}catch{return;}if(payload?.data?.eventId&&payload?.data?.shop){event.stopImmediatePropagation();event.waitUntil(displayPurchase(payload.data,self.registration).catch(()=>{}));}});
self.addEventListener('message',event=>{if(event.data?.type==='DEYONI_PURCHASE_PUSH')event.waitUntil(displayPurchase(event.data.data,self.registration).catch(()=>{}));});
self.addEventListener('notificationclick',event=>{
 const data=event.notification.data;if(!data?.shop||!data?.url)return;const url=new URL(data.url,self.registration.scope);if(url.origin!==self.location.origin||url.pathname!==new URL('customer.html',self.registration.scope).pathname||url.searchParams.get('shop')!==data.shop)return;
 event.stopImmediatePropagation();event.notification.close();event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of clients){const existing=new URL(client.url);if(existing.origin===url.origin&&existing.pathname===url.pathname&&existing.searchParams.get('shop')===data.shop){await client.navigate(url.href);await client.focus();return;}}await self.clients.openWindow(url.href);})());
});
if(__FIREBASE_CONFIG__.projectId){const messaging=getMessaging(initializeApp(__FIREBASE_CONFIG__));onBackgroundMessage(messaging,payload=>displayPurchase(payload.data,self.registration).catch(()=>{}));}
