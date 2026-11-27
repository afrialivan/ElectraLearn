import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { MateriProvider } from './lib/materiContext'
import { ProgressProvider } from './lib/progress'
import Beranda from './pages/Beranda'
import Dashboard from './pages/Dashboard'
import Materi from './pages/Materi'
import KelolaMateri from './pages/KelolaMateri'
import Spektrum from './pages/Spektrum'
import Simulasi from './pages/Simulasi'
import LatihanSoal from './pages/LatihanSoal'
import AiFeedback from './pages/AiFeedback'
import TanyaAI from './pages/TanyaAI'
import Progress from './pages/Progress'

export default function App() {
  return (
    <MateriProvider>
      <ProgressProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Beranda />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="materi" element={<Materi />} />
            <Route path="kelola-materi" element={<KelolaMateri />} />
            <Route path="spektrum" element={<Spektrum />} />
            <Route path="simulasi" element={<Simulasi />} />
            <Route path="latihan" element={<LatihanSoal />} />
            <Route path="feedback" element={<AiFeedback />} />
            <Route path="tanya-ai" element={<TanyaAI />} />
            <Route path="progress" element={<Progress />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ProgressProvider>
    </MateriProvider>
  )
}
