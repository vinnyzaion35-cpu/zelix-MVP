import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { IconEye, IconEyeOff, IconLock, IconMail, IconUser } from '../components/Icons'
import { loginCitizen, registerCitizen, requestPasswordReset, setNewPassword, useCitizen, useRecovery, ApiError } from '../data/store'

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
      setError(err instanceof ApiError ? err.message : 'Não foi possível entrar.')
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
        <Link to="/app/login" className="btn btn-primary btn-lg btn-block">Ir para o login</Link>
      </AuthShell>
    )

  return (
    <AuthLayout
      title={mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
      subtitle={mode === 'login' ? 'Entre para denunciar e acompanhar as solicitações da sua cidade.' : 'É grátis e leva menos de um minuto.'}
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        {mode === 'register' && (
          <Field label="Nome completo" icon={<IconUser size={20} />}>
            <input placeholder="Como você quer ser chamado" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
          </Field>
        )}
        <Field label="E-mail" icon={<IconMail size={20} />}>
          <input
            type="email"
            inputMode="email"
            placeholder="voce@exemplo.com"
            value={id}
            onChange={(e) => setId(e.target.value)}
            autoComplete={mode === 'login' ? 'username' : 'email'}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
          />
        </Field>
        <Field
          label="Senha"
          icon={<IconLock size={20} />}
          aside={mode === 'login' ? <Link to="/app/esqueci" className="auth-forgot">Esqueceu a senha?</Link> : undefined}
          hint={mode === 'register' ? 'Mínimo de 8 caracteres, com letras e números.' : undefined}
        >
          <input type={show ? 'text' : 'password'} placeholder={mode === 'login' ? 'Sua senha' : 'Crie uma senha'} maxLength={128} value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
            {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>
        <p className="auth-switch">
          {mode === 'login' ? (
            <>
              Ainda não tem conta? <Link to="/app/cadastro" className="link">Criar conta grátis</Link>
            </>
          ) : (
            <>
              Já tem conta? <Link to="/app/login" className="link">Entrar</Link>
            </>
          )}
        </p>
      </form>
    </AuthLayout>
  )
}

/** Campo com rótulo visível, ícone e (opcional) link ao lado do rótulo e dica abaixo. */
export function Field({ label, icon, aside, hint, children }: { label: string; icon: React.ReactNode; aside?: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <span className="auth-label">{label}</span>
        {aside}
      </div>
      <label className="auth-input" aria-label={label}>
        {icon}
        {children}
      </label>
      {hint && <small className="auth-hint">{hint}</small>}
    </div>
  )
}

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <AuthLayout title={title}>
      <div className="auth-form">{children}</div>
    </AuthLayout>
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
        <Link to="/app/login" className="btn btn-primary btn-lg btn-block">Voltar ao login</Link>
      </AuthShell>
    )
  return (
    <AuthLayout title="Recuperar senha" subtitle="Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.">
      <form
        className="auth-form"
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
            setError(err instanceof ApiError ? err.message : 'Não foi possível enviar.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <Field label="E-mail" icon={<IconMail size={20} />}>
          <input type="email" inputMode="email" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} />
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Aguarde…' : 'Enviar link'}</button>
        <p className="auth-switch"><Link to="/app/login" className="link">← Voltar ao login</Link></p>
      </form>
    </AuthLayout>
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
        <Link to="/app/esqueci" className="btn btn-primary btn-lg btn-block">Pedir novo link</Link>
      </AuthShell>
    )
  return (
    <AuthLayout title="Nova senha" subtitle="Os outros aparelhos conectados à sua conta serão desconectados.">
      <form
        className="auth-form"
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
            setError(err instanceof ApiError ? err.message : 'Não foi possível salvar.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <Field label="Nova senha" icon={<IconLock size={20} />} hint="Mínimo de 8 caracteres, com letras e números.">
          <input type="password" placeholder="Crie uma senha" autoComplete="new-password" maxLength={128} value={pwd} onChange={(e) => setPwd(e.target.value)} />
        </Field>
        <Field label="Confirme a nova senha" icon={<IconLock size={20} />}>
          <input type="password" placeholder="Repita a senha" autoComplete="new-password" maxLength={128} value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar nova senha'}</button>
      </form>
    </AuthLayout>
  )
}
