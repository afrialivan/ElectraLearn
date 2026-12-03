import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAdmin, RequireAuth, RequireStudent } from './components/AuthGate'
import { AuthProvider } from './lib/authContext'
import { MateriProvider } from './lib/materiContext'
import { PreviewProvider } from './lib/previewContext'
import { ProgressProvider } from './lib/progress'
import Beranda from './pages/Beranda'
import Dashboard from './pages/Dashboard'
import Materi from './pages/Materi'
import Spektrum from './pages/Spektrum'
import Simulasi from './pages/Simulasi'
import LatihanSoal from './pages/LatihanSoal'
import TanyaAI from './pages/TanyaAI'
import Progress from './pages/Progress'
import Login from './pages/Login'
import AdminDashboard from './pages/admin/AdminDashboard'

export default function App() {
  return (
    <AuthProvider>
      <PreviewProvider>
        <MateriProvider>
          <ProgressProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<RequireAuth><Layout /></RequireAuth>}>
                <Route element={<RequireStudent><Outlet /></RequireStudent>}>
                  <Route index element={<Beranda />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="materi" element={<Materi />} />
                  <Route path="spektrum" element={<Spektrum />} />
                  <Route path="simulasi" element={<Simulasi />} />
                  <Route path="latihan" element={<LatihanSoal />} />
                  <Route path="tanya-ai" element={<TanyaAI />} />
                  <Route path="progress" element={<Progress />} />
                </Route>
                <Route element={<RequireAdmin><Outlet /></RequireAdmin>}>
                  <Route path="admin" element={<AdminDashboard />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </ProgressProvider>
        </MateriProvider>
      </PreviewProvider>
    </AuthProvider>
  )
}
