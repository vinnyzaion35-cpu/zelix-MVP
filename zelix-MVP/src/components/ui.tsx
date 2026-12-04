import { CATEGORIES, PRIORITY, STATUS } from '../data/constants'
import type { CategoryId, Priority, Status } from '../data/types'
import { CategoryIcon } from './Icons'

export function Logo({ size = 44, sub, light = true }: { size?: number; sub?: string; light?: boolean }) {
  const color = light ? '#fff' : '#0b2e6b'
  return (
    <div className="logo" style={{ color }}>
      <svg width={size} height={size * 1.12} viewBox="0 0 64 72" aria-hidden>
        <path d="M32 2C17 2 5 13.6 5 28.2 5 47.5 32 70 32 70s27-22.5 27-41.8C59 13.6 47 2 32 2z" fill={light ? '#fff' : '#1a5ce5'} />
        <circle cx="32" cy="28" r="19" fill={light ? '#1a5ce5' : '#fff'} />
        <g fill={light ? '#fff' : '#1a5ce5'}>
          <rect x="21" y="25" width="6" height="14" rx="1" />
          <rect x="29" y="16" width="7" height="23" rx="1" />
          <rect x="38" y="28" width="5" height="11" rx="1" />
        </g>
        <circle cx="44" cy="46" r="9" fill="#22b14c" stroke={light ? '#fff' : '#fff'} strokeWidth="3" />
        <path d="M40 46l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="logo-text">
        <span className="logo-word" style={{ fontSize: size * 0.95 }}>
          zeli<span className="logo-x">x</span>
        </span>
        {sub && <span className="logo-sub">{sub}</span>}
      </div>
    </div>
  )
}

export function StatusBadge({ status, audience = 'admin' }: { status: Status; audience?: 'admin' | 'citizen' }) {
  const s = STATUS[status]
  return <span className={`badge tone-${s.tone}`}>{audience === 'admin' ? s.label : s.citizen}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY[priority]
  return <span className={`badge tone-${p.tone}`}>{p.label}</span>
}

/** Mostra a foto da solicitação ou uma ilustração da categoria quando não há foto. */
export function Photo({ src, category, className = '', alt = '' }: { src?: string; category: CategoryId; className?: string; alt?: string }) {
  if (src) return <img className={`photo ${className}`} src={src} alt={alt} />
  const c = CATEGORIES[category]
  return (
    <div className={`photo photo-ph ${className}`} style={{ ['--c' as string]: c.color }} role="img" aria-label={alt || c.label}>
      <CategoryIcon id={category} size={40} />
    </div>
  )
}

export function Avatar({ name, size = 40, src }: { name: string; size?: number; src?: string }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  if (src) return <img className="avatar" src={src} alt={name} style={{ width: size, height: size }} />
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </span>
  )
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children}
    </div>
  )
}
