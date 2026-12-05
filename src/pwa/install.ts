import { useSyncExternalStore } from 'react'

/** Evento do Chrome/Android que permite abrir o pedido de instalação pelo próprio site. */
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: PromptEvent | null = null
let installed = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as PromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferred = null
    emit()
  })
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}))
  }
}

type InstallState = { canPrompt: boolean; installed: boolean; ios: boolean }
let snap: InstallState | null = null
const read = (): InstallState => {
  const next = { canPrompt: !!deferred, installed: installed || isStandalone(), ios: isIOS() }
  if (!snap || snap.canPrompt !== next.canPrompt || snap.installed !== next.installed || snap.ios !== next.ios) snap = next
  return snap
}

export function useInstall() {
  const s = useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    read,
  )
  const prompt = async () => {
    if (!deferred) return false
    const e = deferred
    await e.prompt()
    const { outcome } = await e.userChoice
    deferred = null
    emit()
    return outcome === 'accepted'
  }
  return { ...s, prompt }
}
