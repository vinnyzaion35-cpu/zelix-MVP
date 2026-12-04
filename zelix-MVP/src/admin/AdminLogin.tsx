import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { IconLock, IconUser } from '../components/Icons'
import { Logo } from '../components/ui'
import { CITY } from '../data/constants'
import { loginAdmin } from '../data/store'

export default function AdminLogin() {
  const navigate = useNavigate()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/admin'
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('')
  return (
    <div className="admin-login">
      <div className="admin-login-brand">
        <Logo size={72} sub="Prefeituras" />
        <p>Painel de gestão de solicitações urbanas da Prefeitura de {CITY.name}.</p>
      </div>
      <form
        className="login-card"
        onSubmit={(e) => {
          e.preventDefault()
          loginAdmin(email)
          navigate(from, { replace: true })
        }}
      >
        <h1>Acesso da prefeitura</h1>
        <label className="field-icon">
          <IconUser size={20} />
          <input placeholder="E-mail institucional" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </label>
        <label className="field-icon">
          <IconLock size={20} />
          <input type="password" placeholder="Senha" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="current-password" />
        </label>
        <button className="btn btn-primary btn-lg">Entrar no painel</button>
        <p className="hint">Demonstração: deixe os campos em branco e clique em Entrar.</p>
        <Link to="/" className="link small center">← Voltar</Link>
      </form>
    </div>
  )
}
