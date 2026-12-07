import {describe,it,expect,vi,afterEach} from 'vitest';
import {convexTest} from 'convex-test';
import core from '@convex-dev/auth/test';
import {mutationGeneric,componentsGeneric} from 'convex/server';
import {v} from 'convex/values';
import schema from '../convex/schema';
import {api,internal} from '../convex/_generated/api';
const modules=import.meta.glob('../convex/**/*.{ts,js}');

function setup(){
  const t=convexTest(schema,modules);
  t.registerComponent('auth',core.schema,{...core.modules,'../component/testing.ts':async()=>({create:mutationGeneric({args:{userId:v.string()},handler:async(ctx,{userId})=>ctx.db.insert('sessions',{userId,component:'authGoogle'})})})});
  return t;
}
async function merchant(t:any,name:string){
  const id=await t.run((ctx:any)=>ctx.db.insert('users',{name,email:name+'@example.com'}));
  const session=await t.mutation((componentsGeneric() as any).auth.testing.create,{userId:id});
  const client=t.withIdentity({subject:session});await client.mutation(api.store.initialize,{});return {client,id};
}
describe('Merchant data isolation',()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it('suggests the signed-in email and requests only app-file Drive access',async()=>{
    const t=setup(),a=await merchant(t,'Ali');const url=new URL(await a.client.action(api.drive.start,{redirect:'http://127.0.0.1:5196/'}));
    expect(url.searchParams.get('login_hint')).toBe('Ali@example.com');expect(url.searchParams.get('scope')?.split(' ')).toEqual(['openid','email','https://www.googleapis.com/auth/drive.file']);expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });
  it.each([true,false])('returns to the cashier after consent and rejects another email (matching=%s)',async matching=>{
    const t=setup(),a=await merchant(t,'Ali');const url=new URL(await a.client.action(api.drive.start,{redirect:'http://127.0.0.1:5196/'}));
    vi.stubGlobal('fetch',vi.fn(async(input:any)=>{
      const url=String(input);
      if(url.includes('oauth2.googleapis.com/token'))return Response.json({access_token:'test',refresh_token:'refresh-test',scope:'https://www.googleapis.com/auth/drive.file'});
      if(url.includes('userinfo'))return Response.json({email_verified:true,email:matching?'Ali@example.com':'different@example.com'});
      return Response.json({id:'folder-test'});
    }));
    const result=await t.fetch('/drive/callback?state='+url.searchParams.get('state')+'&code=test');expect(result.status).toBe(302);
    const target=new URL(result.headers.get('location')!);expect(target.hash).toBe('');expect(target.searchParams.get('drive')).toBe(matching?'connected':'failed');expect((await a.client.query(api.drive.status,{})).connected).toBe(matching);
  });
  it('rejects anonymous access',async()=>{const t=setup();await expect(t.query(api.store.snapshot,{})).rejects.toThrow('ادخل لحسابك');});
  it('keeps stores separate and rejects stale writes atomically',async()=>{
    const t=setup(),a=await merchant(t,'Ali'),b=await merchant(t,'B');
    const s=await a.client.query(api.store.snapshot,{});s!.data.store.name='محل علي';s!.data.categories=[{id:'category',name:'مواد'}];
    await a.client.mutation(api.store.save,{expectedRevision:0,data:s!.data});
    expect((await b.client.query(api.store.snapshot,{}))!.data.categories).toEqual([]);
    s!.data.store.name='stale';await expect(a.client.mutation(api.store.save,{expectedRevision:0,data:s!.data})).rejects.toThrow('تغيّرت البيانات');
    expect((await a.client.query(api.store.snapshot,{}))!.data.store.name).toBe('محل علي');
  });
  it('rejects another merchant image reference',async()=>{
    const t=setup(),a=await merchant(t,'A'),b=await merchant(t,'B');await t.run((ctx:any)=>ctx.db.insert('productImages',{owner:a.id,fileId:'private-image',mimeType:'image/webp'}));
    const s=await b.client.query(api.store.snapshot,{});s!.data.products=[{id:'p',name:'منتج',cost:1,price:2,quantity:1,barcode:'',categoryId:'',imageData:'',imageStorageId:'private-image'}];
    await expect(b.client.mutation(api.store.save,{expectedRevision:0,data:s!.data})).rejects.toThrow('الصورة مو تابعة لحسابك');
  });
  it('consumes Drive OAuth state once and rejects expired states',async()=>{
    const t=setup(),a=await merchant(t,'A');await t.mutation(internal.drive.putFlow,{user:a.id,stateHash:'one',verifier:'secret',redirect:'http://127.0.0.1:5196/'});
    expect(await t.mutation(internal.drive.consumeFlow,{stateHash:'one'})).not.toBeNull();expect(await t.mutation(internal.drive.consumeFlow,{stateHash:'one'})).toBeNull();
    await t.run((ctx:any)=>ctx.db.insert('driveFlows',{owner:a.id,stateHash:'expired',verifier:'x',redirect:'http://127.0.0.1:5196/',expiresAt:0}));expect(await t.mutation(internal.drive.consumeFlow,{stateHash:'expired'})).toBeNull();
  });
  it('blocks OAuth redirects outside the cashier',async()=>{const t=setup(),a=await merchant(t,'A');await expect(a.client.action(api.drive.start,{redirect:'https://example.com/'})).rejects.toThrow('عنوان رجوع');});
});
