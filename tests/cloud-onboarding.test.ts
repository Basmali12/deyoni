// @vitest-environment jsdom
// @vitest-environment-options {"url":"http://127.0.0.1:5196/"}
import React,{act} from 'react';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {getFunctionName} from 'convex/server';
import {IDBFactory} from 'fake-indexeddb';
import {cachedMerchant} from '../src/merchant-cache';

const mock=vi.hoisted(()=>({query:vi.fn(),action:vi.fn(),mutation:vi.fn(),signOut:vi.fn(),roots:[] as any[],authenticated:true,snapshot:undefined as any,watch:vi.fn(()=>()=>{})}));
vi.mock('../src/push-client',()=>({listenForPurchasePush:async()=>()=>{}}));
vi.mock('convex/react',()=>({ConvexReactClient:class{query=mock.query;action=mock.action;mutation=mock.mutation;watchQuery(){return {onUpdate:mock.watch,localQueryResult:()=>mock.snapshot};}},useConvexAuth:()=>({isAuthenticated:mock.authenticated,isLoading:false})}));
vi.mock('@convex-dev/auth/react',()=>({ConvexAuthProvider:({children}:any)=>children,useAuthActions:()=>({signOut:mock.signOut})}));
vi.mock('@convex-dev/auth/methods/google/react',()=>({useSignInWithGoogle:()=>({signIn:vi.fn()}),useOauth:()=>({flowError:null})}));
vi.mock('react-dom/client',async()=>{const actual=await vi.importActual<any>('react-dom/client');return {createRoot:(el:any)=>{const root=actual.createRoot(el);mock.roots.push(root);return root;}};});
let cloud:any;
const assign=vi.fn();
async function start(){await act(async()=>{await cloud.start({read:()=>({ui:{},cart:[],drafts:{}}),write:vi.fn(),clear:vi.fn()});});}
beforeEach(async()=>{
 vi.clearAllMocks();mock.authenticated=true;
 history.replaceState(null,'','/');
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__CONVEX_URL__','https://test.convex.cloud');
 vi.stubGlobal('location',{origin:'http://127.0.0.1:5196',pathname:'/',href:'http://127.0.0.1:5196/',assign});
 for(const name of ['WhatsAppSettings','ReceiptSettings','CustomerPortal','BannerSettings'])vi.stubGlobal(name,{reset:vi.fn()});
 vi.stubGlobal('escapeHtml',(s:any)=>String(s));vi.stubGlobal('toast',vi.fn());vi.stubGlobal('render',vi.fn());
 document.body.innerHTML='<div id="save-state"><span></span></div>';
 mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{email:'merchant@example.com'}:getFunctionName(fn)==='drive:status'?{connected:false}:{revision:0,data:{products:[]}});
 mock.action.mockImplementation(async(fn:any)=>getFunctionName(fn)==='drive:start'?'https://accounts.google.com/test':true);
 await import('../src/cloud');cloud=(window as any).Cloud;
});
afterEach(async()=>{await act(async()=>{for(const root of mock.roots.splice(0))root.unmount();});vi.unstubAllGlobals();});
describe('Google followed by Drive onboarding',()=>{
 it('reopens the verified account from local data and photos while sync is pending; writes stay blocked',async()=>{
  vi.stubGlobal('indexedDB',new IDBFactory());
  const snapshot={revision:7,data:{products:[{id:'p',imageStorageId:'saved-photo'}]}},scope='https://test.convex.cloud|own-user';
  await cachedMerchant(scope,'snapshot',snapshot);await cachedMerchant(scope,'photo:saved-photo','data:image/webp;base64,cached');
  let verify!:(v:boolean)=>void;const pending=new Promise(resolve=>verify=resolve);
  mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{id:'own-user',email:'merchant@example.com'}:getFunctionName(fn)==='drive:status'?{connected:true}:snapshot);
  mock.action.mockImplementation(async(fn:any)=>getFunctionName(fn)==='drive:verify'?pending:true);
  const write=vi.fn();await act(async()=>cloud.start({read:()=>({ui:{},cart:[],drafts:{}}),write,clear:vi.fn()}));
  await vi.waitFor(()=>expect(write).toHaveBeenCalledTimes(1));
  expect(document.body.classList.contains('cloud-locked')).toBe(false);expect(cloud.isReady()).toBe(false);
  await expect(cloud.commit(vi.fn())).rejects.toThrow('المزامنة');
  await vi.waitFor(()=>expect(cloud.photo(snapshot.data.products[0])).toBe('data:image/webp;base64,cached'));
  expect(mock.action.mock.calls.filter(([fn])=>getFunctionName(fn)==='drive:image')).toHaveLength(0);
  await act(async()=>verify(true));await vi.waitFor(()=>expect(cloud.isReady()).toBe(true));expect(write).toHaveBeenCalledTimes(1);
 });
 it('opens Drive consent immediately before allowing the cashier',async()=>{
  await start();expect(assign).toHaveBeenCalledWith('https://accounts.google.com/test');expect(mock.mutation).not.toHaveBeenCalled();expect(cloud.isReady()).toBe(false);expect(document.body.classList.contains('cloud-locked')).toBe(true);expect(document.body.textContent).toContain('merchant@example.com');
 });
 it('opens the cashier directly for an already connected account',async()=>{
  mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{email:'merchant@example.com'}:getFunctionName(fn)==='drive:status'?{connected:true}:{revision:0,data:{products:[]}});
  await start();expect(assign).not.toHaveBeenCalled();expect(cloud.isReady()).toBe(true);expect(document.body.classList.contains('cloud-locked')).toBe(false);expect(cloud.panel()).not.toContain('data-cloud-action="drive"');
 });
 it('stops after cancellation and lets the merchant retry explicitly',async()=>{
  (location as any).href='http://127.0.0.1:5196/?drive=failed';history.replaceState(null,'','/?drive=failed');
  await start();expect(assign).not.toHaveBeenCalled();expect(document.querySelector('[role=alert]')?.textContent).toContain('ربط درايف ما كمل');expect(new URL(document.URL).search).toBe('');
  await act(async()=>{document.querySelector<HTMLButtonElement>('.primary-button')!.click();});expect(assign).toHaveBeenCalledTimes(1);
 });
 it('allows renewal here when saved Drive permission no longer works',async()=>{
  mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{email:'merchant@example.com'}:{connected:true});
  mock.action.mockRejectedValueOnce(Error('انتهى إذن Google Drive.'));
  await start();expect(cloud.isReady()).toBe(false);expect(document.querySelector('[role=alert]')?.textContent).toContain('انتهى إذن');
  await act(async()=>{document.querySelector<HTMLButtonElement>('.primary-button')!.click();});expect(assign).toHaveBeenCalledTimes(1);
 });
 it('does not request Drive before Google authentication',async()=>{mock.authenticated=false;await start();expect(mock.query).not.toHaveBeenCalled();expect(assign).not.toHaveBeenCalled();expect(document.body.textContent).toContain('ادخل بحساب Google');});
});

