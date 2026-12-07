'use strict';
// Arabic is rendered by the browser's text shaper; JPEG pages keep export small and dependency-free.
const PaymentPdf=(()=>{
 const encode=value=>new TextEncoder().encode(value);
 function makePdf(images,width,height){
  const parts=[],offsets=[0];let length=0;const push=value=>{const bytes=typeof value==='string'?encode(value):value;parts.push(bytes);length+=bytes.length;};
  function object(id,body){offsets[id]=length;push(id+' 0 obj\n');push(body);push('\nendobj\n');}
  push('%PDF-1.4\n');object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  for(let i=0;i<images.length;i++){
   const id=3+i*3,image=images[i],commands='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
   object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
   offsets[id+1]=length;push((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n');push(image);push('\nendstream\nendobj\n');object(id+2,'<< /Length '+encode(commands).length+' >>\nstream\n'+commands+'endstream');
  }
  const start=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');return new Blob(parts,{type:'application/pdf'});
 }
 async function download({shopName,customerName,requests}){
  await document.fonts.ready;const width=1190,height=1684,images=[],statuses={PENDING:'ينتظر التدقيق',APPROVED:'تم التسديد',REJECTED:'مرفوض'};
  const pages=Math.max(1,Math.ceil(requests.length/9));
  for(let page=0;page<pages;page++){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.direction='rtl';ctx.textAlign='right';
   function text(value,y,size=28,color='#234538'){ctx.font='600 '+size+'px Tajawal, Cairo, sans-serif';ctx.fillStyle=color;ctx.fillText(String(value).slice(0,160),width-80,y,width-160);}
   text(shopName||'ديوني',100,42);text('طلبات التسديد الإلكتروني',156,34);if(customerName)text(customerName,205,26,'#6b7f73');text('تاريخ التنزيل: '+new Intl.DateTimeFormat('ar-IQ',{timeZone:'Asia/Baghdad',dateStyle:'medium'}).format(new Date()),250,23,'#6b7f73');
   const rows=requests.slice(page*9,page*9+9);if(!rows.length)text('ماكو طلبات محفوظة بهالفترة.',360);
   rows.forEach((r,i)=>{const y=320+i*137;ctx.fillStyle=i%2?'#fff':'#f2f7f3';ctx.fillRect(65,y-38,width-130,126);text((r.customerName||customerName||'طلب تسديد')+' — '+new Intl.NumberFormat('ar-IQ').format(r.amountIqd)+' د.ع',y,28);text(statuses[r.status]+' · '+new Intl.DateTimeFormat('ar-IQ',{timeZone:'Asia/Baghdad',dateStyle:'short',timeStyle:'short'}).format(new Date(r.createdAt)),y+38,23,'#627b6b');if(r.reference)text('رقم الحوالة: '+r.reference,y+72,22,'#627b6b');else if(r.reason)text(r.reason,y+72,22,'#8b5746');});
   text('هذا سجل الطلبات؛ التسديد ينحسب بالحساب بعد موافقة المحل.',height-105,22,'#7b8b80');text('ديوني · صفحة '+(page+1)+' من '+pages,height-65,22,'#7b8b80');
   const data=canvas.toDataURL('image/jpeg',.86).split(',')[1];images.push(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  }
  const blob=makePdf(images,width,height),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='deyoni-payment-requests-'+new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return {pages,requests:requests.length};
 }
 return {download,makePdf};
})();
window.PaymentPdf=PaymentPdf;
