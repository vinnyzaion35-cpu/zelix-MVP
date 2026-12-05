import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ageDays } from '../components/format'
import { StatusBadge } from '../components/ui'
import { CATEGORIES, PRIORITY, SLA_DAYS } from '../data/constants'
import { useAdminRequests as useRequests } from '../data/store'
import type { CategoryId, Request } from '../data/types'
import { exportCsv } from './export'
import { isLate } from './filters'

const DAY = 86_400_000
const PERIODS = [7, 30, 90]


function LineChart({ list, days }: { list: Request[]; days: number }) {
  const W = 480
  const H = 230
  const pad = { l: 36, r: 10, t: 10, b: 26 }
  const start = Date.now() - days * DAY
  const buckets = Math.min(days, 30)
  const step = (days * DAY) / buckets
  const series = useMemo(() => {
    const total: number[] = []
    const open: number[] = []
    const solved: number[] = []
    for (let i = 1; i <= buckets; i++) {
      const t = start + i * step
      const upTo = list.filter((r) => new Date(r.createdAt).getTime() <= t)
      total.push(upTo.length)
      const res = upTo.filter((r) => {
        if (r.status !== 'resolvida') return false
        const h = r.history.find((x) => x.title === 'Solicitação resolvida')
        return h ? new Date(h.at).getTime() <= t : true
      }).length
      solved.push(res)
      open.push(upTo.length - res)
    }
    return { total, open, solved }
  }, [list, days]) // eslint-disable-line react-hooks/exhaustive-deps

  const max = Math.max(5, ...series.total)
  const niceMax = Math.ceil(max / 5) * 5
  const x = (i: number) => pad.l + (i / (buckets - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => H - pad.b - (v / niceMax) * (H - pad.t - pad.b)
  const path = (arr: number[]) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round((niceMax / 5) * i))
  const dateAt = (i: number) => new Date(start + (i + 1) * step).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

  return (
    <figure className="linechart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Evolução acumulada das solicitações">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={pad.l - 6} y={y(t) + 3} textAnchor="end">{t}</text>
          </g>
        ))}
        <path d={path(series.total)} className="ln ln-total" />
        <path d={path(series.open)} className="ln ln-open" />
        <path d={path(series.solved)} className="ln ln-solved" />
        {[0, Math.floor((buckets - 1) / 2), buckets - 1].map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === buckets - 1 ? 'end' : 'middle'}>{dateAt(i)}</text>
        ))}
      </svg>
      <figcaption className="chart-legend">
        <span><i className="lg-total" /> Total</span>
        <span><i className="lg-open" /> Em aberto</span>
        <span><i className="lg-solved" /> Resolvidas</span>
      </figcaption>
    </figure>
  )
}

