import React,{useEffect,useState} from 'react';
import {PushClient} from './push-client';
import {NotificationPermissionDialog} from './NotificationPermissionDialog';
import {installConsentKey,useNotificationWelcome} from './notification-install';
// Installation can happen before entering the customer code. Ask for browser
// permission here; FCM registration still requires the authenticated session.
export function InstallNotificationPrompt({shop}:{shop:string}){
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;PushClient.supported().then(value=>{if(active)setReady(value);}).catch(()=>{});return()=>{active=false;};},[]);
 const welcome=useNotificationWelcome(shop,ready,typeof Notification!=='undefined'&&Notification.permission==='default');
 async function allow(){if(busy)return;setBusy(true);setError('');try{const permission=await Notification.requestPermission();if(permission!=='granted'){setError('الإشعارات بعد ما تفعّلت. تگدر تسمح إلها من إعدادات جهازك.');return;}try{localStorage.setItem(installConsentKey(shop),'yes');}catch{}welcome.dismiss();}catch{setError('ما گدرنا نطلب إذن الإشعارات. جرّب من تطبيقك المثبّت أو إعدادات المتصفح.');}finally{setBusy(false);}}
 return <NotificationPermissionDialog open={welcome.open} busy={busy} error={error} onAllow={allow} onLater={welcome.dismiss}/>;
}
