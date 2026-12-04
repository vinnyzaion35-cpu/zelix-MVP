import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MapView from '../components/MapView'
import { IconSearch, IconX } from '../components/Icons'
import { Photo, StatusBadge } from '../components/ui'
import { CATEGORIES } from '../data/constants'
import { useRequests } from '../data/store'
import type { CategoryId } from '../data/types'
import { PIN_LEGEND, citizenPin } from './Home'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function MapPage() {
  const requests = useRequests()
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string>()

  const list = useMemo(
    () =>
      requests.filter(
        (r) =>
          (cat === 'all' || r.category === cat) &&
          (!q || norm(`${r.address} ${r.neighborhood} ${r.title}`).includes(norm(q))),
      ),
    [requests, cat, q],
  )
  const selected = list.find((r) => r.id === sel)
  const firstMatch = q.length > 2 ? list[0] : undefined

  return (
    <div className="map-page">
      <MapView
        className="map-full"
        points={list.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: citizenPin(r.status), label: r.title }))}
        selectedId={sel}
        onSelect={setSel}
        flyTo={selected ? [selected.lat, selected.lng] : firstMatch ? [firstMatch.lat, firstMatch.lng] : undefined}
      />
      <div className="map-top">
        <label className="search-box">
          <IconSearch size={22} />
          <input placeholder="Buscar endereço ou bairro" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button className="icon-btn" onClick={() => setQ('')} aria-label="Limpar busca">
              <IconX size={18} />
            </button>
          )}
        </label>
        <div className="chips">
          <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>Todas</button>
          {(Object.keys(CATEGORIES) as CategoryId[]).map((c) => (
            <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
              {CATEGORIES[c].label}
            </button>
          ))}
        </div>
      </div>
      <div className="map-legend-float">
        {PIN_LEGEND.map((l) => (
          <span key={l.label}>
            <i style={{ background: l.color }} /> {l.label}
          </span>
        ))}
        <span className="muted">{list.length} no mapa</span>
      </div>
      {selected && (
        <div className="sheet">
          <button className="icon-btn sheet-close" onClick={() => setSel(undefined)} aria-label="Fechar">
            <IconX size={18} />
          </button>
          <Photo src={selected.photos[0]} category={selected.category} className="sheet-photo" alt={selected.title} />
          <div className="sheet-body">
            <StatusBadge status={selected.status} audience="citizen" />
            <strong>{selected.title}</strong>
            <small className="muted">{selected.address} - {selected.neighborhood}</small>
            <small>{selected.supporters.length} apoios · {selected.comments.length} comentários</small>
            <Link className="btn btn-primary btn-sm" to={`/app/solicitacao/${selected.id}`}>Ver detalhes</Link>
          </div>
        </div>
      )}
    </div>
  )
}
