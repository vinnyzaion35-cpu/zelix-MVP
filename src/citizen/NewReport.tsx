import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CameraCapture from '../components/CameraCapture'
import MapView from '../components/MapView'
import VoiceInput from '../components/VoiceInput'
import { compressImage } from '../components/format'
import { CategoryIcon, IconArrowLeft, IconCamera, IconCheck, IconImage, IconPin, IconTarget, IconX } from '../components/Icons'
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

const STEP_NAMES = ['Local', 'Categoria', 'Detalhes']

/** Exemplos mostrados em cada categoria para ajudar na escolha. */
const CAT_HINTS: Record<CategoryId, string> = {
  buraco: 'Buracos, afundamentos e asfalto danificado',
  lixo: 'Lixo acumulado, entulho e descarte irregular',
  iluminacao: 'Poste apagado, piscando ou danificado',
  calcada: 'Calçada quebrada, obstruída ou sem acesso',
  esgoto: 'Vazamento, bueiro entupido e alagamento',
  poda: 'Árvore caída, galhos e mato alto',
  outros: 'Qualquer outro problema urbano',
}

function Steps({ step }: { step: number }) {
  return (
    <ol className="steps" aria-label={`Etapa ${step} de 3`}>
      {STEP_NAMES.map((name, i) => {
        const n = i + 1
        return (
          <li key={n} className={`step ${n === step ? 'current' : ''} ${n < step ? 'done' : ''}`} aria-current={n === step ? 'step' : undefined}>
            <span className="step-dot">{n < step ? <IconCheck size={16} strokeWidth={3} /> : n}</span>
            <span className="step-name">{name}</span>
          </li>
        )
      })}
    </ol>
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
  const timerRef = useRef<number | null>(null)
  const geoSeq = useRef(0)
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [desc, setDesc] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [camOpen, setCamOpen] = useState(false)
  // Sem acesso à câmera pelo navegador, "Tirar foto" passa a abrir a câmera nativa do aparelho.
  const [nativeCam, setNativeCam] = useState(false)
  const camInputRef = useRef<HTMLInputElement>(null)
  const openCamera = () => {
    setError('')
    if (nativeCam || !navigator.mediaDevices?.getUserMedia) return camInputRef.current?.click()
    setCamOpen(true)
  }
  const onCamUnavailable = (reason: string) => {
    setCamOpen(false)
    setNativeCam(true)
    setError(
      reason === 'denied'
        ? 'O acesso à câmera foi bloqueado. Libere a câmera nas permissões do navegador ou toque em "Tirar foto" de novo para usar a câmera do aparelho.'
        : 'Não foi possível abrir a câmera aqui. Toque em "Tirar foto" de novo para usar a câmera do aparelho, ou escolha da galeria.',
    )
  }
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const stopWatch = () => {
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current)
    if (timerRef.current != null) window.clearTimeout(timerRef.current)
    watchRef.current = null
    timerRef.current = null
  }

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
    timerRef.current = window.setTimeout(() => {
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
        if (pos.coords.accuracy <= GOOD_ACCURACY) finish()
      },
      (err) => {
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

  // Já começa a localizar ao abrir a tela; para tudo ao sair dela.
  useEffect(() => {
    useMyLocation()
    return stopWatch
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const addPhotos = async (list: FileList | File[] | null) => {
    if (!list) return
    const files = Array.from(list)
    const room = MAX_PHOTOS - photos.length
    const valid = files.filter((f) => /^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) && f.size <= 25 * 1024 * 1024)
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
        <h1>Solicitação enviada!</h1>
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
        <h1>Nova solicitação</h1>
        <span style={{ width: 40 }} />
      </header>
      <Steps step={step} />

      <div className="wizard-body">
        {step === 1 && (
          <>
            <h2 className="wizard-title">Onde está o problema?</h2>
            <p className="wizard-sub">Use sua localização ou toque no mapa. Você pode arrastar o pino para o ponto exato.</p>
            <div className="loc-fields">
              <input className="input-soft" placeholder="Rua, número ou referência" aria-label="Local do problema" maxLength={160} value={address} onChange={(e) => setAddress(e.target.value)} />
              <select className="input-soft" aria-label="Bairro" value={hood} onChange={(e) => setHood(e.target.value)}>
                <option value="">Bairro</option>
                {[...new Set([...NEIGHBORHOODS, ...(hood ? [hood] : [])])].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>
            <button type="button" className={`locate-btn ${locating ? 'busy' : ''}`} onClick={useMyLocation} disabled={locating}>
              <IconTarget size={18} /> {locating ? 'Localizando…' : point && accuracy != null ? 'Atualizar minha localização' : 'Usar minha localização'}
            </button>
            <div className="wizard-map">
              <MapView picked={point} onPick={pick} flyTo={flyTarget} accuracy={accuracy} zoom={CITY.zoom} />
            </div>
            <div className={`selected-loc ${point ? 'set' : ''}`}>
              <span className="selected-ico"><IconPin size={18} /></span>
              <div className="selected-text">
              <strong>{point ? 'Local selecionado' : 'Nenhum local marcado'}</strong>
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
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="wizard-title">Qual é o tipo do problema?</h2>
            <p className="wizard-sub">Escolha a categoria que mais se aproxima. Ela define a equipe que vai atender.</p>
            <div className="cat-grid">
              {(Object.keys(CATEGORIES) as CategoryId[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`cat-tile ${category === c ? 'on' : ''}`}
                  style={{ '--c': CATEGORIES[c].color } as React.CSSProperties}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                >
                  <span className="cat-bubble">
                    <CategoryIcon id={c} size={30} />
                  </span>
                  <span className="cat-text">
                    <strong>{CATEGORIES[c].label}</strong>
                    <small>{CAT_HINTS[c]}</small>
                  </span>
                  <span className="cat-check" aria-hidden="true">
                    <IconCheck size={14} strokeWidth={3} />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="wizard-title">Conte o que está acontecendo</h2>
            <p className="wizard-sub">Quanto mais detalhes, mais rápido a equipe resolve.</p>
            {category && (
              <div className="wizard-summary">
                <span className="cat-ico" style={{ background: CATEGORIES[category].color }}>
                  <CategoryIcon id={category} size={14} />
                </span>
                <span className="ellipsis">
                  <strong>{CATEGORIES[category].label}</strong> · {address || 'Local marcado no mapa'}
                </span>
              </div>
            )}
            <div className="textarea-wrap">
              <textarea id="desc" placeholder="Ex.: Buraco grande em frente ao número 120, perto da escola. Está aumentando com a chuva." aria-label="Descrição do problema" maxLength={MAX_DESC} value={desc} onChange={(e) => setDesc(e.target.value)} rows={7} />
              <small>{desc.length}/{MAX_DESC}</small>
            </div>
            <VoiceInput value={desc} onChange={setDesc} max={MAX_DESC} onError={setError} targetId="desc" />
            <h3 className="wizard-h3">Fotos <span className="muted">(opcional, até {MAX_PHOTOS})</span></h3>
            {photos.length < MAX_PHOTOS && (
              <div className="photo-actions">
                <button type="button" className="photo-btn primary" onClick={openCamera}>
                  <IconCamera size={22} />
                  <span><strong>Tirar foto</strong><small>Usar a câmera agora</small></span>
                </button>
                <button type="button" className="photo-btn" onClick={() => fileRef.current?.click()}>
                  <IconImage size={22} />
                  <span><strong>Galeria</strong><small>Escolher do aparelho</small></span>
                </button>
              </div>
            )}
            {photos.length > 0 && (
              <div className="photo-row">
                {photos.map((p, i) => (
                  <div key={i} className="photo-slot filled">
                    <img src={p} alt={`Foto ${i + 1}`} />
                    <button type="button" className="remove" onClick={() => setPhotos(photos.filter((_, k) => k !== i))} aria-label="Remover foto">
                      <IconX size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            <input ref={camInputRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            {camOpen && <CameraCapture remaining={MAX_PHOTOS - photos.length} onCapture={(f) => addPhotos([f])} onClose={() => setCamOpen(false)} onUnavailable={onCamUnavailable} />}
          </>
        )}
        {error && <p className="form-error">{error}</p>}
      </div>

      <footer className="wizard-foot">
        <button className="btn btn-outline btn-lg" onClick={back}>Voltar</button>
        <button className="btn btn-primary btn-lg" onClick={next} disabled={sending}>{sending ? 'Enviando…' : step === 3 ? 'Enviar solicitação' : 'Continuar'}</button>
      </footer>
    </div>
  )
}
