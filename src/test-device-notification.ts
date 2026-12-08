export async function testDeviceNotification(){
 if(typeof Notification==='undefined'||!('serviceWorker' in navigator))throw Error('هذا المتصفح ما يدعم فحص الإشعارات.');
 if(Notification.permission!=='granted')throw Error('سمح بإشعارات التطبيق من إعدادات الجهاز والمتصفح، وبعدين جرّب.');
 const registration=await navigator.serviceWorker.getRegistration(new URL('./',location.href).href);
 if(!registration?.active)throw Error('خدمة الإشعارات بعد ما اشتغلت. حدّث التطبيق وافتحه من جديد.');
 await registration.showNotification('فحص إشعارات جهازك — ديوني',{body:'هذا إشعار محلي من جهازك. ماكو دين أو تسديد جديد.',tag:'deyoni-local-notification-test',icon:new URL('customer-icon-192.png?v=1.14.3',registration.scope).href});
}
