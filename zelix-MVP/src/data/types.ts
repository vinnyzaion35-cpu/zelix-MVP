export type CategoryId = 'buraco' | 'lixo' | 'iluminacao' | 'calcada' | 'esgoto' | 'poda' | 'outros'

export type Status = 'recebida' | 'em_analise' | 'encaminhada' | 'em_andamento' | 'resolvida'

export type Priority = 'critica' | 'alta' | 'media' | 'baixa'

export interface HistoryEntry {
  id: string
  at: string // ISO
  title: string
  author: string
  note?: string
  internal?: boolean // observações internas não aparecem para o cidadão
}

export interface Resolution {
  service: string
  description: string
  materials?: string
  date: string // yyyy-mm-dd
  notes?: string
  photos: string[]
}

export interface Comment {
  id: string
  at: string
  author: string
  text: string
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
  photos: string[]
  createdAt: string
  createdBy: string // id do cidadão
  createdByName: string
  responsible?: string // equipe
  supporters: string[] // ids de cidadãos que apoiaram
  likes: string[]
  comments: Comment[]
  history: HistoryEntry[]
  resolution?: Resolution
}

export interface User {
  id: string
  name: string
  email: string
  role: 'citizen' | 'admin'
  avatar?: string
}
