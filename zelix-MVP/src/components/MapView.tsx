import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { CITY } from '../data/constants'

export interface MapPoint {
  id: string
  lat: number
  lng: number
  color: string
  label?: string
}

const iconCache = new Map<string, L.DivIcon>()
function pinIcon(color: string, selected: boolean, variant: 'pin' | 'dot') {
  const key = `${color}-${selected}-${variant}`
  let icon = iconCache.get(key)
  if (icon) return icon
  if (variant === 'dot') {
    const s = selected ? 22 : 16
    icon = L.divIcon({
      className: 'zx-dot',
      html: `<span style="background:${color};width:${s}px;height:${s}px"></span>`,
      iconSize: [s, s],
      iconAnchor: [s / 2, s / 2],
    })
  } else {
    const w = selected ? 36 : 28
    const h = w * 1.3
    icon = L.divIcon({
      className: 'zx-pin',
      html: `<svg width="${w}" height="${h}" viewBox="0 0 28 36"><path d="M14 1C7 1 1.5 6.4 1.5 13.2 1.5 22.3 14 35 14 35s12.5-12.7 12.5-21.8C26.5 6.4 21 1 14 1z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="14" cy="13" r="4.5" fill="#fff"/></svg>`,
      iconSize: [w, h],
      iconAnchor: [w / 2, h],
    })
  }
  iconCache.set(key, icon)
  return icon
}

function ClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  return null
}

function FlyTo({ center }: { center?: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.flyTo(center, Math.max(map.getZoom(), 16), { duration: 0.6 })
  }, [center?.[0], center?.[1]]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function InvalidateOnResize() {
  const map = useMap()
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(map.getContainer())
    return () => ro.disconnect()
  }, [map])
  return null
}

export default function MapView({
  points = [],
  selectedId,
  onSelect,
  picked,
  onPick,
  flyTo,
  zoom = CITY.zoom,
  variant = 'pin',
  className = '',
  interactive = true,
}: {
  points?: MapPoint[]
  selectedId?: string
  onSelect?: (id: string) => void
  picked?: [number, number] | null
  onPick?: (lat: number, lng: number) => void
  flyTo?: [number, number]
  zoom?: number
  variant?: 'pin' | 'dot'
  className?: string
  interactive?: boolean
}) {
  const center = useMemo(() => picked ?? CITY.center, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className={`map ${className}`}
      zoomControl={interactive}
      dragging={interactive}
      scrollWheelZoom={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <InvalidateOnResize />
      {onPick && <ClickPicker onPick={onPick} />}
      <FlyTo center={flyTo} />
      {points.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={pinIcon(p.color, p.id === selectedId, variant)}
          title={p.label}
          zIndexOffset={p.id === selectedId ? 1000 : 0}
          eventHandlers={onSelect ? { click: () => onSelect(p.id) } : undefined}
        />
      ))}
      {picked && <Marker position={picked} icon={pinIcon('#1a5ce5', true, 'pin')} />}
    </MapContainer>
  )
}
