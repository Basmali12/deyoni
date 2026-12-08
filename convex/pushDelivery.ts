'use node';
import {createSign} from 'node:crypto';
import {internalAction} from './_generated/server';
import {v} from 'convex/values';
import {internal} from './_generated/api';
let cached:{identity:string,token:string,until:number}|undefined;
const base64=(value:string)=>Buffer.from(value).toString('base64url');
async function accessToken(account:any){
 const identity=account.client_email+'|'+account.private_key_id;if(cached?.identity===identity&&cached.until>Date.now())return cached.token;
 const now=Math.floor(Date.now()/1000),unsigned=base64(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+base64(JSON.stringify({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}));
 const sign=createSign('RSA-SHA256');sign.update(unsigned);const assertion=unsigned+'.'+sign.sign(account.private_key,'base64url');
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('FCM_AUTH');const data=await response.json();if(typeof data.access_token!=='string')throw Error('FCM_AUTH');cached={identity,token:data.access_token,until:Date.now()+Math.min(Number(data.expires_in)||3600,3600)*1000-60000};return data.access_token;
}
// Admin-only authorization check. validate_only never sends to a device or topic.
export const validateConfiguration=internalAction({args:{},handler:async()=>{
 const project=process.env.FCM_PROJECT_ID,account=JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON||'{}');
 if(!project||account.project_id!==(process.env.FCM_SENDER_PROJECT_ID||project)||!account.private_key||!account.client_email)return {configured:false,authorized:false};
 const token=await accessToken(account),response=await fetch('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(project)+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({validate_only:true,message:{topic:'deyoni-configuration-validation',data:{check:'authorization-only'}}}),signal:AbortSignal.timeout(20000)});
 return {configured:true,authorized:response.ok,status:response.status,enabled:process.env.FCM_ENABLED==='true'};
}});
export const dispatch=internalAction({args:{id:v.id('pushDeliveries')},handler:async(ctx,{id}):Promise<void>=>{
 const job=await ctx.runMutation(internal.push.claim,{id});if(!job)return;
 let result:'ACCEPTED'|'RETRY'|'UNREGISTERED'|'FAILED'='RETRY';
 try{
  const account=JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON||'{}'),project=process.env.FCM_PROJECT_ID;
  if(!project||account.project_id!==(process.env.FCM_SENDER_PROJECT_ID||project)||!account.client_email||!account.private_key)result='FAILED';
  else{
   const token=await accessToken(account),response=await fetch('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(project)+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message:{token:job.registrationToken,data:job.data,webpush:{headers:{TTL:'86400',Urgency:'high'}}}}),signal:AbortSignal.timeout(20000)});
   if(response.ok)result='ACCEPTED';else{const body=await response.json().catch(()=>({}));const unregistered=body.error?.details?.some((d:any)=>d['@type']==='type.googleapis.com/google.firebase.fcm.v1.FcmError'&&d.errorCode==='UNREGISTERED');result=unregistered?'UNREGISTERED':response.status===429||response.status>=500||response.status===401?'RETRY':'FAILED';if(response.status===401)cached=undefined;}
  }
 }catch{/* No credentials, tokens or provider bodies are logged. The stable event is deduplicated by the client. */}
 await ctx.runMutation(internal.push.finish,{id,attempt:job.attempt,result});
}});
