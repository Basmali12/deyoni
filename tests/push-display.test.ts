import {IDBFactory,IDBKeyRange} from 'fake-indexeddb';
import {it,expect,vi,beforeEach,afterEach} from 'vitest';
beforeEach(()=>{vi.resetModules();vi.stubGlobal('indexedDB',new IDBFactory());vi.stubGlobal('IDBKeyRange',IDBKeyRange);vi.stubGlobal('__CONVEX_URL__','https://test.convex.cloud');});
afterEach(()=>vi.unstubAllGlobals());
const event={shop:'shop-one',eventId:'event-one',deviceId:'device-one'},session={shop:'shop-one',deviceId:'device-one',token:'session-private'};
it('deduplicates foreground, background and replayed messages atomically',async()=>{
 const {bind}=await import('../src/push-store'),{displayPurchase}=await import('../src/push-display');await bind(session);const fetch=vi.fn(async()=>Response.json({title:'مشترياتك انحفظت',body:'افتح حسابك',transactionId:'invoice-one'}));vi.stubGlobal('fetch',fetch);const registration:any={scope:'https://example.com/deyoni/',showNotification:vi.fn()};
 await Promise.all([displayPurchase(event,registration),displayPurchase(event,registration),displayPurchase(event,registration)]);expect(registration.showNotification).toHaveBeenCalledTimes(1);expect(registration.showNotification.mock.calls[0][1].data.url).toBe('https://example.com/deyoni/customer.html?shop=shop-one&purchase=invoice-one');
});
it('requires an authorized local binding and re-checks it when logout races delivery',async()=>{
 const {bind,unbind}=await import('../src/push-store'),{displayPurchase}=await import('../src/push-display');const registration:any={scope:'https://example.com/deyoni/',showNotification:vi.fn()};const fetch=vi.fn(async()=>{await unbind(session.shop,session.token);return Response.json({title:'purchase',body:'details',transactionId:'invoice'});});vi.stubGlobal('fetch',fetch);await displayPurchase(event,registration);expect(fetch).not.toHaveBeenCalled();await bind(session);await displayPurchase(event,registration);expect(registration.showNotification).not.toHaveBeenCalled();
});
it('does not display rejected or cross-device events',async()=>{
 const {bind}=await import('../src/push-store'),{displayPurchase}=await import('../src/push-display');await bind(session);const registration:any={scope:'https://example.com/deyoni/',showNotification:vi.fn()},fetch=vi.fn(async()=>new Response('null',{status:401}));vi.stubGlobal('fetch',fetch);await displayPurchase({...event,deviceId:'other-device'},registration);expect(fetch).not.toHaveBeenCalled();await displayPurchase(event,registration);expect(registration.showNotification).not.toHaveBeenCalled();
});
