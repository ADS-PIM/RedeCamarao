import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { UserSession } from '../services/auth'
import { getInternalDestination, profilePositionKey } from '../utils/navigation'

type Navigation = { href: string; key: string; kind: 'initial' | 'push' | 'pop' }
type Position = { left: number; top: number }
const entryKey = 'redeCamaraoNavigationKey'
let entrySequence = 0

function newEntryKey() { return `${Date.now()}-${entrySequence++}` }

function readLocation(kind: Navigation['kind']): Navigation {
  let key = window.history.state?.[entryKey] as string | undefined
  if (!key) {
    key = newEntryKey()
    window.history.replaceState({ ...window.history.state, [entryKey]: key }, '')
  }
  return { href: window.location.href, key, kind }
}

function hashTarget(url: URL) {
  if (!url.hash) return null
  try { return document.getElementById(decodeURIComponent(url.hash.slice(1))) }
  catch { return null }
}

function revealDestination(url: URL, focus: boolean, position?: Position) {
  const target = hashTarget(url)
  if (position) window.scrollTo({ ...position, behavior: 'instant' })
  else if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' })
  else window.scrollTo({ left: 0, top: 0, behavior: 'instant' })

  if (focus) {
    const content = target ?? document.getElementById('main-content')
    if (content) {
      if (!content.hasAttribute('tabindex')) content.tabIndex = -1
      content.focus({ preventScroll: true })
    }
  }
}

function contentReady(target: Element | null) {
  return Boolean(target) && !document.querySelector('#main-content [aria-busy="true"]')
}

function profileReady() {
  return contentReady(document.querySelector('[data-profile-content]'))
}

function readProfilePosition(key: string, fallback?: Position): Position {
  try {
    const value = window.localStorage.getItem(key)
    const top = Number(value)
    if (value !== null && Number.isFinite(top) && top >= 0) return { left: 0, top }
  } catch { /* Storage may be blocked in this browser. */ }
  return fallback ?? { left: 0, top: 0 }
}

export function useNavigation(session: UserSession | null) {
  const [navigation, setNavigation] = useState(() => readLocation('initial'))
  const current = useRef(navigation)
  const positions = useRef(new Map<string, Position>())
  const { pathname, hash } = new URL(navigation.href)
  const profileKey = profilePositionKey(pathname, session)

  const savePosition = useCallback(() => {
    const position = { left: window.scrollX, top: Math.max(0, window.scrollY) }
    positions.current.set(current.current.key, position)
    if (profileKey && profileReady()) {
      positions.current.set(profileKey, position)
      try { window.localStorage.setItem(profileKey, String(position.top)) }
      catch { /* Keep the in-memory position when storage is unavailable. */ }
    }
  }, [profileKey])

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const handlePopState = () => {
      savePosition()
      setNavigation(readLocation('pop'))
    }
    const saveOnHide = () => { if (document.hidden) savePosition() }
    window.addEventListener('popstate', handlePopState)
    window.addEventListener('pagehide', savePosition)
    document.addEventListener('visibilitychange', saveOnHide)
    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('pagehide', savePosition)
      document.removeEventListener('visibilitychange', saveOnHide)
      window.history.scrollRestoration = previousRestoration
    }
  }, [savePosition])

  useLayoutEffect(() => {
    current.current = navigation
    const url = new URL(navigation.href)
    const focus = navigation.kind !== 'initial'
    // Explicit anchors take precedence over the last visit to the profile.
    const restoreProfile = profileKey !== undefined && !url.hash
    const position = restoreProfile ? readProfilePosition(profileKey, positions.current.get(profileKey))
      : navigation.kind === 'pop' ? positions.current.get(navigation.key) : undefined
    const ready = restoreProfile ? profileReady : () => contentReady(hashTarget(url))
    const wait = restoreProfile ? Boolean(position?.top) && !ready() : !position && Boolean(url.hash) && !ready()
    if (focus || url.hash || restoreProfile) revealDestination(url, focus, wait ? undefined : position)

    let observer: MutationObserver | ResizeObserver
    if (wait) {
      // Wait for async sections above the destination to occupy their final height.
      observer = new MutationObserver(() => {
        if (!ready()) return
        stop()
        revealDestination(url, focus, position)
      })
      observer.observe(document.body, { childList: true, attributeFilter: ['aria-busy'], subtree: true })
    } else if (!restoreProfile && position && Math.abs(window.scrollY - position.top) >= 1) {
      // A page that fetches its content may initially be shorter than its saved scroll position.
      observer = new ResizeObserver(() => {
        window.scrollTo({ ...position, behavior: 'instant' })
        if (Math.abs(window.scrollY - position.top) < 1) stop()
      })
      observer.observe(document.getElementById('main-content') ?? document.body)
    } else return

    function stop() {
      observer.disconnect()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('keydown', stop)
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('pointerdown', stop)
    window.addEventListener('keydown', stop)
    return stop
  }, [navigation, profileKey])

  const navigate = useCallback((href: string, options?: { replace?: boolean }) => {
    const destination = new URL(href, window.location.href)
    savePosition()
    if (destination.href === window.location.href) {
      revealDestination(destination, true, profileKey && !destination.hash ? positions.current.get(profileKey) : undefined)
      return
    }
    const key = newEntryKey()
    if (options?.replace) window.history.replaceState({ ...window.history.state, [entryKey]: key }, '', destination)
    else window.history.pushState({ ...window.history.state, [entryKey]: key }, '', destination)
    setNavigation({ href: destination.href, key, kind: 'push' })
  }, [profileKey, savePosition])

  function handleLinkClick(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('a[href]')
    if (!link) return
    const destination = getInternalDestination(event, {
      href: link.href, target: link.target, download: link.hasAttribute('download'),
    }, window.location.href)
    if (!destination) return

    event.preventDefault()
    navigate(destination.href)
  }

  return { pathname, hash, handleLinkClick, navigate }
}
