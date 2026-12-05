import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './admin/AdminLayout'
import AdminLogin from './admin/AdminLogin'
import AdminMap from './admin/AdminMap'
import Overview from './admin/Overview'
import RequestDetail from './admin/RequestDetail'
import Requests from './admin/Requests'
import CitizenLayout from './citizen/CitizenLayout'
import History from './citizen/History'
import Home from './citizen/Home'
import Login, { ForgotPassword, NewPassword } from './citizen/Login'
import MapPage from './citizen/MapPage'
import NewReport from './citizen/NewReport'
import Profile, { Achievements, ProfileSection, Ranking } from './citizen/Profile'
import ReportDetail from './citizen/ReportDetail'
import { Logo } from './components/ui'
import { CITY } from './data/constants'
import { loadSession } from './data/store'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'
import '@fontsource/mulish/700.css'
import '@fontsource/mulish/800.css'
import '@fontsource/mulish/900.css'
import './styles.css'

function Landing() {
  return (
    <div className="landing">
      <Logo size={80} />
      <h1>Sua cidade, mais conectada.</h1>
      <p>
        O cidadão aponta o problema. A prefeitura organiza, encaminha e resolve. Todo mundo acompanha.
        <br />
        Prefeitura de {CITY.name} - {CITY.uf}.
      </p>
      <div className="landing-cards">
        <Link to="/app" className="landing-card">
          <strong>App do cidadão</strong>
          <span>Denuncie problemas, acompanhe o andamento e apoie a sua vizinhança.</span>
        </Link>
        <Link to="/admin" className="landing-card">
          <strong>Painel da prefeitura</strong>
          <span>Visão geral, gestão de solicitações, mapa e registro de resolução.</span>
        </Link>
      </div>
    </div>
  )
}

loadSession()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<CitizenLayout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="cadastro" element={<Login mode="register" />} />
          <Route path="esqueci" element={<ForgotPassword />} />
          <Route path="nova-senha" element={<NewPassword />} />
          <Route path="mapa" element={<MapPage />} />
          <Route path="nova" element={<NewReport />} />
          <Route path="solicitacoes" element={<History />} />
          <Route path="solicitacao/:id" element={<ReportDetail />} />
          <Route path="perfil" element={<Profile />} />
          <Route path="perfil/:section" element={<ProfileSection />} />
          <Route path="ranking" element={<Ranking />} />
          <Route path="conquistas" element={<Achievements />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="solicitacoes" element={<Requests />} />
          <Route path="solicitacoes/:id" element={<RequestDetail />} />
          <Route path="mapa" element={<AdminMap />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
