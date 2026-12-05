import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ageDays, relative } from '../components/format'
import { CategoryIcon, IconAlert, IconArrowRight, IconCheck, IconClock, IconDownload, IconInbox, IconPulse } from '../components/Icons'
import { PriorityBadge } from '../components/ui'
import { CATEGORIES, STATUS, STATUS_FLOW } from '../data/constants'
import { useAdmin, useAdminRequests } from '../data/store'
import type { CategoryId } from '../data/types'
import { HBars, Spark, VolumeChart } from './charts'
import { exportCsv } from './export'
import { DAY, avg, dailySeries, fmtDays, isLate, isOpen, pct, recentActivity, resolutionDays, resolvedAt, sla, teamStats } from './metrics'

const PERIODS = [7, 30, 90]

export function Delta({ now, before, invert }: { now: number; before: number; invert?: boolean }) {
  if (!before && !now) return <span className="ad-delta flat">sem variação</span>
  if (!before) return <span className="ad-delta flat">sem base anterior</span>
  const d = Math.round(((now - before) / before) * 100)
  const good = invert ? d < 0 : d > 0
  return (
    <span className={`ad-delta ${d === 0 ? 'flat' : good ? 'up' : 'down'}`}>
      {d > 0 ? '▲' : d < 0 ? '▼' : '•'} {Math.abs(d)}% <small>vs. período anterior</small>
    </span>
  )
}

