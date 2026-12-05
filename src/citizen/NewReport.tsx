import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MapView from '../components/MapView'
import { compressImage } from '../components/format'
import { CategoryIcon, IconArrowLeft, IconCamera, IconCheck, IconPin, IconTarget, IconX } from '../components/Icons'
import { CATEGORIES, CITY, NEIGHBORHOODS } from '../data/constants'
import { createRequest, ApiError } from '../data/store'
import type { CategoryId } from '../data/types'

const MAX_DESC = 400
const MAX_PHOTOS = 3

/** Busca o endereço de um ponto no OpenStreetMap (Nominatim). Falha em silêncio quando offline. */
async function reverseGeocode(lat: number, lng: number) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&zoom=18&addressdetails=1`, {
      headers: { 'Accept-Language': 'pt-BR' },
    })
    if (!res.ok) return null
    const j = await res.json()
    const a = j.address ?? {}
    const road = a.road || a.pedestrian || a.footway || a.residential || a.square || a.path || ''
    const street = [road, a.house_number].filter(Boolean).join(', ')
    const hood = a.suburb || a.neighbourhood || a.quarter || a.city_district || ''
    return { street, hood }
  } catch {
    return null
  }
}

/** Precisão (em metros) considerada boa o bastante para parar de refinar o GPS. */
const GOOD_ACCURACY = 15
/** Tempo máximo refinando a posição antes de ficar com a melhor leitura obtida. */
const LOCATE_MS = 12000

function Steps({ step }: { step: number }) {
  return (
    <div className="steps" aria-label={`Etapa ${step} de 3`}>
      {[1, 2, 3].map((n) => (
        <div key={n} className={`step ${n === step ? 'current' : ''} ${n < step ? 'done' : ''}`}>
          <span>{n < step ? <IconCheck size={20} strokeWidth={2.6} /> : n}</span>
        </div>
      ))}
    </div>
  )
}

export default function NewReport() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [address, setAddress] = useState('')
  const [hood, setHood] = useState('')
  const [point, setPoint] = useState<[number, number] | null>(null)
  const [locating, setLocating] = useState(false)
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [flyTarget, setFlyTarget] = useState<[number, number] | undefined>()
  const watchRef = useRef<number | null>(null)
  const geoSeq = useRef(0)
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [desc, setDesc] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const stopWatch = () => {
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current)
    watchRef.current = null
  }
  useEffect(() => stopWatch, [])

  /** Define o ponto e busca o endereço; respostas antigas do geocoder são descartadas. */
  const setPointAndAddress = async (lat: number, lng: number) => {
    setPoint([lat, lng])
    const seq = ++geoSeq.current
    const r = await reverseGeocode(lat, lng)
    if (seq !== geoSeq.current || !r) return
    if (r.street) setAddress(r.street.slice(0, 160))
    if (r.hood) {
      const match = NEIGHBORHOODS.find((n) => n.toLowerCase() === r.hood.toLowerCase())
      setHood((match ?? r.hood).slice(0, 80))
    }
  }

  /** Toque no mapa ou pino arrastado: o ponto passa a ser exato (escolhido pela pessoa). */
  const pick = (lat: number, lng: number) => {
    stopWatch()
    setLocating(false)
    setAccuracy(null)
    setPointAndAddress(lat, lng)
  }

  /**
   * GPS em alta precisão: a primeira leitura costuma vir de Wi-Fi/antena (centenas de metros).
   * Acompanhamos as leituras por alguns segundos e ficamos com a mais precisa,
   * parando assim que o erro estimado fica abaixo de GOOD_ACCURACY.
   */
  const useMyLocation = () => {
    if (!navigator.geolocation) return setError('Seu navegador não permite obter a localização.')
    stopWatch()
    setError('')
    setLocating(true)
    let best: GeolocationPosition | null = null
    const finish = () => {
      stopWatch()
      setLocating(false)
      if (best) setPointAndAddress(best.coords.latitude, best.coords.longitude)
    }
    const timer = window.setTimeout(() => {
      if (!best) setError('Não foi possível obter sua localização. Toque no mapa para marcar o local.')
      finish()
    }, LOCATE_MS)
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (best && pos.coords.accuracy >= best.coords.accuracy) return
        best = pos
        const ll: [number, number] = [pos.coords.latitude, pos.coords.longitude]
        setPoint(ll)
        setFlyTarget(ll)
        setAccuracy(Math.round(pos.coords.accuracy))
        if (pos.coords.accuracy <= GOOD_ACCURACY) {
          window.clearTimeout(timer)
          finish()
        }
      },
      (err) => {
        window.clearTimeout(timer)
        stopWatch()
        setLocating(false)
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Permita o acesso à localização no navegador ou toque no mapa para marcar o local.'
            : 'Não foi possível obter sua localização. Toque no mapa para marcar o local.',
        )
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: LOCATE_MS },
    )
  }

  // Já começa a localizar ao abrir a etapa 1 (uma vez só).
  const autoLocated = useRef(false)
  useEffect(() => {
    if (autoLocated.current || point) return
    autoLocated.current = true
    useMyLocation()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const addPhotos = async (files: FileList | null) => {
    if (!files) return
    const room = MAX_PHOTOS - photos.length
    const valid = Array.from(files).filter((f) => /^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) && f.size <= 25 * 1024 * 1024)
    if (valid.length < files.length) setError('Algumas imagens foram ignoradas: use JPG ou PNG de até 25 MB.')
    try {
      const imgs = await Promise.all(valid.slice(0, room).map((f) => compressImage(f)))
      setPhotos((p) => [...p, ...imgs].slice(0, MAX_PHOTOS))
    } catch {
      setError('Não foi possível ler uma das fotos. Tente outra imagem.')
    }
  }

  const next = async () => {
    if (sending) return
    setError('')
    if (step === 1) {
      if (!point) return setError('Marque o local do problema no mapa.')
      if (!address.trim()) return setError('Informe o endereço ou um ponto de referência.')
      if (!hood) return setError('Selecione o bairro.')
    }
    if (step === 2 && !category) return setError('Escolha uma categoria.')
    if (step === 3) {
      if (desc.trim().length < 10) return setError('Descreva o problema com pelo menos 10 caracteres.')
      setSending(true)
      try {
        const req = await createRequest({ category: category!, description: desc.trim(), address: address.trim(), neighborhood: hood, lat: point![0], lng: point![1], photos })
        setDone(req.id)
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Não foi possível enviar. Tente novamente.')
      } finally {
        setSending(false)
      }
      return
    }
    setStep(step + 1)
  }

  const back = () => {
    setError('')
    if (step === 1) navigate(-1)
    else setStep(step - 1)
  }

  if (done) {
    return (
      <div className="success">
        <div className="success-ico">
          <IconCheck size={56} strokeWidth={2.6} />
        </div>
        <h1>Denúncia enviada!</h1>
        <p>
          Protocolo <strong>{done}</strong>. A prefeitura foi notificada e você vai acompanhar cada etapa por aqui.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate(`/app/solicitacao/${done}`, { replace: true })}>
          Acompanhar solicitação
        </button>
        <button className="btn btn-outline btn-lg" onClick={() => navigate('/app', { replace: true })}>
          Voltar ao início
        </button>
      </div>
    )
  }

  return (
    <div className="wizard">
      <header className="wizard-head">
        <button className="icon-btn" onClick={back} aria-label="Voltar">
          <IconArrowLeft size={24} />
        </button>
        <h1>Nova denúncia</h1>
        <span style={{ width: 40 }} />
      </header>
      <Steps step={step} />

      <div className="wizard-body">
        {step === 1 && (
          <>
            <h2 className="wizard-title">1. Onde está o problema</h2>
            <div className="loc-fields">
              <input className="input-soft" placeholder="Rua, número ou referência" aria-label="Local do problema" maxLength={160} value={address} onChange={(e) => setAddress(e.target.value)} />
              <select className="input-soft" aria-label="Bairro" value={hood} onChange={(e) => setHood(e.target.value)}>
                <option value="">Bairro</option>
                {[...new Set([...NEIGHBORHOODS, ...(hood ? [hood] : [])])].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <div className="input-soft as-label">
                <IconPin size={18} /> Defina o local no mapa
                <button type="button" className="link small push" onClick={useMyLocation} disabled={locating}>
                  <IconTarget size={16} /> {locating ? 'Localizando…' : point && accuracy != null ? 'Tentar de novo' : 'Usar minha localização'}
                </button>
              </div>
            </div>
            <div className="wizard-map">
              <MapView picked={point} onPick={pick} flyTo={flyTarget} accuracy={accuracy} zoom={CITY.zoom} />
            </div>
            <div className="selected-loc">
              <strong>Local selecionado</strong>
              <small className="muted">
                {point ? `${address || 'Ponto marcado no mapa'}${hood ? ' - ' + hood : ''}` : 'Toque no mapa para marcar o ponto exato'}
              </small>
              {point && (
                <small className={`loc-accuracy ${accuracy != null && accuracy > 50 ? 'warn' : ''}`}>
                  {locating
                    ? `Melhorando a precisão… (±${accuracy ?? '–'} m)`
                    : accuracy == null
                      ? 'Ponto ajustado por você. Arraste o pino para corrigir, se precisar.'
                      : accuracy > 50
                        ? `Precisão baixa (±${accuracy} m). Arraste o pino ou toque no local exato.`
                        : `Precisão de ±${accuracy} m. Arraste o pino para ajustar.`}
                </small>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="wizard-title">2. Categoria</h2>
            <p className="wizard-sub">Qual a categoria do seu problema?</p>
            <div className="cat-grid">
              {(Object.keys(CATEGORIES) as CategoryId[]).map((c) => (
                <button key={c} type="button" className={`cat-tile ${category === c ? 'on' : ''}`} onClick={() => setCategory(c)} aria-pressed={category === c}>
                  <CategoryIcon id={c} size={44} />
                  <span>{CATEGORIES[c].label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="wizard-title">3. Detalhe</h2>
            <p className="wizard-sub">Descreva o problema</p>
            <div className="textarea-wrap">
              <textarea placeholder="Descreva o problema..." aria-label="Descrição do problema" maxLength={MAX_DESC} value={desc} onChange={(e) => setDesc(e.target.value)} rows={7} />
              <small>{desc.length}/{MAX_DESC}</small>
            </div>
            <h3 className="wizard-h3">Fotos ou vídeos (opcional)</h3>
            <div className="photo-row">
              {photos.map((p, i) => (
                <div key={i} className="photo-slot filled">
                  <img src={p} alt={`Foto ${i + 1}`} />
                  <button type="button" className="remove" onClick={() => setPhotos(photos.filter((_, k) => k !== i))} aria-label="Remover foto">
                    <IconX size={14} />
                  </button>
                </div>
              ))}
              {Array.from({ length: Math.max(0, MAX_PHOTOS - 1 - photos.length) }).map((_, i) => (
                <div key={'e' + i} className="photo-slot" />
              ))}
              {photos.length < MAX_PHOTOS && (
                <button type="button" className="photo-slot add" onClick={() => fileRef.current?.click()} aria-label="Adicionar foto">
                  <IconCamera size={36} />
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            </div>
          </>
        )}
        {error && <p className="form-error">{error}</p>}
      </div>

      <footer className="wizard-foot">
        <button className="btn btn-outline btn-lg" onClick={back}>Voltar</button>
        <button className="btn btn-primary btn-lg" onClick={next} disabled={sending}>{sending ? 'Enviando…' : step === 3 ? 'Enviar denúncia' : 'Continuar'}</button>
      </footer>
    </div>
  )
}
