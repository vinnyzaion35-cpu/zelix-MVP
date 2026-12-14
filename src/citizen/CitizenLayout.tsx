import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/ui'
import { IconDoc, IconHome, IconMap, IconPlus, IconUser } from '../components/Icons'
import { useAuthLoaded, useCitizen, useSync } from '../data/store'

const AUTH_PAGES = ['/app/login', '/app/cadastro', '/app/esqueci']
const HIDE_NAV = ['/app/nova-senha', '/app/nova', ...AUTH_PAGES]

export default function CitizenLayout() {
  const user = useCitizen()
  const loc = useLocation()
  const navigate = useNavigate()
  const authLoaded = useAuthLoaded()
  const isAuthPage = AUTH_PAGES.includes(loc.pathname)
  const isRecoveryPage = loc.pathname === '/app/nova-senha'
  useSync('citizen', !!user)

  if (!authLoaded) return <div className="boot" aria-busy="true" />
  if (!user && !isAuthPage && !isRecoveryPage) return <Navigate to="/app/login" replace state={{ from: loc.pathname }} />
  if (user && isAuthPage) return <Navigate to="/app" replace />

  if (isAuthPage || isRecoveryPage) return <Outlet />
  const hideNav = HIDE_NAV.some((p) => loc.pathname.startsWith(p))
  // Na nova solicitação o menu some no celular (tela cheia), mas continua no computador.
  const desktopNavOnly = loc.pathname.startsWith('/app/nova')

  return (
    <div className="phone-stage">
      <div className="phone">
        <div className={`phone-body ${hideNav ? '' : 'with-nav'}`}>
          <Outlet />
        </div>
        {(!hideNav || desktopNavOnly) && (
          <nav className={`tabbar ${hideNav ? 'desktop-only' : ''}`} aria-label="Navegação principal">
            <Link to="/app" className="tab-brand" aria-label="Zelix, início">
              <Logo size={30} />
            </Link>
            <NavLink to="/app" end className="tab">
              <IconHome size={24} />
              <span>Início</span>
            </NavLink>
            <NavLink to="/app/mapa" className="tab">
              <IconMap size={24} />
              <span>Mapa</span>
            </NavLink>
            <button className="tab-fab" aria-label="Nova solicitação" onClick={() => navigate('/app/nova')}>
              <IconPlus size={28} strokeWidth={2.4} />
              <span className="fab-label">Nova solicitação</span>
            </button>
            <NavLink to="/app/solicitacoes" className="tab">
              <IconDoc size={24} />
              <span>Solicitações</span>
            </NavLink>
            <NavLink to="/app/perfil" className="tab">
              <IconUser size={24} />
              <span>Perfil</span>
            </NavLink>
          </nav>
        )}
      </div>
    </div>
  )
}
