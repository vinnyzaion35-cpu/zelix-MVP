import { CATEGORIES, CITY, NEIGHBORHOODS, STATUS_FLOW } from './constants'
import type { CategoryId, HistoryEntry, Priority, Request, Status, User } from './types'

export const DEMO_CITIZEN: User = {
  id: 'u-mariana',
  name: 'Mariana Silva',
  email: 'mariana@exemplo.com',
  role: 'citizen',
}

export const DEMO_ADMIN: User = {
  id: 'u-helena',
  name: 'Helena Martins',
  email: 'gestao@zelix.app',
  role: 'admin',
}

const OTHER_CITIZENS = ['João Pereira', 'Ana Souza', 'Carlos Lima', 'Francisca Alves', 'Pedro Rocha', 'Luana Costa']
const STAFF = ['Helena Martins', 'Rafael Costa', 'Marcos Tavares']

const STREETS = [
  'R. Antônio Conselheiro',
  'Rua Luis Prata Girão',
  'R. Carlielder Torcate',
  'Rua das Flores',
  'Av. Geraldo Bizarria de Carvalho',
  'R. Adolfo Nogueira',
  'R. Cel. Teófilo Lessa',
  'R. Benjamin Barroso',
  'R. Pres. Castelo Branco',
  'R. Vinte e Cinco de Março',
  'R. Teixeira Freitas',
  'R. da Cruz',
]

const TEMPLATES: Record<CategoryId, string[][]> = {
  buraco: [
    ['Buraco na via', 'Buraco profundo na faixa direita, dificultando a passagem de veículos.'],
    ['Cratera após chuva', 'Asfalto cedeu depois da chuva, risco para motos.'],
  ],
  lixo: [
    ['Lixo acumulado', 'Lixo acumulado na esquina há mais de uma semana, com mau cheiro.'],
    ['Acúmulo de resíduos', 'Entulho e resíduos descartados em terreno baldio.'],
  ],
  iluminacao: [
    ['Poste com lâmpada queimada', 'Rua totalmente escura à noite, sensação de insegurança.'],
    ['Lâmpada piscando', 'Lâmpada do poste fica piscando a noite toda.'],
  ],
  calcada: [['Calçada quebrada', 'Calçada com placas soltas, idosos já tropeçaram.']],
  esgoto: [
    ['Bueiro entupido', 'Bueiro entupido causando alagamento quando chove.'],
    ['Córrego com lixo', 'Córrego cheio de lixo, água parada e mosquitos.'],
    ['Bueiro aberto', 'Bueiro sem tampa no meio da calçada.'],
  ],
  poda: [['Mato alto/poda', 'Mato alto tomando a calçada e árvore encostando na fiação.']],
  outros: [['Placa de rua caída', 'Placa de identificação da rua caída no chão.']],
}

// gerador pseudoaleatório determinístico, para a demo ser igual em todo navegador
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const DAY = 86_400_000

function buildHistory(status: Status, created: number, team: string, rand: () => number): HistoryEntry[] {
  const idx = STATUS_FLOW.indexOf(status)
  const out: HistoryEntry[] = [
    { id: 'h0', at: new Date(created).toISOString(), title: 'Solicitação recebida', author: 'Sistema' },
  ]
  let t = created
  const step = (title: string) => {
    t += (0.1 + rand() * 1.4) * DAY
    if (t > Date.now()) t = Date.now() - rand() * 3_600_000
    out.unshift({
      id: 'h' + out.length,
      at: new Date(t).toISOString(),
      title,
      author: STAFF[Math.floor(rand() * STAFF.length)],
    })
  }
  if (idx >= 1) step('Em análise pela prefeitura')
  if (idx >= 2) step(`Encaminhada à equipe ${team}`)
  if (idx >= 3) step('Equipe em campo')
  if (idx >= 4) step('Solicitação resolvida')
  return out
}

