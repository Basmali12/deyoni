// @vitest-environment jsdom
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {useInstallPrompt} from '../src/use-install-prompt';
let state:ReturnType<typeof useInstallPrompt>,root:ReturnType<typeof createRoot>,display=false;
function Harness(){state=useInstallPrompt();return <span>{state.canInstall?'install':state.installed?'installed':'browser'}</span>;}
beforeEach(()=>{display=false;vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('matchMedia',vi.fn((q:string)=>({matches:display&&q.includes('standalone'),addEventListener:vi.fn(),removeEventListener:vi.fn()})));document.body.innerHTML='<main></main>';root=createRoot(document.querySelector('main')!);});
afterEach(async()=>{await act(async()=>root.unmount());vi.unstubAllGlobals();});
it('hides installation controls inside the installed app',async()=>{display=true;await act(async()=>root.render(<Harness/>));expect(state.installed).toBe(true);expect(state.canInstall).toBe(false);});
it('waits for the native offer then opens Chrome installation directly and hides on completion',async()=>{await act(async()=>root.render(<Harness/>));expect(state.canInstall).toBe(false);const event=new Event('beforeinstallprompt',{cancelable:true}),prompt=vi.fn(async()=>{});Object.assign(event,{prompt,userChoice:Promise.resolve({outcome:'accepted'})});await act(async()=>window.dispatchEvent(event));expect(event.defaultPrevented).toBe(true);expect(state.canInstall).toBe(true);await act(async()=>state.prompt());expect(prompt).toHaveBeenCalledTimes(1);expect(state.installed).toBe(true);expect(state.canInstall).toBe(false);});
it('hides immediately when installation completes from the browser menu',async()=>{await act(async()=>root.render(<Harness/>));await act(async()=>window.dispatchEvent(new Event('appinstalled')));expect(state.installed).toBe(true);expect(state.canInstall).toBe(false);});
