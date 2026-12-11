import { Style, Avatar } from '@dicebear/core'
import definition from '@dicebear/styles/initial-face.json' with { type: 'json' }
import { cn } from 'cn'

const style = new Style(definition)

export function BotAvatar({
  seed,
  name,
  className,
}: {
  seed: string
  name: string
  className?: string
}) {
  const avatar = new Avatar(style, { seed }).toDataUri()
  return (
    <img src={avatar} alt={name} className={cn('w-8 rounded-xl', className)} />
  )
}
