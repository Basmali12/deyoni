import {useState,useEffect,useRef} from 'react';
const installedKey=(shop:string)=>'deyoni-customer-installed:'+shop;
const welcomeKey=(shop:string)=>'deyoni-notification-welcome:'+shop;
export const installConsentKey=(shop:string)=>'deyoni-install-notification-consent:'+shop;
function read(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function write(key:string){try{localStorage.setItem(key,'yes');}catch{/* The in-memory flag still prevents repeated prompts during this visit. */}}
export function installedCustomerApp(shop:string){return !!window.matchMedia?.('(display-mode: standalone)').matches||(navigator as any).standalone===true||read(installedKey(shop))==='yes';}
export function rememberCustomerInstall(shop:string){write(installedKey(shop));}
export function useNotificationWelcome(shop:string,ready:boolean,wanted:boolean){
 const [open,setOpen]=useState(false),dismissed=useRef(false);
 useEffect(()=>{dismissed.current=false;setOpen(false);},[shop]);
 useEffect(()=>{
  const offer=()=>{if(ready&&wanted&&!dismissed.current&&installedCustomerApp(shop)&&read(welcomeKey(shop))!=='yes')setOpen(true);};
  const onInstalled=()=>{rememberCustomerInstall(shop);offer();};
  const mode=window.matchMedia?.('(display-mode: standalone)');offer();window.addEventListener('appinstalled',onInstalled);mode?.addEventListener?.('change',offer);
  return()=>{window.removeEventListener('appinstalled',onInstalled);mode?.removeEventListener?.('change',offer);};
 },[shop,ready,wanted]);
 function dismiss(){if(installedCustomerApp(shop)){dismissed.current=true;write(welcomeKey(shop));}setOpen(false);}
 return {open,show:()=>setOpen(true),dismiss};
}
