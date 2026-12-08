export function subscriptionEnd(previous:number,months:number,now:number){
 if(!Number.isInteger(months)||months<1||months>120)throw Error('اختار عدد أشهر من ١ إلى ١٢٠.');
 const date=new Date(Math.max(previous,now)),day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+months);
 const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();date.setUTCDate(Math.min(day,last));return date.getTime();
}
