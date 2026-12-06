import {vi} from 'vitest';
export function mockProofDrive(){
 const files=new Map<string,{owner:string,body:string}>();let next=0;
 const fetcher=vi.fn(async(input:any,options:any={})=>{
  const url=String(input);
  if(url==='https://oauth2.googleapis.com/token')return new Response(JSON.stringify({access_token:'token-'+new URLSearchParams(options.body).get('refresh_token')}));
  const owner=String(options.headers?.Authorization||'').replace('Bearer token-refresh-','');
  if(url.includes('/upload/drive/v3/files')){const body=await options.body.text();if(!body.includes('folder-'+owner))return new Response('',{status:403});const id='proof-'+(++next);files.set(id,{owner,body});return new Response(JSON.stringify({id}));}
  const id=decodeURIComponent(url.split('/files/')[1]?.split('?')[0]||'');const file=files.get(id);if(!file)return new Response('',{status:404});if(file.owner!==owner)return new Response('',{status:403});
  if(options.method==='DELETE'){files.delete(id);return new Response(null,{status:204});}
  return new Response(Uint8Array.from(atob('UklGRjQAAABXRUJQVlA4ICgAAABwAQCdASoCAAIAAMASJaACdAGIQAD++adHn/+6ev/9p6//2nr+SgAA'),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp'}});
 });
 vi.stubGlobal('fetch',fetcher);return {files,fetcher};
}