function Bars({ rows }: { rows: { label: string; pct: number; to?: string }[] }) {
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label}>
          {r.to ? <Link to={r.to}>{r.label} · {r.pct}%</Link> : <span>{r.label} · {r.pct}%</span>}
          <div className="bar"><i style={{ width: `${r.pct}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export default function Overview() {
  const all = useRequests()
  const navigate = useNavigate()
  const [days, setDays] = useState(30)

  const since = Date.now() - days * DAY
  const list = all.filter((r) => new Date(r.createdAt).getTime() >= since)
  const prev = all.filter((r) => {
    const t = new Date(r.createdAt).getTime()
    return t < since && t >= since - days * DAY
  })
  const delta = prev.length ? Math.round(((list.length - prev.length) / prev.length) * 100) : 0
  const pending = list.filter((r) => r.status === 'recebida' || r.status === 'em_analise')
  const notStarted = list.filter((r) => r.status === 'recebida').length
  const progress = list.filter((r) => r.status === 'encaminhada' || r.status === 'em_andamento')
  const finalStage = list.filter((r) => r.status === 'em_andamento').length
  const solved = list.filter((r) => r.status === 'resolvida')
  const pct = (n: number) => (list.length ? Math.round((n / list.length) * 100) : 0)

  const late = all.filter(isLate)
  const lateCritical = late.filter((r) => r.priority === 'critica').length
  const oldest = late.reduce((m, r) => Math.max(m, ageDays(r.createdAt)), 0)

  const catRows = (Object.keys(CATEGORIES) as CategoryId[])
    .map((c) => ({ c, n: list.filter((r) => r.category === c).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
  const top = catRows.slice(0, 4).map((x) => ({ label: CATEGORIES[x.c].area, pct: pct(x.n), to: `/admin/solicitacoes?cat=${x.c}` }))
  const others = catRows.slice(4).reduce((s, x) => s + x.n, 0)
  if (others) top.push({ label: 'Outros', pct: pct(others), to: '' })

  const hoods = new Map<string, number>()
  list.forEach((r) => hoods.set(r.neighborhood, (hoods.get(r.neighborhood) ?? 0) + 1))
  const hoodRows = [...hoods.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h, n]) => ({ label: h, pct: pct(n), to: `/admin/solicitacoes?bairro=${encodeURIComponent(h)}` }))

  return (
    <main className="admin-page">
      <header className="page-head">
        <h1>Visão Geral</h1>
        <p>Acompanhe as solicitações e a situação da infraestrutura municipal.</p>
        <label className="select period">
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Período">
            {PERIODS.map((p) => (
              <option key={p} value={p}>Período: Últimos {p} dias</option>
            ))}
          </select>
        </label>
      </header>

      <section className="kpis">
        <Link to="/admin/solicitacoes" className="kpi k-blue">
          <span>Total de solicitações</span>
          <strong>{list.length.toLocaleString('pt-BR')}</strong>
          <small>{delta >= 0 ? '+' : ''}{delta}% no período</small>
        </Link>
        <Link to="/admin/solicitacoes?status=recebida" className="kpi k-orange">
          <span>Pendentes</span>
          <strong>{pending.length}</strong>
          <small>{notStarted} não iniciadas</small>
        </Link>
        <Link to="/admin/solicitacoes?status=em_andamento" className="kpi k-indigo">
          <span>Em andamento</span>
          <strong>{progress.length}</strong>
          <small>{finalStage} em etapa final</small>
        </Link>
        <Link to="/admin/solicitacoes?status=resolvida" className="kpi k-green">
          <span>Resolvidas</span>
          <strong>{solved.length}</strong>
          <small>{pct(solved.length)}% do total</small>
        </Link>
      </section>

      <section className="grid-3">
        <div className="panel chart-panel">
          <h2>Gráfico das solicitações</h2>
          <LineChart list={all} days={days} />
        </div>
        <div className="panel">
          <h2>Categorias mais frequentes</h2>
          {top.length ? <Bars rows={top} /> : <p className="muted">Sem dados no período.</p>}
        </div>
        <Link to="/admin/solicitacoes?atraso=1" className="panel late">
          <h2>Demandas atrasadas</h2>
          <strong className="late-num">{late.length}</strong>
          <p>{lateCritical} críticas. Mais antiga: {oldest} dias.</p>
          <small className="muted">Prazo: crítica {SLA_DAYS.critica}d · alta {SLA_DAYS.alta}d · média {SLA_DAYS.media}d · baixa {SLA_DAYS.baixa}d</small>
        </Link>
      </section>

      <section className="grid-3">
        <div className="panel">
          <h2>Solicitações recentes</h2>
          <div className="table-scroll"><table className="table compact">
            <thead>
              <tr><th>Protocolo</th><th>Descrição</th><th className="hide-sm">Bairro</th><th>Status</th></tr>
            </thead>
            <tbody>
              {all.slice(0, 5).map((r) => (
                <tr key={r.id} onClick={() => navigate(`/admin/solicitacoes/${r.id}`)} className="clickable">
                  <td>{r.id}</td>
                  <td>{r.title}</td>
                  <td className="hide-sm">{r.neighborhood}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
        <div className="panel">
          <h2>Por bairro</h2>
          <Bars rows={hoodRows} />
        </div>
        <div className="panel">
          <h2>Atalhos</h2>
          <div className="shortcuts-col">
            <Link to="/admin/solicitacoes" className="btn btn-primary">Ver todas as solicitações</Link>
            <Link to="/admin/mapa" className="btn btn-outline">Abrir mapa de ocorrências</Link>
            <button className="btn btn-outline" onClick={() => exportCsv(list, `relatorio-zelix-${days}d.csv`)}>Baixar relatório (CSV)</button>
          </div>
          <p className="muted small">Prioridade crítica: {list.filter((r) => r.priority === 'critica').length} · {PRIORITY.critica.label.toLowerCase()}s em aberto: {list.filter((r) => r.priority === 'critica' && r.status !== 'resolvida').length}</p>
        </div>
      </section>
    </main>
  )
}
