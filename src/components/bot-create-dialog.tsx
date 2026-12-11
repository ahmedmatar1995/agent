import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '#/ui/dialog'
import { BotCreateForm } from './bot-create-form'

export function BotCreateDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a bot</DialogTitle>
          <DialogDescription>
            Give your bot a name, a job, and instructions — then start chatting
            with it.
          </DialogDescription>
        </DialogHeader>
        <BotCreateForm setOpen={setOpen} />
      </DialogContent>
    </Dialog>
  )
}
