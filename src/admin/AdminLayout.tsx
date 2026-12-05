import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { relative } from '../components/format'
import {
  CategoryIcon,
  IconAlert,
  IconBell,
  IconChart,
  IconClipboard,
  IconExternal,
  IconGrid,
  IconInbox,
  IconLogout,
  IconMap,
  IconMenu,
  IconRefresh,
  IconSearch,
  IconUsers,
  IconX,
} from '../components/Icons'
import { Avatar, Logo } from '../components/ui'
import { AuthLayout } from '../components/AuthLayout'
import { CATEGORIES, CITY } from '../data/constants'
import { logoutAdmin, refresh, useAdmin, useAdminRequests, useAuthLoaded, useCitizen, useIdleLogout, useSync, useSyncedAt } from '../data/store'
import type { CategoryId } from '../data/types'
import { isLate, isOpen } from './metrics'

const TITLES: [RegExp, string][] = [
  [/^\/admin\/?$/, 'Visão geral'],
  [/^\/admin\/triagem/, 'Fila de triagem'],
  [/^\/admin\/solicitacoes\/.+/, 'Detalhes da solicitação'],
  [/^\/admin\/solicitacoes/, 'Solicitações'],
  [/^\/admin\/mapa/, 'Mapa de ocorrências'],
  [/^\/admin\/equipes/, 'Equipes'],
  [/^\/admin\/relatorios/, 'Relatórios'],
]

function useNow(ms: number) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

