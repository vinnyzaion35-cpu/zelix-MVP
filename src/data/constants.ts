import type { CategoryId, Priority, Status } from './types'

export const CITY = {
  name: 'Quixeramobim',
  uf: 'CE',
  center: [-5.1990, -39.2927] as [number, number],
  zoom: 15,
}

export const NEIGHBORHOODS = [
  'Centro',
  'Conjunto Esperança',
  'Vila São Paulo',
  'Nova Pompeia',
  'Alto São Francisco',
  'Maravilha',
  'Planalto Renascer',
]

export const CATEGORIES: Record<CategoryId, { label: string; area: string; team: string; color: string }> = {
  buraco: { label: 'Buraco na rua', area: 'Pavimentação', team: 'Manutenção de vias', color: '#e2552b' },
  lixo: { label: 'Lixo', area: 'Limpeza', team: 'Limpeza e resíduos', color: '#2f9e44' },
  iluminacao: { label: 'Iluminação Pública', area: 'Iluminação', team: 'Iluminação pública', color: '#f2b705' },
  calcada: { label: 'Calçada', area: 'Calçadas', team: 'Obras e calçadas', color: '#8a5a44' },
  esgoto: { label: 'Esgoto', area: 'Drenagem', team: 'Drenagem urbana', color: '#1c7ed6' },
  poda: { label: 'Poda', area: 'Áreas verdes', team: 'Meio ambiente', color: '#37b24d' },
  outros: { label: 'Outros', area: 'Outros', team: 'Ouvidoria', color: '#868e96' },
}

export const TEAMS = Array.from(new Set(Object.values(CATEGORIES).map((c) => c.team)))

export const STATUS_FLOW: Status[] = ['recebida', 'em_analise', 'encaminhada', 'em_andamento', 'resolvida']

export const STATUS: Record<Status, { label: string; citizen: string; tone: string; pin: string }> = {
  recebida: { label: 'Pendente', citizen: 'Publicada', tone: 'orange', pin: '#d6336c' },
  em_analise: { label: 'Em análise', citizen: 'Em análise', tone: 'gray', pin: '#f2b705' },
  encaminhada: { label: 'Encaminhada', citizen: 'Em análise', tone: 'indigo', pin: '#f2b705' },
  em_andamento: { label: 'Em andamento', citizen: 'Em andamento', tone: 'blue', pin: '#1a5ce5' },
  resolvida: { label: 'Resolvida', citizen: 'Resolvida', tone: 'green', pin: '#2f9e44' },
}

export const STEP_LABELS: Record<Status, string> = {
  recebida: 'Recebida',
  em_analise: 'Em análise',
  encaminhada: 'Encaminhada',
  em_andamento: 'Em andamento',
  resolvida: 'Resolvida',
}

export const PRIORITY: Record<Priority, { label: string; tone: string; pin: string; weight: number }> = {
  critica: { label: 'Crítica', tone: 'red', pin: '#e03131', weight: 4 },
  alta: { label: 'Alta', tone: 'orange', pin: '#f08c00', weight: 3 },
  media: { label: 'Média', tone: 'yellow', pin: '#f59f00', weight: 2 },
  baixa: { label: 'Baixa', tone: 'blue', pin: '#1c7ed6', weight: 1 },
}

/** Prazo (dias) após o qual uma demanda não resolvida é considerada atrasada. */
export const SLA_DAYS: Record<Priority, number> = { critica: 3, alta: 7, media: 15, baixa: 30 }
