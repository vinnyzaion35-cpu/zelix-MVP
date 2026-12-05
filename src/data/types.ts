export type CategoryId = 'buraco' | 'lixo' | 'iluminacao' | 'calcada' | 'esgoto' | 'poda' | 'outros'

export type Status = 'recebida' | 'em_analise' | 'encaminhada' | 'em_andamento' | 'resolvida'

export type Priority = 'critica' | 'alta' | 'media' | 'baixa'

export interface HistoryEntry {
  id: string
  at: string // ISO
  title: string
  author: string
  note?: string
  internal?: boolean // observações internas nunca saem do servidor para o cidadão
}

export interface Resolution {
  service: string
  description: string
  materials?: string
  date: string // yyyy-mm-dd
  notes?: string
  photos: string[] // URLs
}

export interface Comment {
  id: string
  at: string
  author: string
  text: string
  mine: boolean
}

export interface Request {
  id: string // ZLX-24081
  title: string
  description: string
  category: CategoryId
  status: Status
  priority: Priority
  address: string
  neighborhood: string
  lat: number
  lng: number
  photos: string[] // URLs
  createdAt: string
  createdByName: string
  mine: boolean // aberta pelo cidadão logado
  responsible?: string // equipe
  supportCount: number
  likeCount: number
  supported: boolean
  liked: boolean
  comments: Comment[]
  history: HistoryEntry[]
  resolution?: Resolution
}

export interface User {
  id: string
  name: string
  email: string
  role: 'citizen' | 'admin'
  avatar?: string // URL
}
