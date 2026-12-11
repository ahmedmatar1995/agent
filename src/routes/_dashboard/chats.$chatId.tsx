import { convexQuery, useConvexMutation } from '@convex-dev/react-query'
import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { BotAvatar } from '#/components/bot-avatar'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { SidebarTrigger } from '#/ui/sidebar'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#/ui/select'
import { toast } from '#/ui/toast'
import { ChatShell } from '#/components/chat-shell'

const asChatId = (chatId: string) => chatId as Id<'chat'>
const chatQuery = (chatId: string) =>
  convexQuery(api.chats.getChat, { chatId: asChatId(chatId) })
const chatBotQuery = (chatId: string) =>
  convexQuery(api.chatMembers.getChatBot, { chatId: asChatId(chatId) })
const botsQuery = convexQuery(api.bots.listBots)

export const Route = createFileRoute('/_dashboard/chats/$chatId')({
  loader: async () => {},
  component: ChatPage,
})

function ChatPage() {
  const { chatId } = Route.useParams()
  const { data: chat } = useSuspenseQuery(chatQuery(chatId))
  const { data: bots } = useSuspenseQuery(botsQuery)
  const { data: currentBotId } = useSuspenseQuery(chatBotQuery(chatId))
  const switchBot = useMutation({
    mutationFn: useConvexMutation(api.chatMembers.setChatBot),
    onError: (error) => {
      toast.add({
        title: error instanceof Error ? error.message : String(error),
      })
    },
  })

  if (!chat) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6">
        <div className="absolute pointer-events-none -bottom-32 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
        <p className="relative text-sm font-medium uppercase tracking-[0.3rem]">
          Lost in space
        </p>
        <h1 className="relative mt-4 bg-linear-to-br from-violet-500 via-fuchsia-500 to-sky-500 bg-clip-text text-[9rem] leading-none font-extrabold tracking-tighter text-transparent sm:text-[12rem]">
          404
        </h1>

        <p className="relative mt-2 max-w-md text-lg text-zinc-600 dark:text-zinc-300">
          This page drifted off somewhere. It may have been moved, deleted, or
          never existed.
        </p>

        <Link
          to="/"
          className="relative mt-8 rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          ← Back to home
        </Link>
      </div>
    )
  }

  const currentBot = bots.find((bot) => bot._id === currentBotId)
  const hasBots = bots.length > 0

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-3 border-b px-6 py-4">
        <SidebarTrigger className="text-muted-foreground" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <BotAvatar
            seed={chat._id}
            name={chat.title}
            className="size-8 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium tracking-tight">
              {chat.title}
            </h1>
            <p className="text-xs text-muted-foreground">
              {chat.kind === 'direct' ? 'Direct chat' : 'Group chat'}
            </p>
          </div>
        </div>
        <Select
          value={currentBotId}
          onValueChange={(botId) => {
            if (!botId || botId === currentBotId) return
            switchBot.mutate({ chatId: asChatId(chatId), botId })
          }}
          disabled={!hasBots || switchBot.isPending}
        >
          <SelectTrigger aria-label="Bot for this chat">
            <SelectValue>
              {() =>
                currentBot ? (
                  <>
                    <BotAvatar
                      seed={currentBot.avatar}
                      name={currentBot.name}
                      className="size-5 shrink-0 rounded-md"
                    />
                    <span className="truncate">{currentBot.name}</span>
                  </>
                ) : hasBots ? (
                  'Select a bot'
                ) : (
                  'No bots yet'
                )
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="min-w-64">
            <SelectGroup>
              <SelectLabel>
                Select a bot to survive with you in chat
              </SelectLabel>
              {bots.map((bot) => (
                <SelectItem key={bot._id} value={bot._id}>
                  <BotAvatar
                    seed={bot.avatar}
                    name={bot.name}
                    className="size-5 shrink-0 rounded-md"
                  />
                  <span className="truncate">{bot.name}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </header>
      <ChatShell chatId={chat._id} bot={currentBot as Doc<'bot'>} />
    </div>
  )
}
