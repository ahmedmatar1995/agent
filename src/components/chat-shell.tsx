import { useState } from 'react'
import { api } from '../../convex/_generated/api'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { useChat } from '@ai-sdk/react'
import {
  useTriggerChatTransport,
  useLoadTranscript,
} from '@trigger.dev/sdk/chat/react'
import { isToolUIPart, type UIMessage } from 'ai'
import type { duetChat } from '#/trigger/chat'
import {
  loadChatTranscript,
  mintChatAccessToken,
  startChatSession,
} from '#/server/chat'
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from './ai-elements/conversation'
import { Message, MessageContent, MessageResponse } from './ai-elements/message'
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from './ai-elements/prompt-input'
import type { PromptInputMessage } from './ai-elements/prompt-input'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from './ai-elements/reasoning'
import { Suggestion, Suggestions } from './ai-elements/suggestion'
import type { Doc, Id } from '../../convex/_generated/dataModel'
import { Spinner } from '#/ui/spinner'

import { BotAvatar } from './bot-avatar'
import { ToolActivity } from './tool-activity'
import { MessageAvatar } from '#/ui/message'
import { Avatar, AvatarFallback, AvatarImage } from '#/ui/avatar'

export function ChatShell({
  chatId,
  bot,
}: {
  chatId: Id<'chat'>
  bot: Doc<'bot'>
}) {
  const clientData = {
    chatId,
    botId: bot._id,
    instructions: bot.instructions,
  }
  const transport = useTriggerChatTransport<typeof duetChat>({
    task: 'chat-agent',
    accessToken: () => mintChatAccessToken({ data: { chatId } }),
    startSession: () => startChatSession({ data: { chatId } }),
    clientData,
  })
  const {
    isLoading,
    messages: initialMessages,
    error: loadError,
  } = useLoadTranscript(
    chatId,
    (params: { chatId: string }) => loadChatTranscript({ data: { chatId } }),
    { transport },
  )

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center overflow-hidden px-6">
        <Spinner className="animate-spin size-6 text-white duration-200" />
      </div>
    )
  }

  return (
    <ChatClient
      chatId={chatId}
      bot={bot}
      transport={transport}
      initialMessages={loadError ? [] : initialMessages}
    />
  )
}

type ChatTransport = ReturnType<typeof useTriggerChatTransport>

function ChatClient({
  chatId,
  bot,
  transport,
  initialMessages,
}: {
  chatId: Id<'chat'>
  bot: Doc<'bot'>
  transport: ChatTransport
  initialMessages: UIMessage[]
}) {
  const [text, setText] = useState('')
  const { messages, sendMessage, status, stop, error } = useChat({
    id: chatId,
    transport,
    messages: initialMessages,
    resume: initialMessages.length > 0,
  })
  const busy = status === 'submitted' || status === 'streaming'

  const handleStop = () => {
    stop() // stops the local subscription first
    void transport.stopGeneration(chatId) // then aborts the run server-side
  }

  const avatarUrl = `https://api.dicebear.com/11.x/initial-face/svg?seed=${bot.avatar}`

  const handleSubmit = (message: PromptInputMessage) => {
    const value = message.text.trim()
    if (!value || busy) return
    setText('')
    void sendMessage({ text: value })
  }

  return (
    <div className="flex flex-col h-dvh">
      <header className="flex items-center justify-between shrink-0 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <BotAvatar seed={nanoid()} name={bot.name} className="size-4" />
          <h1 className="font-semibold">Bot: {bot.name}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{bot.job}</p>
      </header>
      <Conversation>
        <ConversationContent>
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-4 pt-16 text-center">
              <p className="text-muted-foreground">
                Ask {bot.name} anything — the conversation lives on the agent,
                so a refresh keeps it.
              </p>
              <Suggestions>
                {[
                  'Introduce yourself',
                  'What can you help me with?',
                  'Give me an example of what you can do',
                ].map((suggestion) => (
                  <Suggestion
                    key={suggestion}
                    suggestion={suggestion}
                    disabled={busy}
                    onClick={() => {
                      if (!busy) void sendMessage({ text: suggestion })
                    }}
                  >
                    {suggestion}
                  </Suggestion>
                ))}
              </Suggestions>
            </div>
          )}
          {messages.map((message) => (
            <Message
              key={message.id}
              from={message.role === 'user' ? 'user' : 'assistant'}
            >
              {message.role === 'assistant' && (
                <Avatar>
                  <AvatarImage src={avatarUrl} alt={bot.name} />
                  <AvatarFallback>{bot.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
              )}
              <MessageContent
                className={
                  message.role === 'user'
                    ? 'group-[.is-user]:rounded-[24px] group-[.is-user]:bg-secondary'
                    : 'group-[.is-assistant]:bg-transparent group-[.is-assistant]:p-0'
                }
              >
                {message.parts.map((part, i) => (
                  <ChatPart key={i} part={part} isStreaming={busy} />
                ))}
              </MessageContent>
            </Message>
          ))}
          {status === 'submitted' && (
            <Avatar>
              <AvatarImage src={avatarUrl} alt={bot.name} />
              <AvatarFallback>{bot.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
          )}
          {error && (
            <p className="text-sm text-destructive">
              Something went wrong: {error.message}
            </p>
          )}
        </ConversationContent>
      </Conversation>
      <div className="shrink-0 p-4">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <PromptInputFooter>
            <PromptInputSubmit
              status={status}
              disabled={!text.trim()}
              onStop={handleStop}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  )
}

function ChatPart({
  part,
  isStreaming,
}: {
  part: UIMessage['parts'][number]
  isStreaming: boolean
}) {
  if (part.type === 'text') {
    return <MessageResponse>{part.text}</MessageResponse>
  }
  if (part.type === 'reasoning') {
    return (
      <Reasoning isStreaming={isStreaming && part.state === 'streaming'}>
        <ReasoningTrigger />
        <ReasoningContent>{part.text}</ReasoningContent>
      </Reasoning>
    )
  }
  if (isToolUIPart(part)) {
    return <ToolActivity part={part} />
  }
  return null
}