it('loads merchant photos without redrawing the whole page for every completed image',async()=>{const products=Array.from({length:12},(_,i)=>({id:'flash-product-'+i,name:'مادة '+i,imageStorageId:'flash-photo-'+i}));mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{email:'merchant@example.com'}:getFunctionName(fn)==='drive:status'?{connected:true}:{revision:17,data:{products}});mock.action.mockImplementation(async(fn:any,a:any)=>getFunctionName(fn)==='drive:image'?'data:image/webp;base64,'+a.fileId:true);await start();await vi.waitFor(()=>expect(mock.action.mock.calls.filter(([fn])=>getFunctionName(fn)==='drive:image')).toHaveLength(12));expect(render).not.toHaveBeenCalled();});

it('deduplicates concurrent photo hydration and ignores repeated snapshots at the same revision',async()=>{const products=[{id:'pending-product',imageStorageId:'pending-photo'}];mock.snapshot={revision:30,data:{products}};mock.query.mockImplementation(async(fn:any)=>getFunctionName(fn)==='users:current'?{email:'merchant@example.com'}:getFunctionName(fn)==='drive:status'?{connected:true}:mock.snapshot);let complete!:(value:string)=>void;const pending=new Promise<string>(resolve=>complete=resolve);mock.action.mockImplementation(async(fn:any)=>getFunctionName(fn)==='drive:image'?pending:true);const write=vi.fn();await act(async()=>cloud.start({read:()=>({ui:{},cart:[],drafts:{}}),write,clear:vi.fn()}));const callback=mock.watch.mock.calls.at(-1)![0] as unknown as ()=>void;await act(async()=>callback());expect(write).toHaveBeenCalledTimes(1);mock.snapshot={revision:31,data:{products}};await act(async()=>callback());expect(write).toHaveBeenCalledTimes(2);expect(mock.action.mock.calls.filter(([fn])=>getFunctionName(fn)==='drive:image')).toHaveLength(1);await act(async()=>complete('data:image/webp;base64,ready'));expect(cloud.photo(products[0])).toBe('data:image/webp;base64,ready');expect(render).not.toHaveBeenCalled();});
