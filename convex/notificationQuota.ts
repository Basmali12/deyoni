import {hasSubscription} from './subscriptions';
const baghdadDay=()=>Math.floor((Date.now()+3*3600000)/86400000);
export async function notificationQuota(ctx:any,user:any){
 if(await hasSubscription(ctx,user))return {unlimited:true,used:0,limit:25};
 const row=await ctx.db.query('notificationUsage').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique();
 return {unlimited:false,used:row?.day===baghdadDay()?row.used:0,limit:25};
}
export async function reserveNotification(ctx:any,user:any){
 if(await hasSubscription(ctx,user))return true;
 const row=await ctx.db.query('notificationUsage').withIndex('by_owner',(q:any)=>q.eq('owner',user)).unique(),day=baghdadDay(),used=row?.day===day?row.used:0;
 if(used>=25)return false;
 if(row)await ctx.db.patch('notificationUsage',row._id,{day,used:used+1});else await ctx.db.insert('notificationUsage',{owner:user,day,used:1});
 return true;
}
