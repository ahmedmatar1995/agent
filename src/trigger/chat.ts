import { chat } from '@trigger.dev/sdk/ai'
import { stepCountIs } from 'ai'
import { google } from '@ai-sdk/google'
import { z } from 'zod'
import { getSandbox, createFileTools } from './tools/file-tools'
import { ConvexHttpClient } from 'convex/browser'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { createPDFTool } from './tools/pdf-tool'
import { createBrowserTools } from './tools/browser-tools'
import { createMemoryTools } from './tools/memory-tools'
import { createDocumentTools } from './tools/document-tools'

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)

const MODEL = google('gemini-3.5-flash-lite')

export const duetChat = chat
  .withClientData({
    schema: z.object({
      chatId: z.string(),
      botId: z.string(),
      instructions: z.string(),
    }),
  })
  .agent({
    id: 'chat-agent',
    tools: async ({ chatId, clientData }) => {
      const members = await convex.query(api.chatMembers.listChatMembers, {
        chatId: chatId as Id<'chat'>,
      })
      const member = members.find((m) => m.botId === clientData?.botId)
      if (!member) return {}
      const bot = await convex.query(api.bots.listBot, {
        botId: member.botId,
      })
      if (!bot) return {}
      const sandbox = await getSandbox(bot)
      return {
        ...createFileTools(bot._id, sandbox),
        ...createPDFTool(bot._id),
        ...createBrowserTools(),
        ...createMemoryTools(clientData?.botId as Id<'bot'>),
        ...createDocumentTools(clientData?.botId as Id<'bot'>),
      }
    },
    onChatStart: async ({ clientData }) => {
      chat.prompt.set(
        clientData.instructions +
          '\n\nYou have file tools for a private workspace folder. ' +
          'Use writeFile to save text files, readFile to read them back, ' +
          'and downloadFile to give the user a download link. ' +
          'Always include the download link in your reply when the user asks for a file.',
      )
    },
    run: async ({ messages, signal, tools, streamText }) =>
      streamText({
        model: MODEL,
        messages,
        tools,
        abortSignal: signal,
        stopWhen: stepCountIs(15),
      }),
  })
