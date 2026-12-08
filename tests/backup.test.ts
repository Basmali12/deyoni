import {it,expect,vi} from 'vitest';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

it('exports the signed-in merchant state instead of a previous browser account backup',async()=>{
  let click:any,blob:Blob|undefined;const localRead=vi.fn(()=>JSON.stringify({store:{name:'متجر سابق'}}));
  const current={version:1,store:{name:'المحل الحالي'},customers:[],products:[],transactions:[],cart:[]};
  const context=vm.createContext({window:{addEventListener(){}},state:current,Cloud:{enabled:true},escapeHtml:String,KEY:'test',localStorage:{getItem:localRead},ReportData:{day:()=> '2026-12-06'},Blob,URL:{createObjectURL:(value:Blob)=>{blob=value;return 'blob:test';},revokeObjectURL:()=>{}},setTimeout:()=>0,document:{addEventListener:(type:string,handler:any)=>{if(type==='click')click=handler;},createElement:()=>({click(){},remove(){}}),body:{append(){}}}});
  vm.runInContext(readFileSync('settings.js','utf8')+'\nSettings.init();',context);
  click({target:{closest:(selector:string)=>selector==='[data-settings]'?{dataset:{settings:'backup'}}:null}});
  expect(localRead).not.toHaveBeenCalled();expect(JSON.parse(await blob!.text()).data.store.name).toBe('المحل الحالي');
});
