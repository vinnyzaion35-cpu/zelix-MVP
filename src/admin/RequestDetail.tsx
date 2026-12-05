import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { compressImage, fmtDateFull, fmtDateTime } from '../components/format'
import { IconArrowLeft, IconCalendar, IconCamera, IconCheck, IconInfo, IconX } from '../components/Icons'
import { EmptyState, Photo, PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, STATUS, STATUS_FLOW, STEP_LABELS, TEAMS } from '../data/constants'
import { addUpdate, assignResponsible, forward, resolve, setPriority, setStatus, useAdminRequest, useLoaded, ApiError } from '../data/store'
import type { Priority, Status } from '../data/types'

type Action = 'atribuir' | 'prioridade' | 'status' | 'atualizacao' | 'encaminhar' | 'resolucao'

const ACTIONS: { id: Action; label: string }[] = [
  { id: 'atribuir', label: 'Atribuir responsável' },
  { id: 'prioridade', label: 'Alterar prioridade' },
  { id: 'status', label: 'Atualizar status' },
  { id: 'atualizacao', label: 'Registrar atualização' },
  { id: 'encaminhar', label: 'Encaminhar' },
  { id: 'resolucao', label: 'Registrar resolução' },
]

const SERVICES = ['Reparo realizado', 'Limpeza realizada', 'Substituição de equipamento', 'Poda realizada', 'Desobstrução realizada', 'Vistoria sem necessidade de serviço', 'Outro']

function Stepper({ status }: { status: Status }) {
  const idx = STATUS_FLOW.indexOf(status)
  return (
    <ol className="stepper">
      {STATUS_FLOW.map((s, i) => (
        <li key={s} className={i < idx || status === 'resolvida' ? 'done' : i === idx ? 'current' : ''}>
          <span className="st-dot">{(i < idx || status === 'resolvida') && <IconCheck size={18} strokeWidth={3} />}</span>
          <span className="st-label">{STEP_LABELS[s]}</span>
        </li>
      ))}
    </ol>
  )
}

