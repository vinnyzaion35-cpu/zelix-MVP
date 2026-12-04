import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { IconDoc, IconHome, IconMap, IconPlus, IconUser } from '../components/Icons'
import { useCitizen } from '../data/store'

const HIDE_NAV = ['/app/nova', '/app/login', '/app/cadastro']

export default function CitizenLayout() {
  const user = useCitizen()
  const loc = useLocation()
  const navigate = useNavigate()
  const isAuthPage = loc.pathname === '/app/login' || loc.pathname === '/app/cadastro'

  if (!user && !isAuthPage) return <Navigate to="/app/login" replace state={{ from: loc.pathname }} />

  const hideNav = HIDE_NAV.some((p) => loc.pathname.startsWith(p))

  return (
    <div className="phone-stage">
      <div className="phone">
        <div className={`phone-body ${hideNav ? '' : 'with-nav'}`}>
          <Outlet />
        </div>
        {!hideNav && (
          <nav className="tabbar" aria-label="Navegação principal">
            <NavLink to="/app" end className="tab">
              <IconHome size={24} />
              <span>Início</span>
            </NavLink>
            <NavLink to="/app/mapa" className="tab">
              <IconMap size={24} />
              <span>Mapa</span>
            </NavLink>
            <button className="tab-fab" aria-label="Nova denúncia" onClick={() => navigate('/app/nova')}>
              <IconPlus size={28} strokeWidth={2.4} />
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
