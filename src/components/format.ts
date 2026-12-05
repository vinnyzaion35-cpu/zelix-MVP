const DAY = 86_400_000

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
export const fmtDateFull = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
export const fmtDateTime = (iso: string) => `${fmtDate(iso)} · ${fmtTime(iso)}`

export function fmtDayHeader(iso: string) {
  const d = new Date(iso)
  const wd = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${wd}, ${d.toLocaleDateString('pt-BR')}`
}

export function relative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.round(diff / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  const d = new Date(iso)
  if (h < 24 && d.getDate() === new Date().getDate()) return `Hoje às ${fmtTime(iso)}`
  const days = Math.max(1, Math.round(diff / DAY))
  return days === 1 ? 'ontem' : `há ${days} dias`
}

export const ageDays = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / DAY)

/** Distância em km entre dois pontos (haversine). */
export function distanceKm(a: [number, number], b: [number, number]) {
  const R = 6371
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Reduz uma imagem enviada para caber no localStorage. */
export function compressImage(file: File, max = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}
