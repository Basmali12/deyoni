import { setupConvexAuth } from '@convex-dev/auth/server';
import { setupGoogle } from '@convex-dev/auth/methods/google/server';
import { components,internal } from './_generated/api';

const auth=setupConvexAuth({component:components.auth});
export const {signOut,refreshSession,isAuthenticated}=auth;
export const {startSignInWithGoogle,completeSignInWithGoogle}=setupGoogle(auth,{component:components.authGoogle,allowedRedirectOrigins:['http://127.0.0.1:5196','https://basmali12.github.io','https://cashier.iraqaistudio.com']}).attachUserCallbacks({createUser:internal.users.createUser});
