import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { safeFrom } from '../citizen/Login'
import { IconEye, IconEyeOff, IconLock, IconUser } from '../components/Icons'
import { Logo } from '../components/ui'
import { CITY } from '../data/constants'
import { loginAdmin, useAdmin, useAuthLoaded } from '../data/store'

export default function AdminLogin() {
  const navigate = useNavigate()
  const loc = useLocation()
  const admin = useAdmin()
  const authLoaded = useAuthLoaded()
  const from = safeFrom((loc.state as { from?: string } | null)?.from, '/admin')
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (authLoaded && admin) return <Navigate to={from} replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    if (!email.trim() || !pwd) return setError('Informe e-mail e senha.')
    setBusy(true)
    try {
      await loginAdmin(email.trim(), pwd)
      setPwd('')
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login-brand">
        <Logo size={72} sub="Prefeituras" />
        <p>Painel de gestão de solicitações urbanas da Prefeitura de {CITY.name}.</p>
      </div>
      <form className="login-card" onSubmit={submit} noValidate>
        <h1>Acesso da prefeitura</h1>
        <label className="field-icon">
          <IconUser size={20} />
          <input type="email" inputMode="email" placeholder="E-mail institucional" aria-label="E-mail institucional" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} />
        </label>
        <label className="field-icon">
          <IconLock size={20} />
          <input type={show ? 'text' : 'password'} placeholder="Senha" aria-label="Senha" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="current-password" maxLength={128} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
            {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Aguarde…' : 'Entrar no painel'}</button>
        <p className="hint">Acesso restrito a servidores autorizados. Por segurança, o painel desconecta após 30 minutos sem uso.</p>
        <Link to="/" className="link small center">← Voltar</Link>
      </form>
    </div>
  )
}
