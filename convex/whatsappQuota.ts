const DAY=86400000;
async function state(ctx:any,senderPhone:string,recipient:string,now:number){
 const row=await ctx.db.query('whatsappRecipientQuotas').withIndex('by_sender_recipient',(q:any)=>q.eq('senderPhone',senderPhone).eq('recipient',recipient)).unique();
 let slots=row?.slots||[];
 if(!row){
  const history=await Promise.all(['ACCEPTED','UNKNOWN','SENDING'].map(status=>ctx.db.query('whatsappReceipts').withIndex('by_recipient_attempt',(q:any)=>q.eq('senderPhone',senderPhone).eq('recipient',recipient).eq('status',status).gt('attemptedAt',now-DAY)).order('desc').take(2)));
  slots=history.flat().map((r:any)=>({receiptId:r._id,at:r.attemptedAt}));
 }
 return {row,slots:slots.filter((s:any)=>s.at>now-DAY).sort((a:any,b:any)=>a.at-b.at),blockedUntil:row?.blockedUntil||0};
}
export async function quotaInfo(ctx:any,senderPhone:string,recipient:string){
 const now=Date.now(),s=await state(ctx,senderPhone,recipient,now);
 return {used:Math.min(2,s.slots.length),limit:2,attemptsAt:s.slots.map((slot:any)=>slot.at),availableAt:s.blockedUntil>now?s.blockedUntil:s.slots.length>=2?s.slots[0].at+DAY:null};
}
export async function reserveQuota(ctx:any,senderPhone:string,recipient:string,receiptId:any){
 const now=Date.now(),s=await state(ctx,senderPhone,recipient,now);
 // Reconciliation of the same durable message never consumes another attempt.
 if(s.slots.some((slot:any)=>slot.receiptId===receiptId))return null;
 if(s.blockedUntil>now)return s.blockedUntil;
 const blockedUntil=s.slots.length>=2?now+DAY:0;
 const slots=blockedUntil?s.slots:[...s.slots,{receiptId,at:now}];
 const data={senderPhone,recipient,slots,blockedUntil};
 if(s.row)await ctx.db.replace('whatsappRecipientQuotas',s.row._id,data);else await ctx.db.insert('whatsappRecipientQuotas',data);
 return blockedUntil||null;
}
export async function releaseQuota(ctx:any,senderPhone:string,recipient:string,receiptId:any){
 const row=await ctx.db.query('whatsappRecipientQuotas').withIndex('by_sender_recipient',(q:any)=>q.eq('senderPhone',senderPhone).eq('recipient',recipient)).unique();
 if(row)await ctx.db.patch('whatsappRecipientQuotas',row._id,{slots:row.slots.filter((s:any)=>s.receiptId!==receiptId)});
}
