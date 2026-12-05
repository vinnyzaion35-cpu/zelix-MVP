import { Link, useNavigate } from 'react-router-dom'
import { ageDays, fmtDate } from '../components/format'
import { CategoryIcon, IconChevron, IconDownload, IconThumb } from '../components/Icons'
import { PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, STATUS, STATUS_FLOW } from '../data/constants'
import { useAdminRequests, useLoaded } from '../data/store'
import type { Request } from '../data/types'
import { exportCsv } from './export'
import { AdFilters, applyFilters, useFilters } from './filters'
import { sla } from './metrics'

const PAGE = 15

const SORTS: { id: string; label: string; fn: (a: Request, b: Request) => number }[] = [
  { id: '', label: 'Mais recentes', fn: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt) },
  { id: 'antigas', label: 'Mais antigas', fn: (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt) },
  { id: 'prioridade', label: 'Prioridade', fn: (a, b) => PRIORITY[b.priority].weight - PRIORITY[a.priority].weight || +new Date(a.createdAt) - +new Date(b.createdAt) },
  {
    id: 'prazo',
    label: 'Prazo (mais urgente)',
    fn: (a, b) => {
      const v = (r: Request) => (r.status === 'resolvida' ? 1e6 : sla(r).state === 'late' ? -sla(r).days : sla(r).days)
      return v(a) - v(b)
    },
  },
  { id: 'apoios', label: 'Mais apoiadas', fn: (a, b) => b.supportCount - a.supportCount },
]

export default function Requests() {
  const all = useAdminRequests()
  const loaded = useLoaded('admin')
  const navigate = useNavigate()
  const f = useFilters()
  const status = f.get('status')
  // As abas de status contam o que passa pelos demais filtros.
  const base = applyFilters(all, (k) => (k === 'status' ? '' : f.get(k)))
  const filtered = status ? base.filter((r) => r.status === status) : base
  const sort = SORTS.find((s) => s.id === f.get('ordem')) ?? SORTS[0]
  const sorted = [...filtered].sort(sort.fn)
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE))
  const page = Math.min(pages, Math.max(1, Number(f.params.get('page')) || 1))
  const rows = sorted.slice((page - 1) * PAGE, page * PAGE)

  const goPage = (p: number) => {
    const next = new URLSearchParams(f.params)
    next.set('page', String(p))
    f.setParams(next, { replace: true })
  }
  const tabs = [{ id: '', label: 'Todas', n: base.length }, ...STATUS_FLOW.map((s) => ({ id: s, label: STATUS[s].label, n: base.filter((r) => r.status === s).length }))]

  return (
    <main className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Solicitações</h1>
          <p className="ad-head-sub">Todas as demandas registradas pelos cidadãos. Clique em uma linha para gerenciar.</p>
        </div>
        <div className="ad-head-actions">
          <button className="ad-btn" onClick={() => exportCsv(sorted)} disabled={!sorted.length}>
            <IconDownload size={17} /> Exportar {sorted.length ? `(${sorted.length})` : ''}
          </button>
        </div>
      </header>

      <div className="ad-tabs scroll" role="tablist">
        {tabs.map((t) => (
          <button key={t.id || 'all'} role="tab" aria-selected={status === t.id} className={status === t.id ? 'on' : ''} onClick={() => f.set('status', t.id)}>
            {t.label} <em>{t.n}</em>
          </button>
        ))}
      </div>

      <div className="ad-card flush">
        <div className="ad-toolbar">
          <AdFilters hide={['status']} />
          <label className="ad-select sort">
            <span>Ordenar:</span>
            <select value={f.get('ordem')} onChange={(e) => f.set('ordem', e.target.value)} aria-label="Ordenar">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="ad-table-wrap">
          <table className="ad-table ad-req-table">
            <thead>
              <tr>
                <th>Solicitação</th>
                <th>Bairro</th>
                <th>Abertura</th>
                <th>Prioridade</th>
                <th>Equipe</th>
                <th>Prazo</th>
                <th>Status</th>
                <th className="num">Apoios</th>
                <th aria-label="Abrir" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = sla(r)
                return (
                  <tr key={r.id} className="clickable" onClick={() => navigate(`/admin/solicitacoes/${r.id}`)}>
                    <td className="c-main">
                      <span className="ad-cat-ico lg" style={{ '--c': CATEGORIES[r.category].color } as React.CSSProperties}><CategoryIcon id={r.category} size={15} /></span>
                      <span>
                        <Link to={`/admin/solicitacoes/${r.id}`} onClick={(e) => e.stopPropagation()} className="ad-row-link">{r.title}</Link>
                        <small className="ad-mono">{r.id} · {CATEGORIES[r.category].area}</small>
                      </span>
                    </td>
                    <td data-label="Bairro">{r.neighborhood}</td>
                    <td data-label="Abertura">
                      {fmtDate(r.createdAt)}
                      <small className="muted block">há {ageDays(r.createdAt)}d</small>
                    </td>
                    <td data-label="Prioridade"><PriorityBadge priority={r.priority} /></td>
                    <td data-label="Equipe">{r.responsible ?? <span className="ad-unassigned">Não atribuída</span>}</td>
                    <td data-label="Prazo"><span className={`ad-sla ${s.state}`}>{s.label}</span></td>
                    <td data-label="Status"><StatusBadge status={r.status} /></td>
                    <td className="num" data-label="Apoios"><span className="ad-sup"><IconThumb size={13} /> {r.supportCount}</span></td>
                    <td className="c-go"><IconChevron size={18} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loaded && rows.length === 0 && (
            <div className="ad-empty big">
              <strong>Nenhuma solicitação encontrada</strong>
              <p>Ajuste os filtros ou a busca para ver outros resultados.</p>
              {f.active && <button className="ad-btn" onClick={f.clear}>Limpar filtros</button>}
            </div>
          )}
          {!loaded && <div className="boot" aria-busy="true" />}
        </div>

        <div className="ad-table-foot">
          <span className="muted">
            {sorted.length ? `${(page - 1) * PAGE + 1}–${Math.min(page * PAGE, sorted.length)} de ${sorted.length}` : '0 resultados'}
          </span>
          {pages > 1 && (
            <div className="ad-pager">
              <button disabled={page <= 1} onClick={() => goPage(page - 1)} aria-label="Página anterior">‹</button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
                .map((p, i, arr) => (
                  <span key={p}>
                    {i > 0 && arr[i - 1] !== p - 1 && <em>…</em>}
                    <button className={p === page ? 'on' : ''} onClick={() => goPage(p)} aria-current={p === page ? 'page' : undefined}>{p}</button>
                  </span>
                ))}
              <button disabled={page >= pages} onClick={() => goPage(page + 1)} aria-label="Próxima página">›</button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
