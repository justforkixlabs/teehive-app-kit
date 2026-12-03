/**
 * Talking to Designer when the app runs inside it.
 *
 * Designer shows a hosted app in a sandboxed iframe: the app has no Designer cookie and can't
 * touch the page around it. It gets a short-lived token for the logged-in user from the hosting
 * page by postMessage, and the theme with it. The client in this kit does all of this for you;
 * use these directly only for `navigate()` or to react to theme changes.
 */

export interface HostUser { name: string; role: string }
export interface HostTheme { mode: 'dark' | 'light'; vars: Record<string, string> }

interface TokenReply {
  type: 'teehive:token'
  token: string
  expiresAt: string
  scopes: string[]
  user: HostUser
  app: string
  theme: HostTheme
}

/** Is this page running inside Designer's app frame? */
export function inDesigner(): boolean {
  try {
    return typeof window !== 'undefined' && window.parent !== window
  } catch {
    return true
  }
}

let current: TokenReply | null = null
let pending: Promise<TokenReply> | null = null
const themeListeners = new Set<(t: HostTheme) => void>()

/** Apply Designer's theme to this page: its --th- variables and a dark/light class on <html>. */
export function applyTheme(theme: HostTheme): void {
  const root = document.documentElement
  for (const [k, v] of Object.entries(theme.vars)) root.style.setProperty(k, v)
  root.classList.toggle('dark', theme.mode === 'dark')
  root.classList.toggle('light', theme.mode === 'light')
}

if (typeof window !== 'undefined') {
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== window.parent) return
    const msg = e.data as { type?: string; theme?: HostTheme } | null
    if (msg?.type === 'teehive:theme' && msg.theme) {
      applyTheme(msg.theme)
      for (const fn of themeListeners) fn(msg.theme)
    }
  })
}

function ask(): Promise<TokenReply> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { window.removeEventListener('message', onReply); reject(new Error('Designer did not answer: open this app from Designer')) }, 10_000)
    function onReply(e: MessageEvent) {
      if (e.source !== window.parent) return
      const msg = e.data as { type?: string; error?: string } | null
      if (msg?.type === 'teehive:token') {
        clearTimeout(timer); window.removeEventListener('message', onReply)
        resolve(msg as TokenReply)
      } else if (msg?.type === 'teehive:error') {
        clearTimeout(timer); window.removeEventListener('message', onReply)
        reject(new Error(msg.error || 'Designer refused a token'))
      }
    }
    window.addEventListener('message', onReply)
    // the host checks it is this frame asking; it can't name our (opaque) origin, nor we its
    window.parent.postMessage({ type: 'teehive:token' }, '*')
  })
}

/**
 * The user's token for this app, from Designer: reused until five minutes before it expires.
 * `fresh` forces a new one (after a 401).
 */
export async function hostToken(fresh = false): Promise<string> {
  if (!fresh && current && Date.parse(current.expiresAt) - Date.now() > 5 * 60_000) return current.token
  pending ??= ask().then((t) => {
    current = t
    applyTheme(t.theme)
    return t
  }).finally(() => { pending = null })
  return (await pending).token
}

/** Who is using the app (after the first API call, or call `hostToken()` first). */
export function hostUser(): HostUser | null {
  return current?.user ?? null
}

/** Run `fn` when the user changes Designer's theme (it is applied to this page already). */
export function onThemeChange(fn: (t: HostTheme) => void): () => void {
  themeListeners.add(fn)
  return () => themeListeners.delete(fn)
}

/** Open a Designer page (a path such as "/production/board"); the app can't navigate Designer itself. */
export function navigate(path: string): void {
  if (inDesigner()) window.parent.postMessage({ type: 'teehive:navigate', path }, '*')
}
