import { useState } from 'react'
import { Link } from 'react-router-dom'
import MapView from '../components/MapView'
import { fmtDate } from '../components/format'
import { Photo, PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, STATUS } from '../data/constants'
import { useAdminRequests as useRequests } from '../data/store'
import type { Request } from '../data/types'
import { FilterBar, useFiltered } from './filters'

/** Cor do pino no painel: crítica em vermelho, resolvida em verde, senão a cor do status. */
const pinColor = (r: Request) => (r.status === 'resolvida' ? STATUS.resolvida.pin : r.priority === 'critica' ? PRIORITY.critica.pin : r.status === 'recebida' ? '#f08c00' : STATUS.em_andamento.pin)

const LEGEND = [
  { label: 'Crítica', color: PRIORITY.critica.pin },
  { label: 'Pendente', color: '#f08c00' },
  { label: 'Em andamento', color: STATUS.em_andamento.pin },
  { label: 'Resolvida', color: STATUS.resolvida.pin },
]

export default function AdminMap() {
  const all = useRequests()
  const { filtered } = useFiltered(all)
  const [sel, setSel] = useState<string>()
  const selected = filtered.find((r) => r.id === sel)

  return (
    <main className="admin-page map-admin">
      <header className="page-head">
        <h1>Mapa de solicitações</h1>
        <p>Visualize a distribuição geográfica dos problemas registrados.</p>
      </header>
      <FilterBar wideCategory />
      <section className="map-layout">
        <div className="panel map-panel">
          <MapView variant="dot" points={filtered.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: pinColor(r), label: `${r.id} · ${r.title}` }))} selectedId={sel} onSelect={setSel} flyTo={selected ? [selected.lat, selected.lng] : undefined} />
          <div className="map-legend">
            <div>
              {LEGEND.map((l) => (
                <span key={l.label}><i style={{ background: l.color }} /> {l.label}</span>
              ))}
            </div>
            <small className="muted">{filtered.length} ocorrências exibidas</small>
          </div>
        </div>
        <aside className="panel side-card">
          {selected ? (
            <>
              <Photo src={selected.photos[0]} category={selected.category} className="side-photo" alt={selected.title} />
              <strong>{selected.id}</strong>
              <p className="muted">{selected.title}</p>
              <p>{CATEGORIES[selected.category].area} · {fmtDate(selected.createdAt)}</p>
              <p className="muted small">{selected.address} - {selected.neighborhood}</p>
              <div className="row-gap">
                <StatusBadge status={selected.status} />
                <PriorityBadge priority={selected.priority} />
              </div>
              <Link to={`/admin/solicitacoes/${selected.id}`} className="btn btn-primary">Ver solicitação</Link>
            </>
          ) : (
            <>
              <strong>Selecione um ponto</strong>
              <p className="muted">Clique em uma ocorrência no mapa para ver os detalhes.</p>
              <ul className="side-list">
                {filtered.slice(0, 8).map((r) => (
                  <li key={r.id}>
                    <button onClick={() => setSel(r.id)}>
                      <i style={{ background: pinColor(r) }} />
                      <span><strong>{r.id}</strong> {r.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </section>
    </main>
  )
}
