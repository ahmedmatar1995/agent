import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  bot: defineTable({
    userId: v.string(),
    name: v.string(),
    avatar: v.string(),
    job: v.string(),
    sandboxId: v.optional(v.string()),
    instructions: v.string(),
    createdAt: v.number(),
  }).index('by_userId', ['userId']),
  chat: defineTable({
    title: v.string(),
    userId: v.string(),
    kind: v.union(v.literal('direct'), v.literal('group')),
    lastMessagePreview: v.optional(v.string()),
    lastMessageAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index('by_userId', ['userId']),
  chatMember: defineTable({
    chatId: v.id('chat'),
    botId: v.id('bot'),
  })
    .index('by_chatId', ['chatId'])
    .index('by_botId', ['botId']),
  files: defineTable({
    name: v.string(),
    content: v.optional(v.string()),
    size: v.number(),
    botId: v.id('bot'),
    storageId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index('by_botId', ['botId'])
    .index('by_botId_name', ['botId', 'name']),
  memories: defineTable({
    botId: v.id('bot'),
    key: v.string(),
    value: v.string(),
    created: v.number(),
    updatedAt: v.number(),
  })
    .index('by_botId', ['botId'])
    .index('by_botId_key', ['botId', 'key']),
})
