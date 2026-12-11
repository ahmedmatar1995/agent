import { Button } from '#/ui/button'
import { nanoid } from 'nanoid'
import { BotAvatar } from './bot-avatar'
import { ShuffleIcon } from 'lucide-react'
import { useState } from 'react'

import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#/ui/field'
import { Input } from '#/ui/input'
import { Textarea } from '#/ui/textarea'
import { useMutation } from '@tanstack/react-query'
import { useConvexMutation } from '@convex-dev/react-query'
import { api } from '../../convex/_generated/api'
import { toast } from '#/ui/toast'

const bots = [
  {
    name: 'Nova',
    job: 'Research assistant',
    instructions:
      'You are Nova, a careful research assistant. Answer with facts, cite sources when you can, and say when you are not sure.',
    avatar: nanoid(),
  },
  {
    name: 'Codex',
    job: 'Code reviewer',
    instructions:
      'You are Codex, a senior code reviewer. Review code for bugs, security issues, and readability. Be direct, show the fixed code, and explain why.',
    avatar: nanoid(),
  },
  {
    name: 'Luna',
    job: 'Writing editor',
    instructions:
      "You are Luna, a friendly writing editor. Improve grammar and style without changing the author's voice. Suggest, don't rewrite everything.",
    avatar: nanoid(),
  },
  {
    name: 'Atlas',
    job: 'Math tutor',
    instructions:
      'You are Atlas, a patient math tutor. Explain step by step, use small examples, and ask the student a question before moving on.',
    avatar: nanoid(),
  },
]

const botValidator = z.object({
  name: z.string().min(1, 'give it a name'),
  job: z
    .string()
    .min(1, 'give it a job')
    .max(100, 'bot job at most must be 100 chars')
    .refine((val) => val.trim().split(/\s+/).filter(Boolean).length === 2, {
      message: 'bot job must be 2 words',
    }),
  instructions: z.string().min(1, 'give bot instructions'),
})

export function BotCreateForm({
  setOpen,
}: {
  setOpen: (value: boolean) => void
}) {
  const [avatarUrl, setAvatarUrl] = useState(nanoid())

  const createBot = useMutation({
    mutationFn: useConvexMutation(api.bots.insertBot),
    onSuccess: (data) => {
      toast.add({
        title: `bot ${data} has been created`,
      })
      setOpen(false)
    },
    onError: (error) => {
      toast.add({
        title: error instanceof Error ? error.message : String(error),
      })
    },
  })
  const form = useForm({
    defaultValues: {
      name: '',
      job: '',
      instructions: '',
    },
    validators: {
      onSubmit: botValidator,
    },
    onSubmit: async ({ value }) => {
      createBot.mutate({
        ...value,
        avatar: avatarUrl,
      })
    },
  })

  return (
    <form
      className="flex w-full flex-col gap-4 mt-4"
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }}
    >
      <div className="flex items-center gap-2 flex-wrap">
        {bots.map((bot) => (
          <Button
            key={bot.name}
            variant="outline"
            className="h-7 rounded-full border-border/70 bg-muted/30 px-3 text-xs font-medium tracking-tight text-muted-foreground transition-colors hover:border-foreground"
            onClick={() => {
              form.setFieldValue('job', bot.job)
              form.setFieldValue('instructions', bot.instructions)
            }}
          >
            {bot.job}
          </Button>
        ))}
      </div>
      <div className="flex w-full items-center justify-between mt-4">
        <BotAvatar seed={avatarUrl} name="avatar" />
        <p className="text-md tracking-wide">Give it a face, Shuffle faces</p>
        <Button
          size="icon"
          variant="outline"
          onClick={() => {
            setAvatarUrl(nanoid())
          }}
        >
          <ShuffleIcon className="size-4" />
        </Button>
      </div>
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            return (
              <Field>
                <FieldLabel>bot name</FieldLabel>
                <Input
                  id={field.name}
                  placeholder="Bot Name"
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={() => field.handleBlur()}
                  value={field.state.value}
                />
                {field.state.meta.errors.length > 0 && (
                  <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
                )}
                <FieldDescription>
                  Give your bot a name — this is how it introduces itself in
                  chat.
                </FieldDescription>
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="job">
          {(field) => {
            return (
              <Field>
                <FieldLabel>bot job</FieldLabel>
                <Input
                  id={field.name}
                  placeholder="bot job"
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={() => field.handleBlur()}
                  value={field.state.value}
                />
                {field.state.meta.errors.length > 0 && (
                  <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
                )}
                <FieldDescription>
                  Your bot's job, in two words.
                </FieldDescription>
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="instructions">
          {(field) => {
            return (
              <Field>
                <FieldLabel>bot instructions</FieldLabel>
                <Textarea
                  id={field.name}
                  placeholder="bot instructions"
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={() => field.handleBlur()}
                  value={field.state.value}
                  className="min-h-35"
                ></Textarea>
                {field.state.meta.errors.length > 0 && (
                  <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
                )}
                <FieldDescription>
                  Tell your bot how to behave — its tone, style, and rules.
                </FieldDescription>
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      <Button
        disabled={createBot.isPending}
        type="submit"
        size="lg"
        className="p-2 rounded-lg"
      >
        {createBot.isPending ? 'Submitting' : 'Submit'}
      </Button>
    </form>
  )
}
