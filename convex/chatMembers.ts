import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const listChatMembers = query({
  args: {
    chatId: v.id('chat'),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('chatMember')
      .withIndex('by_chatId', (q) => q.eq('chatId', args.chatId))
      .collect()
  },
})

export const getChatBot = query({
  args: { chatId: v.id('chat') },
  returns: v.union(v.id('bot'), v.null()),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const chat = await ctx.db.get(args.chatId)
    if (!chat || chat.userId !== identity.subject) return null
    const member = await ctx.db
      .query('chatMember')
      .withIndex('by_chatId', (q) => q.eq('chatId', args.chatId))
      .first()
    return member?.botId ?? null
  },
})

export const setChatBot = mutation({
  args: { chatId: v.id('chat'), botId: v.id('bot') },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')

    const chat = await ctx.db.get(args.chatId)
    if (!chat || chat.userId !== identity.subject) {
      throw new Error('chat not found')
    }
    const bot = await ctx.db.get(args.botId)
    if (!bot || bot.userId !== identity.subject) {
      throw new Error('bot not found')
    }

    const members = await ctx.db
      .query('chatMember')
      .withIndex('by_chatId', (q) => q.eq('chatId', args.chatId))
      .collect()

    const kept = members.find((member) => member.botId === args.botId)
    await Promise.all(
      members
        .filter((member) => member.botId !== args.botId)
        .map((member) => ctx.db.delete(member._id)),
    )
    if (!kept) {
      await ctx.db.insert('chatMember', {
        chatId: args.chatId,
        botId: args.botId,
      })
    }
    return null
  },
})
