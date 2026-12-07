'use strict';
const AppDialog=(()=>{
 function open({title,message,confirmText='تمام',cancelText='',onConfirm}){
  return new Promise(resolve=>{
   const opener=document.activeElement,dialog=document.createElement('dialog');dialog.className='deyoni-message-dialog';
   dialog.innerHTML='<div class="message-mark" aria-hidden="true">✓</div><h2></h2><p></p><div class="message-actions"><button type="button" data-message-confirm></button><button type="button" data-message-cancel></button></div>';
   const heading=dialog.querySelector('h2');heading.id='message-title-'+Math.random().toString(36).slice(2);heading.textContent=title;dialog.setAttribute('aria-labelledby',heading.id);dialog.querySelector('p').textContent=message;
   const yes=dialog.querySelector('[data-message-confirm]'),no=dialog.querySelector('[data-message-cancel]');yes.textContent=confirmText;no.textContent=cancelText;no.hidden=!cancelText;
   let done=false;function finish(value){if(done)return;done=true;dialog.close();dialog.remove();opener?.isConnected&&opener.focus();resolve(value);if(value)onConfirm?.();}
   yes.addEventListener('click',()=>finish(true));no.addEventListener('click',()=>finish(false));dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});document.body.append(dialog);dialog.showModal();(cancelText?no:yes).focus();
  });
 }
 return {confirm:options=>open({...options,cancelText:options.cancelText||'مو هسه'}),notice:options=>open(options)};
})();
window.AppDialog=AppDialog;
