import { Button } from '#/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '#/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '#/ui/field'
import { Input } from '#/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/ui/select'
import { useConvexMutation } from '@convex-dev/react-query'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { z } from 'zod'
import { api } from '../../convex/_generated/api'
import { toast } from '#/ui/toast'

const items = [
  {
    label: 'direct',
    value: 'direct',
  },
  {
    label: 'group',
    value: 'group',
  },
]

const chatValidator = z.object({
  title: z.string(),
  kind: z.enum(['direct', 'group']),
})

export function ChatCreateForm({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const createChat = useMutation({
    mutationFn: useConvexMutation(api.chats.insertChat),
    onSuccess: (data) => {
      toast.add({
        title: `chat ${data} has been created`,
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
      title: '',
      kind: '',
    },
    validators: {
      onSubmit: chatValidator,
    },
    onSubmit: async ({ value }) => {
      type chatKind = 'direct' | 'group'
      if (value.kind === 'group') return
      await createChat.mutate({
        title: value.title,
        kind: value.kind as chatKind,
      })
    },
  })
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>{children}</DialogTrigger>
      <DialogContent>
        <DialogTitle>create a chat and talk to bots</DialogTitle>
        <DialogDescription>chat can be direct or group</DialogDescription>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.Field name="title">
              {(field) => {
                return (
                  <Field>
                    <FieldLabel>chat title</FieldLabel>
                    <Input
                      id={field.name}
                      placeholder="chat title"
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={() => field.handleBlur()}
                      value={field.state.value}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError>
                        {field.state.meta.errors[0]?.message}
                      </FieldError>
                    )}
                  </Field>
                )
              }}
            </form.Field>
            <form.Field name="kind">
              {(field) => {
                return (
                  <Field>
                    <FieldLabel>chat kind</FieldLabel>
                    <Select items={items}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={field.state.value} />
                      </SelectTrigger>
                      <SelectContent>
                        {items.map((item) => (
                          <SelectItem
                            onClick={() => {
                              form.setFieldValue('kind', item.value)
                            }}
                          >
                            {item.value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )
              }}
            </form.Field>
            <Button
              disabled={createChat.isPending}
              type="submit"
              className="w-full rounded-sm"
            >
              {createChat.isPending ? 'Submitting' : 'Submit'}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
