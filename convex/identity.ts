import {getAuthUserId} from '@convex-dev/auth/server';
import {ConvexError} from 'convex/values';
export async function owner(ctx:any){const id=await getAuthUserId(ctx);if(!id)throw new ConvexError('سجّل الدخول أولاً.');return id;}
