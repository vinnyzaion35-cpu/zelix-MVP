import { createClient, type AuthError, type PostgrestError } from '@supabase/supabase-js'
import { useEffect, useSyncExternalStore } from 'react'
import { STATUS } from './constants'
import type { CategoryId, Priority, Request, Resolution, Status, User } from './types'

/**
 * Camada de dados: conversa com o Supabase.
 * O navegador só usa a chave pública (publishable/anon). Toda regra de permissão
 * está no banco (supabase/migrations): as tabelas são fechadas e só as funções
 * da API podem ser chamadas, sempre conferindo quem está logado e o papel.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined

function assertPublicKey(key: string) {
  // Barreira contra colar por engano a chave secreta (service_role) no site.
  if (key.startsWith('sb_secret_')) throw new Error('Use a chave PUBLISHABLE do Supabase, nunca a chave secreta.')
  const parts = key.split('.')
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      if (payload.role !== 'anon') throw new Error('Use a chave anon/publishable do Supabase, nunca a service_role.')
    } catch (e) {
      if (e instanceof Error && e.message.includes('service_role')) throw e
    }
  }
}

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_KEY (veja o README).')
}
assertPublicKey(SUPABASE_KEY)

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

type Scope = 'citizen' | 'admin'

interface State {
  authLoaded: boolean
  me: User | null
  recovery: boolean
  requests: Record<Scope, Request[]>
  loaded: Record<Scope, boolean>
  syncedAt: number
}

const empty = { requests: { citizen: [], admin: [] }, loaded: { citizen: false, admin: false } }
let state: State = { authLoaded: false, me: null, recovery: false, syncedAt: 0, ...empty }
const listeners = new Set<() => void>()

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

/* ---------------- Erros ---------------- */

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

/** Códigos que as funções do banco usam com mensagens já pensadas para o usuário. */
const FRIENDLY = new Set(['22023', '53400', 'P0002', '42501'])

function rpcError(e: PostgrestError): ApiError {
  if (e.code === '28000' || e.code === 'PGRST301' || e.message?.includes('JWT')) {
    set({ me: null, ...empty })
    return new ApiError(401, 'Sessão expirada. Entre novamente.')
  }
  if (e.code === '42501' && /^permission denied/i.test(e.message)) return new ApiError(403, 'Acesso negado.')
  if (FRIENDLY.has(e.code)) return new ApiError(400, e.message)
  if (!e.code) return new ApiError(0, 'Sem conexão com o servidor. Verifique sua internet.')
  return new ApiError(500, 'Algo deu errado. Tente novamente.')
}

function authError(e: AuthError): ApiError {
  const code = (e as AuthError & { code?: string }).code ?? ''
  const map: Record<string, string> = {
    invalid_credentials: 'E-mail ou senha inválidos.',
    email_not_confirmed: 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
    weak_password: 'Senha fraca: use pelo menos 8 caracteres, com letras e números.',
    same_password: 'A nova senha precisa ser diferente da atual.',
    over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
    over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos e tente de novo.',
    user_already_exists: 'Não foi possível criar a conta com esse e-mail. Se você já tem conta, entre com sua senha.',
    email_exists: 'Não foi possível criar a conta com esse e-mail. Se você já tem conta, entre com sua senha.',
    signup_disabled: 'O cadastro está desativado no momento.',
    captcha_failed: 'Verificação de segurança falhou. Tente de novo.',
    reauthentication_needed: 'Por segurança, entre novamente antes de trocar a senha.',
  }
  if (map[code]) return new ApiError(e.status ?? 400, map[code])
  if (code === 'request_timeout' || e.status === 504 || /sending .*email/i.test(e.message ?? ''))
    return new ApiError(e.status ?? 504, 'Não conseguimos enviar o e-mail de confirmação agora. Tente novamente em alguns minutos.')
  if (e.status === 429) return new ApiError(429, map.over_request_rate_limit)
  if (e.status === 400 || e.status === 401) return new ApiError(e.status, 'E-mail ou senha inválidos.')
  if (!e.status) return new ApiError(0, 'Sem conexão com o servidor. Verifique sua internet.')
  return new ApiError(e.status, 'Algo deu errado. Tente novamente.')
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw rpcError(error)
  return data as T
}

/** Mostra o erro de uma ação rápida (curtir, apoiar...). */
export function reportError(e: unknown) {
  if (e instanceof ApiError && e.status === 401) return
  alert(e instanceof ApiError ? e.message : 'Algo deu errado.')
}

/* ---------------- Fotos (bucket privado, links temporários) ---------------- */

const signed = new Map<string, { url: string; exp: number }>()

async function signPaths(paths: string[]) {
  const now = Date.now()
  const missing = [...new Set(paths)].filter((p) => !signed.has(p) || signed.get(p)!.exp - now < 5 * 60_000)
  if (missing.length === 0) return
  const { data } = await supabase.storage.from('photos').createSignedUrls(missing, 3600)
  for (const d of data ?? []) if (d.signedUrl && d.path) signed.set(d.path, { url: d.signedUrl, exp: now + 3600_000 })
}
const urlOf = (p: string) => signed.get(p)?.url ?? ''

