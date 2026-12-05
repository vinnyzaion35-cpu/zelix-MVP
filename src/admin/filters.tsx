import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES, NEIGHBORHOODS, PRIORITY, STATUS, STATUS_FLOW, TEAMS } from '../data/constants'
import { IconX } from '../components/Icons'
import { isLate } from './metrics'
import type { CategoryId, Priority, Request } from '../data/types'

export const PERIODS = [
  { id: '7', label: 'Últimos 7 dias' },
  { id: '30', label: 'Últimos 30 dias' },
  { id: '90', label: 'Últimos 90 dias' },
  { id: 'all', label: 'Todo o período' },
]

const KEYS = ['q', 'status', 'cat', 'bairro', 'prio', 'periodo', 'resp', 'atraso', 'ordem'] as const
type Key = (typeof KEYS)[number]

export { isLate }

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Filtros guardados na URL, para poder compartilhar ou voltar sem perder a seleção. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const get = (k: Key) => params.get(k) ?? ''
  const set = (k: Key, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    next.delete('page')
    setParams(next, { replace: true })
  }
  const clear = () => setParams(new URLSearchParams(), { replace: true })
  const active = KEYS.some((k) => k !== 'ordem' && params.get(k))
  return { get, set, clear, active, params, setParams }
}

export function applyFilters(list: Request[], get: (k: Key) => string) {
  const q = norm(get('q'))
  const period = get('periodo')
  const since = period && period !== 'all' ? Date.now() - Number(period) * 86_400_000 : 0
  return list.filter(
    (r) =>
      (!q || norm(`${r.id} ${r.title} ${r.description} ${r.address} ${r.neighborhood}`).includes(q)) &&
      (!get('status') || r.status === get('status')) &&
      (!get('cat') || r.category === get('cat')) &&
      (!get('bairro') || r.neighborhood === get('bairro')) &&
      (!get('prio') || r.priority === get('prio')) &&
      (!get('resp') || (get('resp') === '-' ? !r.responsible : r.responsible === get('resp'))) &&
      (!get('atraso') || isLate(r)) &&
      (!since || new Date(r.createdAt).getTime() >= since),
  )
}

export function useFiltered(list: Request[]) {
  const f = useFilters()
  const filtered = useMemo(() => applyFilters(list, f.get), [list, f.params]) // eslint-disable-line react-hooks/exhaustive-deps
  return { ...f, filtered }
}

function Select({ value, onChange, label, options, wide }: { value: string; onChange: (v: string) => void; label: string; options: { id: string; label: string }[]; wide?: boolean }) {
  return (
    <label className={`select ${wide ? 'wide' : ''} ${value ? 'has-value' : ''}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
    </label>
  )
}

export function FilterBar({ withSearch, withResponsible, wideCategory }: { withSearch?: boolean; withResponsible?: boolean; wideCategory?: boolean }) {
  const { get, set } = useFilters()
  return (
    <div className="filter-bar">
      {withSearch && <input className="filter-search" placeholder="Buscar protocolo ou descrição" value={get('q')} onChange={(e) => set('q', e.target.value)} />}
      {!withSearch && <Select wide={wideCategory} label="Categoria" value={get('cat')} onChange={(v) => set('cat', v)} options={(Object.keys(CATEGORIES) as CategoryId[]).map((c) => ({ id: c, label: CATEGORIES[c].area }))} />}
      <Select label="Status" value={get('status')} onChange={(v) => set('status', v)} options={STATUS_FLOW.map((s) => ({ id: s, label: STATUS[s].label }))} />
      {withSearch && <Select label="Categoria" value={get('cat')} onChange={(v) => set('cat', v)} options={(Object.keys(CATEGORIES) as CategoryId[]).map((c) => ({ id: c, label: CATEGORIES[c].area }))} />}
      <Select label="Bairro" value={get('bairro')} onChange={(v) => set('bairro', v)} options={NEIGHBORHOODS.map((n) => ({ id: n, label: n }))} />
      <Select label="Prioridade" value={get('prio')} onChange={(v) => set('prio', v)} options={(Object.keys(PRIORITY) as Priority[]).map((p) => ({ id: p, label: PRIORITY[p].label }))} />
      <Select label="Período" value={get('periodo')} onChange={(v) => set('periodo', v)} options={PERIODS} />
      {withResponsible && <Select label="Responsável" value={get('resp')} onChange={(v) => set('resp', v)} options={[{ id: '-', label: 'Sem responsável' }, ...TEAMS.map((t) => ({ id: t, label: t }))]} />}
    </div>
  )
}

/** Barra de filtros do painel (nova). `hide` remove campos que a página já controla. */
export function AdFilters({ hide = [] }: { hide?: Key[] }) {
  const { get, set, clear, active } = useFilters()
  const sel = (k: Key, label: string, options: { id: string; label: string }[]) =>
    hide.includes(k) ? null : (
      <label className={`ad-select ${get(k) ? 'set' : ''}`}>
        <select value={get(k)} onChange={(e) => set(k, e.target.value)} aria-label={label}>
          <option value="">{label}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      </label>
    )
  return (
    <div className="ad-filters">
      {!hide.includes('q') && (
        <input className="ad-input ad-filter-q" placeholder="Filtrar por protocolo, rua ou descrição" value={get('q')} onChange={(e) => set('q', e.target.value)} aria-label="Filtrar" />
      )}
      {sel('status', 'Status', STATUS_FLOW.map((s) => ({ id: s, label: STATUS[s].label })))}
      {sel('cat', 'Categoria', (Object.keys(CATEGORIES) as CategoryId[]).map((c) => ({ id: c, label: CATEGORIES[c].area })))}
      {sel('bairro', 'Bairro', NEIGHBORHOODS.map((n) => ({ id: n, label: n })))}
      {sel('prio', 'Prioridade', (Object.keys(PRIORITY) as Priority[]).map((p) => ({ id: p, label: PRIORITY[p].label })))}
      {sel('resp', 'Equipe', [{ id: '-', label: 'Sem equipe atribuída' }, ...TEAMS.map((t) => ({ id: t, label: t }))])}
      {sel('periodo', 'Período', PERIODS)}
      {!hide.includes('atraso') && (
        <label className={`ad-toggle ${get('atraso') ? 'on' : ''}`}>
          <input type="checkbox" checked={!!get('atraso')} onChange={(e) => set('atraso', e.target.checked ? '1' : '')} /> Só atrasadas
        </label>
      )}
      {active && (
        <button className="ad-clear" onClick={clear}>
          <IconX size={14} /> Limpar
        </button>
      )}
    </div>
  )
}
