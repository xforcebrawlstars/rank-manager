import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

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

  useEffect(() => {
    window.scrollTo(0, 0)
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
              <strong>Liga dos Clubes</strong>
              <small>Temporadas, rankings e patentes</small>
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

            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link nav-admin${isActive ? ' active' : ''}`}
            >
              <i className="fa-solid fa-lock" aria-hidden="true" /> Painel admin
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="conteudo" className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>
            Liga dos Clubes <span className="muted">·</span> dados públicos somente leitura
          </p>
          <p className="muted">
            Patentes de Bronze I a PRO · {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  )
}
