import {ConvexError} from 'convex/values';
import {access} from './drive';
import {randomHex} from './customerSecurity';
import {uploadAsset,removeAsset} from './driveAssets';
export async function uploadProof(ctx:any,user:any,bytes:Uint8Array,mime:string){
 if(mime==='image/webp')return uploadAsset(ctx,user,bytes,'proof');
 const {token,folder}=await access(ctx,user);if(!folder)throw new ConvexError('خلي التاجر يكمل ربط درايف حتى يحفظ الوصولات.');
 const boundary='deyoni-proof-'+randomHex(12),extension=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as any)[mime];
 const metadata={name:'وصل تسديد - '+randomHex(12)+'.'+extension,mimeType:mime,parents:[folder],appProperties:{deyoniType:'payment-proof'}};
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,new Uint8Array(bytes),`\r\n--${boundary}--`]);
 const response=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},body,signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw new ConvexError('ما گدرنا نحفظ الوصل بدرايف المحل. جرّب من جديد.');const file=await response.json();if(!file.id)throw new ConvexError('درايف ما رجّع معرّف الصورة.');return file.id as string;
}
export async function removeProof(ctx:any,user:any,fileId:string){return removeAsset(ctx,user,fileId);}
export async function readProof(ctx:any,user:any,fileId:string,mime:string){
 const {token}=await access(ctx,user);const response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new ConvexError('ما گدرنا نفتح صورة الوصل من درايف المحل.');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>600000)throw new ConvexError('حجم الوصل أكبر من المسموح.');let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return 'data:'+mime+';base64,'+btoa(binary);
}
