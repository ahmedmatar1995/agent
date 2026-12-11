'use client'

import { Button } from '@/ui/button'
import { cn } from '@/lib/utils'
import type { ComponentProps } from 'react'
import { useCallback } from 'react'

export type SuggestionsProps = ComponentProps<'div'>

export const Suggestions = ({
  className,
  children,
  ...props
}: SuggestionsProps) => (
  <div
    className={cn(
      'flex w-full flex-wrap items-center justify-center gap-2',
      className,
    )}
    {...props}
  >
    {children}
  </div>
)

export type SuggestionProps = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  suggestion: string
  onClick?: (suggestion: string) => void
}

export const Suggestion = ({
  suggestion,
  onClick,
  className,
  variant = 'outline',
  size = 'sm',
  children,
  ...props
}: SuggestionProps) => {
  const handleClick = useCallback(() => {
    onClick?.(suggestion)
  }, [onClick, suggestion])

  return (
    <Button
      className={cn(
        'h-auto min-h-8 cursor-pointer rounded-full border-border/70 bg-muted/30 px-3.5 py-1.5 text-[0.8125rem] font-medium text-muted-foreground shadow-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 motion-safe:hover:-translate-y-0.5 hover:border-border hover:bg-muted/60 hover:text-foreground hover:shadow-sm',
        className,
      )}
      onClick={handleClick}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {children || suggestion}
    </Button>
  )
}
