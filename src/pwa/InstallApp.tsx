import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconArrowRight, IconDownload, IconX } from '../components/Icons'
import { useInstall } from './install'

const DISMISS_KEY = 'zelix.install.dismissed'

/** Passo a passo para navegadores que não abrem o pedido de instalação sozinhos (iPhone e outros). */
function Guide({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  return createPortal(
    <div className="inst-scrim" onClick={onClose}>
      <div className="inst-sheet" role="dialog" aria-modal="true" aria-label="Adicionar à tela inicial" onClick={(e) => e.stopPropagation()}>
        <button className="inst-x" onClick={onClose} aria-label="Fechar"><IconX size={20} /></button>
        <img src="/icons/icon-192.png" alt="" width={64} height={64} />
        <h3>Adicionar o Zelix à tela inicial</h3>
        <ol>
          {ios ? (
            <>
              <li>No <strong>Safari</strong>, toque no botão <strong>Compartilhar</strong> <span className="inst-key" aria-hidden="true">⬆</span> na barra de baixo.</li>
              <li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li>
              <li>Toque em <strong>Adicionar</strong>. Pronto, o ícone do Zelix aparece no seu celular.</li>
            </>
          ) : (
            <>
              <li>Toque no menu do navegador <span className="inst-key" aria-hidden="true">⋮</span> no canto de cima.</li>
              <li>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
              <li>Confirme. Pronto, o ícone do Zelix aparece no seu celular.</li>
            </>
          )}
        </ol>
        {ios && <p className="muted">No iPhone, isso só funciona pelo Safari.</p>}
        <button className="btn btn-primary" onClick={onClose}>Entendi</button>
      </div>
    </div>,
    document.body,
  )
}

function useInstallAction() {
  const inst = useInstall()
  const [guide, setGuide] = useState(false)
  const run = async () => {
    if (inst.canPrompt) await inst.prompt()
    else setGuide(true)
  }
  const el = guide ? <Guide ios={inst.ios} onClose={() => setGuide(false)} /> : null
  return { ...inst, run, el }
}

const isMobile = () => window.matchMedia?.('(pointer: coarse)').matches

const SNOOZE_DAYS = 7
const snoozed = () => {
  const t = Number(localStorage.getItem(DISMISS_KEY) || 0)
  return Date.now() - t < SNOOZE_DAYS * 864e5
}

/** Mensagem que aparece no site perguntando se a pessoa quer adicionar o atalho na tela inicial. */
export function InstallPrompt() {
  const a = useInstallAction()
  const [open, setOpen] = useState(false)
  const eligible = !a.installed && !snoozed() && (a.canPrompt || isMobile())

  useEffect(() => {
    if (!eligible) return
    const t = setTimeout(() => setOpen(true), 2500)
    return () => clearTimeout(t)
  }, [eligible])

  const later = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setOpen(false)
  }
  if (a.el) return a.el
  if (!open || a.installed) return null
  return createPortal(
    <div className="inst-scrim" onClick={later}>
      <div className="inst-sheet" role="dialog" aria-modal="true" aria-labelledby="inst-q" onClick={(e) => e.stopPropagation()}>
        <img src="/icons/icon-192.png" alt="" width={64} height={64} />
        <h3 id="inst-q">Gostaria de adicionar um atalho?</h3>
        <p className="inst-text">Coloque o Zelix na tela inicial do seu celular e abra com um toque, como um aplicativo.</p>
        <button
          className="btn btn-primary"
          onClick={async () => {
            setOpen(false)
            localStorage.setItem(DISMISS_KEY, String(Date.now()))
            await a.run()
          }}
        >
          Adicionar atalho
        </button>
        <button className="btn btn-ghost inst-later" onClick={later}>Agora não</button>
      </div>
    </div>,
    document.body,
  )
}

/** Item do menu do perfil. */
export function InstallMenuItem() {
  const a = useInstallAction()
  if (a.installed) return null
  return (
    <>
      <button type="button" className="menu-item" onClick={a.run}>
        <IconDownload size={22} /> Instalar o app no celular <IconArrowRight size={20} />
      </button>
      {a.el}
    </>
  )
}
