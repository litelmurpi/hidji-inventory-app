import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'

function getInitialTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme)

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', nextTheme === 'dark')
    localStorage.setItem('hidji-theme', nextTheme)
    setTheme(nextTheme)
  }

  const isDark = theme === 'dark'

  return (
    <button
      aria-label={isDark ? 'Gunakan mode terang' : 'Gunakan mode gelap'}
      className="flex size-12 shrink-0 items-center justify-center rounded-[10px] border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      onClick={toggleTheme}
      title={isDark ? 'Mode terang' : 'Mode gelap'}
      type="button"
    >
      {isDark
        ? <Sun aria-hidden="true" className="size-4" />
        : <Moon aria-hidden="true" className="size-4" />}
    </button>
  )
}

export default ThemeToggle
