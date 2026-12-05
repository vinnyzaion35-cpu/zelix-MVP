import { Link } from 'react-router-dom'
import { CategoryIcon, IconArrowRight, IconUsers } from '../components/Icons'
import { CATEGORIES } from '../data/constants'
import { useAdminRequests } from '../data/store'
import { DAY, fmtDays, pct, teamStats } from './metrics'

export default function Teams() {
  const all = useAdminRequests()
  const teams = teamStats(all, Date.now() - 30 * DAY).sort((a, b) => b.open - a.open)
  const totalOpen = teams.reduce((s, t) => s + t.open, 0)

  return (
    <main className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Equipes</h1>
          <p className="ad-head-sub">Carga de trabalho de cada equipe. Demandas sem equipe atribuída contam para a equipe padrão da categoria.</p>
        </div>
      </header>

      <section className="ad-teams">
        {teams.map((t) => (
          <article key={t.team} className="ad-card ad-team">
            <div className="ad-team-head">
              <span className="ad-team-ico"><IconUsers size={20} /></span>
              <div>
                <h2>{t.team}</h2>
                <div className="ad-team-cats">
                  {t.categories.map((c) => (
                    <span key={c} className="ad-chip" style={{ '--c': CATEGORIES[c].color } as React.CSSProperties}><CategoryIcon id={c} size={11} /> {CATEGORIES[c].area}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="ad-team-load">
              <div className="ad-team-load-top">
                <span>Participação no total em aberto</span>
                <strong>{pct(t.open, totalOpen)}%</strong>
              </div>
              <span className="hb-track"><i style={{ width: `${pct(t.open, totalOpen)}%` }} /></span>
            </div>
            <dl className="ad-team-stats">
              <div><dt>Em aberto</dt><dd>{t.open}</dd></div>
              <div><dt>Em campo</dt><dd>{t.progress}</dd></div>
              <div className={t.late ? 'bad' : ''}><dt>Atrasadas</dt><dd>{t.late}</dd></div>
              <div><dt>Resolvidas (30d)</dt><dd>{t.solved}</dd></div>
              <div><dt>Tempo médio</dt><dd className="sm">{fmtDays(t.avgDays)}</dd></div>
              <div><dt>Sem atribuição</dt><dd>{t.unassigned}</dd></div>
            </dl>
            <Link to={`/admin/solicitacoes?resp=${encodeURIComponent(t.team)}`} className="ad-link">
              Ver demandas atribuídas <IconArrowRight size={14} />
            </Link>
          </article>
        ))}
      </section>
    </main>
  )
}
