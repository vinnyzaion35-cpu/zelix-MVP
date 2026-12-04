import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { compressImage, relative } from '../components/format'
import { IconArrowLeft, IconArrowRight, IconChat, IconGear, IconHeart, IconLogout, IconMedal, IconPencil, IconRefresh } from '../components/Icons'
import { Avatar, EmptyState } from '../components/ui'
import { CITY } from '../data/constants'
import { logoutCitizen, resetDemo, updateCitizen, useCitizen, useRequests } from '../data/store'
import { RequestCard } from './History'

export default function Profile() {
  const user = useCitizen()!
  const requests = useRequests()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user.name)

  const mine = requests.filter((r) => r.createdBy === user.id)
  const supportsGiven = requests.filter((r) => r.supporters.includes(user.id)).length
  const likesReceived = mine.reduce((s, r) => s + r.likes.length, 0)

  const changePhoto = async (f?: File) => {
    if (f) updateCitizen({ avatar: await compressImage(f, 300) })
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
          {editing && <input type="file" accept="image/*" hidden onChange={(e) => changePhoto(e.target.files?.[0])} />}
          {editing && <span className="avatar-edit">Trocar foto</span>}
        </label>
        {editing ? (
          <form
            className="name-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim().length >= 3) updateCitizen({ name: name.trim() })
              setEditing(false)
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome" />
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
          onClick={() => {
            logoutCitizen()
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
  const navigate = useNavigate()

  if (section === 'apoios') {
    const list = requests.filter((r) => r.supporters.includes(user.id))
    return (
      <SubPage title="Apoios dados">
        {list.length === 0 ? <EmptyState title="Você ainda não apoiou nenhuma solicitação">Apoie solicitações no mapa ou no histórico da cidade.</EmptyState> : list.map((r) => <RequestCard key={r.id} r={r} />)}
      </SubPage>
    )
  }
  if (section === 'comentarios') {
    const list = requests.flatMap((r) => r.comments.filter((c) => c.author === user.name).map((c) => ({ c, r })))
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
      <button
        className="btn btn-outline btn-block"
        onClick={() => {
          if (confirm('Restaurar os dados de demonstração? Suas denúncias de teste serão apagadas.')) {
            resetDemo()
            navigate('/app')
          }
        }}
      >
        <IconRefresh size={18} /> Restaurar dados de demonstração
      </button>
    </SubPage>
  )
}

export function Ranking() {
  const requests = useRequests()
  const map = new Map<string, { total: number; supports: number; solved: number }>()
  for (const r of requests) {
    const m = map.get(r.neighborhood) ?? { total: 0, supports: 0, solved: 0 }
    m.total++
    m.supports += r.supporters.length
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
  const user = useCitizen()!
  const requests = useRequests()
  const mine = requests.filter((r) => r.createdBy === user.id)
  const supports = requests.filter((r) => r.supporters.includes(user.id)).length
  const comments = requests.reduce((s, r) => s + r.comments.filter((c) => c.author === user.name).length, 0)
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
