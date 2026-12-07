import {ConvexError} from 'convex/values';
import {internal} from './_generated/api';
export async function access(ctx:any,user:any):Promise<{token:string,folder:string}>{
  const c=await ctx.runQuery(internal.drive.connection,{user});if(!c)throw new ConvexError('اربط Google Drive بالأول لحفظ الصور.');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:process.env.AUTH_GOOGLE_CLIENT_ID!,client_secret:process.env.AUTH_GOOGLE_CLIENT_SECRET!,refresh_token:c.refreshToken,grant_type:'refresh_token'}),signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new ConvexError('انتهى إذن Google Drive. اطلع من الحساب وادخل مرة ثانية حتى تجدّد الربط.');const tokens=await r.json();return {token:tokens.access_token,folder:c.folderId};
}
