import { useSyncExternalStore } from 'react'
import { CATEGORIES, STATUS, STEP_LABELS } from './constants'
import { DEMO_ADMIN, DEMO_CITIZEN, buildSeed } from './seed'
import type { CategoryId, Priority, Request, Resolution, Status, User } from './types'

/**
 * Camada de dados do MVP.
 * Tudo fica no localStorage do navegador, então o app funciona sem backend.
 * Abrir o app do cidadão e o painel da prefeitura em abas diferentes
 * mantém os dois sincronizados (evento "storage").
 * Para produção, troque as funções deste arquivo por chamadas à API.
 */

const KEY = 'zelix:v1'

interface State {
  requests: Request[]
  citizen: User | null
  admin: User | null
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
  } catch {
    /* ignora */
  }
  return { requests: buildSeed(), citizen: null, admin: null }
}

let state: State = load()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function save(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    alert('O armazenamento do navegador está cheio. Remova algumas fotos ou reinicie a demonstração.')
  }
  emit()
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
    emit()
  }
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export const useRequests = () => useStore((s) => s.requests)
export const useRequest = (id?: string) => useStore((s) => s.requests.find((r) => r.id === id))
export const useCitizen = () => useStore((s) => s.citizen)
export const useAdmin = () => useStore((s) => s.admin)

const uid = () => Math.random().toString(36).slice(2, 10)
const nowIso = () => new Date().toISOString()

function patch(id: string, fn: (r: Request) => Request) {
  save({ ...state, requests: state.requests.map((r) => (r.id === id ? fn(r) : r)) })
}

/* ---------------- Sessão ---------------- */

export function loginCitizen(identifier: string): User {
  const isDemo = !identifier || identifier.toLowerCase().includes('mariana')
  const name = isDemo
    ? DEMO_CITIZEN.name
    : identifier.includes('@')
      ? capitalize(identifier.split('@')[0])
      : capitalize(identifier)
  const user: User = isDemo ? DEMO_CITIZEN : { id: 'u-' + slug(identifier), name, email: identifier, role: 'citizen' }
  save({ ...state, citizen: user })
  return user
}

export function registerCitizen(name: string, email: string): User {
  const user: User = { id: 'u-' + slug(email), name: name.trim(), email: email.trim(), role: 'citizen' }
  save({ ...state, citizen: user })
  return user
}

export function updateCitizen(data: Partial<User>) {
  if (!state.citizen) return
  save({ ...state, citizen: { ...state.citizen, ...data } })
}

export function logoutCitizen() {
  save({ ...state, citizen: null })
}

export function loginAdmin(email: string): User {
  const user: User = email && !email.startsWith('gestao') ? { ...DEMO_ADMIN, email, name: capitalize(email.split('@')[0]) } : DEMO_ADMIN
  save({ ...state, admin: user })
  return user
}

export function logoutAdmin() {
  save({ ...state, admin: null })
}

export function resetDemo() {
  save({ requests: buildSeed(), citizen: state.citizen, admin: state.admin })
}

/* ---------------- Cidadão ---------------- */

export interface NewRequestInput {
  category: CategoryId
  description: string
  address: string
  neighborhood: string
  lat: number
  lng: number
  photos: string[]
}

export function createRequest(input: NewRequestInput): Request {
  const user = state.citizen ?? DEMO_CITIZEN
  const max = state.requests.reduce((m, r) => Math.max(m, Number(r.id.split('-')[1]) || 0), 24000)
  const cat = CATEGORIES[input.category]
  const req: Request = {
    id: `ZLX-${max + 1}`,
    title: input.category === 'outros' ? input.description.split(/[.!?\n]/)[0].slice(0, 48) || 'Outros' : cat.label,
    description: input.description,
    category: input.category,
    status: 'recebida',
    priority: 'media',
    address: input.address,
    neighborhood: input.neighborhood,
    lat: input.lat,
    lng: input.lng,
    photos: input.photos,
    createdAt: nowIso(),
    createdBy: user.id,
    createdByName: user.name,
    supporters: [],
    likes: [],
    comments: [],
    history: [{ id: uid(), at: nowIso(), title: 'Solicitação recebida', author: 'Sistema' }],
  }
  save({ ...state, requests: [req, ...state.requests] })
  return req
}

export function toggleSupport(id: string, userId: string) {
  patch(id, (r) => ({
    ...r,
    supporters: r.supporters.includes(userId) ? r.supporters.filter((x) => x !== userId) : [...r.supporters, userId],
  }))
}

export function toggleLike(id: string, userId: string) {
  patch(id, (r) => ({
    ...r,
    likes: r.likes.includes(userId) ? r.likes.filter((x) => x !== userId) : [...r.likes, userId],
  }))
}

export function addComment(id: string, author: string, text: string) {
  patch(id, (r) => ({ ...r, comments: [...r.comments, { id: uid(), at: nowIso(), author, text }] }))
}

/* ---------------- Prefeitura ---------------- */

function actor() {
  return state.admin?.name ?? DEMO_ADMIN.name
}

function withHistory(r: Request, title: string, note?: string, internal?: boolean): Request {
  return { ...r, history: [{ id: uid(), at: nowIso(), title, author: actor(), note, internal }, ...r.history] }
}

export function setStatus(id: string, status: Status, note?: string) {
  patch(id, (r) => withHistory({ ...r, status }, `Status alterado para ${STEP_LABELS[status]}`, note))
}

export function setPriority(id: string, priority: Priority) {
  const labels: Record<Priority, string> = { critica: 'Crítica', alta: 'Alta', media: 'Média', baixa: 'Baixa' }
  patch(id, (r) => withHistory({ ...r, priority }, `Prioridade alterada para ${labels[priority]}`, undefined, true))
}

export function assignResponsible(id: string, team: string) {
  patch(id, (r) => withHistory({ ...r, responsible: team }, `Responsável: ${team}`, undefined, true))
}

export function forward(id: string, team: string) {
  patch(id, (r) =>
    withHistory(
      { ...r, responsible: team, status: r.status === 'recebida' || r.status === 'em_analise' ? 'encaminhada' : r.status },
      `Encaminhada à equipe ${team}`,
    ),
  )
}

export function addUpdate(id: string, text: string, internal: boolean) {
  patch(id, (r) => withHistory(r, internal ? 'Observação interna' : 'Atualização', text, internal))
}

export function resolve(id: string, resolution: Resolution) {
  patch(id, (r) => withHistory({ ...r, status: 'resolvida', resolution }, 'Solicitação resolvida', resolution.description))
}

/* ---------------- Utilidades ---------------- */

function capitalize(s: string) {
  return s.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim()
}
function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

export function statusLabel(s: Status, audience: 'admin' | 'citizen' = 'admin') {
  return audience === 'admin' ? STATUS[s].label : STATUS[s].citizen
}
