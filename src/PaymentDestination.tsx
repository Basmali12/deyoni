import React from 'react';
export function PaymentDestination({payments,onNotice}:{payments:{cardholderName:string,masterNumber:string},onNotice:(message:string)=>void}){
 async function copy(){try{await navigator.clipboard.writeText(payments.masterNumber);onNotice('تم نسخ رقم البطاقة.');}catch{onNotice('ما گدرنا ننسخ الرقم. تگدر تحدده وتنسخه من الحقل.');}}
 return <section className="payment-destination" aria-label="بيانات التحويل للمحل">
  <figure className="payment-illustration"><img src="assets/payment-mastercard.webp" alt="صورة توضيحية للتسديد ببطاقة ماستر" width="1200" height="675"/><figcaption>الصورة توضيحية؛ حوّل بس للرقم المكتوب بالحقل جوّه.</figcaption></figure>
  <div className="payment-destination-fields"><label>اسم صاحب البطاقة<input aria-label="اسم صاحب البطاقة" readOnly value={payments.cardholderName} dir="auto"/></label>
  <label>رقم الماستر<div className="payment-number-row"><input aria-label="رقم الماستر" readOnly value={payments.masterNumber} dir="ltr"/><button type="button" className="primary" onClick={copy}>انسخ الرقم</button></div></label></div>
 </section>;
}
