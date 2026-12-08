// Local acceleration only; Convex remains authoritative and all writes require sync.
const DB='deyoni-merchant-cache-v1',TTL=14*86400000;
const epochs=new Map<string,number>();
async function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('entries');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('blocked'));});}
export async function cachedMerchant(scope:string,key:string,value?:unknown):Promise<any>{
 if(!scope)return null;
 let db:IDBDatabase|undefined;const epoch=epochs.get(scope)||0;
 try{db=await database();if(epoch!==(epochs.get(scope)||0))return null;return await new Promise((resolve,reject)=>{const tx=db!.transaction('entries',value===undefined?'readonly':'readwrite'),store=tx.objectStore('entries'),id=scope+'|'+key;let result:any=null;
  const r=value===undefined?store.get(id):store.put({at:Date.now(),value},id);
  r.onsuccess=()=>{if(value===undefined&&r.result?.at>Date.now()-TTL)result=r.result.value;};
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}catch{return null;}finally{db?.close();}
}
export async function clearMerchantCache(scope:string){
 if(!scope)return;epochs.set(scope,(epochs.get(scope)||0)+1);let db:IDBDatabase|undefined;
 try{db=await database();await new Promise<void>((resolve,reject)=>{const tx=db!.transaction('entries','readwrite'),store=tx.objectStore('entries'),r=store.openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(String(c.key).startsWith(scope+'|'))c.delete();c.continue();};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});}catch{}finally{db?.close();}
}
