import {it,expect,vi} from 'vitest';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

it('waits for merchant synchronization before loading receipt settings on a direct settings URL',async()=>{
 let ready=false;const query=vi.fn(async()=>({enabled:false,recent:[]}));
 const card:any={dataset:{},querySelectorAll:()=>[],outerHTML:''};
 const context=vm.createContext({Cloud:{isReady:()=>ready,receiptSettings:query},Date,Promise,location:{hash:'#settings'},document:{querySelector:()=>card},setTimeout:()=>1,clearTimeout(){},head:()=>'',icon:()=>'',escapeHtml:String,refreshIcons(){}});
 vm.runInContext(readFileSync('receipt-settings.js','utf8')+'\nthis.subject=ReceiptSettings;',context);
 context.subject.bind();await Promise.resolve();await Promise.resolve();expect(query).not.toHaveBeenCalled();
 ready=true;card.dataset={};context.subject.bind();await Promise.resolve();await Promise.resolve();expect(query).toHaveBeenCalledTimes(1);
});
