// LocalStorage utilities for chat persistence

export interface StoredMessage {
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{ content: string; metadata: any }>
  timestamp: number
}

export interface StoredSession {
  sessionId: string | null
  messages: StoredMessage[]
  files: Array<{ name: string; size: number; type: string }>
  lastUpdated: number
}

const STORAGE_KEY = 'docuchat_session'

export const saveSession = (session: StoredSession): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch (error) {
    console.error('Failed to save session:', error)
  }
}

export const loadSession = (): StoredSession | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null

    const session = JSON.parse(stored) as StoredSession

    // Check if session is older than 24 hours
    const dayInMs = 24 * 60 * 60 * 1000
    if (Date.now() - session.lastUpdated > dayInMs) {
      clearSession()
      return null
    }

    return session
  } catch (error) {
    console.error('Failed to load session:', error)
    return null
  }
}

export const clearSession = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear session:', error)
  }
}

export const saveDarkMode = (isDark: boolean): void => {
  try {
    localStorage.setItem('docuchat_dark_mode', JSON.stringify(isDark))
  } catch (error) {
    console.error('Failed to save dark mode preference:', error)
  }
}

export const loadDarkMode = (): boolean => {
  try {
    const stored = localStorage.getItem('docuchat_dark_mode')
    if (!stored) {
      // Default to system preference
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return JSON.parse(stored)
  } catch (error) {
    console.error('Failed to load dark mode preference:', error)
    return false
  }
}
