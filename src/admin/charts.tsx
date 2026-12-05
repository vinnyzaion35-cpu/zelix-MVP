import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const fmtDay = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')

type Row = { t: number; novas: number; resolvidas: number }
const SERIES = [
  { key: 'novas' as const, label: 'Novas', cls: 's1' },
  { key: 'resolvidas' as const, label: 'Resolvidas', cls: 's2' },
]

/** Linhas diárias de novas x resolvidas, com cruz de leitura, legenda com totais e tabela. */
export function VolumeChart({ rows }: { rows: Row[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const W = 720
  const H = 240
  const pad = { l: 34, r: 12, t: 14, b: 28 }
  const max = useMemo(() => {
    const m = Math.max(4, ...rows.map((r) => Math.max(r.novas, r.resolvidas)))
    const step = m <= 8 ? 2 : m <= 20 ? 5 : 10
    return Math.ceil(m / step) * step
  }, [rows])
  const n = rows.length
  const x = (i: number) => pad.l + (n === 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r))
  const y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b)
  const path = (k: 'novas' | 'resolvidas') => rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`).join(' ')
  const area = (k: 'novas' | 'resolvidas') => `${path(k)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`
  const ticks = Array.from({ length: 5 }, (_, i) => (max / 4) * i)
  const totals = { novas: rows.reduce((s, r) => s + r.novas, 0), resolvidas: rows.reduce((s, r) => s + r.resolvidas, 0) }
  const labelIdx = [0, Math.round((n - 1) / 3), Math.round((2 * (n - 1)) / 3), n - 1]

  const onMove = (e: React.PointerEvent) => {
    const svg = svgRef.current
    if (!svg) return
    const b = svg.getBoundingClientRect()
    const px = ((e.clientX - b.left) / b.width) * W
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1))
    setHover(Math.min(n - 1, Math.max(0, i)))
  }
  const h = hover != null ? rows[hover] : null

  return (
    <div className="ad-chart">
      <div className="ad-chart-legend">
        {SERIES.map((s) => (
          <span key={s.key} className={`lgd ${s.cls}`}>
            <i /> {s.label} <strong>{totals[s.key]}</strong>
          </span>
        ))}
        <button className="ad-link-btn" onClick={() => setTable((t) => !t)} aria-pressed={table}>
          {table ? 'Ver gráfico' : 'Ver dados'}
        </button>
      </div>
      {table ? (
        <div className="ad-table-wrap small">
          <table className="ad-table">
            <thead>
              <tr><th>Dia</th><th className="num">Novas</th><th className="num">Resolvidas</th></tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.t}><td>{fmtDay(r.t)}</td><td className="num">{r.novas}</td><td className="num">{r.resolvidas}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="ad-chart-plot" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Novas: ${totals.novas}, resolvidas: ${totals.resolvidas} no período`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
                <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{Math.round(t)}</text>
              </g>
            ))}
            {labelIdx.map((i, k) => (
              <text key={k} x={x(i)} y={H - 8} textAnchor={k === 0 ? 'start' : k === labelIdx.length - 1 ? 'end' : 'middle'} className="axis">
                {fmtDay(rows[i].t)}
              </text>
            ))}
            <path d={area('novas')} className="area s1" />
            <path d={path('novas')} className="line s1" />
            <path d={path('resolvidas')} className="line s2" />
            {hover != null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className="cross" />
                <circle cx={x(hover)} cy={y(rows[hover].novas)} r={4.5} className="dot s1" />
                <circle cx={x(hover)} cy={y(rows[hover].resolvidas)} r={4.5} className="dot s2" />
              </g>
            )}
          </svg>
          {h && hover != null && (
            <div className="ad-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
              <strong>{fmtDay(h.t)}</strong>
              <span className="lgd s1"><i /> Novas <b>{h.novas}</b></span>
              <span className="lgd s2"><i /> Resolvidas <b>{h.resolvidas}</b></span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Barras horizontais de magnitude (um só tom), com valor e rótulo sempre visíveis. */
export function HBars({ rows, unit = '' }: { rows: { key: string; label: React.ReactNode; value: number; to?: string; note?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="ad-hbars">
      {rows.map((r) => {
        const body = (
          <>
            <span className="hb-label">{r.label}</span>
            <span className="hb-value">
              {r.value}
              {unit}
              {r.note && <small> {r.note}</small>}
            </span>
            <span className="hb-track" aria-hidden="true">
              <i style={{ width: `${(r.value / max) * 100}%` }} />
            </span>
          </>
        )
        return <li key={r.key}>{r.to ? <Link to={r.to}>{body}</Link> : <div>{body}</div>}</li>
      })}
    </ul>
  )
}

/** Mini gráfico de linha para os cartões de indicador (decorativo; o número ao lado é o dado). */
export function Spark({ values }: { values: number[] }) {
  const W = 96
  const H = 30
  const m = Math.max(1, ...values)
  const pts = values.map((v, i) => `${((i / Math.max(1, values.length - 1)) * W).toFixed(1)},${(H - 2 - (v / m) * (H - 4)).toFixed(1)}`).join(' ')
  return (
    <svg className="ad-spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polyline points={pts} />
    </svg>
  )
}
