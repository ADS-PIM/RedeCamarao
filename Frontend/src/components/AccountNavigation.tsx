import { useState } from 'react'
import { myOffersHref } from '../data/offerEditor'
import { producerHref } from '../data/producers'
import { Icon } from './Icon'
import './SidebarNavigation.css'
import './AccountNavigation.css'

type AccountNavigationProps = { section: 'dashboard' | 'offers' | 'profile'; producerId: string }

export function AccountNavigation({ section, producerId }: AccountNavigationProps) {
  const [expanded, setExpanded] = useState(false)
  const links = [
    { section: 'dashboard', label: 'Painel', href: '/painel', icon: 'grid' },
    { section: 'offers', label: 'Minhas ofertas', href: myOffersHref, icon: 'box' },
    { section: 'profile', label: 'Perfil público', href: producerHref(producerId), icon: 'store' },
  ] as const

  return (
    <nav className="account-nav" aria-label="Menu da conta">
      <div className="sidebar-panel account-nav-inner">
        <div className="sidebar-heading">
          <Icon name="grid" />
          <strong>Menu da conta</strong>
          <button type="button" className="sidebar-toggle account-nav-toggle" aria-label={expanded ? 'Fechar menu da conta' : 'Abrir menu da conta'} aria-expanded={expanded} aria-controls="account-nav-links" onClick={() => setExpanded(open => !open)}>
            <Icon name="chevron" />
          </button>
        </div>
        <div id="account-nav-links" className={`sidebar-links account-nav-links${expanded ? ' is-open' : ''}`}>
          {links.map(link => (
            <a key={link.section} href={link.href} aria-current={section === link.section ? 'page' : undefined} onClick={() => setExpanded(false)}>
              <Icon name={link.icon} />{link.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  )
}
