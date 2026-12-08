// @vitest-environment jsdom
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {it,expect,vi} from 'vitest';
import {PaymentDestination} from '../src/PaymentDestination';
it('shows the static illustration but copies the current merchant number from its read-only field',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);const copy=vi.fn(async()=>{}),notice=vi.fn();Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:copy}});
 const host=document.createElement('main'),root=createRoot(host);document.body.append(host);
 try{for(const payments of [{cardholderName:'basm',masterNumber:'898678067898'},{cardholderName:'تاجر ثاني',masterNumber:'1234567890123456'}]){
  await act(async()=>root.render(<PaymentDestination payments={payments} onNotice={notice}/>));
  expect(host.querySelector<HTMLInputElement>('[aria-label="اسم صاحب البطاقة"]')?.value).toBe(payments.cardholderName);
  const number=host.querySelector<HTMLInputElement>('[aria-label="رقم الماستر"]')!;expect(number.readOnly).toBe(true);expect(number.value).toBe(payments.masterNumber);
  expect(host.querySelector('img')?.getAttribute('src')).toBe('assets/payment-mastercard.webp');expect(host.textContent).toContain('الصورة توضيحية');
  await act(async()=>host.querySelector('button')!.click());expect(copy).toHaveBeenLastCalledWith(payments.masterNumber);
 }expect(notice).toHaveBeenLastCalledWith('تم نسخ رقم البطاقة.');}finally{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();}
});
