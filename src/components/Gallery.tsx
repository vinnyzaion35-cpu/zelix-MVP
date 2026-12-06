import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CategoryId } from '../data/types'
import { IconChevron, IconX } from './Icons'
import { Photo } from './ui'

/** Rola um trilho com scroll-snap até a foto `i`. */
const goTo = (el: HTMLElement | null, i: number, smooth = true) => el?.scrollTo({ left: i * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' })

/** Acompanha qual foto está visível no trilho enquanto a pessoa arrasta. */
function useTrackIndex(ref: React.RefObject<HTMLDivElement | null>, n: number) {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setIdx(Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))))))
    }
    el.addEventListener('scroll', on, { passive: true })
    return () => {
      el.removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [ref, n])
  return idx
}

/** Tela cheia: mostra a foto inteira, dá para arrastar para os lados e fechar com X, Esc ou "voltar". */
export function Lightbox({ photos, start = 0, onClose, alt = 'Foto' }: { photos: string[]; start?: number; onClose: () => void; alt?: string }) {
  const track = useRef<HTMLDivElement>(null)
  const idx = useTrackIndex(track, photos.length)
  const idxRef = useRef(idx)
  idxRef.current = idx

  useEffect(() => {
    goTo(track.current, start, false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goTo(track.current, Math.min(photos.length - 1, idxRef.current + 1))
      if (e.key === 'ArrowLeft') goTo(track.current, Math.max(0, idxRef.current - 1))
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // O botão "voltar" do celular fecha a foto em vez de sair da página.
    history.pushState({ lightbox: true }, '')
    const onPop = () => onClose()
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', onPop)
      document.body.style.overflow = prev
      if (history.state?.lightbox) history.back()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div className="lb" role="dialog" aria-modal="true" aria-label="Fotos em tela cheia">
      <div className="lb-top">
        <span className="lb-count">{photos.length > 1 ? `${idx + 1} de ${photos.length}` : ''}</span>
        <button className="lb-btn" onClick={onClose} aria-label="Fechar">
          <IconX size={24} />
        </button>
      </div>
      <div className="lb-track" ref={track}>
        {photos.map((p, i) => (
          <div className="lb-slide" key={i} onClick={(e) => e.target === e.currentTarget && onClose()}>
            <img src={p} alt={`${alt} ${i + 1}`} draggable={false} />
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button className="lb-btn lb-prev" onClick={() => goTo(track.current, idx - 1)} disabled={idx === 0} aria-label="Foto anterior">
            <IconChevron size={26} />
          </button>
          <button className="lb-btn lb-next" onClick={() => goTo(track.current, idx + 1)} disabled={idx === photos.length - 1} aria-label="Próxima foto">
            <IconChevron size={26} />
          </button>
          <div className="lb-dots" aria-hidden="true">
            {photos.map((_, i) => <i key={i} className={i === idx ? 'on' : ''} />)}
          </div>
        </>
      )}
    </div>,
    document.body,
  )
}

/** Carrossel de fotos: arraste para os lados; toque para ver a foto inteira. */
export function PhotoCarousel({ photos, category, alt, className = '' }: { photos: string[]; category: CategoryId; alt: string; className?: string }) {
  const track = useRef<HTMLDivElement>(null)
  const idx = useTrackIndex(track, photos.length)
  const [open, setOpen] = useState<number | null>(null)

  if (!photos.length) return <div className={`pc ${className}`}><Photo category={category} alt={alt} /></div>

  return (
    <div className={`pc ${className}`}>
      <div className="pc-track" ref={track}>
        {photos.map((p, i) => (
          <button type="button" className="pc-slide" key={i} onClick={() => setOpen(i)} aria-label={`Ampliar foto ${i + 1}`}>
            <img src={p} alt={`${alt} — foto ${i + 1}`} draggable={false} />
          </button>
        ))}
      </div>
      <span className="pc-hint" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
        {photos.length > 1 ? `${idx + 1}/${photos.length}` : 'Ampliar'}
      </span>
      {photos.length > 1 && (
        <div className="dots">
          {photos.map((_, i) => (
            <button key={i} type="button" className={i === idx ? 'on' : ''} onClick={() => goTo(track.current, i)} aria-label={`Foto ${i + 1}`} />
          ))}
        </div>
      )}
      {open != null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} alt={alt} />}
    </div>
  )
}

/** Miniaturas que abrem em tela cheia (fotos de evidência da resolução). */
export function ThumbStrip({ photos, className, alt = 'Evidência' }: { photos: string[]; className: string; alt?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <div className={className}>
        {photos.map((p, i) => (
          <button type="button" key={i} className="thumb-open" onClick={() => setOpen(i)} aria-label={`Ampliar ${alt.toLowerCase()} ${i + 1}`}>
            <img src={p} alt={`${alt} ${i + 1}`} />
          </button>
        ))}
      </div>
      {open != null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} alt={alt} />}
    </>
  )
}