async function withUrls(list: Request[]): Promise<Request[]> {
  await signPaths(list.flatMap((r) => [...r.photos, ...(r.resolution?.photos ?? [])]))
  return list.map((r) => ({
    ...r,
    photos: r.photos.map(urlOf).filter(Boolean),
    resolution: r.resolution ? { ...r.resolution, photos: r.resolution.photos.map(urlOf).filter(Boolean) } : undefined,
  }))
}

async function uploadPhoto(dataUrl: string, folder: 'requests' | 'resolutions' | 'avatars') {
  if (!/^data:image\/jpeg;base64,/.test(dataUrl)) throw new ApiError(400, 'Formato de imagem não suportado.')
  // Converte sem fetch(): a política de segurança (CSP) do site bloqueia fetch de "data:".
  const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const blob = new Blob([bytes], { type: 'image/jpeg' })
  if (blob.size > 3 * 1024 * 1024) throw new ApiError(400, 'Cada foto pode ter no máximo 3 MB.')
  const id = crypto.randomUUID()
  const path = folder === 'avatars' ? `avatars/${state.me!.id}/${id}.jpg` : `${folder}/${id}.jpg`
  const { error } = await supabase.storage
    .from('photos')
    .upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '3600' })
    .catch(() => ({ error: new Error('network') }))
  if (error) throw new ApiError(400, 'Não foi possível enviar a foto. Tente novamente.')
  return path
}

/* ---------------- Sessão ---------------- */

interface MeRow {
  id: string
  name: string
  email: string
  role: 'citizen' | 'admin'
  avatarPath: string | null
}

async function loadMe() {
  const row = await rpc<MeRow>('me')
  let avatar: string | undefined
  if (row.avatarPath) {
    await signPaths([row.avatarPath])
    avatar = urlOf(row.avatarPath) || undefined
  }
  const me: User = { id: row.id, name: row.name, email: row.email, role: row.role, avatar }
  if (state.me?.id !== me.id) set({ ...empty })
  set({ me })
  return me
}

export async function loadSession() {
  const params = new URLSearchParams(location.search)
  const isRecovery = params.has('recuperar')
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
      signed.clear()
      set({ me: null, ...empty })
    } else if (event === 'PASSWORD_RECOVERY') {
      set({ recovery: true })
    }
  })
  try {
    const { data } = await supabase.auth.getSession()
    if (data.session) await loadMe()
  } catch {
    /* sessão inválida: segue deslogado */
  }
  if (isRecovery && state.me) {
    set({ recovery: true })
    location.hash = '#/app/nova-senha'
  }
  // remove ?code=... e afins da barra de endereço
  if (location.search) history.replaceState(null, '', location.pathname + location.hash)
  set({ authLoaded: true })
}

export const useAuthLoaded = () => useStore((s) => s.authLoaded)
export const useCitizen = () => useStore((s) => s.me)
export const useAdmin = () => useStore((s) => (s.me?.role === 'admin' ? s.me : null))
export const useRecovery = () => useStore((s) => s.recovery)

const redirectBase = () => location.origin + location.pathname

/** Retorna 'confirm' quando é preciso confirmar o e-mail antes de entrar. */
export async function registerCitizen(name: string, email: string, password: string): Promise<'ok' | 'confirm'> {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: redirectBase() + '?confirmado=1' } })
  if (error) throw authError(error)
  if (!data.session) return 'confirm'
  await loadMe()
  return 'ok'
}

export async function loginCitizen(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw authError(error)
  await loadMe()
}

export async function loginAdmin(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw authError(error)
  const me = await loadMe()
  if (me.role !== 'admin') {
    await supabase.auth.signOut({ scope: 'local' })
    throw new ApiError(403, 'Esta conta não tem acesso ao painel da prefeitura.')
  }
}

export async function logout() {
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  signed.clear()
  set({ me: null, recovery: false, ...empty })
}
export const logoutCitizen = logout
export const logoutAdmin = logout

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectBase() + '?recuperar=1' })
  // Erros de limite são mostrados; os demais não, para não revelar se o e-mail existe.
  if (error && (error.status === 429 || (error as AuthError & { code?: string }).code?.startsWith('over_'))) throw authError(error)
}

export async function setNewPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw authError(error)
  await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
  set({ recovery: false })
}

export async function changePassword(current: string, next: string) {
  if (!state.me) throw new ApiError(401, 'Sessão expirada. Entre novamente.')
  // confere a senha atual antes de trocar
  const { error: e1 } = await supabase.auth.signInWithPassword({ email: state.me.email, password: current })
  if (e1) throw new ApiError(400, 'Senha atual incorreta.')
  const { error } = await supabase.auth.updateUser({ password: next })
  if (error) throw authError(error)
  // desconecta os outros aparelhos
  await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
}

