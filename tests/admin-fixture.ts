import {vi} from 'vitest';
import {api} from '../convex/_generated/api';
import {digest} from '../convex/adminAccess';
export async function adminLogin(t:any,user:string){
 vi.stubEnv('DEYONI_ADMIN_USER_ID',user);vi.stubEnv('DEYONI_ADMIN_CODE_HASH',await digest('isolated-admin-test-code'));
 return (await t.action(api.adminAccess.login,{code:'isolated-admin-test-code'})).token as string;
}
