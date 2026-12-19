import type { UserSession } from '../services/auth.ts'

export function isAccountPath(pathname: string) {
  return /^\/(painel|perfil)\/?$/.test(pathname)
}

export function profilePositionKey(pathname: string, session: UserSession | null) {
  if (!session) return
  const isProfile = session.userType === 'ADMIN' ? /^\/admin\/perfil\/?$/.test(pathname) : isAccountPath(pathname)
  if (isProfile) return `rede-camarao:profile-scroll:${session.userType}:${session.userId}`
}

type LinkClick = {
  button: number
  defaultPrevented: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}

type LinkDestination = { href: string; target: string; download: boolean }

export function getInternalDestination(click: LinkClick, link: LinkDestination, currentHref: string): URL | null {
  if (click.defaultPrevented || click.button !== 0 || click.altKey || click.ctrlKey || click.metaKey || click.shiftKey) return null
  if (link.download || (link.target && link.target.toLowerCase() !== '_self')) return null

  try {
    const current = new URL(currentHref)
    const destination = new URL(link.href, current)
    return ['http:', 'https:'].includes(destination.protocol) && destination.origin === current.origin ? destination : null
  } catch {
    return null
  }
}