export function buildSeed(): Request[] {
  const rand = rng(42)
  const cats = Object.keys(CATEGORIES) as CategoryId[]
  const weights: CategoryId[] = ['buraco', 'buraco', 'buraco', 'iluminacao', 'iluminacao', 'lixo', 'lixo', 'esgoto', 'calcada', 'poda', 'outros']
  const priorities: Priority[] = ['critica', 'alta', 'media', 'media', 'baixa']
  const list: Request[] = []
  const now = Date.now()
  let n = 24040

  for (let i = 0; i < 38; i++) {
    const category = weights[Math.floor(rand() * weights.length)] ?? cats[0]
    const tpl = TEMPLATES[category][Math.floor(rand() * TEMPLATES[category].length)]
    const ageDays = 1 + rand() * 45
    const created = now - ageDays * DAY
    // demandas mais antigas tendem a estar mais avançadas
    const r = rand() + Math.min(ageDays / 60, 0.5)
    const status: Status = r > 1.05 ? 'resolvida' : r > 0.8 ? 'em_andamento' : r > 0.6 ? 'encaminhada' : r > 0.35 ? 'em_analise' : 'recebida'
    const team = CATEGORIES[category].team
    const author = OTHER_CITIZENS[Math.floor(rand() * OTHER_CITIZENS.length)]
    list.push({
      id: `ZLX-${n++}`,
      title: tpl[0],
      description: tpl[1],
      category,
      status,
      priority: priorities[Math.floor(rand() * priorities.length)],
      address: `${STREETS[Math.floor(rand() * STREETS.length)]}, ${10 + Math.floor(rand() * 900)}`,
      neighborhood: NEIGHBORHOODS[Math.floor(rand() * NEIGHBORHOODS.length)],
      lat: CITY.center[0] + (rand() - 0.5) * 0.022,
      lng: CITY.center[1] + (rand() - 0.5) * 0.026,
      photos: [],
      createdAt: new Date(created).toISOString(),
      createdBy: 'u-' + author.split(' ')[0].toLowerCase(),
      createdByName: author,
      responsible: STATUS_FLOW.indexOf(status) >= 2 ? team : undefined,
      supporters: Array.from({ length: Math.floor(rand() * 30) }, (_, k) => 'x' + k),
      likes: Array.from({ length: Math.floor(rand() * 45) }, (_, k) => 'y' + k),
      comments: [],
      history: buildHistory(status, created, team, rand),
    })
  }

  // solicitações da cidadã de demonstração
  const mine: Array<[CategoryId, Status, Priority, string, string, number]> = [
    ['poda', 'em_analise', 'media', 'R. Antônio Conselheiro, 70', 'Vila São Paulo', 2],
    ['lixo', 'encaminhada', 'alta', 'Rua Luis Prata Girão, 456', 'Conjunto Esperança', 5],
    ['esgoto', 'recebida', 'critica', 'R. Carlielder Torcate, 120', 'Nova Pompeia', 1],
    ['buraco', 'resolvida', 'critica', 'Rua das Flores, 435', 'Centro', 14],
  ]
  for (const [category, status, priority, address, neighborhood, age] of mine) {
    const tpl = TEMPLATES[category][category === 'esgoto' ? 1 : 0]
    const created = now - age * DAY
    const team = CATEGORIES[category].team
    list.push({
      id: `ZLX-${n++}`,
      title: tpl[0],
      description: tpl[1],
      category,
      status,
      priority,
      address,
      neighborhood,
      lat: CITY.center[0] + (rand() - 0.5) * 0.016,
      lng: CITY.center[1] + (rand() - 0.5) * 0.02,
      photos: [],
      createdAt: new Date(created).toISOString(),
      createdBy: DEMO_CITIZEN.id,
      createdByName: DEMO_CITIZEN.name,
      responsible: STATUS_FLOW.indexOf(status) >= 2 ? team : undefined,
      supporters: Array.from({ length: 5 + Math.floor(rand() * 25) }, (_, k) => 'x' + k),
      likes: Array.from({ length: 5 + Math.floor(rand() * 40) }, (_, k) => 'y' + k),
      comments: [
        { id: 'c1', at: new Date(created + DAY / 3).toISOString(), author: 'João Pereira', text: 'Moro aqui perto, confirmo o problema.' },
      ],
      history: buildHistory(status, created, team, rand),
      resolution:
        status === 'resolvida'
          ? { service: 'Reparo realizado', description: 'Tapa-buraco realizado na via.', materials: 'Massa asfáltica', date: new Date(now - 2 * DAY).toISOString().slice(0, 10), photos: [] }
          : undefined,
    })
  }

  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
