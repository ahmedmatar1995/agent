import { tool } from 'ai'
import { z } from 'zod'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { ConvexHttpClient } from 'convex/browser'

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)

export function createMemoryTools(botId: Id<'bot'>) {
  return {
    remember: tool({
      description:
        'save one durable fact or preference about the user. Use a short stable key like favorite_language. Never save passwords, API keys, or other secrets.',
      inputSchema: z.object({
        key: z.string().min(1).max(80),
        value: z.string().min(1).max(500),
      }),
      execute: async ({ key, value }) => {
        return await convex.mutation(api.memories.remember, {
          botId,
          key,
          value,
        })
      },
    }),
    recall: tool({
      description: "Search this bot's saved memories. Omit query to list them.",
      inputSchema: z.object({ query: z.string().max(200).optional() }),
      execute: async ({ query }) =>
        convex.query(api.memories.recall, { botId, query }),
    }),

    forget: tool({
      description: 'Delete one saved memory by its exact key.',
      inputSchema: z.object({ key: z.string().min(1).max(80) }),
      execute: async ({ key }) =>
        convex.mutation(api.memories.forget, { botId, key }),
    }),
  }
}
