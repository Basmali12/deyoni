import {it,expect,vi,afterEach} from 'vitest';
import worker from '../deploy/domain-worker.mjs';
afterEach(()=>vi.unstubAllGlobals());
it.each([['cashier','merchant/info'],['shop','customer']])('opens the correct public entry on %s',async(host,app)=>{const r=await worker.fetch(new Request(`https://${host}.iraqaistudio.com/?shop=own-shop`));expect(r.status).toBe(302);expect(r.headers.get('location')).toBe(`https://${host}.iraqaistudio.com/${app}/?shop=own-shop`);});
it('exposes indexing files on the cashier host and normalizes the information URL',async()=>{
 const fetcher=vi.fn(async()=>new Response('public'));vi.stubGlobal('fetch',fetcher);
 for(const path of ['/robots.txt','/sitemap.xml']){
  const response=await worker.fetch(new Request('https://cashier.iraqaistudio.com'+path));
  expect(response.status).toBe(200);
  expect(fetcher.mock.lastCall?.[0].href).toBe('https://basmali12.github.io/deyoni'+path);
  expect((await worker.fetch(new Request('https://shop.iraqaistudio.com'+path))).status).toBe(404);
 }
 const redirect=await worker.fetch(new Request('https://cashier.iraqaistudio.com/merchant/info'));
 expect(redirect.headers.get('location')).toBe('https://cashier.iraqaistudio.com/merchant/info/');
});
it('only fetches public assets and strips credentials and private query values',async()=>{const fetcher=vi.fn(async()=>new Response('application',{headers:{'set-cookie':'secret=value'}}));vi.stubGlobal('fetch',fetcher);const r=await worker.fetch(new Request('https://shop.iraqaistudio.com/customer/?shop=private&code=secret',{headers:{Cookie:'auth=secret',Authorization:'Bearer secret'}}));expect(fetcher.mock.calls[0][0].href).toBe('https://basmali12.github.io/deyoni/customer/');expect(fetcher.mock.calls[0][1]).not.toHaveProperty('headers');expect(r.headers.get('set-cookie')).toBeNull();expect(r.headers.get('cache-control')).toBe('no-store');});
it('blocks the other app, unknown hosts and writes',async()=>{expect((await worker.fetch(new Request('https://shop.iraqaistudio.com/merchant/'))).status).toBe(404);expect((await worker.fetch(new Request('https://other.iraqaistudio.com/customer/'))).status).toBe(404);expect((await worker.fetch(new Request('https://cashier.iraqaistudio.com/merchant/',{method:'POST'}))).status).toBe(405);});