export async function updateCitizen(data: { name?: string; avatar?: string | null }) {
  const args: Record<string, unknown> = {}
  if (data.name !== undefined) args.p_name = data.name
  if (data.avatar === null) args.p_remove_avatar = true
  else if (data.avatar) args.p_avatar_path = await uploadPhoto(data.avatar, 'avatars')
  await rpc('update_profile', args)
  await loadMe()
}

/** Encerra a sessão do painel após um período sem uso. */
export function useIdleLogout(enabled: boolean, ms: number) {
  useEffect(() => {
    if (!enabled) return
    const KEY = 'zx:last-activity'
    const touch = () => localStorage.setItem(KEY, String(Date.now()))
    touch()
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const t = setInterval(() => {
      if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) > ms) logout()
    }, 30_000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      clearInterval(t)
    }
  }, [enabled, ms])
}

/* ---------------- Solicitações ---------------- */

export async function refresh(scope: Scope) {
  const list = await rpc<Request[]>(scope === 'admin' ? 'admin_list_requests' : 'list_requests')
  set({ requests: { ...state.requests, [scope]: await withUrls(list) }, loaded: { ...state.loaded, [scope]: true }, syncedAt: Date.now() })
}

async function upsert(scope: Scope, raw: Request) {
  const [r] = await withUrls([raw])
  const list = state.requests[scope]
  const exists = list.some((x) => x.id === r.id)
  set({ requests: { ...state.requests, [scope]: exists ? list.map((x) => (x.id === r.id ? r : x)) : [r, ...list] } })
  return r
}

/** Mantém a lista atualizada: carrega ao abrir, a cada 20 s e quando a aba volta ao foco. */
export function useSync(scope: Scope, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const run = () => {
      if (document.visibilityState === 'visible') refresh(scope).catch(() => {})
    }
    run()
    const t = setInterval(run, 20_000)
    document.addEventListener('visibilitychange', run)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', run)
    }
  }, [scope, enabled])
}

export const useRequests = () => useStore((s) => s.requests.citizen)
export const useRequest = (id?: string) => useStore((s) => s.requests.citizen.find((r) => r.id === id))
export const useAdminRequests = () => useStore((s) => s.requests.admin)
export const useAdminRequest = (id?: string) => useStore((s) => s.requests.admin.find((r) => r.id === id))
export const useSyncedAt = () => useStore((s) => s.syncedAt)
export const useLoaded = (scope: Scope) => useStore((s) => s.loaded[scope])

export interface NewRequestInput {
  category: CategoryId
  description: string
  address: string
  neighborhood: string
  lat: number
  lng: number
  photos: string[] // data URLs JPEG
}

export async function createRequest(input: NewRequestInput) {
  const paths: string[] = []
  for (const p of input.photos) paths.push(await uploadPhoto(p, 'requests'))
  const r = await rpc<Request>('create_request', {
    p_category: input.category,
    p_description: input.description,
    p_address: input.address,
    p_neighborhood: input.neighborhood,
    p_lat: input.lat,
    p_lng: input.lng,
    p_photos: paths,
  })
  return upsert('citizen', r)
}

const citizenAction = async (fn: string, args: Record<string, unknown>) => {
  await upsert('citizen', await rpc<Request>(fn, args))
}

export const toggleSupport = (id: string) => citizenAction('toggle_support', { p_id: id }).catch(reportError)
export const toggleLike = (id: string) => citizenAction('toggle_like', { p_id: id }).catch(reportError)
export const addComment = (id: string, text: string) => citizenAction('add_comment', { p_id: id, p_text: text })

/* ---------------- Prefeitura ---------------- */

const adminAction = async (fn: string, args: Record<string, unknown>) => {
  await upsert('admin', await rpc<Request>(fn, args))
}

export const setStatus = (id: string, status: Status, note?: string) => adminAction('admin_set_status', { p_id: id, p_status: status, p_note: note ?? null })
export const setPriority = (id: string, priority: Priority) => adminAction('admin_set_priority', { p_id: id, p_priority: priority })
export const assignResponsible = (id: string, team: string) => adminAction('admin_assign', { p_id: id, p_team: team })
export const forward = (id: string, team: string) => adminAction('admin_forward', { p_id: id, p_team: team })
export const addUpdate = (id: string, text: string, internal: boolean) => adminAction('admin_add_update', { p_id: id, p_text: text, p_internal: internal })

export async function resolve(id: string, res: Resolution) {
  const paths: string[] = []
  for (const p of res.photos) paths.push(await uploadPhoto(p, 'resolutions'))
  await adminAction('admin_resolve', {
    p_id: id,
    p_service: res.service,
    p_description: res.description,
    p_materials: res.materials ?? null,
    p_date: res.date,
    p_notes: res.notes ?? null,
    p_photos: paths,
  })
}

export function statusLabel(s: Status, audience: 'admin' | 'citizen' = 'admin') {
  return audience === 'admin' ? STATUS[s].label : STATUS[s].citizen
}
