import { useState } from 'react'
import { Link } from 'react-router-dom'
import { relative } from '../components/format'
import { CategoryIcon, IconCheck, IconPin, IconSend, IconThumb } from '../components/Icons'
import { Photo } from '../components/ui'
import { CATEGORIES, PRIORITY, TEAMS } from '../data/constants'
import { ApiError, forward, setPriority, setStatus, useAdminRequests, useLoaded } from '../data/store'
import type { Priority, Request } from '../data/types'

function TriageCard({ r, onDone }: { r: Request; onDone: (msg: string, ok: boolean) => void }) {
  const [team, setTeam] = useState(r.responsible ?? CATEGORIES[r.category].team)
  const [busy, setBusy] = useState(false)
  const run = async (p: () => Promise<unknown>, msg: string) => {
    if (busy) return
    setBusy(true)
    try {
      await p()
      onDone(msg, true)
    } catch (e) {
      onDone(e instanceof ApiError ? e.message : 'Não foi possível salvar.', false)
    } finally {
      setBusy(false)
    }
  }
  const cat = CATEGORIES[r.category]

  return (
    <article className="ad-tri" aria-busy={busy}>
      <Link to={`/admin/solicitacoes/${r.id}`} className="ad-tri-photo">
        <Photo src={r.photos[0]} category={r.category} alt="" />
        {r.photos.length > 1 && <span className="thumb-count">{r.photos.length} fotos</span>}
      </Link>
      <div className="ad-tri-body">
        <div className="ad-tri-top">
          <span className="ad-chip" style={{ '--c': cat.color } as React.CSSProperties}><CategoryIcon id={r.category} size={12} /> {cat.area}</span>
          <span className="ad-mono">{r.id}</span>
          <span className="muted">· {relative(r.createdAt)}</span>
        </div>
        <Link to={`/admin/solicitacoes/${r.id}`} className="ad-tri-title">{r.title}</Link>
        <p className="ad-tri-desc">{r.description}</p>
        <p className="ad-tri-meta">
          <span><IconPin size={14} /> {r.address} · {r.neighborhood}</span>
          <span><IconThumb size={14} /> {r.supportCount} apoios</span>
          <span>por {r.createdByName}</span>
        </p>
      </div>
      <div className="ad-tri-actions">
        <span className="ad-label">Prioridade</span>
        <div className="ad-prio-pick" role="radiogroup" aria-label="Prioridade">
          {(Object.keys(PRIORITY) as Priority[]).map((p) => (
            <button
              key={p}
              role="radio"
              aria-checked={r.priority === p}
              className={`pp-${p} ${r.priority === p ? 'on' : ''}`}
              disabled={busy}
              onClick={() => r.priority !== p && run(() => setPriority(r.id, p), `${r.id}: prioridade ${PRIORITY[p].label.toLowerCase()}.`)}
            >
              {PRIORITY[p].label}
            </button>
          ))}
        </div>
        <span className="ad-label">Equipe</span>
        <select className="ad-input" value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Equipe responsável" disabled={busy}>
          {TEAMS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <div className="ad-tri-btns">
          <button className="ad-btn" disabled={busy} onClick={() => run(() => setStatus(r.id, 'em_analise'), `${r.id} marcada como em análise.`)}>
            Analisar
          </button>
          <button className="ad-btn primary" disabled={busy} onClick={() => run(() => forward(r.id, team), `${r.id} encaminhada para ${team}.`)}>
            <IconSend size={16} /> Encaminhar
          </button>
        </div>
      </div>
    </article>
  )
}

export default function Triage() {
  const all = useAdminRequests()
  const loaded = useLoaded('admin')
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [tab, setTab] = useState<'recebida' | 'em_analise'>('recebida')
  const queue = all
    .filter((r) => r.status === tab)
    .sort((a, b) => PRIORITY[b.priority].weight - PRIORITY[a.priority].weight || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  const counts = { recebida: all.filter((r) => r.status === 'recebida').length, em_analise: all.filter((r) => r.status === 'em_analise').length }

  const done = (msg: string, ok: boolean) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3200)
  }

  return (
    <main className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Fila de triagem</h1>
          <p className="ad-head-sub">Classifique a prioridade e encaminhe cada solicitação para a equipe certa. As mais urgentes e antigas aparecem primeiro.</p>
        </div>
      </header>

      <div className="ad-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'recebida'} className={tab === 'recebida' ? 'on' : ''} onClick={() => setTab('recebida')}>
          Novas <em>{counts.recebida}</em>
        </button>
        <button role="tab" aria-selected={tab === 'em_analise'} className={tab === 'em_analise' ? 'on' : ''} onClick={() => setTab('em_analise')}>
          Em análise <em>{counts.em_analise}</em>
        </button>
      </div>

      {!loaded ? (
        <div className="boot" aria-busy="true" />
      ) : queue.length === 0 ? (
        <div className="ad-card ad-empty big">
          <span className="ad-empty-ico"><IconCheck size={28} /></span>
          <strong>Fila vazia</strong>
          <p>Nenhuma solicitação {tab === 'recebida' ? 'nova aguardando triagem' : 'em análise'} no momento.</p>
        </div>
      ) : (
        <div className="ad-tri-list">
          {queue.map((r) => (
            <TriageCard key={r.id} r={r} onDone={done} />
          ))}
        </div>
      )}
      {toast && (
        <div className={`ad-toast ${toast.ok ? '' : 'err'}`} role="status">
          {toast.ok && <IconCheck size={18} />} {toast.msg}
        </div>
      )}
    </main>
  )
}
