import { Button } from '#/ui/button'
import { MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'tanstack-theme-kit'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <Button
      size="icon"
      className="size-8"
      onClick={() => {
        setTheme(theme === 'dark' ? 'light' : 'dark')
      }}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
