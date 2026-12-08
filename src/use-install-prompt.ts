import {useEffect,useState} from 'react';
function standalone(){return !!(navigator as any).standalone||!!window.matchMedia?.('(display-mode: standalone)').matches||!!window.matchMedia?.('(display-mode: minimal-ui)').matches;}
export function useInstallPrompt(){
 const [installed,setInstalled]=useState(standalone),[request,setRequest]=useState<any>(null);
 useEffect(()=>{const media=['(display-mode: standalone)','(display-mode: minimal-ui)'].map(q=>window.matchMedia?.(q)).filter(Boolean);
  const change=()=>setInstalled(standalone());
  const completed=()=>{setInstalled(true);setRequest(null);};
  const offered=(event:any)=>{event.preventDefault();if(!standalone()){setInstalled(false);setRequest(event);}};
  window.addEventListener('beforeinstallprompt',offered);window.addEventListener('appinstalled',completed);media.forEach(m=>m?.addEventListener?.('change',change));
  return()=>{window.removeEventListener('beforeinstallprompt',offered);window.removeEventListener('appinstalled',completed);media.forEach(m=>m?.removeEventListener?.('change',change));};
 },[]);
 async function prompt(){if(!request||installed)return;setRequest(null);await request.prompt();const choice=await request.userChoice;if(choice?.outcome==='accepted')setInstalled(true);}
 return {installed,canInstall:!!request&&!installed,prompt};
}
