import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import MapView from '../components/MapView'
import { ageDays, compressImage, fmtDateFull, fmtDateTime, relative } from '../components/format'
import { CategoryIcon, IconArrowLeft, IconCalendar, IconCamera, IconChat, IconCheck, IconHeart, IconInfo, IconLock, IconPin, IconSend, IconThumb, IconUser, IconUsers, IconX } from '../components/Icons'
import { Avatar, EmptyState, Photo, PriorityBadge, StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, SLA_DAYS, STATUS, STATUS_FLOW, STEP_LABELS, TEAMS } from '../data/constants'
import { addUpdate, assignResponsible, forward, resolve, setPriority, setStatus, useAdminRequest, useLoaded, ApiError } from '../data/store'
import type { Priority, Request, Resolution, Status } from '../data/types'
import { Lightbox, ThumbStrip } from '../components/Gallery'
import { sla } from './metrics'

const SERVICES = ['Reparo realizado', 'Limpeza realizada', 'Substituição de equipamento', 'Poda realizada', 'Desobstrução realizada', 'Vistoria sem necessidade de serviço', 'Outro']

function Stepper({ status }: { status: Status }) {
  const idx = STATUS_FLOW.indexOf(status)
  return (
    <ol className="ad-stepper" aria-label={`Etapa atual: ${STEP_LABELS[status]}`}>
      {STATUS_FLOW.map((s, i) => {
        const st = i < idx || status === 'resolvida' ? 'done' : i === idx ? 'now' : ''
        return (
          <li key={s} className={st}>
            <span className="ad-step-dot">{st === 'done' ? <IconCheck size={13} strokeWidth={3} /> : i + 1}</span>
            <span className="ad-step-label">{STEP_LABELS[s]}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function RequestDetail() {
  const { id } = useParams()
  const r = useAdminRequest(id)
  const loaded = useLoaded('admin')
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [resolving, setResolving] = useState(false)

  const flash = (msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3200)
  }
  /** Executa uma ação no servidor; devolve true se deu certo. */
  const run = async (p: () => Promise<unknown>, msg: string) => {
    if (busy) return false
    setBusy(true)
    try {
      await p()
      flash(msg)
      return true
    } catch (e) {
      flash(e instanceof ApiError ? e.message : 'Não foi possível salvar.', false)
      return false
    } finally {
      setBusy(false)
    }
  }

  if (!r && !loaded) return <main className="ad-page"><div className="boot" aria-busy="true" /></main>
  if (!r)
    return (
      <main className="ad-page">
        <EmptyState title="Solicitação não encontrada">
          <Link to="/admin/solicitacoes" className="link">Voltar para a lista</Link>
        </EmptyState>
      </main>
    )

  const s = sla(r)
  const cat = CATEGORIES[r.category]

  return (
    <main className="ad-page ad-detail">
      <header className="ad-head">
        <div className="ad-head-back">
          <button className="ad-icon bordered" onClick={() => navigate(-1)} aria-label="Voltar">
            <IconArrowLeft size={20} />
          </button>
          <div>
            <p className="ad-eyebrow">
              <span className="ad-mono">{r.id}</span> · aberta {relative(r.createdAt)}
            </p>
            <h1>{r.title}</h1>
            <div className="ad-chips">
              <StatusBadge status={r.status} />
              <PriorityBadge priority={r.priority} />
              <span className={`ad-sla ${s.state}`}>{s.state === 'done' ? 'Concluída' : `Prazo: ${s.label}`}</span>
              <span className="ad-chip" style={{ '--c': cat.color } as React.CSSProperties}><CategoryIcon id={r.category} size={12} /> {cat.area}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="ad-card ad-stepper-card">
        <Stepper status={r.status} />
      </div>

      <div className="ad-detail-grid">
        <div className="ad-detail-main">
          <section className="ad-card">
            <Gallery r={r} />
            <h2 className="ad-sec-title">Descrição do cidadão</h2>
            <p className="ad-desc">{r.description}</p>
            <dl className="ad-facts">
              <div><dt><IconPin size={15} /> Endereço</dt><dd>{r.address}<small>{r.neighborhood}</small></dd></div>
              <div><dt><IconCalendar size={15} /> Abertura</dt><dd>{fmtDateTime(r.createdAt)}<small>há {ageDays(r.createdAt)} dias · prazo de {SLA_DAYS[r.priority]} dias</small></dd></div>
              <div><dt><IconUser size={15} /> Cidadão</dt><dd>{r.createdByName}</dd></div>
              <div><dt><IconUsers size={15} /> Equipe</dt><dd>{r.responsible ?? <span className="ad-unassigned">Não atribuída</span>}<small>Padrão da categoria: {cat.team}</small></dd></div>
              <div><dt><IconThumb size={15} /> Engajamento</dt><dd>{r.supportCount} apoios · {r.likeCount} curtidas<small>{r.comments.length} comentários</small></dd></div>
            </dl>
          </section>

          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Localização</h2><p>{r.address} · {r.neighborhood}</p></div>
              <a className="ad-link" href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=18/${r.lat}/${r.lng}`} target="_blank" rel="noopener noreferrer">Abrir no mapa</a>
            </div>
            <div className="ad-detail-map">
              <MapView picked={[r.lat, r.lng]} zoom={17} interactive />
            </div>
          </section>

          <section className="ad-card">
            <div className="ad-card-head"><div><h2>Histórico e atualizações</h2><p>Atualizações públicas aparecem para o cidadão; internas ficam só na prefeitura.</p></div></div>
            <Composer busy={busy} onSend={(text, internal) => run(() => addUpdate(r.id, text, internal), internal ? 'Nota interna salva.' : 'Atualização publicada para o cidadão.')} />
            <ol className="ad-timeline">
              {r.history.map((h) => (
                <li key={h.id} className={h.internal ? 'internal' : ''}>
                  <span className="ad-tl-dot">{h.internal && <IconLock size={11} />}</span>
                  <div>
                    <strong>{h.title}{h.internal && <em className="ad-tag">interno</em>}</strong>
                    {h.note && <p>{h.note}</p>}
                    <small>{h.author} · {fmtDateTime(h.at)}</small>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {r.comments.length > 0 && (
            <section className="ad-card">
              <div className="ad-card-head"><div><h2>Comentários dos cidadãos</h2><p>{r.comments.length} comentários públicos</p></div></div>
              <ul className="ad-comments">
                {r.comments.map((c) => (
                  <li key={c.id}>
                    <Avatar name={c.author} size={32} />
                    <div>
                      <strong>{c.author}</strong> <small className="muted">{relative(c.at)}</small>
                      <p>{c.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="ad-detail-side">
          {r.status === 'resolvida' && r.resolution ? (
            <section className="ad-card ad-resolved">
              <h2><IconCheck size={18} /> Resolvida</h2>
              <p><strong>{r.resolution.service}</strong></p>
              <p>{r.resolution.description}</p>
              {r.resolution.materials && <p className="muted">Materiais: {r.resolution.materials}</p>}
              <small className="muted">Concluída em {fmtDateFull(r.resolution.date + 'T12:00:00')}</small>
              {r.resolution.photos.length > 0 && (
                <ThumbStrip photos={r.resolution.photos} className="ad-res-photos" />
              )}
            </section>
          ) : (
            <ActionsPanel r={r} busy={busy} run={run} onResolve={() => setResolving(true)} />
          )}
        </aside>
      </div>

      {resolving && (
        <div className="ad-modal" role="dialog" aria-modal="true" aria-label="Registrar resolução">
          <div className="ad-modal-box">
            <ResolutionForm
              busy={busy}
              onCancel={() => setResolving(false)}
              onConfirm={async (res) => {
                if (await run(() => resolve(r.id, res), 'Resolução registrada. Solicitação concluída.')) setResolving(false)
              }}
            />
          </div>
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

function Gallery({ r }: { r: Request }) {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const photos = r.photos
  return (
    <div className="ad-gallery">
      <div className="ad-gallery-main">
        {photos.length ? (
          <button type="button" className="ad-gallery-open" onClick={() => setOpen(true)} aria-label="Ver foto em tela cheia">
            <Photo src={photos[i]} category={r.category} alt={`Foto ${i + 1} de ${r.title}`} />
          </button>
        ) : (
          <Photo category={r.category} alt={r.title} />
        )}
        {photos.length > 0 && <span className="thumb-count">{i + 1}/{photos.length} · clique para ampliar</span>}
      </div>
      {open && <Lightbox photos={photos} start={i} onClose={() => setOpen(false)} alt={r.title} />}
      {photos.length > 1 && (
        <div className="ad-gallery-thumbs">
          {photos.map((p, k) => (
            <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Ver foto ${k + 1}`}>
              <img src={p} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Composer({ onSend, busy }: { onSend: (text: string, internal: boolean) => Promise<boolean>; busy: boolean }) {
  const [internal, setInternal] = useState(false)
  const [text, setText] = useState('')
  return (
    <form
      className={`ad-composer ${internal ? 'internal' : ''}`}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!text.trim()) return
        if (await onSend(text.trim(), internal)) setText('')
      }}
    >
      <div className="ad-composer-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!internal} className={!internal ? 'on' : ''} onClick={() => setInternal(false)}>
          <IconChat size={15} /> Atualização pública
        </button>
        <button type="button" role="tab" aria-selected={internal} className={internal ? 'on' : ''} onClick={() => setInternal(true)}>
          <IconLock size={15} /> Nota interna
        </button>
      </div>
      <textarea
        className="ad-input"
        rows={3}
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={internal ? 'Nota interna' : 'Atualização pública'}
        placeholder={internal ? 'Visível só para a equipe da prefeitura. Ex.: Aguardando material do almoxarifado.' : 'O cidadão verá esta mensagem. Ex.: Equipe agendada para quinta-feira pela manhã.'}
      />
      <div className="ad-composer-foot">
        <small className="muted">{internal ? 'Não é enviada ao cidadão.' : 'Aparece na linha do tempo do cidadão.'}</small>
        <button className="ad-btn primary" disabled={busy || !text.trim()}>
          <IconSend size={15} /> {internal ? 'Salvar nota' : 'Publicar'}
        </button>
      </div>
    </form>
  )
}

function ActionsPanel({ r, busy, run, onResolve }: { r: Request; busy: boolean; run: (p: () => Promise<unknown>, msg: string) => Promise<boolean>; onResolve: () => void }) {
  const [status, setSt] = useState<Status>(r.status)
  const [note, setNote] = useState('')
  const [team, setTeam] = useState(r.responsible ?? CATEGORIES[r.category].team)
  useEffect(() => setSt(r.status), [r.status])
  useEffect(() => setTeam(r.responsible ?? CATEGORIES[r.category].team), [r.responsible, r.category])

  return (
    <section className="ad-card ad-actions">
      <h2>Gerenciar</h2>

      <div className="ad-act">
        <span className="ad-label">Prioridade</span>
        <div className="ad-prio-pick" role="radiogroup" aria-label="Prioridade">
          {(Object.keys(PRIORITY) as Priority[]).map((p) => (
            <button key={p} role="radio" aria-checked={r.priority === p} className={`pp-${p} ${r.priority === p ? 'on' : ''}`} disabled={busy} onClick={() => r.priority !== p && run(() => setPriority(r.id, p), `Prioridade: ${PRIORITY[p].label}.`)}>
              {PRIORITY[p].label}
            </button>
          ))}
        </div>
        <small className="muted">Prazo: crítica {SLA_DAYS.critica}d · alta {SLA_DAYS.alta}d · média {SLA_DAYS.media}d · baixa {SLA_DAYS.baixa}d</small>
      </div>

      <div className="ad-act">
        <span className="ad-label">Equipe responsável</span>
        <select className="ad-input" value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Equipe" disabled={busy}>
          {TEAMS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <div className="ad-act-row">
          <button className="ad-btn" disabled={busy || team === r.responsible} onClick={() => run(() => assignResponsible(r.id, team), `Equipe atribuída: ${team}.`)}>Atribuir</button>
          <button className="ad-btn primary" disabled={busy} onClick={() => run(() => forward(r.id, team), `Encaminhada para ${team}.`)}><IconSend size={15} /> Encaminhar</button>
        </div>
        <small className="muted">Encaminhar muda a etapa para “Encaminhada” e avisa o cidadão.</small>
      </div>

      <div className="ad-act">
        <span className="ad-label">Etapa</span>
        <select className="ad-input" value={status} onChange={(e) => setSt(e.target.value as Status)} aria-label="Etapa" disabled={busy}>
          {STATUS_FLOW.filter((x) => x !== 'resolvida').map((x) => <option key={x} value={x}>{STATUS[x].label}</option>)}
        </select>
        <textarea className="ad-input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mensagem ao cidadão (opcional)" aria-label="Mensagem ao cidadão" />
        <button
          className="ad-btn block"
          disabled={busy || (status === r.status && !note.trim())}
          onClick={async () => {
            if (await run(() => setStatus(r.id, status, note.trim() || undefined), `Etapa: ${STATUS[status].label}.`)) setNote('')
          }}
        >
          Atualizar etapa
        </button>
      </div>

      <button className="ad-btn ad-ok block lg" disabled={busy} onClick={onResolve}>
        <IconCheck size={18} /> Registrar resolução
      </button>
      <p className="ad-act-hint"><IconHeart size={13} /> {r.supportCount} cidadãos apoiam esta solicitação.</p>
    </section>
  )
}

function ResolutionForm({ onConfirm, onCancel, busy }: { onConfirm: (r: Resolution) => void; onCancel: () => void; busy: boolean }) {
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
    const valid = Array.from(files).filter((f) => /image\/(jpeg|png|webp)/.test(f.type) && f.size <= 10 * 1024 * 1024)
    if (valid.length < files.length) setError('Alguns arquivos foram ignorados: use JPG ou PNG de até 10 MB.')
    try {
      const imgs = await Promise.all(valid.slice(0, 4 - photos.length).map((f) => compressImage(f)))
      setPhotos((p) => [...p, ...imgs].slice(0, 4))
    } catch {
      setError('Não foi possível ler uma das fotos.')
    }
  }

  return (
    <form
      className="ad-res-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!description.trim()) return setError('Descreva o serviço realizado.')
        if (!date) return setError('Informe a data da conclusão.')
        onConfirm({ service, description: description.trim(), materials: materials.trim() || undefined, date, notes: notes.trim() || undefined, photos })
      }}
    >
      <div className="ad-modal-head">
        <div>
          <h2>Registrar resolução</h2>
          <p>O cidadão recebe o registro do serviço com as fotos de evidência.</p>
        </div>
        <button type="button" className="ad-icon" onClick={onCancel} aria-label="Fechar"><IconX size={20} /></button>
      </div>
      <div className="ad-form-grid">
        <label>
          <span className="ad-label">Serviço executado *</span>
          <select className="ad-input" value={service} onChange={(e) => setService(e.target.value)}>
            {SERVICES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          <span className="ad-label">Data da conclusão *</span>
          <input className="ad-input" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="span-2">
          <span className="ad-label">Descrição do serviço *</span>
          <textarea className="ad-input" rows={2} maxLength={500} placeholder="Ex.: Tapa-buraco realizado com massa asfáltica, área sinalizada." value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          <span className="ad-label">Materiais utilizados</span>
          <input className="ad-input" maxLength={300} placeholder="Ex.: 3 sacos de massa asfáltica" value={materials} onChange={(e) => setMaterials(e.target.value)} />
        </label>
        <label>
          <span className="ad-label">Observações internas</span>
          <input className="ad-input" maxLength={1000} placeholder="Opcional" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="span-2">
          <span className="ad-label">Fotos de evidência (até 4)</span>
          <div className="ad-drop-row">
            {photos.map((p, i) => (
              <div key={i} className="ad-drop-thumb">
                <img src={p} alt={`Evidência ${i + 1}`} />
                <button type="button" onClick={() => setPhotos(photos.filter((_, k) => k !== i))} aria-label="Remover"><IconX size={12} /></button>
              </div>
            ))}
            {photos.length < 4 && (
              <button type="button" className="ad-drop" onClick={() => fileRef.current?.click()}>
                <IconCamera size={22} />
                <span>Adicionar fotos</span>
                <small>JPG ou PNG, até 10 MB</small>
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
          </div>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="ad-modal-foot">
        <small className="muted"><IconInfo size={14} /> Ao confirmar, a solicitação é concluída.</small>
        <div className="ad-act-row">
          <button type="button" className="ad-btn" onClick={onCancel}>Cancelar</button>
          <button type="submit" className="ad-btn ad-ok" disabled={busy}><IconCheck size={17} /> {busy ? 'Salvando…' : 'Confirmar resolução'}</button>
        </div>
      </div>
    </form>
  )
}
