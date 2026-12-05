import { useId } from 'react'
import { CATEGORIES, PRIORITY, STATUS } from '../data/constants'
import type { CategoryId, Priority, Status } from '../data/types'
import { CategoryIcon } from './Icons'

export function Logo({ size = 44, sub, light = true }: { size?: number; sub?: string; light?: boolean }) {
  const color = light ? '#fff' : '#0b2e6b'
  const clip = `zl${useId().replace(/:/g, '')}`
  return (
    <div className="logo" style={{ color }}>
      <svg width={size} height={size * 1.12} viewBox="0 0 64 72" aria-hidden>
        <defs><clipPath id={clip}><circle cx="32" cy="28" r="19"/>
        </clipPath></defs><path d="M32 2C17 2 5 13.6 5 28.2 5 47.5 32 70 32 70s27-22.5 27-41.8C59 13.6 47 2 32 2z" fill="#1a5ce5" stroke={light ? '#fff' : undefined} strokeWidth={light ? 2.5 : undefined} />
        <circle cx="32" cy="28" r="19" fill="#fff"/>
        <g clipPath={`url(#${clip})`} fill="#1a5ce5"><rect x="29" y="11.5" width="1.4" height="5" rx=".7"/>
        <rect x="17" y="28" width="7" height="13" rx="1"/>
        <rect x="25" y="16" width="9" height="25" rx="1"/>
        <rect x="35" y="23" width="7" height="18" rx="1"/>
        <rect x="43" y="31" width="5" height="10" rx="1"/>
        <rect x="10" y="40.5" width="44" height="8"/>
        </g><g fill="#fff"><rect x="18.6" y="30.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="20.8" y="30.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="18.6" y="34.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="20.8" y="34.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="18.6" y="37.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="20.8" y="37.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="18.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="18.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="22.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="22.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="25.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="25.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="29.2" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="29.2" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="32.8" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="32.8" width="1.6" height="1.8" rx=".3"/>
        <rect x="26.6" y="36.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="30.8" y="36.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="36.6" y="25.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="38.8" y="25.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="36.6" y="29.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="38.8" y="29.0" width="1.6" height="1.8" rx=".3"/>
        <rect x="36.6" y="32.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="38.8" y="32.6" width="1.6" height="1.8" rx=".3"/>
        <rect x="36.6" y="36.2" width="1.6" height="1.8" rx=".3"/>
        <rect x="38.8" y="36.2" width="1.6" height="1.8" rx=".3"/>
        <rect x="44.7" y="33.4" width="1.6" height="1.8" rx=".3"/>
        <rect x="44.7" y="37.0" width="1.6" height="1.8" rx=".3"/>
        </g><circle cx="45" cy="45" r="8.5" fill="#22b14c" stroke="#fff" strokeWidth="3"/>
        <path d="M41.3 45l2.6 2.6 4.6-5.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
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
