import { CATEGORIES, PRIORITY, STATUS } from '../data/constants'
import type { Request } from '../data/types'

/** Gera um CSV (separado por ponto e vírgula, abre direto no Excel em pt-BR). */
export function exportCsv(list: Request[], filename = 'solicitacoes-zelix.csv') {
  const head = ['Protocolo', 'Título', 'Descrição', 'Categoria', 'Bairro', 'Endereço', 'Abertura', 'Prioridade', 'Responsável', 'Status', 'Apoios', 'Latitude', 'Longitude']
  const rows = list.map((r) => [
    r.id,
    r.title,
    r.description,
    CATEGORIES[r.category].area,
    r.neighborhood,
    r.address,
    new Date(r.createdAt).toLocaleString('pt-BR'),
    PRIORITY[r.priority].label,
    r.responsible ?? '',
    STATUS[r.status].label,
    String(r.supporters.length),
    r.lat.toFixed(6),
    r.lng.toFixed(6),
  ])
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = '﻿' + [head, ...rows].map((row) => row.map(esc).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
