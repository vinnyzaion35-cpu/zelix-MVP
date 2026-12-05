import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconCheck, IconFlip, IconX } from './Icons'

type Props = {
  /** Quantas fotos ainda cabem. */
  remaining: number
  onCapture: (file: File) => Promise<void> | void
  onClose: () => void
  /** Chamado quando a câmera não pode ser aberta no navegador (permissão negada, sem câmera, sem suporte). */
  onUnavailable: (reason: string) => void
}

/** Câmera dentro do site: mostra a imagem ao vivo e tira fotos sem sair do formulário. */
export default function CameraCapture({ remaining: initial, onCapture, onClose, onUnavailable }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState(false)
  // Fixa o limite ao abrir: as fotos tiradas aqui já são descontadas por `taken`.
  const [remaining] = useState(initial)
  const [taken, setTaken] = useState(0)
  const [multiCam, setMultiCam] = useState(false)
  const left = remaining - taken

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  useEffect(() => {
    let cancelled = false
    setReady(false)
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return onUnavailable('unsupported')
      try {
        stop()
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        streamRef.current = stream
        const v = videoRef.current
        if (v) {
          v.srcObject = stream
          await v.play().catch(() => {})
        }
        setReady(true)
        navigator.mediaDevices
          .enumerateDevices()
          .then((d) => !cancelled && setMultiCam(d.filter((x) => x.kind === 'videoinput').length > 1))
          .catch(() => {})
      } catch (e) {
        if (cancelled) return
        const name = (e as DOMException)?.name
        onUnavailable(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error')
      }
    }
    start()
    return () => {
      cancelled = true
      stop()
    }
  }, [facing]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fecha com Esc e trava a rolagem da página enquanto a câmera está aberta.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const shoot = async () => {
    const v = videoRef.current
    if (!v || !ready || busy || left <= 0 || !v.videoWidth) return
    setBusy(true)
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = v.videoWidth
      canvas.height = v.videoHeight
      const ctx = canvas.getContext('2d')!
      if (facing === 'user') {
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(v, 0, 0)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.9))
      if (!blob) throw new Error('blob')
      await onCapture(new File([blob], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      const n = taken + 1
      setTaken(n)
      if (remaining - n <= 0) onClose()
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div className="cam" role="dialog" aria-modal="true" aria-label="Câmera">
      <div className="cam-view">
        <video ref={videoRef} playsInline muted autoPlay className={facing === 'user' ? 'mirror' : ''} />
        {!ready && <div className="cam-loading">Abrindo a câmera…</div>}
        {flash && <div className="cam-flash" />}
        <div className="cam-top">
          <button type="button" className="cam-round" onClick={onClose} aria-label="Fechar câmera">
            <IconX size={22} />
          </button>
          <span className="cam-count">{left > 0 ? `${left} foto${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}` : 'Limite atingido'}</span>
        </div>
      </div>
      <div className="cam-bar">
        <button type="button" className="cam-done" onClick={onClose} disabled={!taken}>
          {taken ? <><IconCheck size={18} /> Pronto ({taken})</> : <span aria-hidden="true" />}
        </button>
        <button type="button" className="cam-shutter" onClick={shoot} disabled={!ready || busy || left <= 0} aria-label="Tirar foto">
          <span />
        </button>
        {multiCam ? (
          <button type="button" className="cam-round" onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} aria-label="Trocar câmera">
            <IconFlip size={22} />
          </button>
        ) : (
          <span className="cam-spacer" />
        )}
      </div>
    </div>,
    document.body,
  )
}
