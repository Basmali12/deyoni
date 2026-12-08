import {IDBFactory} from 'fake-indexeddb';
import {it,expect,vi,afterEach} from 'vitest';
import {cachedMerchant,clearMerchantCache} from '../src/merchant-cache';
afterEach(()=>vi.unstubAllGlobals());
it('isolates merchants and deployments and clears only the signed-out account',async()=>{vi.stubGlobal('indexedDB',new IDBFactory());await cachedMerchant('prod|A','snapshot',{revision:4});await cachedMerchant('prod|B','snapshot',{revision:9});expect(await cachedMerchant('dev|A','snapshot')).toBeNull();expect(await cachedMerchant('prod|A','snapshot')).toEqual({revision:4});await clearMerchantCache('prod|A');expect(await cachedMerchant('prod|A','snapshot')).toBeNull();expect(await cachedMerchant('prod|B','snapshot')).toEqual({revision:9});});
it('continues without caching when storage is unavailable',async()=>{vi.stubGlobal('indexedDB',undefined);expect(await cachedMerchant('prod|A','snapshot')).toBeNull();await expect(clearMerchantCache('prod|A')).resolves.toBeUndefined();});
