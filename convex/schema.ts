import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  users:defineTable({name:v.optional(v.string()),email:v.optional(v.string())}),
  stores:defineTable({owner:v.id('users'),revision:v.number(),settings:v.any(),accountingEpoch:v.optional(v.number())}).index('by_owner',['owner']),
  records:defineTable({owner:v.id('users'),kind:v.union(v.literal('products'),v.literal('categories'),v.literal('customers'),v.literal('transactions')),recordId:v.string(),position:v.number(),data:v.any()}).index('by_owner_kind',['owner','kind']).index('by_owner_kind_id',['owner','kind','recordId']),
  driveConnections:defineTable({owner:v.id('users'),refreshToken:v.string(),folderId:v.optional(v.string())}).index('by_owner',['owner']),
  driveFlows:defineTable({owner:v.id('users'),stateHash:v.string(),verifier:v.string(),expiresAt:v.number(),redirect:v.string()}).index('by_state',['stateHash']),
  productImages:defineTable({owner:v.id('users'),fileId:v.string(),mimeType:v.string()}).index('by_owner_file',['owner','fileId']),
  whatsapp:defineTable({owner:v.id('users'),phone:v.optional(v.string()),enabled:v.boolean(),lastTestAt:v.optional(v.number()),nextSendAt:v.optional(v.number()),wakeAt:v.optional(v.number()),wakeToken:v.optional(v.number()),activeReceipt:v.optional(v.id('whatsappReceipts'))}).index('by_owner',['owner']).index('by_wake',['wakeAt']),
  whatsappReceipts:defineTable({owner:v.id('users'),paymentId:v.string(),senderPhone:v.string(),recipient:v.string(),text:v.string(),status:v.union(v.literal('PENDING'),v.literal('SENDING'),v.literal('ACCEPTED'),v.literal('UNKNOWN'),v.literal('SKIPPED'),v.literal('CANCELED')),createdAt:v.number(),notBefore:v.optional(v.number()),attemptedAt:v.optional(v.number()),finishedAt:v.optional(v.number()),reason:v.optional(v.string()),messageId:v.optional(v.string())}).index('by_owner_payment',['owner','paymentId']).index('by_owner_status',['owner','status']).index('by_owner',['owner']),
});
