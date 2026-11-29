import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const KEY = 'theme' // 'light' | 'dark'
const ThemeContext = createContext(null)

const systemTheme = () =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

function apply(choice) {
  const root = document.documentElement
  if (choice === 'light' || choice === 'dark') {
    root.setAttribute('data-theme', choice)
  } else {
    root.removeAttribute('data-theme')
  }
}

function readChoice() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

// Initialize theme immediately
export const initTheme = () => {
  const choice = readChoice()
  const initial = choice ?? systemTheme()
  apply(initial)
}

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(readChoice)
  const [system, setSystem] = useState(systemTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystem(systemTheme())
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const theme = choice ?? system

  useEffect(() => {
    apply(theme)
  }, [theme])

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setChoice(next)
    apply(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* storage blocked */
    }
  }, [theme])

  const value = useMemo(() => ({ theme, toggle, setChoice }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
