import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { StatusPreview } from './components/AuthLayout'
import { IconArrowRight, IconCamera, IconChart, IconCheck, IconClock, IconLayers, IconMap, IconPin, IconThumb, IconTrash } from './components/Icons'
import { Logo } from './components/ui'
import { CITY } from './data/constants'

const STEPS = [
  { icon: IconCamera, title: 'Fotografe e marque no mapa', text: 'Escolha a categoria, tire uma foto e aponte o local exato. Leva menos de um minuto.' },
  { icon: IconLayers, title: 'A prefeitura organiza', text: 'A equipe responsável recebe, define a prioridade e encaminha para quem resolve.' },
  { icon: IconCheck, title: 'Acompanhe até a solução', text: 'Você vê cada etapa e recebe o registro do serviço concluído, com fotos.' },
]

/**
 * Inclina os cartões do topo em 3D seguindo o mouse (efeito parallax).
 * Só em mouse/trackpad e quando o usuário não pediu menos animação.
 */
function useTilt() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let tx = 0, ty = 0, x = 0, y = 0
    const loop = () => {
      // suaviza o movimento até a posição alvo
      x += (tx - x) * 0.08
      y += (ty - y) * 0.08
      el.style.setProperty('--mx', x.toFixed(4))
      el.style.setProperty('--my', y.toFixed(4))
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(loop) : 0
    }
    const kick = () => { if (!frame) frame = requestAnimationFrame(loop) }
    const hero = el.closest('.lp-hero') as HTMLElement
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2
      kick()
    }
    const onLeave = () => { tx = 0; ty = 0; kick() }
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}

export default function Landing() {
  const artRef = useTilt()
  return (
    <div className="lp">
      <header className="lp-top">
        <Logo size={34} />
        <nav>
          <Link to="/admin/login" className="lp-link">Sou da prefeitura</Link>
          <Link to="/app/login" className="btn lp-btn-light">Entrar</Link>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <span className="auth-kicker">Prefeitura de {CITY.name} · {CITY.uf}</span>
          <h1>Sua cidade, mais conectada.</h1>
          <p>Viu um buraco, lixo acumulado ou uma lâmpada queimada? Avise a prefeitura pelo Zelix e acompanhe cada passo até a solução.</p>
          <div className="lp-cta">
            <Link to="/app/cadastro" className="btn btn-primary btn-lg">Fazer uma denúncia <IconArrowRight size={20} /></Link>
            <Link to="/app/login" className="btn btn-lg lp-btn-ghost">Já tenho conta</Link>
          </div>
          <ul className="lp-trust">
            <li><IconCheck size={16} strokeWidth={2.6} /> Gratuito</li>
            <li><IconCheck size={16} strokeWidth={2.6} /> Funciona no celular</li>
            <li><IconCheck size={16} strokeWidth={2.6} /> Dados protegidos (LGPD)</li>
          </ul>
        </div>
        <div className="lp-hero-art" aria-hidden ref={artRef}>
          <span className="lp-glow" />
          <StatusPreview className="lp-p1" title="Lâmpada queimada" place="Maravilha · ZLX-24012" step={3} tone="green" icon={IconClock} />
          <StatusPreview className="lp-p2" />
          <StatusPreview className="lp-p3" title="Lixo acumulado" place="Vila Betânia · ZLX-24031" step={1} tone="blue" icon={IconTrash} />
        </div>
      </section>

      <section className="lp-section">
        <h2>Como funciona</h2>
        <ol className="lp-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="lp-step-ico"><s.icon size={24} /></span>
              <span className="lp-step-n">{i + 1}</span>
              <strong>{s.title}</strong>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="lp-section lp-audience">
        <Link to="/app" className="lp-card">
          <span className="lp-card-ico"><IconPin size={26} /></span>
          <strong>Para o cidadão</strong>
          <p>Denuncie problemas, apoie as denúncias do seu bairro e acompanhe o andamento pelo celular.</p>
          <ul>
            <li><IconThumb size={16} /> Apoios e comentários</li>
            <li><IconMap size={16} /> Mapa da cidade</li>
          </ul>
          <span className="link">Acessar o app <IconArrowRight size={18} /></span>
        </Link>
        <Link to="/admin" className="lp-card lp-card-dark">
          <span className="lp-card-ico"><IconChart size={26} /></span>
          <strong>Para a prefeitura</strong>
          <p>Painel com indicadores, prazos, mapa das ocorrências e registro da resolução com fotos.</p>
          <ul>
            <li><IconLayers size={16} /> Prioridade e encaminhamento</li>
            <li><IconChart size={16} /> Relatórios em CSV</li>
          </ul>
          <span className="link">Acessar o painel <IconArrowRight size={18} /></span>
        </Link>
      </section>

      <footer className="lp-foot">
        <Logo size={26} light={false} />
        <span>Prefeitura de {CITY.name} · {CITY.uf}</span>
        <span>Seus dados são protegidos conforme a LGPD.</span>
      </footer>
    </div>
  )
}
