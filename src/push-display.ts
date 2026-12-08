import {binding,claimDisplay,releaseDisplay,pushDiagnostic} from './push-store';
declare const __CONVEX_URL__:string;
export async function displayPurchase(data:any,registration:ServiceWorkerRegistration){
 if(!data||typeof data.shop!=='string'||typeof data.eventId!=='string'||typeof data.deviceId!=='string')return;
 await pushDiagnostic(data.shop,'RECEIVED');
 const current=await binding(data.shop);if(!current||current.deviceId!==data.deviceId){await pushDiagnostic(data.shop,'BINDING_MISSING');return;}
 let response:Response;try{response=await fetch(__CONVEX_URL__.replace('.convex.cloud','.convex.site')+'/push/resolve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({shop:data.shop,token:current.token,deviceId:current.deviceId,eventId:data.eventId}),signal:AbortSignal.timeout(15000)});}catch{await pushDiagnostic(data.shop,'NETWORK_FAILED');return;}
 if(!response.ok){await pushDiagnostic(data.shop,'ACCOUNT_REJECTED');return;}const details=await response.json();if(!details||typeof details.title!=='string'||typeof details.body!=='string'||typeof details.transactionId!=='string'){await pushDiagnostic(data.shop,'EVENT_REJECTED');return;}
 if((await binding(data.shop))?.token!==current.token)return;
 const key=data.shop+':'+data.eventId+':'+data.deviceId;if(!await claimDisplay(key)){await pushDiagnostic(data.shop,'ALREADY_SHOWN');return;}
 const url=new URL('customer.html',registration.scope);url.searchParams.set('shop',data.shop);url.searchParams.set('purchase',details.transactionId);
 try{await registration.showNotification(details.title,{body:details.body,tag:'deyoni-purchase-'+data.eventId,icon:new URL('customer-icon-192.png?v=1.14.3',registration.scope).href,badge:new URL('customer-icon-192.png?v=1.14.3',registration.scope).href,data:{shop:data.shop,url:url.href}});await pushDiagnostic(data.shop,'SHOWN');}catch{await releaseDisplay(key);await pushDiagnostic(data.shop,'DISPLAY_FAILED');}
}
