import { useEffect, useState, type CSSProperties } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../api/client'
import type { FooterSocialLinkDto } from '../api/types'
import { formatUsername, getSocialPlatformMeta } from '../lib/socialLinks'

interface NavItem {
  to: string
  label: string
  end?: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: 'Início', end: true },
  { to: '/temporadas', label: 'Temporadas' },
  { to: '/membros', label: 'Membros' },
  { to: '/clubes', label: 'Clubes' }
]

export function Layout() {
  const location = useLocation()
  const [socialLinks, setSocialLinks] = useState<FooterSocialLinkDto[]>([])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    let cancelled = false

    api.socialLinks
      .list()
      .then(links => {
        if (!cancelled) setSocialLinks(links)
      })
      .catch(() => {
        if (!cancelled) setSocialLinks([])
      })

    return () => {
      cancelled = true
    }
  }, [location.pathname])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <NavLink to="/" className="brand" aria-label="Liga dos Clubes — página inicial">
            <span className="brand-mark">
              <img src="/xforce-logo.png" alt="" className="brand-logo" />
            </span>
            <span className="brand-text">
              <strong>X-Force</strong>
              <small>Buscando sempre melhorar</small>
            </span>
          </NavLink>

          <nav className="main-nav" aria-label="Navegação principal">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="conteudo" className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-meta">
            <p>
              X-Force <span className="muted">·</span> somente leitura
            </p>
            <p className="muted">2020 · {new Date().getFullYear()}</p>
          </div>

          {socialLinks.length > 0 && (
            <nav className="footer-social" aria-label="Redes sociais da liga">
              <ul className="footer-social-list">
                {socialLinks.map(link => {
                  const meta = getSocialPlatformMeta(link.platform)
                  const iconStyle = { '--social-color': meta.color } as CSSProperties

                  return (
                    <li key={link.id}>
                      <a
                        className="footer-social-link"
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`${meta.label}: ${formatUsername(link.username)}`}
                      >
                        <i className={meta.icon} style={iconStyle} aria-hidden="true" />
                        <span>{formatUsername(link.username)}</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
          )}
        </div>
      </footer>
    </div>
  )
}
