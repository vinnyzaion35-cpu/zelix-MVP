import { useState } from 'react'
import { Link } from 'react-router-dom'
import { distanceKm, fmtDateTime, fmtDayHeader } from '../components/format'
import { CategoryIcon, IconChat, IconCheck, IconClock, IconGrid, IconHeart, IconImage, IconInfo, IconNav, IconPin, IconThumb } from '../components/Icons'
import { EmptyState, Photo } from '../components/ui'
import { CATEGORIES, CITY } from '../data/constants'
import { toggleLike, toggleSupport, useRequests } from '../data/store'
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

/** Barra de progresso compacta com as 4 etapas que o cidadão enxerga. */
export function ProgressSteps({ r }: { r: Request }) {
  const idx = citizenStepIndex(r.status)
  const done = r.status === 'resolvida'
  const date = stepDate(r, idx)
  return (
    <div className={`rc-progress ${done ? 'done' : ''}`}>
      <div className="rc-bar" aria-hidden="true">
        {CITIZEN_STEPS.map((s, i) => (
          <span key={s.label} className={i <= idx ? 'on' : ''} />
        ))}
      </div>
      <div className="rc-progress-text">
        <strong>{CITIZEN_STEPS[idx].label}</strong>
        <small>
          Etapa {idx + 1} de {CITIZEN_STEPS.length}
          {date ? ` · ${date}` : ''}
        </small>
      </div>
    </div>
  )
}

const FILTERS = [
  { id: 'all', label: 'Todas', icon: IconGrid, test: () => true },
  { id: 'progress', label: 'Em andamento', icon: IconClock, test: (r: Request) => r.status !== 'resolvida' && r.status !== 'recebida' },
  { id: 'done', label: 'Resolvidas', icon: IconCheck, test: (r: Request) => r.status === 'resolvida' },
  { id: 'new', label: 'Aguardando', icon: IconInfo, test: (r: Request) => r.status === 'recebida' },
] as const

export function RequestCard({ r }: { r: Request }) {
  const km = distanceKm(CITY.center, [r.lat, r.lng])
  const cat = CATEGORIES[r.category]
  return (
    <article className="rc">
      <Link to={`/app/solicitacao/${r.id}`} className="rc-main">
        <div className="rc-media">
          <Photo src={r.photos[0]} category={r.category} alt="" />
          <span className="rc-cat" style={{ '--c': cat.color } as React.CSSProperties}>
            <CategoryIcon id={r.category} size={12} /> {cat.label}
          </span>
          {r.photos.length > 1 && (
            <span className="rc-count" aria-label={`${r.photos.length} fotos`}>
              <IconImage size={13} /> {r.photos.length}
            </span>
          )}
        </div>
        <div className="rc-info">
          <strong className="rc-title">{r.title}</strong>
          <small className="rc-addr">
            <IconPin size={13} />
            <span className="ellipsis">
              {r.address}
              {r.neighborhood ? ` · ${r.neighborhood}` : ''}
            </span>
          </small>
          <small className="rc-dist">
            <IconNav size={11} /> {km.toFixed(1).replace('.', ',')} km do centro · {r.id}
          </small>
        </div>
      </Link>
      <ProgressSteps r={r} />
      <div className="rc-actions">
        <button className={r.supported ? 'on' : ''} onClick={() => toggleSupport(r.id)} aria-pressed={r.supported} aria-label={`Apoiar (${r.supportCount})`}>
          <IconThumb size={17} /> {r.supportCount} <span>Apoiar</span>
        </button>
        <Link to={`/app/solicitacao/${r.id}#comentarios`} aria-label={`Comentários (${r.comments.length})`}>
          <IconChat size={17} /> {r.comments.length} <span>Comentar</span>
        </Link>
        <button className={`heart ${r.liked ? 'on' : ''}`} onClick={() => toggleLike(r.id)} aria-pressed={r.liked} aria-label={`Curtir (${r.likeCount})`}>
          <IconHeart size={17} /> {r.likeCount} <span>Curtir</span>
        </button>
      </div>
    </article>
  )
}

export default function History() {
  const all = useRequests()
  const [scope, setScope] = useState<'mine' | 'city'>('mine')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const f = FILTERS.find((x) => x.id === filter)!
  const list = all.filter((r) => (scope === 'city' || r.mine) && f.test(r))

  const groups: { day: string; items: Request[] }[] = []
  for (const r of list) {
    const day = fmtDayHeader(r.createdAt)
    const g = groups.find((x) => x.day === day)
    if (g) g.items.push(r)
    else groups.push({ day, items: [r] })
  }

  return (
    <div className="history">
      <header className="history-head">
        <h1 className="page-title">Solicitações</h1>
        <p className="page-sub">Acompanhe suas solicitações e o que está acontecendo na cidade.</p>
      </header>
      <div className="segmented">
        <button className={scope === 'mine' ? 'on' : ''} onClick={() => setScope('mine')}>Minhas</button>
        <button className={scope === 'city' ? 'on' : ''} onClick={() => setScope('city')}>Toda a cidade</button>
      </div>
      <div className="filter-row">
        {FILTERS.map((x) => (
          <button key={x.id} className={`filter-btn f-${x.id} ${filter === x.id ? 'on' : ''}`} onClick={() => setFilter(x.id)}>
            <x.icon size={16} /> {x.label}
          </button>
        ))}
      </div>
      {groups.length === 0 && (
        <EmptyState title="Nada por aqui ainda">
          <Link to="/app/nova" className="link">Fazer uma solicitação</Link>
        </EmptyState>
      )}
      <div className="history-groups">
        {groups.map((g) => (
          <section key={g.day}>
            <h2 className="day-header">{g.day}</h2>
            <div className="rc-grid">
              {g.items.map((r) => (
                <RequestCard key={r.id} r={r} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
