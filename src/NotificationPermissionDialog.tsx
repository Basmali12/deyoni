import React,{useEffect,useRef} from 'react';
type Props={open:boolean,busy:boolean,error:string,onAllow:()=>void,onLater:()=>void};
export function NotificationPermissionDialog({open,busy,error,onAllow,onLater}:Props){
 const panel=useRef<HTMLElement>(null),busyRef=useRef(busy),laterRef=useRef(onLater);busyRef.current=busy;laterRef.current=onLater;
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';panel.current?.querySelector<HTMLButtonElement>('[data-consent-allow]')?.focus();
  const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();if(!busyRef.current)laterRef.current();}if(event.key==='Tab'){const buttons=[...panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]];if(!buttons.length){event.preventDefault();return;}const first=buttons[0],last=buttons.at(-1)!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}};document.addEventListener('keydown',keydown);return()=>{document.removeEventListener('keydown',keydown);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};
 },[open]);
 if(!open)return null;const blocked=typeof Notification!=='undefined'&&Notification.permission==='denied';
 return <div className="notification-consent-backdrop"><section className="notification-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="notification-consent-title" aria-describedby="notification-consent-description" ref={panel}>
  <button className="notification-consent-close" type="button" aria-label="سدّ طلب الإشعارات" onClick={onLater} disabled={busy}>×</button>
  <div className="notification-consent-bell" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M14 21a10 10 0 0 1 20 0c0 12 5 12 5 15H9c0-3 5-3 5-15Z"/><path d="M19 40a5 5 0 0 0 10 0M24 7v3"/></svg><span>✓</span></div>
  <span className="notification-consent-brand">إشعارات ديوني</span><h2 id="notification-consent-title">خلّي مشترياتك توصلك</h2>
  <p id="notification-consent-description">من المحل يحفظ فاتورة باسمك، ننبّهك حتى تراجع مشترياتك وتبقى على خبر بحسابك.</p>
  <div className="notification-consent-benefit"><span aria-hidden="true">✓</span><span>توصلك الفاتورة الجديدة بدون ما تفتح التطبيق</span></div>
  <p className="notification-consent-note">{blocked?'الإشعارات محظورة بهالمتصفح. سمح إلها من إعدادات الجهاز، وبعدين جرّب من جديد.':'بعد ما تضغط، جهازك يطلب إذن الإشعارات. اختار «السماح» حتى نكمّل.'}</p>
  {error&&<p className="error" role="alert">{error}</p>}
  <button className="notification-consent-allow" type="button" data-consent-allow onClick={onAllow} disabled={busy}>{busy?'دا نفعّل إشعاراتك…':'السماح بالإشعارات'}</button>
  <button className="notification-consent-later" type="button" data-consent-later onClick={onLater} disabled={busy}>مو هسه</button><small>تگدر تطفيها بأي وقت من حسابك</small>
 </section></div>;
}
