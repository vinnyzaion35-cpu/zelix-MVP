import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { IconEye, IconEyeOff, IconLock, IconUser } from '../components/Icons'
import { Logo } from '../components/ui'
import { loginCitizen, registerCitizen } from '../data/store'

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  )
}

export default function Login({ mode = 'login' }: { mode?: 'login' | 'register' }) {
  const navigate = useNavigate()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/app'
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [pwd, setPwd] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'register') {
      if (name.trim().length < 3) return setError('Informe seu nome completo.')
      if (!/^\S+@\S+\.\S+$/.test(id) && !/^\d{10,11}$/.test(id.replace(/\D/g, ''))) return setError('Informe um e-mail ou celular válido.')
      if (pwd.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.')
      registerCitizen(name, id)
    } else {
      if (id && pwd.length < 4) return setError('Senha inválida.')
      loginCitizen(id)
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="login">
      <div className="login-top">
        <Logo size={64} />
      </div>
      <form className="login-card" onSubmit={submit}>
        <h1>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        {mode === 'register' && (
          <label className="field-icon">
            <IconUser size={20} />
            <input placeholder="Nome completo" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="field-icon">
          <IconUser size={20} />
          <input
            placeholder={mode === 'login' ? 'Nome de usuário, e-mail ou celular' : 'E-mail ou celular'}
            value={id}
            onChange={(e) => setId(e.target.value)}
            autoComplete="username"
          />
        </label>
        <label className="field-icon">
          <IconLock size={20} />
          <input type={show ? 'text' : 'password'} placeholder="Senha" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
            {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </label>
        {mode === 'login' && (
          <button type="button" className="link right" onClick={() => alert('Enviaremos um link de recuperação para o seu e-mail cadastrado.')}>
            Esqueceu a senha?
          </button>
        )}
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary btn-lg" type="submit">
          {mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>
        <span className="or">ou</span>
        <button
          type="button"
          className="btn btn-outline btn-google"
          onClick={() => {
            loginCitizen('')
            navigate(from, { replace: true })
          }}
        >
          <GoogleG /> Entrar com Google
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
        {mode === 'login' && <p className="hint">Demonstração: deixe os campos em branco e toque em Entrar.</p>}
      </form>
    </div>
  )
}
