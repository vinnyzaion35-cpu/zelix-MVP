import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './admin/AdminLayout'
import AdminLogin from './admin/AdminLogin'
import AdminMap from './admin/AdminMap'
import Overview from './admin/Overview'
import RequestDetail from './admin/RequestDetail'
import Requests from './admin/Requests'
import Reports from './admin/Reports'
import Teams from './admin/Teams'
import Triage from './admin/Triage'
import CitizenLayout from './citizen/CitizenLayout'
import History from './citizen/History'
import Home from './citizen/Home'
import Login, { ForgotPassword, NewPassword } from './citizen/Login'
import MapPage from './citizen/MapPage'
import NewReport from './citizen/NewReport'
import Profile, { ProfileSection } from './citizen/Profile'
import ReportDetail from './citizen/ReportDetail'
import Landing from './Landing'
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
import { initInstall } from './pwa/install'

initInstall()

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
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="solicitacoes" element={<Requests />} />
          <Route path="solicitacoes/:id" element={<RequestDetail />} />
          <Route path="mapa" element={<AdminMap />} />
          <Route path="triagem" element={<Triage />} />
          <Route path="equipes" element={<Teams />} />
          <Route path="relatorios" element={<Reports />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
