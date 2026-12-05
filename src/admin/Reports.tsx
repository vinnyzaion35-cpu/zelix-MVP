import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryIcon, IconDownload, IconPrinter } from '../components/Icons'
import { CATEGORIES, CITY, SLA_DAYS } from '../data/constants'
import { useAdminRequests } from '../data/store'
import type { CategoryId, Request } from '../data/types'
import { exportCsv } from './export'
import { DAY, avg, fmtDays, isLate, pct, resolutionDays, resolvedAt } from './metrics'

const PERIODS = [
  { id: 7, label: '7 dias' },
  { id: 30, label: '30 dias' },
  { id: 90, label: '90 dias' },
  { id: 365, label: '12 meses' },
]

function summarize(created: Request[], solvedIn: Request[]) {
  const times = solvedIn.map((r) => resolutionDays(r)).filter((x): x is number => x != null)
  const onTime = solvedIn.filter((r) => (resolutionDays(r) ?? Infinity) <= SLA_DAYS[r.priority]).length
  return {
    created: created.length,
    solved: solvedIn.length,
    rate: pct(created.filter((r) => r.status === 'resolvida').length, created.length),
    avg: avg(times),
    onTime: pct(onTime, solvedIn.length),
    lateOpen: created.filter(isLate).length,
  }
}

export default function Reports() {
  const all = useAdminRequests()
  const [days, setDays] = useState(30)
  const since = Date.now() - days * DAY
  const created = all.filter((r) => +new Date(r.createdAt) >= since)
  const solved = all.filter((r) => (resolvedAt(r) ?? 0) >= since)
  const total = summarize(created, solved)

  const byCat = (Object.keys(CATEGORIES) as CategoryId[]).map((c) => ({
    c,
    ...summarize(created.filter((r) => r.category === c), solved.filter((r) => r.category === c)),
  }))
  const hoods = [...new Set(created.map((r) => r.neighborhood))]
  const byHood = hoods
    .map((h) => ({ h, ...summarize(created.filter((r) => r.neighborhood === h), solved.filter((r) => r.neighborhood === h)) }))
    .sort((a, b) => b.created - a.created)
  const periodLabel = PERIODS.find((p) => p.id === days)!.label

  return (
    <main className="ad-page ad-report">
      <header className="ad-head">
        <div>
          <h1>Relatórios</h1>
          <p className="ad-head-sub">Indicadores de atendimento para prestação de contas. Período: últimos {periodLabel}.</p>
        </div>
        <div className="ad-head-actions no-print">
          <div className="ad-seg" role="group" aria-label="Período">
            {PERIODS.map((p) => (
              <button key={p.id} className={days === p.id ? 'on' : ''} onClick={() => setDays(p.id)} aria-pressed={days === p.id}>{p.label}</button>
            ))}
          </div>
          <button className="ad-btn" onClick={() => exportCsv(created, `relatorio-zelix-${days}d.csv`)}><IconDownload size={17} /> CSV</button>
          <button className="ad-btn primary" onClick={() => window.print()}><IconPrinter size={17} /> Imprimir</button>
        </div>
        <p className="print-only">Prefeitura de {CITY.name} · gerado em {new Date().toLocaleString('pt-BR')}</p>
      </header>

      <section className="ad-kpis">
        <div className="ad-kpi"><span className="ad-kpi-label">Registradas</span><div className="ad-kpi-row"><strong>{total.created}</strong></div><span className="ad-kpi-foot">abertas no período</span></div>
        <div className="ad-kpi"><span className="ad-kpi-label">Resolvidas</span><div className="ad-kpi-row"><strong>{total.solved}</strong></div><span className="ad-kpi-foot">concluídas no período</span></div>
        <div className="ad-kpi"><span className="ad-kpi-label">Taxa de resolução</span><div className="ad-kpi-row"><strong>{total.rate}%</strong></div><span className="ad-kpi-foot">das registradas já resolvidas</span></div>
        <div className="ad-kpi"><span className="ad-kpi-label">Tempo médio</span><div className="ad-kpi-row"><strong className="sm">{fmtDays(total.avg)}</strong></div><span className="ad-kpi-foot">da abertura à solução</span></div>
        <div className="ad-kpi"><span className="ad-kpi-label">Resolvidas no prazo</span><div className="ad-kpi-row"><strong>{total.onTime}%</strong></div><span className="ad-kpi-foot">dentro do prazo da prioridade</span></div>
      </section>

      <section className="ad-card flush">
        <div className="ad-card-head pad"><div><h2>Por categoria</h2><p>Desempenho por tipo de problema</p></div></div>
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr><th>Categoria</th><th className="num">Registradas</th><th className="num">Resolvidas</th><th className="num">Taxa</th><th className="num">Tempo médio</th><th className="num">No prazo</th><th className="num">Atrasadas abertas</th></tr>
            </thead>
            <tbody>
              {byCat.map((x) => (
                <tr key={x.c}>
                  <td><Link className="ad-row-link with-ico" to={`/admin/solicitacoes?cat=${x.c}`}><span className="ad-cat-ico" style={{ '--c': CATEGORIES[x.c].color } as React.CSSProperties}><CategoryIcon id={x.c} size={12} /></span>{CATEGORIES[x.c].area}</Link></td>
                  <td className="num">{x.created}</td>
                  <td className="num">{x.solved}</td>
                  <td className="num">{x.created ? `${x.rate}%` : '—'}</td>
                  <td className="num">{fmtDays(x.avg)}</td>
                  <td className="num">{x.solved ? `${x.onTime}%` : '—'}</td>
                  <td className={`num ${x.lateOpen ? 'txt-red' : ''}`}>{x.lateOpen}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td>Total</td><td className="num">{total.created}</td><td className="num">{total.solved}</td><td className="num">{total.rate}%</td><td className="num">{fmtDays(total.avg)}</td><td className="num">{total.solved ? `${total.onTime}%` : '—'}</td><td className="num">{total.lateOpen}</td></tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="ad-card flush">
        <div className="ad-card-head pad"><div><h2>Por bairro</h2><p>Onde a demanda está concentrada</p></div></div>
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr><th>Bairro</th><th className="num">Registradas</th><th className="num">Resolvidas</th><th className="num">Taxa</th><th className="num">Tempo médio</th><th className="num">Atrasadas abertas</th></tr>
            </thead>
            <tbody>
              {byHood.map((x) => (
                <tr key={x.h}>
                  <td><Link className="ad-row-link" to={`/admin/solicitacoes?bairro=${encodeURIComponent(x.h)}`}>{x.h}</Link></td>
                  <td className="num">{x.created}</td>
                  <td className="num">{x.solved}</td>
                  <td className="num">{x.rate}%</td>
                  <td className="num">{fmtDays(x.avg)}</td>
                  <td className={`num ${x.lateOpen ? 'txt-red' : ''}`}>{x.lateOpen}</td>
                </tr>
              ))}
              {byHood.length === 0 && <tr><td colSpan={6} className="muted">Nenhuma solicitação no período.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
