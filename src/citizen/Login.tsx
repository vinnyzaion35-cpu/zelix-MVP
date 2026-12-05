import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { IconEye, IconEyeOff, IconLock, IconUser } from '../components/Icons'
import { Logo } from '../components/ui'
import { loginCitizen, registerCitizen, requestPasswordReset, setNewPassword, useCitizen, useRecovery } from '../data/store'

/** Só aceita redirecionar para telas do próprio app. */
export function safeFrom(v: unknown, prefix: string) {
  return typeof v === 'string' && v.startsWith(prefix) && !v.startsWith('//') ? v : prefix
}

export default function Login({ mode = 'login' }: { mode?: 'login' | 'register' }) {
  const navigate = useNavigate()
  const loc = useLocation()
  const from = safeFrom((loc.state as { from?: string } | null)?.from, '/app')
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [pwd, setPwd] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    const email = id.trim()
    if (mode === 'register' && name.trim().length < 3) return setError('Informe seu nome completo.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Informe um e-mail válido.')
    if (mode === 'register' && pwd.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres, com letras e números.')
    if (!pwd) return setError('Informe sua senha.')
    setBusy(true)
    try {
      if (mode === 'register') {
        const r = await registerCitizen(name.trim(), email, pwd)
        setPwd('')
        if (r === 'confirm') return setSent(true)
      } else await loginCitizen(email, pwd)
      setPwd('')
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <AuthShell title="Confirme seu e-mail">
        <p className="auth-text">
          Enviamos um link de confirmação para <strong>{id.trim()}</strong>. Abra o e-mail <strong>neste aparelho</strong> e toque no link para ativar sua conta.
        </p>
        <p className="hint">Não chegou? Confira a caixa de spam ou tente criar a conta de novo em alguns minutos.</p>
        <Link to="/app/login" className="btn btn-primary btn-lg">Ir para o login</Link>
      </AuthShell>
    )

  return (
    <div className="login">
      <div className="login-top">
        <Logo size={64} />
      </div>
      <form className="login-card" onSubmit={submit} noValidate>
        <h1>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        {mode === 'register' && (
          <label className="field-icon">
            <IconUser size={20} />
            <input placeholder="Nome completo" aria-label="Nome completo" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
          </label>
        )}
        <label className="field-icon">
          <IconUser size={20} />
          <input
            type="email"
            inputMode="email"
            placeholder="E-mail"
            aria-label="E-mail"
            value={id}
            onChange={(e) => setId(e.target.value)}
            autoComplete={mode === 'login' ? 'username' : 'email'}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
          />
        </label>
        <label className="field-icon">
          <IconLock size={20} />
          <input type={show ? 'text' : 'password'} placeholder="Senha" aria-label="Senha" maxLength={128} value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
            {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </label>
        {mode === 'login' && <Link to="/app/esqueci" className="link right">Esqueceu a senha?</Link>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {mode === 'register' && <p className="hint left">Mínimo de 8 caracteres, com letras e números.</p>}
        <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>
        <p className="login-foot">
          {mode === 'login' ? (
            <>
              Ainda não tem uma conta?
              <br />
              <Link to="/app/cadastro" className="link">Criar conta</Link>
            </>
          ) : (
            <>
              Já tem conta? <Link to="/app/login" className="link">Entrar</Link>
            </>
          )}
        </p>
      </form>
    </div>
  )
}

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="login">
      <div className="login-top">
        <Logo size={64} />
      </div>
      <div className="login-card">
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (sent)
    return (
      <AuthShell title="Verifique seu e-mail">
        <p className="auth-text">Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Abra o link <strong>neste aparelho</strong>.</p>
        <Link to="/app/login" className="btn btn-primary btn-lg">Voltar ao login</Link>
      </AuthShell>
    )
  return (
    <div className="login">
      <div className="login-top">
        <Logo size={64} />
      </div>
      <form
        className="login-card"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          setError('')
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError('Informe um e-mail válido.')
          setBusy(true)
          try {
            await requestPasswordReset(email.trim())
            setSent(true)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível enviar.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <h1>Recuperar senha</h1>
        <p className="auth-text">Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.</p>
        <label className="field-icon">
          <IconUser size={20} />
          <input type="email" inputMode="email" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Aguarde…' : 'Enviar link'}</button>
        <Link to="/app/login" className="link small center">← Voltar ao login</Link>
      </form>
    </div>
  )
}

export function NewPassword() {
  const user = useCitizen()
  const recovery = useRecovery()
  const navigate = useNavigate()
  const [pwd, setPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user || !recovery)
    return (
      <AuthShell title="Link expirado">
        <p className="auth-text">Este link de recuperação não é mais válido. Peça um novo e abra no mesmo aparelho em que fez o pedido.</p>
        <Link to="/app/esqueci" className="btn btn-primary btn-lg">Pedir novo link</Link>
      </AuthShell>
    )
  return (
    <div className="login">
      <div className="login-top">
        <Logo size={64} />
      </div>
      <form
        className="login-card"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          setError('')
          if (pwd.length < 8 || !/[a-zA-Z]/.test(pwd) || !/[^a-zA-Z]/.test(pwd)) return setError('Use pelo menos 8 caracteres, com letras e números.')
          if (pwd !== confirmPwd) return setError('A confirmação não confere com a nova senha.')
          setBusy(true)
          try {
            await setNewPassword(pwd)
            navigate('/app', { replace: true })
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível salvar.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <h1>Nova senha</h1>
        <label className="field-icon">
          <IconLock size={20} />
          <input type="password" placeholder="Nova senha" aria-label="Nova senha" autoComplete="new-password" maxLength={128} value={pwd} onChange={(e) => setPwd(e.target.value)} />
        </label>
        <label className="field-icon">
          <IconLock size={20} />
          <input type="password" placeholder="Confirme a nova senha" aria-label="Confirme a nova senha" autoComplete="new-password" maxLength={128} value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
        </label>
        <p className="hint left">Mínimo de 8 caracteres, com letras e números. Os outros aparelhos serão desconectados.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar nova senha'}</button>
      </form>
    </div>
  )
}