export default function AdminLayout() {
  const admin = useAdmin()
  const loc = useLocation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)
  const [bell, setBell] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const authLoaded = useAuthLoaded()
  const someone = useCitizen()
  const all = useAdminRequests()
  const syncedAt = useSyncedAt()
  const now = useNow(15_000)
  const searchRef = useRef<HTMLInputElement>(null)
  useSync('admin', !!admin)
  useIdleLogout(!!admin, 30 * 60_000)

  // Atalho "/" foca a busca; Esc fecha menus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === 'Escape') {
        setBell(false)
        setMenu(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    setMenu(false)
    setBell(false)
  }, [loc.pathname, loc.search])

  if (!authLoaded) return <div className="boot" aria-busy="true" />
  if (someone && !admin)
    return (
      <AuthLayout variant="admin" title="Sem acesso" subtitle={<>A conta <strong>{someone.email}</strong> não tem permissão para o painel da prefeitura.</>}>
        <div className="auth-form">
          <button className="btn btn-primary btn-lg btn-block" onClick={() => logoutAdmin()}>Entrar com outra conta</button>
        </div>
      </AuthLayout>
    )
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />

  const open = all.filter(isOpen)
  const pending = all.filter((r) => r.status === 'recebida')
  const late = open.filter(isLate)
  const title = TITLES.find(([re]) => re.test(loc.pathname))?.[1] ?? 'Painel'
  const here = loc.pathname + loc.search

  const isActive = (to: string, exact = false) => {
    if (to.includes('?')) return here === to
    if (exact) return loc.pathname === to || loc.pathname === to + '/'
    return loc.pathname.startsWith(to) && !(to === '/admin/solicitacoes' && /[?&](atraso|cat)=/.test(loc.search))
  }
  const Item = ({ to, icon: Icon, label, count, tone, exact }: { to: string; icon: typeof IconGrid; label: string; count?: number; tone?: 'red' | 'orange'; exact?: boolean }) => (
    <Link to={to} className={`ad-nav-item ${isActive(to, exact) ? 'on' : ''}`} aria-current={isActive(to, exact) ? 'page' : undefined}>
      <Icon size={19} />
      <span>{label}</span>
      {count != null && count > 0 && <em className={`ad-count ${tone ?? ''}`}>{count}</em>}
    </Link>
  )

  const doRefresh = async () => {
    setSyncing(true)
    await refresh('admin').catch(() => {})
    setSyncing(false)
  }
  const ago = syncedAt ? Math.max(0, Math.round((now - syncedAt) / 1000)) : null

  return (
    <div className={`ad ${menu ? 'ad-menu-open' : ''}`}>
      <aside className="ad-side" aria-label="Menu do painel">
        <div className="ad-brand">
          <Logo size={34} />
          <button className="ad-icon ad-close" aria-label="Fechar menu" onClick={() => setMenu(false)}>
            <IconX size={20} />
          </button>
        </div>
        <div className="ad-org">
          <span className="ad-org-seal">{CITY.name.slice(0, 1)}</span>
          <div>
            <strong>Prefeitura de {CITY.name}</strong>
            <small>Central de Zeladoria · {CITY.uf}</small>
          </div>
        </div>

        <nav className="ad-nav">
          <p className="ad-nav-title">Operação</p>
          <Item to="/admin" exact icon={IconGrid} label="Visão geral" />
          <Item to="/admin/triagem" icon={IconInbox} label="Fila de triagem" count={pending.length} tone="orange" />
          <Item to="/admin/solicitacoes" icon={IconClipboard} label="Solicitações" count={open.length} />
          <Item to="/admin/solicitacoes?atraso=1" icon={IconAlert} label="Atrasadas" count={late.length} tone="red" />
          <Item to="/admin/mapa" icon={IconMap} label="Mapa" />

          <p className="ad-nav-title">Gestão</p>
          <Item to="/admin/equipes" icon={IconUsers} label="Equipes" />
          <Item to="/admin/relatorios" icon={IconChart} label="Relatórios" />

          <p className="ad-nav-title">Categorias em aberto</p>
          <div className="ad-cats">
            {(Object.keys(CATEGORIES) as CategoryId[]).map((c) => {
              const n = open.filter((r) => r.category === c).length
              const to = `/admin/solicitacoes?cat=${c}`
              return (
                <Link key={c} to={to} className={`ad-cat ${here === to ? 'on' : ''}`} style={{ '--c': CATEGORIES[c].color } as React.CSSProperties}>
                  <span className="ad-cat-ico"><CategoryIcon id={c} size={13} /></span>
                  <span className="ad-cat-name">{CATEGORIES[c].area}</span>
                  <em>{n}</em>
                </Link>
              )
            })}
          </div>
        </nav>

        <div className="ad-side-foot">
          <a className="ad-nav-item subtle" href="#/" target="_blank" rel="noopener">
            <IconExternal size={18} /> <span>Ver site do cidadão</span>
          </a>
          <div className="ad-user">
            <Avatar name={admin.name} size={38} />
            <div>
              <strong>{admin.name}</strong>
              <small>Gestor(a) · {admin.email}</small>
            </div>
            <button
              className="ad-icon"
              aria-label="Sair"
              title="Sair"
              onClick={async () => {
                await logoutAdmin()
                navigate('/admin/login')
              }}
            >
              <IconLogout size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="ad-main">
        <header className="ad-top">
          <button className="ad-icon ad-burger" onClick={() => setMenu(true)} aria-label="Abrir menu">
            <IconMenu size={22} />
          </button>
          <div className="ad-top-title">
            <small>Prefeitura de {CITY.name}</small>
            <strong>{title}</strong>
          </div>
          <form
            className="ad-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              navigate(`/admin/solicitacoes?q=${encodeURIComponent(q.trim())}`)
              searchRef.current?.blur()
            }}
          >
            <IconSearch size={18} />
            <input ref={searchRef} placeholder="Buscar protocolo, endereço ou descrição" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar solicitações" />
            <kbd>/</kbd>
          </form>
          <div className="ad-top-actions">
            <button className={`ad-sync ${syncing ? 'busy' : ''}`} onClick={doRefresh} title="Atualizar dados">
              <IconRefresh size={17} />
              <span>{ago == null ? 'Carregando…' : ago < 20 ? 'Atualizado agora' : `Atualizado há ${ago < 60 ? `${ago}s` : `${Math.round(ago / 60)} min`}`}</span>
            </button>
            <div className="ad-bell-wrap">
              <button className="ad-icon ad-bell" aria-label={`Novas solicitações (${pending.length})`} aria-expanded={bell} onClick={() => setBell((b) => !b)}>
                <IconBell size={20} />
                {pending.length > 0 && <em>{pending.length > 99 ? '99+' : pending.length}</em>}
              </button>
              {bell && (
                <div className="ad-pop" role="dialog" aria-label="Novas solicitações">
                  <div className="ad-pop-head">
                    <strong>Aguardando triagem</strong>
                    <span>{pending.length}</span>
                  </div>
                  {pending.length === 0 ? (
                    <p className="ad-pop-empty">Nenhuma solicitação nova. Tudo em dia.</p>
                  ) : (
                    <ul>
                      {pending.slice(0, 6).map((r) => (
                        <li key={r.id}>
                          <Link to={`/admin/solicitacoes/${r.id}`}>
                            <span className="ad-cat-ico" style={{ '--c': CATEGORIES[r.category].color } as React.CSSProperties}>
                              <CategoryIcon id={r.category} size={13} />
                            </span>
                            <span>
                              <strong>{r.title}</strong>
                              <small>{r.neighborhood} · {relative(r.createdAt)}</small>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/admin/triagem" className="ad-pop-foot">Abrir fila de triagem</Link>
                </div>
              )}
            </div>
          </div>
        </header>
        <Outlet />
      </div>
      {(menu || bell) && <div className={`ad-scrim ${bell && !menu ? 'clear' : ''}`} onClick={() => { setMenu(false); setBell(false) }} />}
    </div>
  )
}
