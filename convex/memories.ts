import { mutation, query } from './_generated/server'
import { v } from 'convex/values'

export const remember = mutation({
  args: {
    botId: v.id('bot'),
    key: v.string(),
    value: v.string(),
  },
  returns: v.object({
    key: v.string(),
    value: v.string(),
  }),
  handler: async (ctx, args) => {
    const key = args.key.trim().toLowerCase()
    const value = args.value.trim()
    if (!key || !value) throw new Error('key and value required')
    const existing = await ctx.db
      .query('memories')
      .withIndex('by_botId_key', (q) =>
        q.eq('botId', args.botId).eq('key', key),
      )
      .first()
    if (existing) {
      await ctx.db.patch(existing._id, {
        value,
        updatedAt: Date.now(),
      })
    } else {
      const now = Date.now()
      await ctx.db.insert('memories', {
        botId: args.botId,
        key,
        value,
        created: now,
        updatedAt: now,
      })
    }
    return { key, value }
  },
})

export const recall = query({
  args: {
    botId: v.id('bot'),
    query: v.optional(v.string()),
  },
  returns: v.array(
    v.object({
      key: v.string(),
      value: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query('memories')
      .withIndex('by_botId', (q) => q.eq('botId', args.botId))
      .take(100)
    const words = (args.query ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    return rows
      .filter((row) =>
        words.every((word) =>
          `${row.key} ${row.value}`.toLowerCase().includes(word),
        ),
      )
      .map(({ key, value }) => ({ key, value }))
  },
})

export const forget = mutation({
  args: {
    botId: v.id('bot'),
    key: v.string(),
  },
  returns: v.object({
    forgotten: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const memory = await ctx.db
      .query('memories')
      .withIndex('by_botId_key', (q) =>
        q.eq('botId', args.botId).eq('key', args.key.trim().toLowerCase()),
      )
      .first()
    if (!memory) return { forgotten: false }
    await ctx.db.delete(memory._id)
    return { forgotten: true }
  },
})
