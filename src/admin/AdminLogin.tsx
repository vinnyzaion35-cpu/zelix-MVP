import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Field, safeFrom } from '../citizen/Login'
import { AuthLayout } from '../components/AuthLayout'
import { IconEye, IconEyeOff, IconLock, IconMail } from '../components/Icons'
import { loginAdmin, useAdmin, useAuthLoaded, ApiError } from '../data/store'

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
      setError(err instanceof ApiError ? err.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout variant="admin" title="Acesso da prefeitura" subtitle="Use o e-mail e a senha da sua conta de gestor.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field label="E-mail institucional" icon={<IconMail size={20} />}>
          <input type="email" inputMode="email" placeholder="nome@prefeitura.gov.br" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} />
        </Field>
        <Field label="Senha" icon={<IconLock size={20} />}>
          <input type={show ? 'text' : 'password'} placeholder="Sua senha" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="current-password" maxLength={128} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
            {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Aguarde…' : 'Entrar no painel'}</button>
        <p className="auth-note"><IconLock size={16} /> Acesso restrito a servidores autorizados. O painel desconecta após 30 minutos sem uso.</p>
        <p className="auth-switch"><Link to="/" className="link">← Voltar ao início</Link></p>
      </form>
    </AuthLayout>
  )
}
