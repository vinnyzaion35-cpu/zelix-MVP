import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { StatusPreview } from './components/AuthLayout'
import { IconArrowRight, IconCamera, IconChart, IconCheck, IconChevronDown, IconClipboard, IconClock, IconEye, IconLayers, IconLock, IconMap, IconPin, IconThumb, IconTrash, IconUsers } from './components/Icons'
import { Logo } from './components/ui'
import { CITY } from './data/constants'

const GOV = [
  { icon: IconClipboard, title: 'Protocolo para cada pedido', text: 'Toda solicitação recebe um número (ZLX) e fica registrada com data, local exato e fotos.' },
  { icon: IconMap, title: 'Mapa das ocorrências', text: 'Veja onde os problemas se concentram e planeje as rotas das equipes por bairro.' },
  { icon: IconClock, title: 'Prioridades e prazos', text: 'Defina a urgência de cada caso e acompanhe o que está perto de vencer ou atrasado.' },
  { icon: IconUsers, title: 'Encaminhamento às equipes', text: 'Cada pedido vai para a secretaria certa, com responsável e histórico de cada etapa.' },
  { icon: IconChart, title: 'Indicadores e relatórios', text: 'Tempo médio de resolução, demandas por categoria e por bairro, com exportação em CSV.' },
  { icon: IconEye, title: 'Transparência para o morador', text: 'O cidadão acompanha o andamento e recebe a confirmação do serviço concluído, com fotos.' },
]

const FAQ = [
  { q: 'Quanto custa para o cidadão?', a: 'Nada. O uso pelo morador é gratuito: basta criar uma conta com e-mail e senha.' },
  { q: 'Preciso instalar algum aplicativo?', a: 'Não. O Zelix funciona direto no navegador do celular ou do computador. Se quiser, você pode adicionar um atalho na tela inicial do celular, como um app.' },
  { q: 'Que tipo de problema posso registrar?', a: 'Buracos na rua, iluminação pública, lixo acumulado, calçadas danificadas, esgoto, poda de árvores e outros problemas de zeladoria urbana.' },
  { q: 'Como acompanho minha solicitação?', a: 'Em "Solicitações" você vê cada etapa: publicada, em análise, em andamento e resolvida. Quando o serviço é concluído, aparece o registro com fotos.' },
  { q: 'Meus dados ficam protegidos?', a: 'Sim. Outros moradores veem apenas o problema, o local e o seu primeiro nome. Seu e-mail e sua senha não são exibidos, e os dados são tratados conforme a LGPD.' },
]

/** O site usa rotas com #, então os links internos rolam a página em vez de mudar o endereço. */
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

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
            <Link to="/app/cadastro" className="btn btn-primary btn-lg">Fazer uma solicitação <IconArrowRight size={20} /></Link>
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
          <StatusPreview className="lp-p1" title="Lâmpada queimada" place="Maravilha · ZLX-24012" step={3} tone="green" icon={IconCheck} />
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
          <p>Registre problemas, apoie as solicitações do seu bairro e acompanhe o andamento pelo celular.</p>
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

      <section className="lp-section lp-gov" id="prefeitura">
        <span className="lp-eyebrow">Para a gestão pública</span>
        <h2>Tudo o que a prefeitura precisa para cuidar da cidade</h2>
        <p className="lp-lead">Um só lugar para receber, organizar e responder as demandas de zeladoria, com informação confiável para decidir.</p>
        <ul className="lp-feats">
          {GOV.map((g) => (
            <li key={g.title}>
              <span className="lp-feat-ico"><g.icon size={22} /></span>
              <strong>{g.title}</strong>
              <p>{g.text}</p>
            </li>
          ))}
        </ul>
        <p className="lp-secure"><IconLock size={16} /> Acesso por perfil, dados criptografados e conformidade com a LGPD.</p>
      </section>

      <section className="lp-section lp-faq" id="duvidas">
        <span className="lp-eyebrow">Dúvidas frequentes</span>
        <h2>Perguntas frequentes</h2>
        <div className="lp-faq-list">
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}<IconChevronDown size={20} /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="lp-cta-band">
        <div>
          <h2>Viu um problema na sua rua?</h2>
          <p>Registre em menos de um minuto e acompanhe até a solução.</p>
        </div>
        <Link to="/app/cadastro" className="btn btn-lg lp-btn-light">Fazer uma solicitação <IconArrowRight size={20} /></Link>
      </section>

      <footer className="lp-foot">
        <div className="lp-foot-brand">
          <Logo size={28} light={false} />
          <p>Plataforma de zeladoria urbana: o cidadão registra, a prefeitura resolve e todos acompanham.</p>
        </div>
        <nav className="lp-foot-col" aria-label="Cidadão">
          <strong>Cidadão</strong>
          <Link to="/app/cadastro">Criar conta</Link>
          <Link to="/app/login">Entrar</Link>
          <Link to="/app/mapa">Mapa da cidade</Link>
        </nav>
        <nav className="lp-foot-col" aria-label="Prefeitura">
          <strong>Prefeitura</strong>
          <Link to="/admin/login">Acessar o painel</Link>
          <button type="button" onClick={() => scrollTo('prefeitura')}>Recursos</button>
          <button type="button" onClick={() => scrollTo('duvidas')}>Dúvidas frequentes</button>
        </nav>
        <div className="lp-foot-bottom">
          <span>© {new Date().getFullYear()} Zelix · {CITY.name} · {CITY.uf}</span>
          <span>Seus dados são protegidos conforme a LGPD.</span>
        </div>
      </footer>
    </div>
  )
}
