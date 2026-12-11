import { v } from 'convex/values'
import { query, mutation } from './_generated/server'

export const listBots = query({
  args: {},
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    return await ctx.db
      .query('bot')
      .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
      .collect()
  },
})

export const insertBot = mutation({
  args: {
    name: v.string(),
    avatar: v.string(),
    job: v.string(),
    instructions: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    return await ctx.db.insert('bot', {
      ...args,
      userId: identity.subject,
      createdAt: Date.now(),
    })
  },
})

export const listChatBots = query({
  args: {
    chatId: v.id('chat'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error('unAuthenticated')
    const chat = await ctx.db.get('chat', args.chatId)
    if (!chat || chat.userId !== identity.subject) {
      throw new Error('chat not found')
    }
    const chatMembers = await ctx.db
      .query('chatMember')
      .withIndex('by_chatId', (q) => q.eq('chatId', args.chatId))
      .collect()

    const bots = await Promise.all(
      chatMembers.map((chatMember) => ctx.db.get(chatMember.botId)),
    )
    return bots.filter((bot) => bot !== null)
  },
})

export const listBot = query({
  args: {
    botId: v.id('bot'),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.botId)
  },
})

export const setBotSandboxId = mutation({
  args: {
    botId: v.id('bot'),
    sandboxId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity?.subject) throw new Error('unAuthenticated')
    const bot = await ctx.db.get(args.botId)
    if (!bot || bot.userId !== identity.subject)
      throw new Error('something went wrong')
    return await ctx.db.patch(args.botId, {
      sandboxId: args.sandboxId,
    })
  },
})
