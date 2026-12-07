import {binding,claimDisplay} from './push-store';
declare const __CONVEX_URL__:string;
export async function displayPurchase(data:any,registration:ServiceWorkerRegistration){
 if(!data||typeof data.shop!=='string'||typeof data.eventId!=='string'||typeof data.deviceId!=='string')return;
 const current=await binding(data.shop);if(!current||current.deviceId!==data.deviceId)return;
 const response=await fetch(__CONVEX_URL__.replace('.convex.cloud','.convex.site')+'/push/resolve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shop:data.shop,token:current.token,deviceId:current.deviceId,eventId:data.eventId}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)return;const details=await response.json();if(!details||typeof details.title!=='string'||typeof details.body!=='string'||typeof details.transactionId!=='string')return;
 if((await binding(data.shop))?.token!==current.token||!await claimDisplay(data.shop+':'+data.eventId+':'+data.deviceId))return;
 const url=new URL('customer.html',registration.scope);url.searchParams.set('shop',data.shop);url.searchParams.set('purchase',details.transactionId);
 await registration.showNotification(details.title,{body:details.body,tag:'deyoni-purchase-'+data.eventId,icon:new URL('customer-icon-192.png?v=1.14.3',registration.scope).href,badge:new URL('customer-icon-192.png?v=1.14.3',registration.scope).href,data:{shop:data.shop,url:url.href}});
}
