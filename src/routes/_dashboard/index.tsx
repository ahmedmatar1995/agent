import { createFileRoute } from '@tanstack/react-router'
import { AudioLines, BotIcon } from 'lucide-react'

import { Button } from '#/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/ui/card'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '#/ui/dialog'
import { ThemeToggle } from '#/components/theme-toggle'
import { BotCreateDialog } from '#/components/bot-create-dialog'

export const Route = createFileRoute('/_dashboard/')({
  component: Home,
})

function Home() {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-12">
      <Card className="relative w-full max-w-sm [--card-spacing:--spacing(5)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-2xl font-medium tracking-tight">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <AudioLines aria-hidden="true" className="size-4" />
            </span>
            duet
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            A shared studio for two. Duet keeps both halves of a collaboration
            in step: ideas, drafts, and decisions in one quiet place.
          </p>
          <BotCreateDialog>
            <Button size="lg" className="w-full rounded-md">
              <BotIcon className="size-4" />
              start a duet
            </Button>
          </BotCreateDialog>
        </CardContent>
      </Card>
    </div>
  )
}
