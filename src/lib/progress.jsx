import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useMateri } from './materiContext'

const KUNCI = 'electralearn-progress-v1'
const AWAL = {
  materiDibaca: [],
  simulasiDipakai: 0,
  soalDikerjakan: 0,
  skor: [],
  aktivitas: [],
}

const ProgressContext = createContext(null)

function muat() {
  try {
    const mentah = localStorage.getItem(KUNCI)
    if (!mentah) return AWAL
    return { ...AWAL, ...JSON.parse(mentah) }
  } catch {
    return AWAL
  }
}

export function ProgressProvider({ children }) {
  const [data, setData] = useState(muat)
  const { daftarMateri } = useMateri()

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(data))
    } catch {
      // Penyimpanan bisa diblokir; aplikasi tetap berjalan normal.
    }
  }, [data])

  const catat = useCallback((jenis, detail) => {
    setData((prev) => ({
      ...prev,
      aktivitas: [
        {
          id: `${Date.now()}-${Math.random()}`,
          jenis,
          detail,
          waktu: new Date().toISOString(),
        },
        ...prev.aktivitas,
      ].slice(0, 40),
    }))
  }, [])

  const tandaiMateri = useCallback(
    (id, judul) => {
      if (data.materiDibaca.includes(id)) return
      setData((prev) => ({ ...prev, materiDibaca: [...prev.materiDibaca, id] }))
      catat('materi', `Membaca materi: ${judul}`)
    },
    [catat, data.materiDibaca],
  )

  const catatSimulasi = useCallback(() => {
    setData((prev) => ({ ...prev, simulasiDipakai: prev.simulasiDipakai + 1 }))
    catat('simulasi', 'Menggunakan simulasi gelombang elektromagnetik')
  }, [catat])

  const catatSoal = useCallback((jumlah) => {
    setData((prev) => ({ ...prev, soalDikerjakan: prev.soalDikerjakan + jumlah }))
    catat('latihan', `Mengerjakan ${jumlah} soal objektif`)
  }, [catat])

  const simpanSkor = useCallback(
    (masukan) => {
      setData((prev) => ({
        ...prev,
        skor: [...prev.skor, { ...masukan, waktu: new Date().toISOString() }].slice(-30),
      }))
      catat('skor', `Menyimpan skor ${masukan.skor}/${masukan.total ?? 100}`)
    },
    [catat],
  )

  const resetProgress = useCallback(() => {
    setData(AWAL)
  }, [])

  // Materi kustom yang sudah dihapus tidak boleh ikut dihitung.
  const materiDibacaValid = useMemo(
    () => data.materiDibaca.filter((id) => daftarMateri.some((m) => m.id === id)),
    [data.materiDibaca, daftarMateri],
  )

  const persentase = useMemo(() => {
    const materi = daftarMateri.length
      ? Math.round((materiDibacaValid.length / daftarMateri.length) * 100)
      : 0
    const simulasi = Math.min(100, Math.round((data.simulasiDipakai / 3) * 100))
    const latihan = Math.min(100, Math.round((data.soalDikerjakan / 8) * 100))
    const essay = data.skor.length > 0 ? 100 : 0
    const keseluruhan = Math.round((materi + simulasi + latihan + essay) / 4)
    return { materi, simulasi, latihan, essay, keseluruhan }
  }, [data, daftarMateri.length, materiDibacaValid.length])

  const nilai = useMemo(
    () => ({
      ...data,
      materiDibaca: materiDibacaValid,
      totalMateri: daftarMateri.length,
      persentase,
      tandaiMateri,
      catatSimulasi,
      catatSoal,
      simpanSkor,
      resetProgress,
    }),
    [
      data,
      daftarMateri.length,
      materiDibacaValid,
      persentase,
      tandaiMateri,
      catatSimulasi,
      catatSoal,
      simpanSkor,
      resetProgress,
    ],
  )

  return <ProgressContext.Provider value={nilai}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  const konteks = useContext(ProgressContext)
  if (!konteks) throw new Error('useProgress harus dipakai di dalam ProgressProvider')
  return konteks
}
