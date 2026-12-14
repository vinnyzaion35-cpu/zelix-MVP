import type { SVGProps } from 'react'
import type { CategoryId } from '../data/types'

type P = SVGProps<SVGSVGElement> & { size?: number }

const base = (size = 20, rest: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...rest,
})

const make = (paths: React.ReactNode) =>
  function Icon({ size, ...rest }: P) {
    return <svg {...base(size, rest)}>{paths}</svg>
  }

export const IconHome = make(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h5v-6h4v6h5V9.5" /></>)
export const IconMap = make(<><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" /><path d="M9 4v13.5M15 6.5V20" /></>)
export const IconDoc = make(<><path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z" /><path d="M14 3v5h5M8.5 13h7M8.5 17h7" /></>)
export const IconUser = make(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0" /></>)
export const IconPlus = make(<path d="M12 5v14M5 12h14" />)
export const IconGrid = make(<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>)
export const IconClipboard = make(<><rect x="5" y="4.5" width="14" height="17" rx="2" /><rect x="9" y="2.5" width="6" height="4" rx="1" /></>)
export const IconSearch = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>)
export const IconBell = make(<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9" /><path d="M10 20a2 2 0 0 0 4 0" /></>)
export const IconHelp = make(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></>)
export const IconPin = make(<><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>)
export const IconNav = make(<path d="m3 11 18-8-8 18-2-8z" />)
export const IconThumb = make(<><path d="M7 10v11H4V10z" /><path d="M7 10l4-7a2 2 0 0 1 2 2.3L12.4 9H19a2 2 0 0 1 2 2.3l-1.3 7.5A2.5 2.5 0 0 1 17.2 21H7" /></>)
export const IconChat = make(<path d="M4 5h16v11H9l-5 4z" />)
export const IconHeart = make(<path d="M12 20s-7.5-4.6-9-9.5C1.8 6.6 5.6 3.5 9 5.5c1.3.7 2.3 2 3 3 .7-1 1.7-2.3 3-3 3.4-2 7.2 1.1 6 5C19.5 15.4 12 20 12 20z" />)
export const IconCheck = make(<path d="m5 12.5 4.5 4.5L19 7.5" />)
export const IconClock = make(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)
export const IconInfo = make(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5h.01" /></>)
export const IconCamera = make(<><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.8L9 4.5h6L16.7 7h2.8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" /><circle cx="12" cy="13" r="3.8" /></>)
export const IconArrowLeft = make(<path d="M19 12H5m6-6-6 6 6 6" />)
export const IconArrowRight = make(<path d="M5 12h14m-6-6 6 6-6 6" />)
export const IconChevron = make(<path d="m9 6 6 6-6 6" />)
export const IconChevronDown = make(<path d="m6 9 6 6 6-6" />)
export const IconPencil = make(<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />)
export const IconGear = make(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>)
export const IconMail = make(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>)
export const IconTrash = make(<><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></>)
export const IconLock = make(<><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></>)
export const IconEye = make(<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>)
export const IconEyeOff = make(<><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>)
export const IconLayers = make(<><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>)
export const IconTarget = make(<><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>)
export const IconChart = make(<><rect x="4" y="12" width="4" height="8" rx="1" /><rect x="10" y="7" width="4" height="13" rx="1" /><rect x="16" y="3" width="4" height="17" rx="1" /></>)
export const IconMedal = make(<><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m12 8 1.3 2.6 2.9.4-2.1 2 .5 2.9L12 14.5 9.4 15.9l.5-2.9-2.1-2 2.9-.4z" /></>)
export const IconUserPlus = make(<><circle cx="9" cy="8" r="4" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" /></>)
export const IconLogout = make(<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>)
export const IconDownload = make(<><path d="M12 4v11m-5-5 5 5 5-5" /><path d="M4 19h16" /></>)
export const IconX = make(<path d="M6 6l12 12M18 6 6 18" />)
export const IconCalendar = make(<><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>)
export const IconAlert = make(<><path d="M12 3.5 2.5 20h19z" /><path d="M12 10v4.5M12 17.5v.01" /></>)
export const IconInbox = make(<><path d="M3 13.5 5.5 5h13l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19z" /><path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5" /></>)
export const IconUsers = make(<><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5a6 6 0 0 1 12 0" /><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.3a6 6 0 0 1 3.5 5.2" /></>)
export const IconPrinter = make(<><path d="M7 9V3.5h10V9" /><rect x="3.5" y="9" width="17" height="8" rx="2" /><path d="M7 14h10v6.5H7z" /></>)
export const IconExternal = make(<><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10" /></>)
export const IconMenu = make(<path d="M4 7h16M4 12h16M4 17h16" />)
export const IconFlag = make(<><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>)
export const IconSend = make(<><path d="M21 3 10 14" /><path d="M21 3l-7 18-4-7-7-4z" /></>)
export const IconPulse = make(<path d="M3 12h4l3-7 4 14 3-7h4" />)
export const IconRefresh = make(<><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" /><path d="M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16" /><path d="M20 20v-4h-4" /></>)
export const IconImage = make(<><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m20.5 16-5-5-8.5 8.5" /></>)
export const IconFlip = make(<><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M20 4v4h-4M4 20v-4h4" /></>)
export const IconMic = make(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></>)
export const IconStop = make(<rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />)

/* Ícones de categoria (traço mais grosso, estilo das telas de "Nova solicitação") */
export const CategoryIcon = ({ id, size = 40 }: { id: CategoryId; size?: number }) => {
  const s = { width: size, height: size, viewBox: '0 0 48 48', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (id) {
    case 'buraco':
      return <svg {...s}><path d="M14 6 8 42M34 6l6 36" /><path d="M24 8v5M24 19v5M24 30v5M24 40v2" /></svg>
    case 'lixo':
      return <svg {...s}><path d="M9 12h30M19 12V8h10v4M12 12l2 28a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2l2-28" /><path d="M20 19v16M28 19v16" /></svg>
    case 'iluminacao':
      return <svg {...s}><path d="M18 34h12M19 39h10M24 10a10 10 0 0 0-6 18v6h12v-6a10 10 0 0 0-6-18z" /><path d="M24 2v3M10 7l2 2M38 7l-2 2M6 20h3M39 20h3" /></svg>
    case 'calcada':
      return <svg {...s}><path d="M4 38 12 18h16l-8 20zM28 18h16v20H20" /><path d="M32 18v20M38 18v20M28 28h16" /></svg>
    case 'esgoto':
      return <svg {...s}><circle cx="24" cy="24" r="17" /><path d="M12 18h24M10 24h28M12 30h24" /></svg>
    case 'poda':
      return <svg {...s}><circle cx="15" cy="36" r="6" /><circle cx="33" cy="36" r="6" /><path d="M18 31 32 6M30 31 16 6M24 21v0" /></svg>
    default:
      return <svg {...s}><circle cx="24" cy="24" r="18" /><circle cx="16" cy="24" r="2" fill="currentColor" /><circle cx="24" cy="24" r="2" fill="currentColor" /><circle cx="32" cy="24" r="2" fill="currentColor" /></svg>
  }
}
