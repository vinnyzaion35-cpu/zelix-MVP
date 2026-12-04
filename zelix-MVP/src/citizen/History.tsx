import { useState } from 'react'
import { Link } from 'react-router-dom'
import { distanceKm, fmtDateTime, fmtDayHeader } from '../components/format'
import { CategoryIcon, IconChat, IconCheck, IconClock, IconGrid, IconHeart, IconInfo, IconNav, IconPin, IconThumb } from '../components/Icons'
import { EmptyState, Photo } from '../components/ui'
import { CATEGORIES, CITY } from '../data/constants'
import { toggleLike, toggleSupport, useCitizen, useRequests } from '../data/store'
import type { Request, Status } from '../data/types'

/** As 4 etapas que o cidadão enxerga. */
const CITIZEN_STEPS: { label: string; reached: Status[] }[] = [
  { label: 'Publicada', reached: ['recebida', 'em_analise', 'encaminhada', 'em_andamento', 'resolvida'] },
  { label: 'Em análise', reached: ['em_analise', 'encaminhada', 'em_andamento', 'resolvida'] },
  { label: 'Em andamento', reached: ['em_andamento', 'resolvida'] },
  { label: 'Resolvida', reached: ['resolvida'] },
]

export function citizenStepIndex(s: Status) {
  return CITIZEN_STEPS.reduce((acc, st, i) => (st.reached.includes(s) ? i : acc), 0)
}

function stepDate(r: Request, i: number) {
  const match: Record<number, (t: string) => boolean> = {
    0: (t) => t.startsWith('Solicitação recebida'),
    1: (t) => t.includes('análise') || t.includes('Em análise'),
    2: (t) => t.includes('andamento') || t.includes('campo'),
    3: (t) => t.includes('resolvida') || t.includes('Resolvida'),
  }
  const h = [...r.history].reverse().find((e) => !e.internal && match[i](e.title))
  return h ? fmtDateTime(h.at).replace(' · ', ' às ') : undefined
}

export function ProgressSteps({ r }: { r: Request }) {
  const idx = citizenStepIndex(r.status)
  return (
    <ol className="progress">
      {CITIZEN_STEPS.map((s, i) => {
        const state = i < idx || r.status === 'resolvida' ? 'done' : i === idx ? 'current' : 'todo'
        return (
          <li key={s.label} className={state}>
            <span className="pg-dot">{state === 'done' ? <IconCheck size={12} strokeWidth={3} /> : state === 'current' ? <i /> : <IconCheck size={12} strokeWidth={3} />}</span>
            <span className="pg-text">
              <strong>{s.label}</strong>
              <small>{state === 'todo' ? (i === 3 ? 'Não finalizado' : 'Aguardando…') : stepDate(r, i) ?? ''}</small>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const FILTERS = [
  { id: 'all', label: 'Todas', icon: IconGrid, test: () => true },
  { id: 'progress', label: 'Em andamento', icon: IconClock, test: (r: Request) => r.status !== 'resolvida' && r.status !== 'recebida' },
  { id: 'done', label: 'Resolvidas', icon: IconCheck, test: (r: Request) => r.status === 'resolvida' },
  { id: 'new', label: 'Aguardando', icon: IconInfo, test: (r: Request) => r.status === 'recebida' },
] as const

export function RequestCard({ r }: { r: Request }) {
  const user = useCitizen()!
  const km = distanceKm(CITY.center, [r.lat, r.lng])
  return (
    <article className="req-card">
      <Link to={`/app/solicitacao/${r.id}`} className="req-top">
        <div className="req-info">
          <strong className="req-title">
            <span className="cat-ico" style={{ background: CATEGORIES[r.category].color }}>
              <CategoryIcon id={r.category} size={14} />
            </span>
            {r.title}
          </strong>
          <small className="req-addr">
            <IconPin size={14} /> <u>{r.address} - {r.neighborhood}</u>
          </small>
          <small className="req-dist">
            <IconNav size={12} /> <u>{km.toFixed(1).replace('.', ',')} km do centro</u>
          </small>
        </div>
        <div className="req-thumb">
          <Photo src={r.photos[0]} category={r.category} alt={r.title} />
          {r.photos.length > 0 && <span className="thumb-count">1/{r.photos.length}</span>}
        </div>
      </Link>
      <div className="req-stats">
        <button className={r.supporters.includes(user.id) ? 'on' : ''} onClick={() => toggleSupport(r.id, user.id)}>
          <span><IconThumb size={20} /> {String(r.supporters.length).padStart(2, '0')}</span>
          <small>Apoios</small>
        </button>
        <Link to={`/app/solicitacao/${r.id}#comentarios`}>
          <span><IconChat size={20} /> {r.comments.length}</span>
          <small>Comentários</small>
        </Link>
        <button className={`heart ${r.likes.includes(user.id) ? 'on' : ''}`} onClick={() => toggleLike(r.id, user.id)}>
          <span><IconHeart size={20} /> {r.likes.length}</span>
          <small>Curtidas</small>
        </button>
      </div>
      <ProgressSteps r={r} />
    </article>
  )
}

export default function History() {
  const user = useCitizen()!
  const all = useRequests()
  const [scope, setScope] = useState<'mine' | 'city'>('mine')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const f = FILTERS.find((x) => x.id === filter)!
  const list = all.filter((r) => (scope === 'city' || r.createdBy === user.id) && f.test(r))

  const groups: { day: string; items: Request[] }[] = []
  for (const r of list) {
    const day = fmtDayHeader(r.createdAt)
    const g = groups.find((x) => x.day === day)
    if (g) g.items.push(r)
    else groups.push({ day, items: [r] })
  }

  return (
    <div className="history">
      <h1 className="page-title">Histórico de Solicitações</h1>
      <div className="segmented">
        <button className={scope === 'mine' ? 'on' : ''} onClick={() => setScope('mine')}>Minhas</button>
        <button className={scope === 'city' ? 'on' : ''} onClick={() => setScope('city')}>Toda a cidade</button>
      </div>
      <div className="filter-row">
        {FILTERS.map((x) => (
          <button key={x.id} className={`filter-btn f-${x.id} ${filter === x.id ? 'on' : ''}`} onClick={() => setFilter(x.id)}>
            <x.icon size={18} /> {x.label}
          </button>
        ))}
      </div>
      {groups.length === 0 && (
        <EmptyState title="Nada por aqui ainda">
          <Link to="/app/nova" className="link">Fazer uma denúncia</Link>
        </EmptyState>
      )}
      {groups.map((g) => (
        <section key={g.day}>
          <h2 className="day-header">{g.day}</h2>
          {g.items.map((r) => (
            <RequestCard key={r.id} r={r} />
          ))}
        </section>
      ))}
    </div>
  )
}