export default function Overview() {
  const all = useAdminRequests()
  const admin = useAdmin()!
  const [days, setDays] = useState(30)

  const since = Date.now() - days * DAY
  const prevSince = since - days * DAY
  const created = all.filter((r) => new Date(r.createdAt).getTime() >= since)
  const createdPrev = all.filter((r) => {
    const t = new Date(r.createdAt).getTime()
    return t >= prevSince && t < since
  })
  const solved = all.filter((r) => (resolvedAt(r) ?? 0) >= since)
  const solvedPrev = all.filter((r) => {
    const t = resolvedAt(r) ?? 0
    return t >= prevSince && t < since
  })
  const open = all.filter(isOpen)
  const late = open.filter(isLate)
  const unassigned = open.filter((r) => !r.responsible)
  const avgNow = avg(solved.map((r) => resolutionDays(r)!).filter((x) => x != null))
  const avgPrev = avg(solvedPrev.map((r) => resolutionDays(r)!).filter((x) => x != null))
  const series = dailySeries(all, days)
  const spark = dailySeries(all, 14)

  const attention = open
    .filter((r) => isLate(r) || r.priority === 'critica' || sla(r).state === 'due')
    .sort((a, b) => {
      const sa = sla(a)
      const sb = sla(b)
      const score = (s: ReturnType<typeof sla>) => (s.state === 'late' ? 1000 + s.days : s.state === 'due' ? 500 - s.days : 0)
      return score(sb) - score(sa) || ageDays(b.createdAt) - ageDays(a.createdAt)
    })
    .slice(0, 6)

  const statusRows = STATUS_FLOW.filter((s) => s !== 'resolvida').map((s) => ({
    key: s,
    label: STATUS[s].label,
    value: open.filter((r) => r.status === s).length,
    to: `/admin/solicitacoes?status=${s}`,
  }))
  const catRows = (Object.keys(CATEGORIES) as CategoryId[])
    .map((c) => ({
      key: c,
      label: (
        <>
          <span className="ad-cat-ico" style={{ '--c': CATEGORIES[c].color } as React.CSSProperties}><CategoryIcon id={c} size={12} /></span>
          {CATEGORIES[c].area}
        </>
      ),
      value: open.filter((r) => r.category === c).length,
      to: `/admin/solicitacoes?cat=${c}`,
    }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value)
  const hoods = new Map<string, number>()
  open.forEach((r) => hoods.set(r.neighborhood, (hoods.get(r.neighborhood) ?? 0) + 1))
  const hoodRows = [...hoods.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([h, n]) => ({ key: h, label: h, value: n, to: `/admin/solicitacoes?bairro=${encodeURIComponent(h)}` }))
  const teams = teamStats(all, since).sort((a, b) => b.open - a.open)
  const activity = recentActivity(all, 8)

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const todayRaw = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1)

  return (
    <main className="ad-page">
      <header className="ad-head">
        <div>
          <p className="ad-eyebrow">{today}</p>
          <h1>
            {greet}, {admin.name.split(' ')[0]}
          </h1>
          <p className="ad-head-sub">
            {open.length} demandas em aberto · <span className={late.length ? 'txt-red' : ''}>{late.length} fora do prazo</span> · {unassigned.length} sem equipe atribuída
          </p>
        </div>
        <div className="ad-head-actions">
          <div className="ad-seg" role="group" aria-label="Período">
            {PERIODS.map((p) => (
              <button key={p} className={days === p ? 'on' : ''} onClick={() => setDays(p)} aria-pressed={days === p}>
                {p} dias
              </button>
            ))}
          </div>
          <button className="ad-btn" onClick={() => exportCsv(created, `zelix-${days}d.csv`)}>
            <IconDownload size={17} /> Exportar
          </button>
          <Link to="/admin/triagem" className="ad-btn primary">
            <IconInbox size={17} /> Triagem
          </Link>
        </div>
      </header>

      <section className="ad-kpis">
        <Link to="/admin/solicitacoes" className="ad-kpi">
          <span className="ad-kpi-label"><i className="ki blue"><IconPulse size={16} /></i> Novas no período</span>
          <div className="ad-kpi-row">
            <strong>{created.length}</strong>
            <Spark values={spark.map((x) => x.novas)} />
          </div>
          <Delta now={created.length} before={createdPrev.length} invert />
        </Link>
        <Link to="/admin/solicitacoes" className="ad-kpi">
          <span className="ad-kpi-label"><i className="ki indigo"><IconClock size={16} /></i> Em aberto</span>
          <div className="ad-kpi-row"><strong>{open.length}</strong></div>
          <span className="ad-kpi-foot">{unassigned.length} sem equipe · {open.filter((r) => r.status === 'em_andamento').length} em campo</span>
        </Link>
        <Link to="/admin/solicitacoes?atraso=1" className={`ad-kpi ${late.length ? 'alert' : ''}`}>
          <span className="ad-kpi-label"><i className="ki red"><IconAlert size={16} /></i> Fora do prazo</span>
          <div className="ad-kpi-row"><strong>{late.length}</strong></div>
          <span className="ad-kpi-foot">{late.filter((r) => r.priority === 'critica').length} críticas · {pct(late.length, open.length)}% do aberto</span>
        </Link>
        <Link to="/admin/solicitacoes?status=resolvida" className="ad-kpi">
          <span className="ad-kpi-label"><i className="ki green"><IconCheck size={16} /></i> Resolvidas no período</span>
          <div className="ad-kpi-row">
            <strong>{solved.length}</strong>
            <Spark values={spark.map((x) => x.resolvidas)} />
          </div>
          <Delta now={solved.length} before={solvedPrev.length} />
        </Link>
        <Link to="/admin/relatorios" className="ad-kpi">
          <span className="ad-kpi-label"><i className="ki gray"><IconClock size={16} /></i> Tempo médio de resolução</span>
          <div className="ad-kpi-row"><strong className="sm">{fmtDays(avgNow)}</strong></div>
          {avgNow != null && avgPrev != null ? <Delta now={avgNow} before={avgPrev} invert /> : <span className="ad-kpi-foot">das resolvidas no período</span>}
        </Link>
      </section>

      <section className="ad-grid g-2-1">
        <div className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Entrada x resolução</h2>
              <p>Solicitações novas e resolvidas por dia, últimos {days} dias</p>
            </div>
          </div>
          <VolumeChart rows={series} />
        </div>
        <div className="ad-card">
          <div className="ad-card-head">
            <div>
              <h2>Precisa de atenção</h2>
              <p>Atrasadas, vencendo ou críticas</p>
            </div>
            <Link to="/admin/solicitacoes?atraso=1" className="ad-link">Ver todas <IconArrowRight size={14} /></Link>
          </div>
          {attention.length === 0 ? (
            <div className="ad-empty"><IconCheck size={22} /> Nenhuma demanda crítica ou atrasada. Bom trabalho!</div>
          ) : (
            <ul className="ad-attn">
              {attention.map((r) => {
                const s = sla(r)
                return (
                  <li key={r.id}>
                    <Link to={`/admin/solicitacoes/${r.id}`}>
                      <span className="ad-cat-ico lg" style={{ '--c': CATEGORIES[r.category].color } as React.CSSProperties}><CategoryIcon id={r.category} size={15} /></span>
                      <span className="ad-attn-main">
                        <strong>{r.title}</strong>
                        <small>{r.id} · {r.neighborhood}</small>
                      </span>
                      <span className="ad-attn-side">
                        <span className={`ad-sla ${s.state}`}>{s.label}</span>
                        <PriorityBadge priority={r.priority} />
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="ad-grid g-3">
        <div className="ad-card">
          <div className="ad-card-head"><div><h2>Abertas por etapa</h2><p>Onde as demandas estão paradas</p></div></div>
          <HBars rows={statusRows} />
        </div>
        <div className="ad-card">
          <div className="ad-card-head"><div><h2>Abertas por categoria</h2><p>Tipos de problema mais frequentes</p></div></div>
          {catRows.length ? <HBars rows={catRows} /> : <div className="ad-empty">Sem demandas em aberto.</div>}
        </div>
        <div className="ad-card">
          <div className="ad-card-head"><div><h2>Bairros com mais demandas</h2><p>Em aberto, por bairro</p></div></div>
          {hoodRows.length ? <HBars rows={hoodRows} /> : <div className="ad-empty">Sem demandas em aberto.</div>}
        </div>
      </section>

      <section className="ad-grid g-1-1">
        <div className="ad-card">
          <div className="ad-card-head">
            <div><h2>Carga das equipes</h2><p>Abertas por equipe responsável</p></div>
            <Link to="/admin/equipes" className="ad-link">Detalhes <IconArrowRight size={14} /></Link>
          </div>
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Equipe</th><th className="num">Abertas</th><th className="num">Atrasadas</th><th className="num">Resolvidas</th></tr>
              </thead>
              <tbody>
                {teams.map((t) => (
                  <tr key={t.team}>
                    <td><Link to={`/admin/solicitacoes?resp=${encodeURIComponent(t.team)}`} className="ad-row-link">{t.team}</Link></td>
                    <td className="num">{t.open}</td>
                    <td className={`num ${t.late ? 'txt-red' : ''}`}>{t.late}</td>
                    <td className="num">{t.solved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="ad-card">
          <div className="ad-card-head"><div><h2>Atividade recente</h2><p>Últimas movimentações registradas</p></div></div>
          {activity.length === 0 ? (
            <div className="ad-empty">Nenhuma atividade ainda.</div>
          ) : (
            <ol className="ad-feed">
              {activity.map(({ r, h }) => (
                <li key={`${r.id}-${h.id}`} className={h.internal ? 'internal' : ''}>
                  <span className="ad-feed-dot" />
                  <div>
                    <Link to={`/admin/solicitacoes/${r.id}`}>
                      <strong>{h.title}</strong> <span className="muted">· {r.id}</span>
                    </Link>
                    <small>
                      {h.author} · {relative(h.at)}
                      {h.internal && <em className="ad-tag">interno</em>}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </main>
  )
}
