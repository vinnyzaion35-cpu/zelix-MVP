import { useEffect, useRef, useState } from 'react'
import { IconMic, IconStop } from './Icons'

/* Tipos mínimos da Web Speech API (não fazem parte do lib.dom do TypeScript). */
type SRResult = { isFinal: boolean; 0: { transcript: string } }
type SREvent = { results: ArrayLike<SRResult> }
type SR = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: SREvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type SRCtor = new () => SR

const getSR = (): SRCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

export const voiceSupported = () => !!getSR()

type Props = {
  value: string
  onChange: (v: string) => void
  max: number
  onError: (msg: string) => void
  /** Campo de texto a focar quando o navegador não transcreve sozinho (usa o microfone do teclado). */
  targetId?: string
}

/** Botão "Falar": transcreve a fala (português do Brasil) e escreve no campo de descrição. */
export default function VoiceInput({ value, onChange, max, onError, targetId }: Props) {
  const [tip, setTip] = useState(false)
  const [listening, setListening] = useState(false)
  const [partial, setPartial] = useState('')
  const recRef = useRef<SR | null>(null)
  const baseRef = useRef('')
  const textRef = useRef(value)
  const wantRef = useRef(false)
  textRef.current = value
  const supported = voiceSupported()

  useEffect(
    () => () => {
      wantRef.current = false
      recRef.current?.abort()
    },
    [],
  )

  const stop = () => {
    wantRef.current = false
    recRef.current?.stop()
  }

  // No Chrome do Android o modo contínuo repete palavras; lá ouvimos frase a frase e religamos sozinhos.
  const android = /android/i.test(navigator.userAgent)

  const session = () => {
    const Ctor = getSR()
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'pt-BR'
    rec.continuous = !android
    rec.interimResults = true
    const cur = textRef.current.trim()
    baseRef.current = cur ? cur + ' ' : ''
    rec.onresult = (e) => {
      let finals = ''
      let interim = ''
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finals += r[0].transcript
        else interim += r[0].transcript
      }
      const text = tidy(baseRef.current + finals).slice(0, max)
      textRef.current = text
      onChange(text)
      setPartial(interim.trim())
    }
    rec.onerror = (e) => {
      if (e.error !== 'no-speech' || !android) wantRef.current = false
      if (android && e.error === 'no-speech') return
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') onError('O acesso ao microfone foi bloqueado. Libere o microfone nas permissões do navegador para falar.')
      else if (e.error === 'no-speech') onError('Não ouvimos nada. Toque em "Falar" e tente de novo, perto do microfone.')
      else if (e.error === 'network') onError('Sem internet para transcrever o áudio. Verifique a conexão e tente de novo.')
      else if (e.error !== 'aborted') onError('Não foi possível usar o microfone agora. Tente de novo ou escreva o texto.')
    }
    rec.onend = () => {
      setPartial('')
      recRef.current = null
      if (wantRef.current && android && textRef.current.length < max) return session()
      wantRef.current = false
      setListening(false)
    }
    try {
      rec.start()
      recRef.current = rec
      setListening(true)
    } catch {
      wantRef.current = false
      setListening(false)
      onError('Não foi possível usar o microfone agora. Tente de novo ou escreva o texto.')
    }
  }

  const start = () => {
    onError('')
    wantRef.current = true
    session()
  }

  // Sem reconhecimento de voz no navegador: abre o teclado e mostra como usar o microfone dele.
  if (!supported) {
    return (
      <div className="voice">
        <button
          type="button"
          className="voice-btn"
          onClick={() => {
            setTip(true)
            const el = targetId ? (document.getElementById(targetId) as HTMLTextAreaElement | null) : null
            el?.focus()
          }}
        >
          <IconMic size={24} />
          <span>
            <strong>Falar em vez de escrever</strong>
            <small>Toque, fale e o texto aparece sozinho</small>
          </span>
        </button>
        {tip && (
          <div className="voice-tip" role="status">
            <strong>Use o microfone do teclado 🎤</strong>
            <p>O teclado do celular abriu. Toque no ícone de <b>microfone</b> dele (normalmente no canto de cima ou ao lado da barra de espaço) e fale. O texto aparece escrito na caixa.</p>
            <small>Dica: no Google Chrome o botão “Falar” funciona direto aqui no site.</small>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`voice ${listening ? 'on' : ''}`}>
      <button type="button" className="voice-btn" onClick={listening ? stop : start} aria-pressed={listening}>
        {listening ? <IconStop size={22} /> : <IconMic size={24} />}
        <span>
          <strong>{listening ? 'Parar' : 'Falar em vez de escrever'}</strong>
          <small>{listening ? 'Estamos ouvindo… fale o que aconteceu' : 'Toque, fale e o texto aparece sozinho'}</small>
        </span>
        {listening && (
          <i className="voice-wave" aria-hidden="true">
            <b /><b /><b /><b />
          </i>
        )}
      </button>
      <p className="voice-live" aria-live="polite">{listening && partial ? partial : ''}</p>
    </div>
  )
}

/** Ajusta a transcrição: espaços, primeira letra maiúscula. */
function tidy(s: string) {
  const t = s.replace(/\s+/g, ' ').trimStart()
  return t.charAt(0).toUpperCase() + t.slice(1)
}
