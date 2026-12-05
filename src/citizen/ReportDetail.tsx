import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fmtDateFull, relative } from '../components/format'
import { CategoryIcon, IconArrowLeft, IconChat, IconHeart, IconPin, IconThumb } from '../components/Icons'
import { CATEGORIES } from '../data/constants'
import { Avatar, EmptyState, Photo, StatusBadge } from '../components/ui'
import { addComment, reportError, toggleLike, toggleSupport, useLoaded, useRequest } from '../data/store'

export default function ReportDetail() {
  const { id } = useParams()
  const r = useRequest(id)
  const navigate = useNavigate()
  const loc = useLocation()
  const [photoIdx, setPhotoIdx] = useState(0)
  const [showComments, setShowComments] = useState(loc.hash === '#comentarios')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const loaded = useLoaded('citizen')
  const commentsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (showComments) commentsRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [showComments])

  if (!r && !loaded) return <div className="boot" aria-busy="true" />
  if (!r)
    return (
      <EmptyState title="Solicitação não encontrada">
        <Link to="/app" className="link">Voltar ao início</Link>
      </EmptyState>
    )

  const timeline = r.history.filter((h) => !h.internal)
  const supported = r.supported

  return (
    <div className="detail">
      <header className="detail-head">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Voltar">
          <IconArrowLeft size={24} />
        </button>
        <h1>Detalhe da denúncia</h1>
        <span style={{ width: 40 }} />
      </header>
      <div className="detail-meta">
        <StatusBadge status={r.status} audience="citizen" />
        <span className="id-chip">{r.id}</span>
      </div>

      <div className="detail-photo">
        <Photo src={r.photos[photoIdx]} category={r.category} alt={r.title} />
        {r.photos.length > 1 && (
          <div className="dots">
            {r.photos.map((_, i) => (
              <button key={i} className={i === photoIdx ? 'on' : ''} onClick={() => setPhotoIdx(i)} aria-label={`Foto ${i + 1}`} />
            ))}
          </div>
        )}
      </div>

      <div className="detail-body">
        <span className="rc-cat" style={{ '--c': CATEGORIES[r.category].color } as React.CSSProperties}>
          <CategoryIcon id={r.category} size={12} /> {CATEGORIES[r.category].label}
        </span>
        <h2>{r.title}</h2>
        <p className="addr">
          <IconPin size={15} /> {r.address}
          {r.neighborhood ? ` · ${r.neighborhood}` : ''}
        </p>
        <p className="desc">{r.description}</p>
        <small className="muted">Aberta por {r.mine ? 'você' : r.createdByName} em {fmtDateFull(r.createdAt)}</small>

        <div className="detail-actions">
          <button className={`pill-btn ${supported ? 'on' : ''}`} onClick={() => toggleSupport(r.id)} aria-pressed={supported}>
            <IconThumb size={18} /> {supported ? 'Apoiado' : 'Apoiar'} · {r.supportCount}
          </button>
          <button className={`pill-btn heart ${r.liked ? 'on' : ''}`} onClick={() => toggleLike(r.id)} aria-pressed={r.liked} aria-label={`Curtir (${r.likeCount})`}>
            <IconHeart size={18} /> {r.likeCount}
          </button>
          <button className="pill-btn" onClick={() => setShowComments((s) => !s)}>
            <IconChat size={18} /> Comentários · {r.comments.length}
          </button>
        </div>

        <h3 className="detail-h3">Andamento</h3>
        <ol className="timeline">
          {timeline.map((h, i) => (
            <li key={h.id} className={i === 0 ? 'current' : ''}>
              <span className="tl-dot" />
              <div>
                <strong>{h.title}</strong>
                {h.note && <p>{h.note}</p>}
                <small>{relative(h.at)}</small>
              </div>
            </li>
          ))}
        </ol>

        {r.resolution && (
          <div className="resolution-box">
            <strong>Serviço concluído</strong>
            <p>{r.resolution.description}</p>
            <small className="muted">Concluído em {fmtDateFull(r.resolution.date + 'T12:00:00')}</small>
            {r.resolution.photos.length > 0 && (
              <div className="res-photos">
                {r.resolution.photos.map((p, i) => (
                  <img key={i} src={p} alt={`Evidência ${i + 1}`} />
                ))}
              </div>
            )}
          </div>
        )}

        {showComments && (
          <div className="comments" ref={commentsRef} id="comentarios">
            <h3>Comentários</h3>
            {r.comments.length === 0 && <p className="muted">Seja a primeira pessoa a comentar.</p>}
            {r.comments.map((c) => (
              <div key={c.id} className="comment">
                <Avatar name={c.author} size={32} />
                <div>
                  <strong>{c.author}</strong> <small className="muted">{relative(c.at)}</small>
                  <p>{c.text}</p>
                </div>
              </div>
            ))}
            <form
              className="comment-form"
              onSubmit={async (e) => {
                e.preventDefault()
                if (!text.trim() || sending) return
                setSending(true)
                try {
                  await addComment(r.id, text.trim())
                  setText('')
                } catch (err) {
                  reportError(err)
                } finally {
                  setSending(false)
                }
              }}
            >
              <input placeholder="Escreva um comentário" aria-label="Escreva um comentário" value={text} onChange={(e) => setText(e.target.value)} maxLength={280} />
              <button className="btn btn-primary btn-sm" type="submit" disabled={sending}>Enviar</button>
            </form>
          </div>
        )}

        <button className="btn btn-primary btn-lg btn-block" onClick={() => navigate('/app')}>
          Voltar ao início
        </button>
      </div>
    </div>
  )
}
