import { Link, useNavigate } from 'react-router-dom'
import MapView from '../components/MapView'
import { IconBell, IconChart, IconChevron, IconHeart, IconHelp, IconMedal, IconPin, IconPlus, IconUserPlus } from '../components/Icons'
import { Logo, Photo } from '../components/ui'
import { CITY } from '../data/constants'
import type { Status } from '../data/types'
import { toggleLike, useCitizen, useRequests } from '../data/store'

/** Cores dos pinos no app do cidadão (visão simplificada dos status). */
export const citizenPin = (s: Status) => (s === 'recebida' ? '#d9302c' : s === 'resolvida' ? '#2f9e44' : '#f2b705')

export const PIN_LEGEND = [
  { label: 'Solicitado', color: citizenPin('recebida') },
  { label: 'Em andamento', color: citizenPin('em_andamento') },
  { label: 'Resolvido', color: citizenPin('resolvida') },
]

export default function Home() {
  const user = useCitizen()!
  const requests = useRequests()
  const navigate = useNavigate()
  const mine = requests.filter((r) => r.createdBy === user.id)
  const updates = mine.filter((r) => r.history.length > 1 && r.status !== 'recebida').length

  const invite = async () => {
    const data = { title: 'Zelix', text: 'Estou usando o Zelix para melhorar nossa cidade. Participe!', url: location.origin + location.pathname }
    if (navigator.share) await navigator.share(data).catch(() => {})
    else {
      await navigator.clipboard?.writeText(data.url)
      alert('Link copiado! Envie para seus amigos.')
    }
  }

  return (
    <div className="home">
      <header className="home-head">
        <div className="home-head-row">
          <span className="chip-loc">
            <IconPin size={16} /> Centro, {CITY.name}
          </span>
          <div className="home-head-actions">
            <button className="icon-btn light" aria-label="Ajuda" onClick={() => alert('Central de ajuda: relate problemas urbanos, acompanhe o andamento e apoie as solicitações da sua vizinhança.')}>
              <IconHelp size={24} />
            </button>
            <button className="icon-btn light bell" aria-label={`Notificações (${updates})`} onClick={() => navigate('/app/solicitacoes')}>
              <IconBell size={24} />
              {updates > 0 && <span className="dot-count">{updates}</span>}
            </button>
          </div>
        </div>
        <div className="home-head-row">
          <h1>Olá, {user.name.split(' ')[0]}!</h1>
          <span className="city-chip">Prefeitura de {CITY.name}</span>
        </div>
      </header>

      <section className="home-section">
        <h2 className="section-title blue">Acompanhe as solicitações</h2>
        <div className="home-map">
          <div className="legend-pill">
            {PIN_LEGEND.map((l) => (
              <span key={l.label}>
                <i style={{ background: l.color }} /> {l.label}
              </span>
            ))}
          </div>
          <MapView
            zoom={14}
            interactive={false}
            points={requests.slice(0, 40).map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: citizenPin(r.status) }))}
          />
          <button className="map-overlay-link" aria-label="Abrir mapa" onClick={() => navigate('/app/mapa')} />
          <button className="cta-report" onClick={() => navigate('/app/nova')}>
            <span className="cta-plus">
              <IconPlus size={22} strokeWidth={2.6} />
            </span>
            <span className="cta-text">
              <strong>Fazer uma reclamação</strong>
              <small>Relate um problema na sua região</small>
            </span>
            <IconChevron size={22} />
          </button>
        </div>
      </section>

      <section className="home-section">
        <div className="section-row">
          <h2 className="section-title">Suas solicitações</h2>
          <Link to="/app/solicitacoes" className="link small">ver todas</Link>
        </div>
        {mine.length === 0 ? (
          <div className="card empty-mini">
            Você ainda não fez nenhuma solicitação.{' '}
            <Link className="link" to="/app/nova">Fazer a primeira</Link>
          </div>
        ) : (
          <div className="hscroll">
            {mine.map((r) => (
              <article key={r.id} className="mini-card">
                <Photo src={r.photos[0]} category={r.category} className="mini-photo" alt={r.title} />
                <div className="mini-body">
                  <strong>{r.title}</strong>
                  <small className="muted ellipsis">{r.address} - {r.neighborhood}</small>
                  <div className="mini-actions">
                    <Link className="btn btn-primary btn-xs" to={`/app/solicitacao/${r.id}`}>Detalhes</Link>
                    <button className={`like ${r.likes.includes(user.id) ? 'on' : ''}`} onClick={() => toggleLike(r.id, user.id)}>
                      <IconHeart size={16} /> curtir
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="shortcuts">
          <Link to="/app/ranking" className="shortcut">
            <span className="sc-ico" style={{ background: '#1a5ce5' }}><IconChart size={22} /></span>
            <strong>Ranking de bairros</strong>
            <small>Ranking dos bairros mais participativos</small>
          </Link>
          <Link to="/app/conquistas" className="shortcut">
            <span className="sc-ico" style={{ background: '#5f3dc4' }}><IconMedal size={22} /></span>
            <strong>Conquistas</strong>
            <small>Veja suas medalhas</small>
          </Link>
          <button onClick={invite} className="shortcut">
            <span className="sc-ico" style={{ background: '#f2b705' }}><IconUserPlus size={22} /></span>
            <strong>Convidar amigos</strong>
            <small>Mais pessoas, mais impacto</small>
          </button>
        </div>
      </section>

      <section className="home-section">
        <div className="hscroll banners">
          <div className="banner banner-light">
            <Logo size={20} light={false} />
            <span className="banner-tag">Serviço em dia</span>
            <h3>Sua cidade funciona melhor!</h3>
            <p>Quando você relata, a prefeitura age. Obrigado por ajudar a construir uma {CITY.name} melhor!</p>
          </div>
          <div className="banner banner-dark">
            <Logo size={20} />
            <h3>Sua cidade, mais conectada</h3>
            <p>Aponte um problema. Acompanhe a solução. Faça parte da mudança.</p>
            <span className="banner-steps">Relate · Acompanhe · Transforme</span>
          </div>
        </div>
      </section>
    </div>
  )
}
