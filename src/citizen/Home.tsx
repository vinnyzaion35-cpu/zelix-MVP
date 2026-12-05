import { Link, useNavigate } from 'react-router-dom'
import MapView from '../components/MapView'
import { IconBell, IconCamera, IconCheck, IconChevron, IconClock, IconDoc, IconHelp, IconMap, IconPin, IconPlus } from '../components/Icons'
import { Logo, Photo, StatusBadge } from '../components/ui'
import { CITY } from '../data/constants'
import type { Status } from '../data/types'
import { InstallPrompt } from '../pwa/InstallApp'
import { useCitizen, useRequests } from '../data/store'

/** Cores dos pinos no app do cidadão (visão simplificada dos status). */
export const citizenPin = (s: Status) => (s === 'recebida' ? '#d9302c' : s === 'resolvida' ? '#2f9e44' : '#f2b705')

export const PIN_LEGEND = [
  { label: 'Solicitado', color: citizenPin('recebida') },
  { label: 'Em andamento', color: citizenPin('em_andamento') },
  { label: 'Resolvido', color: citizenPin('resolvida') },
]

const STEPS = [
  { icon: IconCamera, title: 'Relate', text: 'Foto, local e uma breve descrição do problema.' },
  { icon: IconClock, title: 'Acompanhe', text: 'Veja cada etapa do atendimento da prefeitura.' },
  { icon: IconCheck, title: 'Resolvido', text: 'Você é avisado quando o problema for solucionado.' },
]

export default function Home() {
  const user = useCitizen()!
  const requests = useRequests()
  const navigate = useNavigate()
  const mine = requests.filter((r) => r.mine)
  const updates = mine.filter((r) => r.history.length > 1 && r.status !== 'recebida').length
  const resolved = mine.filter((r) => r.status === 'resolvida').length
  const open = mine.length - resolved
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'

  return (
    <div className="home">
      <header className="home-hero">
        <div className="home-hero-top">
          <span className="home-logo"><Logo size={26} /></span>
          <div className="home-head-actions">
            <span className="chip-loc">
              <IconPin size={15} /> {CITY.name}
            </span>
            <button
              className="icon-btn light"
              aria-label="Ajuda"
              onClick={() => alert('Central de ajuda: relate problemas urbanos, acompanhe o andamento e apoie as solicitações da sua vizinhança.')}
            >
              <IconHelp size={22} />
            </button>
            <button className="icon-btn light bell" aria-label={`Notificações (${updates})`} onClick={() => navigate('/app/solicitacoes')}>
              <IconBell size={22} />
              {updates > 0 && <span className="dot-count">{updates}</span>}
            </button>
          </div>
        </div>
        <div className="home-hero-text">
          <p className="home-hero-kicker">{greeting},</p>
          <h1>{user.name.split(' ')[0]}</h1>
          <p className="home-hero-sub">Viu algum problema na cidade? Relate em menos de um minuto.</p>
        </div>
        <div className="home-stats" role="list">
          <div role="listitem"><strong>{mine.length}</strong><span>Enviadas</span></div>
          <div role="listitem"><strong>{open}</strong><span>Em aberto</span></div>
          <div role="listitem"><strong>{resolved}</strong><span>Resolvidas</span></div>
        </div>
      </header>

      <InstallPrompt />
      <div className="home-main">
        <button className="home-cta" onClick={() => navigate('/app/nova')}>
          <span className="home-cta-ico">
            <IconPlus size={26} strokeWidth={2.6} />
          </span>
          <span className="home-cta-text">
            <strong>Fazer uma reclamação</strong>
            <small>Buraco, iluminação, lixo, calçada e mais</small>
          </span>
          <IconChevron size={22} />
        </button>

        <section className="home-card">
          <div className="home-card-head">
            <h2>Mapa da cidade</h2>
            <Link to="/app/mapa" className="home-link">
              <IconMap size={16} /> Abrir mapa
            </Link>
          </div>
          <div className="home-map">
            <MapView
              zoom={14}
              interactive={false}
              points={requests.slice(0, 40).map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: citizenPin(r.status) }))}
            />
            <button className="map-overlay-link" aria-label="Abrir mapa" onClick={() => navigate('/app/mapa')} />
          </div>
          <div className="home-legend">
            {PIN_LEGEND.map((l) => (
              <span key={l.label}>
                <i style={{ background: l.color }} /> {l.label}
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="home-side">
        <section className="home-card">
          <div className="home-card-head">
            <h2>Suas solicitações</h2>
            {mine.length > 0 && (
              <Link to="/app/solicitacoes" className="home-link">
                Ver todas <IconChevron size={15} />
              </Link>
            )}
          </div>
          {mine.length === 0 ? (
            <div className="home-empty">
              <span className="home-empty-ico">
                <IconDoc size={26} />
              </span>
              <strong>Nenhuma solicitação ainda</strong>
              <p>Quando você relatar um problema, ele aparece aqui com o andamento.</p>
              <Link className="btn btn-primary" to="/app/nova">
                Fazer a primeira
              </Link>
            </div>
          ) : (
            <ul className="hreq-list">
              {mine.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link to={`/app/solicitacao/${r.id}`} className="hreq-row">
                    <Photo src={r.photos[0]} category={r.category} className="hreq-thumb" alt="" />
                    <span className="hreq-info">
                      <strong className="ellipsis">{r.title}</strong>
                      <small className="ellipsis">
                        {r.address}
                        {r.neighborhood ? ` · ${r.neighborhood}` : ''}
                      </small>
                      <StatusBadge status={r.status} audience="citizen" />
                    </span>
                    <IconChevron size={18} className="hreq-chev" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="home-card home-how">
          <h2>Como funciona</h2>
          <ol className="how-list">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <span className="how-ico">
                  <Icon size={20} />
                </span>
                <span>
                  <strong>
                    {i + 1}. {title}
                  </strong>
                  <small>{text}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
