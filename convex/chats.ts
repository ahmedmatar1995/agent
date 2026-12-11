import { v } from 'convex/values'
import { query, mutation } from './_generated/server'
import type { Id } from './_generated/dataModel'

export const listChats = query({
  args: {},
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    console.log(identity?.subject)
    if (!identity) throw new Error('unAuthenticated')
    return await ctx.db
      .query('chat')
      .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
      .collect()
  },
})

export const getChat = query({
  args: { chatId: v.id('chat') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const chat = await ctx.db.get(args.chatId)
    if (!chat || chat.userId !== identity.subject) return null
    return chat
  },
})

export const insertChat = mutation({
  args: {
    title: v.string(),
    kind: v.union(v.literal('direct'), v.literal('group')),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const bots = await ctx.db
      .query('bot')
      .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
      .collect()
    const chatId = await ctx.db.insert('chat', {
      ...args,
      userId: identity.subject,
      createdAt: Date.now(),
    })

    let chatMemberId

    if (chatId) {
      await ctx.db.insert('chatMember', {
        chatId,
        botId: bots[0]._id,
      })

      return { chatId, chatMemberId }
    }
  },
})
