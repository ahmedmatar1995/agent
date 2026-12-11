import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx, args) => {
    return await ctx.storage.generateUploadUrl()
  },
})

export const getFileUrl = query({
  args: {
    storage_id: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storage_id)
  },
})

export const saveFile = mutation({
  args: {
    name: v.string(),
    botId: v.id('bot'),
    size: v.number(),
    content: v.optional(v.string()),
    storage_id: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('files')
      .withIndex('by_botId_name', (q) =>
        q.eq('botId', args.botId).eq('name', args.name),
      )
      .first()
    if (existing) {
      return await ctx.db.patch(existing._id, {
        content: args.content ?? existing.content,
        size: args.size,
        storageId: args.storage_id ?? existing.storageId,
      })
    }
    return await ctx.db.insert('files', {
      name: args.name,
      content: args.content,
      size: args.size,
      storageId: args.storage_id,
      botId: args.botId,
      createdAt: Date.now(),
    })
  },
})

export const getBotFiles = query({
  args: {
    botId: v.id('bot'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const bots = await ctx.db
      .query('bot')
      .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
      .collect()
    const selectedBot = bots.find((bot) => bot._id === args.botId)
    if (!selectedBot) throw new Error('bot not found')
    return await ctx.db
      .query('files')
      .withIndex('by_botId', (q) => q.eq('botId', selectedBot._id))
      .collect()
  },
})

export const getFile = query({
  args: {
    botId: v.id('bot'),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const existing = await ctx.db
      .query('bot')
      .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
      .first()
    if (!existing) throw new Error('bot not found')
    return await ctx.db
      .query('files')
      .withIndex('by_botId_name', (q) =>
        q.eq('botId', args.botId).eq('name', args.name),
      )
      .first()
  },
})
