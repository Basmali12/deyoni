// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {testDeviceNotification} from '../src/test-device-notification';
afterEach(()=>vi.unstubAllGlobals());
it('tests Android display locally without contacting Firebase or modifying accounts',async()=>{vi.stubGlobal('Notification',{permission:'granted'});const show=vi.fn(async()=>{}),network=vi.fn();vi.stubGlobal('fetch',network);vi.stubGlobal('navigator',{serviceWorker:{getRegistration:async()=>({active:{},scope:'https://shop.iraqaistudio.com/customer/',showNotification:show})}});await testDeviceNotification();expect(show).toHaveBeenCalledTimes(1);expect(show.mock.calls[0][0]).toContain('فحص إشعارات جهازك');expect(network).not.toHaveBeenCalled();});
it('explains blocked device permission and does not request permission silently',async()=>{vi.stubGlobal('Notification',{permission:'denied'});vi.stubGlobal('navigator',{serviceWorker:{}});await expect(testDeviceNotification()).rejects.toThrow('إعدادات الجهاز');});
