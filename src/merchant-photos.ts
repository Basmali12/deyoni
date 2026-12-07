// Hydration replaces only a photo placeholder; it never rebuilds the cashier page.
export function patchMerchantPhoto(fileId:string,source:string){
 for(const slot of document.querySelectorAll<HTMLElement>('[data-drive-photo]')){
  if(slot.dataset.drivePhoto!==fileId)continue;
  let image=slot.querySelector('img');
  if(!image){image=document.createElement('img');image.className=slot.dataset.photoClass||'';image.alt=slot.dataset.photoAlt||'';image.loading='lazy';image.src=source;slot.replaceChildren(image);}
  else if(image.getAttribute('src')!==source)image.src=source;
 }
}