export default function RequestDetail() {
  const { id } = useParams()
  const r = useAdminRequest(id)
  const loaded = useLoaded('admin')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const [action, setAction] = useState<Action | null>(null)
  const [note, setNote] = useState('')
  const [toast, setToast] = useState('')

  const flash = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  /** Executa uma ação no servidor e só fecha o painel se der certo. */
  const run = async (p: () => Promise<void>, msg: string) => {
    if (busy) return
    setBusy(true)
    try {
      await p()
      setAction(null)
      flash(msg)
    } catch (e) {
      flash(e instanceof ApiError ? e.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }

  if (!r && !loaded) return <main className="admin-page"><div className="boot" aria-busy="true" /></main>
  if (!r)
    return (
      <main className="admin-page">
        <EmptyState title="Solicitação não encontrada">
          <Link to="/admin/solicitacoes" className="link">Voltar para a lista</Link>
        </EmptyState>
      </main>
    )

  return (
    <main className="admin-page">
      <header className="page-head with-back">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Voltar">
          <IconArrowLeft size={24} />
        </button>
        <div>
          <h1>Detalhes da solicitação</h1>
          <p>Protocolo {r.id} · {r.title}</p>
        </div>
      </header>

      <div className="panel stepper-panel">
        <Stepper status={r.status} />
      </div>

      <section className="detail-grid">
        <div className="panel detail-card">
          <div className="detail-photos">
            <Photo src={r.photos[0]} category={r.category} alt={r.title} />
            {r.photos.length > 1 && (
              <div className="thumbs">
                {r.photos.slice(1).map((p, i) => <img key={i} src={p} alt={`Foto ${i + 2}`} />)}
              </div>
            )}
          </div>
          <div className="detail-desc">
            <div className="row-gap">
              <strong>Descrição</strong>
              <PriorityBadge priority={r.priority} />
              <StatusBadge status={r.status} />
            </div>
            <p className="muted">
              {r.description} {CATEGORIES[r.category].area} · {r.neighborhood} · {r.address} · registrada em {fmtDateFull(r.createdAt)} por {r.createdByName}
              {r.responsible ? ` · responsável: ${r.responsible}` : ' · sem responsável'}.
            </p>
            <small className="muted">{r.supportCount} apoios de cidadãos · {r.comments.length} comentários</small>
          </div>
        </div>

        <div className="panel history-card">
          <h2>Histórico</h2>
          <ol className="admin-timeline">
            {r.history.map((h) => (
              <li key={h.id} className={h.internal ? 'internal' : ''}>
                <strong>{h.title}{h.internal && <span className="tag">interno</span>}</strong>
                {h.note && <p>{h.note}</p>}
                <small>{h.author} · {fmtDateTime(h.at)}</small>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <form
        className="note-bar"
        onSubmit={(e) => {
          e.preventDefault()
          if (!note.trim()) return
          run(async () => {
            await addUpdate(r.id, note.trim(), true)
            setNote('')
          }, 'Observação interna salva.')
        }}
      >
        <input placeholder="Observações internas: escreva uma nota para a equipe e pressione Enter" aria-label="Observação interna" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </form>

      <div className="action-row">
        {ACTIONS.map((a) => (
          <button
            key={a.id}
            className={`btn ${action === a.id ? 'btn-primary' : 'btn-white'} ${a.id === 'resolucao' ? 'success-text' : ''}`}
            onClick={() => setAction(action === a.id ? null : a.id)}
            disabled={a.id === 'resolucao' && r.status === 'resolvida'}
          >
            {a.label}
          </button>
        ))}
      </div>

      {toast && <div className="toast" role="status"><IconCheck size={18} /> {toast}</div>}

      {action === 'atribuir' && (
        <ChoicePanel title="Atribuir responsável" options={TEAMS.map((t) => ({ id: t, label: t }))} current={r.responsible} onConfirm={(v) => run(() => assignResponsible(r.id, v), `Responsável: ${v}`)} onCancel={() => setAction(null)} />
      )}
      {action === 'encaminhar' && (
        <ChoicePanel title="Encaminhar para equipe" hint="A solicitação passa para a etapa “Encaminhada” e o cidadão é avisado." options={TEAMS.map((t) => ({ id: t, label: t }))} current={r.responsible ?? CATEGORIES[r.category].team} onConfirm={(v) => run(() => forward(r.id, v), `Encaminhada à equipe ${v}`)} onCancel={() => setAction(null)} />
      )}
      {action === 'prioridade' && (
        <ChoicePanel title="Alterar prioridade" options={(Object.keys(PRIORITY) as Priority[]).map((p) => ({ id: p, label: PRIORITY[p].label }))} current={r.priority} onConfirm={(v) => run(() => setPriority(r.id, v as Priority), 'Prioridade atualizada.')} onCancel={() => setAction(null)} />
      )}
      {action === 'status' && (
        <ChoicePanel withNote title="Atualizar status" options={STATUS_FLOW.filter((s) => s !== 'resolvida').map((s) => ({ id: s, label: STATUS[s].label }))} current={r.status} hint="Para concluir, use “Registrar resolução”." onConfirm={(v, n) => run(() => setStatus(r.id, v as Status, n), 'Status atualizado.')} onCancel={() => setAction(null)} />
      )}
      {action === 'atualizacao' && <UpdatePanel onConfirm={(t) => run(() => addUpdate(r.id, t, false), 'Atualização registrada e visível para o cidadão.')} onCancel={() => setAction(null)} />}
      {action === 'resolucao' && <ResolutionForm onCancel={() => setAction(null)} onConfirm={(res) => run(() => resolve(r.id, res), 'Resolução registrada. Solicitação concluída.')} />}
    </main>
  )
}

function ChoicePanel({ title, options, current, onConfirm, onCancel, hint, withNote }: { title: string; options: { id: string; label: string }[]; current?: string; onConfirm: (v: string, note?: string) => void; onCancel: () => void; hint?: string; withNote?: boolean }) {
  const [v, setV] = useState(current ?? options[0].id)
  const [note, setNote] = useState('')
  return (
    <section className="panel action-panel">
      <h2>{title}</h2>
      {hint && <p className="muted small">{hint}</p>}
      <div className="choice-grid">
        {options.map((o) => (
          <label key={o.id} className={`choice ${v === o.id ? 'on' : ''}`}>
            <input type="radio" name={title} checked={v === o.id} onChange={() => setV(o.id)} /> {o.label}
          </label>
        ))}
      </div>
      {withNote && <textarea className="input" rows={2} maxLength={500} placeholder="Mensagem para o cidadão (opcional)" aria-label="Mensagem para o cidadão" value={note} onChange={(e) => setNote(e.target.value)} />}
      <div className="panel-foot">
        <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-primary" onClick={() => onConfirm(v, note.trim() || undefined)}>Confirmar</button>
      </div>
    </section>
  )
}

function UpdatePanel({ onConfirm, onCancel }: { onConfirm: (t: string) => void; onCancel: () => void }) {
  const [t, setT] = useState('')
  return (
    <section className="panel action-panel">
      <h2>Registrar atualização</h2>
      <p className="muted small">Esta mensagem aparece na linha do tempo do cidadão.</p>
      <textarea className="input" rows={3} maxLength={1000} aria-label="Atualização" placeholder="Ex.: Equipe agendada para quinta-feira pela manhã." value={t} onChange={(e) => setT(e.target.value)} />
      <div className="panel-foot">
        <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-primary" disabled={!t.trim()} onClick={() => onConfirm(t.trim())}>Publicar atualização</button>
      </div>
    </section>
  )
}

function ResolutionForm({ onConfirm, onCancel }: { onConfirm: (r: { service: string; description: string; materials?: string; date: string; notes?: string; photos: string[] }) => void; onCancel: () => void }) {
  const [service, setService] = useState(SERVICES[0])
  const [description, setDescription] = useState('')
  const [materials, setMaterials] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const addPhotos = async (files: FileList | null) => {
    if (!files) return
    const valid = Array.from(files).filter((f) => /image\/(jpeg|png)/.test(f.type) && f.size <= 10 * 1024 * 1024)
    if (valid.length < files.length) setError('Alguns arquivos foram ignorados: use JPG ou PNG de até 10 MB.')
    try {
      const imgs = await Promise.all(valid.slice(0, 4 - photos.length).map((f) => compressImage(f)))
      setPhotos((p) => [...p, ...imgs].slice(0, 4))
    } catch {
      setError('Não foi possível ler uma das fotos.')
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!description.trim()) return setError('Descreva o serviço realizado.')
    if (!date) return setError('Informe a data da conclusão.')
    onConfirm({ service, description: description.trim(), materials: materials.trim() || undefined, date, notes: notes.trim() || undefined, photos })
  }

  return (
    <section className="resolution">
      <h2 className="resolution-title">Registro da resolução</h2>
      <form className="panel res-form" onSubmit={submit}>
        <div className="res-grid">
          <label>
            <span>Serviço executado *</span>
            <select className="input" value={service} onChange={(e) => setService(e.target.value)}>
              {SERVICES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>
            <span>Descrição do serviço realizado *</span>
            <input className="input" maxLength={500} placeholder="Ex.: Tapa-buraco realizado na via." value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>
            <span>Materiais utilizados</span>
            <input className="input" maxLength={300} placeholder="Ex.: Massa asfáltica, equipe, etc." value={materials} onChange={(e) => setMaterials(e.target.value)} />
          </label>
          <label>
            <span>Data da conclusão *</span>
            <div className="input-icon">
              <input className="input" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
              <IconCalendar size={18} />
            </div>
          </label>
        </div>
        <div className="res-grid two">
          <div>
            <span className="lbl">Evidência fotográfica</span>
            <div className="dropzone" onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}>
              <IconCamera size={22} />
              <div>
                <strong>Anexar fotos</strong>
                <small>JPG, PNG (máx. 10MB)</small>
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            </div>
            {photos.length > 0 && (
              <div className="res-thumbs">
                {photos.map((p, i) => (
                  <div key={i}>
                    <img src={p} alt={`Evidência ${i + 1}`} />
                    <button type="button" onClick={() => setPhotos(photos.filter((_, k) => k !== i))} aria-label="Remover"><IconX size={12} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <label>
            <span>Observações</span>
            <textarea className="input" rows={3} maxLength={1000} placeholder="Opcional. Ex.: Serviço concluído sem intercorrências." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="res-foot">
          <small className="muted"><IconInfo size={16} /> Este relatório será salvo no histórico da ocorrência.</small>
          <div className="row-gap">
            <button type="button" className="btn btn-outline" onClick={onCancel}>Cancelar</button>
            <button type="submit" className="btn btn-success"><IconCheck size={18} /> Confirmar resolução</button>
          </div>
        </div>
      </form>
    </section>
  )
}
