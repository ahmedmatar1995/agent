import { auth } from '@clerk/tanstack-react-start/server'
import { ConvexHttpClient } from 'convex/browser'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { createServerFn } from '@tanstack/react-start'
import z from 'zod'
import { auth as triggerAuth } from '@trigger.dev/sdk'
import { chat, defaultStorage } from '@trigger.dev/sdk/ai'
import type { duetChat } from '../trigger/chat'

const CHAT_AGENT_ID = 'chat-agent'

const startTriggerSession =
  chat.createStartSessionAction<typeof duetChat>(CHAT_AGENT_ID)

async function convexClient() {
  const { userId, getToken } = await auth()
  if (!userId) throw new Error('unAuthenticated')
  const token = await getToken({ template: 'convex' })
  if (!token) throw new Error('unAuthenticated')
  const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)
  convex.setAuth(token)
  return convex
}

async function requireChat(chatId: string) {
  const convex = await convexClient()
  const chatDoc = await convex.query(api.chats.getChat, {
    chatId: chatId as Id<'chat'>,
  })
  if (!chatDoc) throw new Error('chat not found')
  return convex
}

async function requireChatBot(chatId: string) {
  const convex = await requireChat(chatId)
  const bots = await convex.query(api.bots.listChatBots, {
    chatId: chatId as Id<'chat'>,
  })
  const bot = bots[0]
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!bot) throw new Error('bot not found')
  return bot
}

function botClientData(
  chatId: string,
  bot: { _id: string; instructions?: string },
) {
  return {
    chatId,
    botId: bot._id,
    instructions: bot.instructions ?? 'You are a helpful AI assistant.',
  }
}

const chatIdValidator = z.object({
  chatId: z.string(),
})

export const startChatSession = createServerFn({ method: 'POST' })
  .validator(chatIdValidator)
  .handler(async ({ data }) => {
    const bot = await requireChatBot(data.chatId)
    return startTriggerSession({
      chatId: data.chatId,
      clientData: botClientData(data.chatId, bot),
      tags: [`chat:${data.chatId}`],
    })
  })

export const mintChatAccessToken = createServerFn({ method: 'POST' })
  .validator(chatIdValidator)
  .handler(async ({ data }) => {
    await requireChat(data.chatId)
    return triggerAuth.createPublicToken({
      scopes: {
        read: { sessions: data.chatId },
        write: { sessions: data.chatId },
      },
      expirationTime: '1h',
    })
  })

export const loadChatTranscript = createServerFn({
  method: 'POST',
  strict: false,
})
  .validator(z.object({ chatId: z.string() }))
  .handler(async ({ data }) => {
    const bot = await requireChatBot(data.chatId)
    // Same read the Next.js action wraps — straight from the storage.
    return defaultStorage.load(
      { chatId: data.chatId, clientData: botClientData(data.chatId, bot) },
      { limit: 50 },
    )
  })
