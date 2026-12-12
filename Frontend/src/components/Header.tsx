import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { Avatar } from './Avatar'
import { Brand } from './Brand'
import './Header.css'

export function Header({ pending = false, authenticated = false, marketplace = false, products = false, producers = false, adminArea = false, producer = false, administrator = false, moderator = false, accountName = '', profilePicture, onLogout, onRetrySession, loggingOut = false }: { pending?: boolean; authenticated?: boolean; marketplace?: boolean; products?: boolean; producers?: boolean; adminArea?: boolean; producer?: boolean; administrator?: boolean; moderator?: boolean; accountName?: string; profilePicture?: string | null; onRetrySession?: () => void; onLogout?: () => Promise<void>; loggingOut?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [headerHidden, setHeaderHidden] = useState(() => window.scrollY > (window.innerWidth <= 1240 ? 64 : 80))
  const headerRef = useRef<HTMLElement>(null)
  const menuToggleRef = useRef<HTMLButtonElement>(null)
  const accountMenuRef = useRef<HTMLDetailsElement>(null)

  const closeMenus = useCallback(() => {
    setMenuOpen(false)
    if (accountMenuRef.current) accountMenuRef.current.open = false
  }, [])

  useLayoutEffect(() => {
    let previousY = Math.max(0, window.scrollY)
    let frame = 0
    const header = headerRef.current
    setHeaderHidden(previousY > (header?.offsetHeight ?? 80))
    const update = () => {
      frame = 0
      const currentY = Math.max(0, window.scrollY)
      const header = headerRef.current
      const engaged = header?.contains(document.activeElement)
        || header?.querySelector('.header-navigation.is-open, .header-account-menu[open]')
      if (currentY <= (header?.offsetHeight ?? 80) || engaged) {
        setHeaderHidden(false)
        previousY = currentY
      } else if (Math.abs(currentY - previousY) >= 4) {
        setHeaderHidden(currentY > previousY)
        previousY = currentY
      }
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => {
    const mobileViewport = window.matchMedia('(max-width: 1240px)')
    mobileViewport.addEventListener('change', closeMenus)
    window.addEventListener('popstate', closeMenus)
    return () => {
      mobileViewport.removeEventListener('change', closeMenus)
      window.removeEventListener('popstate', closeMenus)
    }
  }, [closeMenus])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return

      const accountMenu = accountMenuRef.current
      if (accountMenu?.open) {
        accountMenu.open = false
        accountMenu.querySelector('summary')?.focus()
      } else if (menuOpen) {
        setMenuOpen(false)
        menuToggleRef.current?.focus()
      }
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return

      const accountMenu = accountMenuRef.current
      if (accountMenu?.open && !accountMenu.contains(event.target)) accountMenu.open = false
      if (menuOpen && !headerRef.current?.contains(event.target)) setMenuOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [menuOpen])

  async function handleLogout() {
    setLogoutError('')
    try {
      await onLogout?.()
      closeMenus()
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Não foi possível sair agora.')
    }
  }

  return (
    <header ref={headerRef} onFocusCapture={() => setHeaderHidden(false)} className={`site-header${headerHidden ? ' is-scroll-hidden' : ''}`}>
      <div className="container header-inner">
        <a href="/" className="brand" aria-label="Rede Camarão — início" onClick={closeMenus}><Brand /></a>
        {!pending && authenticated && administrator && adminArea && <span className="header-role">{moderator ? 'Moderador' : 'Administrador'}</span>}
        <button ref={menuToggleRef} className="menu-toggle" type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-controls="main-navigation" aria-expanded={menuOpen} disabled={pending} onClick={menuOpen ? closeMenus : () => setMenuOpen(true)}>
          <Icon name={menuOpen ? 'close' : 'menu'} />
        </button>
        <div id="main-navigation" aria-busy={pending} inert={pending} className={`header-navigation${pending ? ' is-pending' : ''} ${menuOpen ? 'is-open' : ''}`}>
          <nav aria-label="Navegação principal">
            <a href="/marketplace" aria-current={marketplace ? 'page' : undefined} onClick={closeMenus}>Marketplace</a>
            <a href="/produtos" aria-current={products ? 'page' : undefined} onClick={closeMenus}>Ofertas</a>
            <a href="/produtores" aria-current={producers ? 'page' : undefined} onClick={closeMenus}>Produtores</a>
            {administrator && <a href="/admin" aria-current={adminArea ? 'page' : undefined} onClick={closeMenus}>Área administrativa</a>}
          </nav>
          <div className="header-actions">
            {authenticated ? <details ref={accountMenuRef} className="header-account-menu">
              <summary className="header-account" aria-label={administrator ? 'Menu da conta administrativa' : 'Menu da conta'}>
                <Avatar className="header-avatar" src={profilePicture} fallback={administrator ? 'shield' : producer ? 'farm' : 'bag'} />
                <span>{accountName || 'Minha conta'}</span>
                <Icon name="chevron" className="header-account-chevron" />
              </summary>
              <div className="header-account-options">
                <a href={administrator ? '/admin/perfil' : '/painel#perfil'} onClick={closeMenus}>Acessar perfil</a>
                <button type="button" className="header-logout" disabled={loggingOut} onClick={handleLogout}><Icon name="logout" />{loggingOut ? 'Saindo...' : 'Sair da conta'}</button>
                {logoutError && <p className="header-logout-error" role="alert">{logoutError}</p>}
              </div>
            </details> : onRetrySession ? (
              <button type="button" className="button button-primary" onClick={onRetrySession}>Tentar recuperar sessão</button>
            ) : <>
              <a className="login-link" href="/entrar" onClick={closeMenus}>Entrar</a>
              <a className="button button-primary" href="/registro" onClick={closeMenus}>Criar conta</a>
            </>}
          </div>
        </div>
      </div>
    </header>
  )
}
