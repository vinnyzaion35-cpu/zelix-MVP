import { ageDays } from '../components/format'
import { CATEGORIES, SLA_DAYS, TEAMS } from '../data/constants'
import type { Request } from '../data/types'

export const DAY = 86_400_000

/** Momento em que a solicitação foi resolvida (histórico ou data da resolução). */
export function resolvedAt(r: Request): number | null {
  if (r.status !== 'resolvida') return null
  const h = [...r.history].reverse().find((x) => x.title === 'Solicitação resolvida')
  if (h) return new Date(h.at).getTime()
  if (r.resolution?.date) return new Date(r.resolution.date + 'T12:00:00').getTime()
  return null
}

/** Dias entre a abertura e a resolução. */
export function resolutionDays(r: Request) {
  const t = resolvedAt(r)
  return t == null ? null : Math.max(0, (t - new Date(r.createdAt).getTime()) / DAY)
}

/** Situação do prazo (SLA) de uma demanda em aberto. */
export function sla(r: Request) {
  if (r.status === 'resolvida') return { state: 'done' as const, days: 0, label: 'Concluída' }
  const left = SLA_DAYS[r.priority] - ageDays(r.createdAt)
  if (left < 0) return { state: 'late' as const, days: -left, label: `Atrasada ${-left}d` }
  if (left <= 1) return { state: 'due' as const, days: left, label: left === 0 ? 'Vence hoje' : 'Vence amanhã' }
  return { state: 'ok' as const, days: left, label: `${left} dias` }
}

export const isLate = (r: Request) => sla(r).state === 'late'
export const isOpen = (r: Request) => r.status !== 'resolvida'

export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
export const fmtDays = (d: number | null) => (d == null ? '—' : d < 1 ? '< 1 dia' : `${d.toFixed(1).replace('.', ',').replace(',0', '')} dias`)
export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)

/** Equipe efetivamente responsável: a atribuída ou a padrão da categoria. */
export const teamOf = (r: Request) => r.responsible ?? CATEGORIES[r.category].team

export function teamStats(all: Request[], sinceMs: number) {
  return TEAMS.map((team) => {
    const mine = all.filter((r) => teamOf(r) === team)
    const open = mine.filter(isOpen)
    const solved = mine.filter((r) => (resolvedAt(r) ?? 0) >= sinceMs)
    return {
      team,
      open: open.length,
      unassigned: open.filter((r) => !r.responsible).length,
      progress: open.filter((r) => r.status === 'em_andamento').length,
      late: open.filter(isLate).length,
      solved: solved.length,
      avgDays: avg(solved.map((r) => resolutionDays(r)!).filter((x) => x != null)),
      categories: (Object.keys(CATEGORIES) as (keyof typeof CATEGORIES)[]).filter((c) => CATEGORIES[c].team === team),
    }
  })
}

/** Série diária de novas e resolvidas nos últimos `days` dias. */
export function dailySeries(all: Request[], days: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = today.getTime() - (days - 1) * DAY
  const rows = Array.from({ length: days }, (_, i) => ({ t: start + i * DAY, novas: 0, resolvidas: 0 }))
  for (const r of all) {
    const c = Math.floor((new Date(r.createdAt).getTime() - start) / DAY)
    if (c >= 0 && c < days) rows[c].novas++
    const ra = resolvedAt(r)
    if (ra != null) {
      const k = Math.floor((ra - start) / DAY)
      if (k >= 0 && k < days) rows[k].resolvidas++
    }
  }
  return rows
}

/** Atividade recente (eventos do histórico de todas as solicitações). */
export function recentActivity(all: Request[], n = 8) {
  return all
    .flatMap((r) => r.history.map((h) => ({ r, h })))
    .sort((a, b) => new Date(b.h.at).getTime() - new Date(a.h.at).getTime())
    .slice(0, n)
}
