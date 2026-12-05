import { useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { IconClipboard, IconGrid, IconLogout, IconMap, IconSearch } from '../components/Icons'
import { Avatar, Logo } from '../components/ui'
import { logoutAdmin, useAdmin, useAuthLoaded, useCitizen, useIdleLogout, useSync } from '../data/store'

export default function AdminLayout() {
  const admin = useAdmin()
  const loc = useLocation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  const authLoaded = useAuthLoaded()
  const someone = useCitizen()
  useSync('admin', !!admin)
  useIdleLogout(!!admin, 30 * 60_000)

  if (!authLoaded) return <div className="boot" aria-busy="true" />
  if (someone && !admin)
    return (
      <div className="admin-login">
        <div className="admin-login-brand">
          <Logo size={72} sub="Prefeituras" />
        </div>
        <div className="login-card">
          <h1>Sem acesso</h1>
          <p className="auth-text">A conta <strong>{someone.email}</strong> não tem permissão para o painel da prefeitura.</p>
          <button className="btn btn-primary btn-lg" onClick={() => logoutAdmin()}>Entrar com outra conta</button>
        </div>
      </div>
    )
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />

  return (
    <div className={`admin ${menu ? 'menu-open' : ''}`}>
      <aside className="sidebar">
        <Logo size={46} sub="Prefeituras" />
        <nav className="side-nav" onClick={() => setMenu(false)}>
          <NavLink to="/admin" end>
            <IconGrid size={24} /> Visão Geral
          </NavLink>
          <NavLink to="/admin/solicitacoes">
            <IconClipboard size={24} /> Solicitações
          </NavLink>
          <NavLink to="/admin/mapa">
            <IconMap size={24} /> Mapa
          </NavLink>
        </nav>
        <div className="side-user">
          <Avatar name={admin.name} size={52} />
          <div>
            <strong>{admin.name}</strong>
            <small>{admin.email}</small>
          </div>
          <button
            className="icon-btn light"
            aria-label="Sair"
            title="Sair"
            onClick={async () => {
              await logoutAdmin()
              navigate('/admin/login')
            }}
          >
            <IconLogout size={20} />
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <button className="hamburger" onClick={() => setMenu((m) => !m)} aria-label="Menu">
            <span />
            <span />
            <span />
          </button>
          <form
            className="global-search"
            onSubmit={(e) => {
              e.preventDefault()
              navigate(`/admin/solicitacoes?q=${encodeURIComponent(q)}`)
            }}
          >
            <input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar solicitações" />
            <button className="icon-btn" aria-label="Buscar">
              <IconSearch size={24} />
            </button>
          </form>
        </div>
        <Outlet />
      </div>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
    </div>
  )
}
