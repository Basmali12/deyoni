import { getAuthUserId } from '@convex-dev/auth/server';
import { vGoogleProfile } from '@convex-dev/auth/methods/google/server';
import { v } from 'convex/values';
import { internalMutation, query } from './_generated/server';

export const createUser=internalMutation({args:{method:v.object({name:v.literal('google'),profile:vGoogleProfile})},returns:v.id('users'),handler:async(ctx,{method})=>{
  return ctx.db.insert('users',{name:method.profile.name,email:method.profile.email});
}});
export const current=query({args:{},handler:async(ctx)=>{const id=await getAuthUserId(ctx);if(!id)return null;const user=await ctx.db.get('users',id);return user?{id:user._id,name:user.name,email:user.email}:null;}});
