import { Link, useNavigate } from 'react-router-dom'
import { fmtDate } from '../components/format'
import { PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES } from '../data/constants'
import { useAdminRequests as useRequests } from '../data/store'
import { exportCsv } from './export'
import { FilterBar, useFiltered } from './filters'

const PAGE = 10

export default function Requests() {
  const all = useRequests()
  const navigate = useNavigate()
  const { filtered, active, clear, get, params, setParams } = useFiltered(all)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1))
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE)

  const goPage = (p: number) => {
    const next = new URLSearchParams(params)
    next.set('page', String(p))
    setParams(next, { replace: true })
  }

  return (
    <main className="admin-page">
      <header className="page-head">
        <h1>Solicitações</h1>
        <p>Gerencie os problemas reportados pelos cidadãos.</p>
      </header>
      <FilterBar withSearch withResponsible />
      {get('atraso') && (
        <div className="active-chip">
          Mostrando apenas demandas atrasadas <button className="link" onClick={clear}>remover</button>
        </div>
      )}

      <div className="panel table-panel">
        <table className="table table-cards">
          <thead>
            <tr>
              <th>Protocolo</th>
              <th>Descrição</th>
              <th>Categoria</th>
              <th>Bairro</th>
              <th>Abertura</th>
              <th>Prioridade</th>
              <th>Responsável</th>
              <th>Status</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => navigate(`/admin/solicitacoes/${r.id}`)}>
                <td className="c-id">{r.id}</td>
                <td className="c-title">{r.title}</td>
                <td data-label="Categoria">{CATEGORIES[r.category].area}</td>
                <td data-label="Bairro">{r.neighborhood}</td>
                <td data-label="Abertura">{fmtDate(r.createdAt)}</td>
                <td data-label="Prioridade"><PriorityBadge priority={r.priority} /></td>
                <td data-label="Responsável">{r.responsible ?? <span className="muted">—</span>}</td>
                <td className="c-status"><StatusBadge status={r.status} /></td>
                <td className="c-open"><Link className="link" to={`/admin/solicitacoes/${encodeURIComponent(r.id)}`} onClick={(e) => e.stopPropagation()}>Abrir</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty-row">
            <strong>Estado vazio:</strong> nenhuma solicitação corresponde aos filtros.{' '}
            {active && <button className="link" onClick={clear}>Limpar filtros</button>}
          </div>
        )}
      </div>

      <div className="table-foot">
        <span className="muted">{filtered.length} solicitações</span>
        <div className="pager">
          <button disabled={page <= 1} onClick={() => goPage(page - 1)} aria-label="Página anterior">‹</button>
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
            .map((p, i, arr) => (
              <span key={p}>
                {i > 0 && arr[i - 1] !== p - 1 && <em>…</em>}
                <button className={p === page ? 'on' : ''} onClick={() => goPage(p)}>{p}</button>
              </span>
            ))}
          <button disabled={page >= pages} onClick={() => goPage(page + 1)} aria-label="Próxima página">›</button>
        </div>
        <button className="btn btn-outline" onClick={() => exportCsv(filtered)}>Exportar</button>
      </div>
    </main>
  )
}
