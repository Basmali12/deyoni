import {internalMutation,internalAction} from './_generated/server';
import {internal} from './_generated/api';
import {v,ConvexError} from 'convex/values';
import {access} from './driveAccess';
import {randomHex} from './customerSecurity';
const HOLD=600000;
export const acquire=internalMutation({args:{user:v.id('users'),digest:v.string()},handler:async(ctx,a)=>{
 const row=await ctx.db.query('driveAssets').withIndex('by_hash_state',q=>q.eq('owner',a.user).eq('hash',a.digest).eq('state','active')).unique();
 if(!row)return null;await ctx.db.patch('driveAssets',row._id,{holdUntil:Date.now()+HOLD,pendingUploads:(row.pendingUploads||0)+1,...(row.pendingUploads===undefined?{legacyHoldUntil:row.holdUntil}:{})});return row.fileId;
}});
export const register=internalMutation({args:{user:v.id('users'),digest:v.string(),fileId:v.string()},handler:async(ctx,a)=>{
 const row=await ctx.db.query('driveAssets').withIndex('by_hash_state',q=>q.eq('owner',a.user).eq('hash',a.digest).eq('state','active')).unique();
 if(row){await ctx.db.patch('driveAssets',row._id,{holdUntil:Date.now()+HOLD,pendingUploads:(row.pendingUploads||0)+1,...(row.pendingUploads===undefined?{legacyHoldUntil:row.holdUntil}:{})});return row.fileId;}
 await ctx.db.insert('driveAssets',{owner:a.user,hash:a.digest,fileId:a.fileId,state:'active',holdUntil:Date.now()+HOLD,pendingUploads:1});return a.fileId;
}});
export const claimDelete=internalMutation({args:{user:v.id('users'),fileId:v.string()},handler:async(ctx,a)=>{
 const proof=await ctx.db.query('paymentRequests').withIndex('by_owner_proof',q=>q.eq('owner',a.user).eq('proofDriveFileId',a.fileId)).first();
 const product=await ctx.db.query('productImages').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).first();
 const banner=await ctx.db.query('storeBanners').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).first();
 if(proof||product||banner)return {skip:true,delay:0};
 const asset=await ctx.db.query('driveAssets').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).unique();
 const until=asset?Math.max(asset.pendingUploads===undefined||asset.pendingUploads>0?asset.holdUntil:0,asset.legacyHoldUntil||0):0;
 if(until>Date.now())return {skip:false,delay:until-Date.now()+1000};
 if(asset)await ctx.db.patch('driveAssets',asset._id,{state:'deleting'});return {skip:false,delay:0};
}});
export const release=internalMutation({args:{user:v.id('users'),fileId:v.string()},handler:async(ctx,a)=>{const row=await ctx.db.query('driveAssets').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).unique();if(row&&row.pendingUploads!==undefined)await ctx.db.patch('driveAssets',row._id,{pendingUploads:Math.max(0,row.pendingUploads-1)});}});
export async function releaseAsset(ctx:any,user:any,fileId:string){await ctx.runMutation(internal.driveAssets.release,{user,fileId});}
export const deleted=internalMutation({args:{user:v.id('users'),fileId:v.string()},handler:async(ctx,a)=>{const asset=await ctx.db.query('driveAssets').withIndex('by_owner_file',q=>q.eq('owner',a.user).eq('fileId',a.fileId)).unique();if(asset?.state==='deleting')await ctx.db.delete('driveAssets',asset._id);}});
async function erase(token:string,fileId:string){const response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId),{method:'DELETE',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});if(!response.ok&&response.status!==404)throw new ConvexError('ما گدرنا نمسح الصورة من درايف بعد.');}
export async function uploadAsset(ctx:any,user:any,bytes:Uint8Array,purpose:string):Promise<string>{
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes))),x=>x.toString(16).padStart(2,'0')).join('');
 const reused=await ctx.runMutation(internal.driveAssets.acquire,{user,digest});if(reused)return reused;
 const {token,folder}=await access(ctx,user);if(!folder)throw new ConvexError('كمّل ربط درايف حتى تنحفظ الصور.');
 const boundary='deyoni-'+randomHex(12),metadata={name:(purpose==='proof'?'وصل تسديد - ':purpose==='banner'?'بنر المتجر - ':'منتج - ')+digest.slice(0,20)+'.webp',mimeType:'image/webp',parents:[folder],appProperties:{deyoniType:purpose}};
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: image/webp\r\n\r\n`,new Uint8Array(bytes),`\r\n--${boundary}--`]);
 const response=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},body,signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw new ConvexError('ما گدرنا نحفظ الصورة بدرايف المحل. جرّب من جديد.');const file=await response.json();if(!file.id)throw new ConvexError('درايف ما رجّع معرّف الصورة.');
 const kept=await ctx.runMutation(internal.driveAssets.register,{user,digest,fileId:file.id});if(kept!==file.id)try{await erase(token,file.id);}catch{/* Only an unreferenced concurrent upload remains in Drive if cleanup is unavailable. */}return kept;
}

export async function removeAsset(ctx:any,user:any,fileId:string):Promise<number>{
 const result=await ctx.runMutation(internal.driveAssets.claimDelete,{user,fileId});if(result.skip)return 0;if(result.delay)return result.delay;
 const {token}=await access(ctx,user);await erase(token,fileId);await ctx.runMutation(internal.driveAssets.deleted,{user,fileId});return 0;
}
export const cleanup=internalAction({args:{user:v.id('users'),fileId:v.string(),attempt:v.number()},handler:async(ctx,a):Promise<void>=>{
 try{const delay=await removeAsset(ctx,a.user,a.fileId);if(delay)await ctx.scheduler.runAfter(delay,internal.driveAssets.cleanup,a);}
 catch{await ctx.scheduler.runAfter(Math.min(86400000,30000*2**Math.min(a.attempt,12)),internal.driveAssets.cleanup,{...a,attempt:Math.min(12,a.attempt+1)});}
}});
