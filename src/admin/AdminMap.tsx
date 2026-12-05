import { useState } from 'react'
import { Link } from 'react-router-dom'
import MapView from '../components/MapView'
import { relative } from '../components/format'
import { CategoryIcon, IconArrowRight, IconX } from '../components/Icons'
import { Photo, PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, STATUS } from '../data/constants'
import { useAdminRequests } from '../data/store'
import type { Request } from '../data/types'
import { AdFilters, useFiltered } from './filters'
import { isLate, sla } from './metrics'

/** Cor do ponto: resolvida em verde, atrasada ou crítica em vermelho, nova em laranja, demais em azul. */
const pinColor = (r: Request) =>
  r.status === 'resolvida' ? STATUS.resolvida.pin : isLate(r) || r.priority === 'critica' ? PRIORITY.critica.pin : r.status === 'recebida' ? '#f08c00' : STATUS.em_andamento.pin

const LEGEND = [
  { id: 'crit', label: 'Crítica ou atrasada', color: PRIORITY.critica.pin, test: (r: Request) => r.status !== 'resolvida' && (isLate(r) || r.priority === 'critica') },
  { id: 'new', label: 'Nova', color: '#f08c00', test: (r: Request) => r.status === 'recebida' && !isLate(r) && r.priority !== 'critica' },
  { id: 'prog', label: 'Em tratamento', color: STATUS.em_andamento.pin, test: (r: Request) => r.status !== 'recebida' && r.status !== 'resolvida' && !isLate(r) && r.priority !== 'critica' },
  { id: 'done', label: 'Resolvida', color: STATUS.resolvida.pin, test: (r: Request) => r.status === 'resolvida' },
]

export default function AdminMap() {
  const all = useAdminRequests()
  const { filtered } = useFiltered(all)
  const [sel, setSel] = useState<string>()
  const selected = filtered.find((r) => r.id === sel)
  const list = [...filtered].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))

  return (
    <main className="ad-page ad-map-page">
      <header className="ad-head">
        <div>
          <h1>Mapa de ocorrências</h1>
          <p className="ad-head-sub">Distribuição das demandas pela cidade. Clique em um ponto ou na lista para ver detalhes.</p>
        </div>
      </header>
      <div className="ad-card flush">
        <div className="ad-toolbar"><AdFilters /></div>
      </div>

      <section className="ad-map-layout">
        <aside className="ad-card flush ad-map-list">
          <div className="ad-map-list-head">
            <strong>{filtered.length} ocorrências</strong>
          </div>
          <ul>
            {list.map((r) => (
              <li key={r.id}>
                <button className={r.id === sel ? 'on' : ''} onClick={() => setSel(r.id)}>
                  <i style={{ background: pinColor(r) }} />
                  <span>
                    <strong>{r.title}</strong>
                    <small>{r.id} · {r.neighborhood} · {relative(r.createdAt)}</small>
                  </span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="ad-empty">Nenhuma ocorrência com esses filtros.</li>}
          </ul>
        </aside>
        <div className="ad-card flush ad-map-box">
          <MapView variant="dot" points={filtered.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: pinColor(r), label: `${r.id} · ${r.title}` }))} selectedId={sel} onSelect={setSel} flyTo={selected ? [selected.lat, selected.lng] : undefined} />
          <div className="ad-map-legend">
            {LEGEND.map((l) => (
              <span key={l.id}>
                <i style={{ background: l.color }} /> {l.label} <b>{filtered.filter(l.test).length}</b>
              </span>
            ))}
          </div>
          {selected && (
            <div className="ad-map-pop">
              <button className="ad-icon ad-map-pop-x" onClick={() => setSel(undefined)} aria-label="Fechar"><IconX size={18} /></button>
              <Photo src={selected.photos[0]} category={selected.category} className="ad-map-pop-photo" alt="" />
              <div className="ad-map-pop-body">
                <span className="ad-chip" style={{ '--c': CATEGORIES[selected.category].color } as React.CSSProperties}><CategoryIcon id={selected.category} size={12} /> {CATEGORIES[selected.category].area}</span>
                <strong>{selected.title}</strong>
                <small className="muted">{selected.id} · {selected.address} · {selected.neighborhood}</small>
                <div className="ad-chips">
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} />
                  <span className={`ad-sla ${sla(selected).state}`}>{sla(selected).label}</span>
                </div>
                <Link to={`/admin/solicitacoes/${selected.id}`} className="ad-btn primary block">Gerenciar <IconArrowRight size={15} /></Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
