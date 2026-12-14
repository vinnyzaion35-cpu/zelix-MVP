import { Link } from 'react-router-dom'
import { CITY } from '../data/constants'
import { IconChart, IconCheck, IconClock, IconLayers, IconMap, IconPin, IconThumb } from './Icons'
import { Logo } from './ui'

type Variant = 'citizen' | 'admin'

const COPY = {
  citizen: {
    kicker: 'App do cidadão',
    headline: 'Sua cidade, mais conectada.',
    text: 'Aponte um problema da rua em poucos toques e acompanhe cada passo até a solução.',
    features: [
      { icon: IconPin, title: 'Denuncie em segundos', text: 'Foto, local no mapa e pronto.' },
      { icon: IconClock, title: 'Acompanhe o andamento', text: 'Veja quando a prefeitura analisa, encaminha e resolve.' },
      { icon: IconThumb, title: 'Apoie seu bairro', text: 'Reforce as solicitações que também afetam você.' },
    ],
  },
  admin: {
    kicker: 'Painel da prefeitura',
    headline: 'Gestão urbana com transparência.',
    text: `Receba, organize e resolva as solicitações dos cidadãos de ${CITY.name}.`,
    features: [
      { icon: IconChart, title: 'Indicadores em tempo real', text: 'Prazos, atrasos e demandas por bairro.' },
      { icon: IconLayers, title: 'Organize e encaminhe', text: 'Prioridade, equipe responsável e histórico.' },
      { icon: IconMap, title: 'Mapa das ocorrências', text: 'Veja onde estão os problemas da cidade.' },
    ],
  },
} as const

export function AuthLayout({ variant = 'citizen', title, subtitle, children }: { variant?: Variant; title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  const c = COPY[variant]
  return (
    <div className={`auth auth-${variant}`}>
      <aside className="auth-brand">
        <Link to="/" className="auth-logo" aria-label="Zelix, página inicial">
          <Logo size={40} sub={variant === 'admin' ? 'Prefeituras' : undefined} />
        </Link>
        <div className="auth-pitch">
          <span className="auth-kicker">{c.kicker}</span>
          <h2>{c.headline}</h2>
          <p>{c.text}</p>
          <ul className="auth-features">
            {c.features.map((f) => (
              <li key={f.title}>
                <span className="auth-feat-ico"><f.icon size={20} /></span>
                <span>
                  <strong>{f.title}</strong>
                  <small>{f.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <StatusPreview className="auth-preview" />
        <small className="auth-city">Prefeitura de {CITY.name} · {CITY.uf}</small>
      </aside>
      <main className="auth-main">
        <div className="auth-panel">
          <h1>{title}</h1>
          {subtitle && <p className="auth-sub">{subtitle}</p>}
          {children}
        </div>
        <p className="auth-legal">Seus dados são protegidos conforme a LGPD.</p>
      </main>
    </div>
  )
}

const STEPS = ['Recebida', 'Encaminhada', 'Em andamento', 'Resolvida']

/** Cartão ilustrativo de uma solicitação e suas etapas (decorativo). */
export function StatusPreview({ className = '', title = 'Buraco na rua', place = 'Centro · ZLX-24001', step = 2, icon: Icon = IconPin, tone = 'red' }: { className?: string; title?: string; place?: string; step?: number; icon?: typeof IconPin; tone?: 'red' | 'green' | 'blue' | 'orange' }) {
  const done = step >= STEPS.length - 1
  return (
    <div className={`preview-card ${className}`} aria-hidden>
      <div className="ap-head">
        <span className={`ap-ico tone-${tone}`}><Icon size={18} /></span>
        <span className="ap-title">
          <strong>{title}</strong>
          <small>{place}</small>
        </span>
        <span className={`ap-badge ${done ? 'ok' : ''}`}>{STEPS[step]}</span>
      </div>
      <ol className="ap-steps">
        {STEPS.map((label, i) => (
          <li key={label} className={i < step || (done && i === step) ? 'done' : i === step ? 'now' : ''} style={{ '--i': i } as React.CSSProperties}>
            <i>{(i < step || (done && i === step)) && <IconCheck size={11} strokeWidth={3} />}</i>
            {label}
          </li>
        ))}
      </ol>
    </div>
  )
}
