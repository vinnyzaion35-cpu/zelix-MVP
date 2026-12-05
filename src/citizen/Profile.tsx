import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { compressImage, relative } from '../components/format'
import { IconArrowLeft, IconArrowRight, IconChat, IconGear, IconHeart, IconLock, IconLogout, IconMedal, IconPencil } from '../components/Icons'
import { Avatar, EmptyState } from '../components/ui'
import { CITY } from '../data/constants'
import { changePassword, logoutCitizen, reportError, updateCitizen, useCitizen, useRequests, ApiError } from '../data/store'
import { RequestCard } from './History'

export default function Profile() {
  const user = useCitizen()!
  const requests = useRequests()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user.name)

  const mine = requests.filter((r) => r.mine)
  const supportsGiven = requests.filter((r) => r.supported).length
  const likesReceived = mine.reduce((s, r) => s + r.likeCount, 0)

  const changePhoto = async (f?: File) => {
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return alert('Use uma imagem JPG ou PNG.')
    try {
      await updateCitizen({ avatar: await compressImage(f, 400) })
    } catch (e) {
      reportError(e)
    }
  }

  return (
    <div className="profile">
      <header className="profile-head">
        <h1>Meu perfil</h1>
        <button className="round-btn" onClick={() => setEditing((e) => !e)} aria-label="Editar perfil">
          <IconPencil size={18} />
        </button>
      </header>
      <div className="profile-card">
        <label className="profile-avatar" title="Trocar foto">
          <Avatar name={user.name} size={128} src={user.avatar} />
          {editing && <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => changePhoto(e.target.files?.[0])} />}
          {editing && <span className="avatar-edit">Trocar foto</span>}
        </label>
        {editing ? (
          <form
            className="name-form"
            onSubmit={async (e) => {
              e.preventDefault()
              if (name.trim().length < 3) return alert('O nome precisa ter pelo menos 3 letras.')
              try {
                if (name.trim() !== user.name) await updateCitizen({ name: name.trim() })
                setEditing(false)
              } catch (err) {
                reportError(err)
              }
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome" maxLength={80} />
            <button className="btn btn-primary btn-sm">Salvar</button>
          </form>
        ) : (
          <h2 className="profile-name">{user.name}</h2>
        )}
        <div className="profile-stats">
          <div><strong>{mine.length}</strong><small>Denúncias</small></div>
          <div><strong>{supportsGiven}</strong><small>Apoios</small></div>
          <div><strong>{likesReceived}</strong><small>Curtidas</small></div>
        </div>
        <nav className="menu-list">
          <Link to="/app/perfil/apoios" className="menu-item"><IconHeart size={22} /> Apoios dados <IconArrowRight size={20} /></Link>
          <Link to="/app/perfil/comentarios" className="menu-item"><IconChat size={22} /> Comentários <IconArrowRight size={20} /></Link>
          <Link to="/app/conquistas" className="menu-item"><IconMedal size={22} /> Conquistas <IconArrowRight size={20} /></Link>
          <Link to="/app/perfil/configuracoes" className="menu-item"><IconGear size={22} /> Configurações <IconArrowRight size={20} /></Link>
        </nav>
        <button
          className="btn btn-ghost danger"
          onClick={async () => {
            await logoutCitizen()
            navigate('/app/login')
          }}
        >
          <IconLogout size={18} /> Sair
        </button>
      </div>
    </div>
  )
}

function SubPage({ title, children }: { title: string; children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <div className="subpage">
      <header className="detail-head">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Voltar">
          <IconArrowLeft size={24} />
        </button>
        <h1>{title}</h1>
        <span style={{ width: 40 }} />
      </header>
      <div className="subpage-body">{children}</div>
    </div>
  )
}

export function ProfileSection() {
  const { section } = useParams()
  const user = useCitizen()!
  const requests = useRequests()

  if (section === 'apoios') {
    const list = requests.filter((r) => r.supported)
    return (
      <SubPage title="Apoios dados">
        {list.length === 0 ? <EmptyState title="Você ainda não apoiou nenhuma solicitação">Apoie solicitações no mapa ou no histórico da cidade.</EmptyState> : list.map((r) => <RequestCard key={r.id} r={r} />)}
      </SubPage>
    )
  }
  if (section === 'comentarios') {
    const list = requests.flatMap((r) => r.comments.filter((c) => c.mine).map((c) => ({ c, r })))
    return (
      <SubPage title="Comentários">
        {list.length === 0 && <EmptyState title="Nenhum comentário ainda" />}
        {list.map(({ c, r }) => (
          <Link key={c.id} to={`/app/solicitacao/${r.id}#comentarios`} className="card comment-ref">
            <strong>{r.title}</strong>
            <p>“{c.text}”</p>
            <small className="muted">{relative(c.at)}</small>
          </Link>
        ))}
      </SubPage>
    )
  }
  return (
    <SubPage title="Configurações">
      <div className="card settings">
        <label className="switch-row">
          <span>Notificações sobre minhas solicitações</span>
          <input type="checkbox" defaultChecked />
        </label>
        <label className="switch-row">
          <span>Avisos de problemas no meu bairro</span>
          <input type="checkbox" defaultChecked />
        </label>
        <div className="switch-row">
          <span>Cidade</span>
          <strong>{CITY.name} - {CITY.uf}</strong>
        </div>
        <div className="switch-row">
          <span>E-mail</span>
          <strong>{user.email}</strong>
        </div>
      </div>
      <PasswordForm />
    </SubPage>
  )
}

function PasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="card settings pwd-form"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        if (next.length < 8) return setMsg({ ok: false, text: 'A nova senha precisa ter pelo menos 8 caracteres.' })
        if (next !== confirmPwd) return setMsg({ ok: false, text: 'A confirmação não confere com a nova senha.' })
        setBusy(true)
        try {
          await changePassword(current, next)
          setCurrent('')
          setNext('')
          setConfirmPwd('')
          setMsg({ ok: true, text: 'Senha alterada. Os outros aparelhos foram desconectados.' })
        } catch (err) {
          setMsg({ ok: false, text: err instanceof ApiError ? err.message : 'Não foi possível alterar a senha.' })
        } finally {
          setBusy(false)
        }
      }}
    >
      <strong className="pwd-title"><IconLock size={18} /> Alterar senha</strong>
      <input className="input" type="password" placeholder="Senha atual" aria-label="Senha atual" autoComplete="current-password" maxLength={128} value={current} onChange={(e) => setCurrent(e.target.value)} />
      <input className="input" type="password" placeholder="Nova senha (mín. 8, letras e números)" aria-label="Nova senha" autoComplete="new-password" maxLength={128} value={next} onChange={(e) => setNext(e.target.value)} />
      <input className="input" type="password" placeholder="Confirme a nova senha" aria-label="Confirme a nova senha" autoComplete="new-password" maxLength={128} value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
      {msg && <p className={msg.ok ? 'form-ok' : 'form-error'} role="status">{msg.text}</p>}
      <button className="btn btn-primary" disabled={busy || !current || !next}>{busy ? 'Aguarde…' : 'Salvar nova senha'}</button>
    </form>
  )
}

export function Ranking() {
  const requests = useRequests()
  const map = new Map<string, { total: number; supports: number; solved: number }>()
  for (const r of requests) {
    const m = map.get(r.neighborhood) ?? { total: 0, supports: 0, solved: 0 }
    m.total++
    m.supports += r.supportCount
    if (r.status === 'resolvida') m.solved++
    map.set(r.neighborhood, m)
  }
  const rows = [...map.entries()].map(([name, m]) => ({ name, ...m, score: m.total * 10 + m.supports })).sort((a, b) => b.score - a.score)
  const max = rows[0]?.score ?? 1
  return (
    <SubPage title="Ranking de bairros">
      <p className="muted">Pontuação = denúncias × 10 + apoios recebidos.</p>
      <ol className="ranking">
        {rows.map((r, i) => (
          <li key={r.name} className="card">
            <span className={`rank-pos p${i + 1}`}>{i + 1}º</span>
            <div className="rank-body">
              <strong>{r.name}</strong>
              <div className="bar"><i style={{ width: `${(r.score / max) * 100}%` }} /></div>
              <small className="muted">{r.total} denúncias · {r.supports} apoios · {r.solved} resolvidas</small>
            </div>
            <strong className="rank-score">{r.score}</strong>
          </li>
        ))}
      </ol>
    </SubPage>
  )
}

export function Achievements() {
  const requests = useRequests()
  const mine = requests.filter((r) => r.mine)
  const supports = requests.filter((r) => r.supported).length
  const comments = requests.reduce((s, r) => s + r.comments.filter((c) => c.mine).length, 0)
  const solved = mine.filter((r) => r.status === 'resolvida').length
  const hoods = new Set(mine.map((r) => r.neighborhood)).size
  const medals = [
    { name: 'Primeira denúncia', desc: 'Fez sua primeira denúncia', got: mine.length >= 1, progress: `${Math.min(mine.length, 1)}/1` },
    { name: 'Olho vivo', desc: 'Fez 5 denúncias', got: mine.length >= 5, progress: `${Math.min(mine.length, 5)}/5` },
    { name: 'Problema resolvido', desc: 'Teve uma denúncia resolvida', got: solved >= 1, progress: `${Math.min(solved, 1)}/1` },
    { name: 'Bom vizinho', desc: 'Apoiou 10 solicitações', got: supports >= 10, progress: `${Math.min(supports, 10)}/10` },
    { name: 'Voz ativa', desc: 'Comentou 3 vezes', got: comments >= 3, progress: `${Math.min(comments, 3)}/3` },
    { name: 'Explorador', desc: 'Denunciou em 3 bairros diferentes', got: hoods >= 3, progress: `${Math.min(hoods, 3)}/3` },
  ]
  return (
    <SubPage title="Conquistas">
      <p className="muted">{medals.filter((m) => m.got).length} de {medals.length} medalhas conquistadas</p>
      <div className="medals">
        {medals.map((m) => (
          <div key={m.name} className={`medal card ${m.got ? 'got' : ''}`}>
            <span className="medal-ico"><IconMedal size={30} /></span>
            <strong>{m.name}</strong>
            <small>{m.desc}</small>
            <small className="medal-prog">{m.got ? 'Conquistada' : m.progress}</small>
          </div>
        ))}
      </div>
    </SubPage>
  )
}
