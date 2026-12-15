import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, PageHeader, ProgressBar } from '../components/ui'
import { useAuth } from '../lib/authContext'
import { useMateri } from '../lib/materiContext'
import { usePreview } from '../lib/previewContext'
import { labelSkorAkhir } from '../lib/penilaian'
import { useProgress } from '../lib/progress'
import { soalDariSesi } from '../lib/sesi'
import { supabase } from '../lib/supabase'

function waktuMulai(iso) {
  if (!iso) return ''
  const tanggal = new Date(iso)
  if (Number.isNaN(tanggal.getTime())) return ''
  return tanggal.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Dashboard() {
  const { profil, session } = useAuth()
  const { preview } = usePreview()
  const { daftarMateri } = useMateri()
  const {
    persentase,
    materiDibaca,
    totalMateri,
  } = useProgress()

  const [sesiAktif, setSesiAktif] = useState(null)
  const [soalSesi, setSoalSesi] = useState(0)
  const [hasilTerakhir, setHasilTerakhir] = useState(null)
  const kelas = profil?.kelas ?? null
  const userId = session?.user?.id

  // Sesi aktif bisa dimulai guru kapan saja; cek ulang tiap 30 detik.
  useEffect(() => {
    if (!supabase) return
    let hidup = true

    const muatSesi = async () => {
      const { data, error } = await supabase
        .from('sesi_latihan')
        .select('id,nama,kelas,status,dimulai_pada,poin_maks,soal')
        .eq('status', 'aktif')
        .limit(1)
        .maybeSingle()

      if (!hidup) return
      if (error) {
        console.warn('Gagal memuat sesi aktif:', error)
        return
      }
      const cocok = data && (preview || data.kelas === null || data.kelas === undefined || data.kelas === kelas)
      setSesiAktif(cocok ? data : null)
    }

    void muatSesi()
    const timer = setInterval(muatSesi, 30000)
    return () => {
      hidup = false
      clearInterval(timer)
    }
  }, [kelas, preview])

  // Jumlah soal yang sudah dijawab di sesi aktif saat ini; reset saat sesi berganti.
  useEffect(() => {
    if (!supabase || !sesiAktif?.id || !userId || preview) {
      setSoalSesi(0)
      return
    }
    let hidup = true
    setSoalSesi(0)

    const muatSoalSesi = async () => {
      const { data, error } = await supabase
        .from('hasil_latihan')
        .select('jawaban_objektif,hasil_essay')
        .eq('sesi_id', sesiAktif.id)
        .eq('user_id', userId)
        .maybeSingle()

      if (!hidup) return
      if (error) {
        console.warn('Gagal memuat jawaban sesi:', error)
        return
      }
      if (!data) {
        setSoalSesi(0)
        return
      }
      setSoalSesi(
        Object.keys(data.jawaban_objektif ?? {}).length
          + Object.keys(data.hasil_essay ?? {}).length,
      )
    }

    void muatSoalSesi()
    return () => { hidup = false }
  }, [sesiAktif?.id, userId, preview])

  // Poin mentah pengumpulan terakhir; data lama tanpa poin memakai nilai_akhir.
  useEffect(() => {
    if (!supabase || !userId || preview) {
      setHasilTerakhir(null)
      return
    }
    let hidup = true

    const muatSkorTerakhir = async () => {
      let respons = await supabase
        .from('hasil_latihan')
        .select('poin_didapat,poin_maks,nilai_akhir,dikumpulkan_pada')
        .eq('user_id', userId)
        .order('dikumpulkan_pada', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (respons.error && /poin_didapat|poin_maks/.test(respons.error.message ?? '')) {
        respons = await supabase
          .from('hasil_latihan')
          .select('nilai_akhir,dikumpulkan_pada')
          .eq('user_id', userId)
          .order('dikumpulkan_pada', { ascending: false })
          .limit(1)
          .maybeSingle()
      }

      if (!hidup) return
      if (respons.error) {
        console.warn('Gagal memuat skor terakhir:', respons.error)
        setHasilTerakhir(null)
        return
      }
      setHasilTerakhir(respons.data ?? null)
    }

    void muatSkorTerakhir().catch((err) => {
      if (!hidup) return
      console.warn('Gagal memuat skor terakhir:', err)
      setHasilTerakhir(null)
    })
    return () => { hidup = false }
  }, [userId, preview])

  const materiBerikut = useMemo(
    () => daftarMateri.find((m) => !materiDibaca.includes(m.id)) ?? null,
    [daftarMateri, materiDibaca],
  )
  const semuaMateriDibaca = totalMateri > 0 && !materiBerikut
  const skorTerakhir = labelSkorAkhir(hasilTerakhir)
  const nama = profil?.nama || profil?.username || 'Siswa'

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`Ruang Belajar Murid${kelas ? ` · Kelas ${kelas}` : ''}`}
        judul={`Halo, ${nama}`}
        deskripsi="Berikut langkah belajar berikutnya dan ringkasan perkembanganmu."
        icon={Sparkles}
      />

      {sesiAktif && (
        <Card className="overflow-hidden border-emerald-200 bg-gradient-to-br from-emerald-600 to-cyan-600 text-white">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ring-white/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Sesi aktif
                </span>
                <span className="text-[11px] font-semibold text-emerald-100">Guru sudah memulai latihan</span>
              </div>
              <h2 className="mt-2 truncate text-lg font-extrabold">{sesiAktif.nama}</h2>
              <p className="mt-1 text-xs text-emerald-100">
                {sesiAktif.kelas ? `Kelas ${sesiAktif.kelas}` : 'Semua kelas'} ·{' '}
                {soalDariSesi(sesiAktif).length} soal · {sesiAktif.poin_maks ?? 0} poin
                {sesiAktif.dimulai_pada ? ` · Mulai ${waktuMulai(sesiAktif.dimulai_pada)}` : ''}
              </p>
            </div>
            <Link
              to="/latihan"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-700 transition hover:bg-emerald-50"
            >
              <Play size={16} fill="currentColor" /> Kerjakan sekarang
            </Link>
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 bg-navy-900 px-6 py-5 text-white">
            <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-200">
              {materiBerikut ? <BookOpen size={14} /> : <ClipboardList size={14} />}
              {materiBerikut ? 'Materi berikutnya' : semuaMateriDibaca ? 'Latihan soal' : 'Mulai belajar'}
            </p>
            <h2 className="mt-2 line-clamp-2 text-xl font-extrabold leading-snug">
              {materiBerikut
                ? materiBerikut.judul
                : semuaMateriDibaca
                  ? 'Uji pemahamanmu dengan latihan'
                  : 'Belum ada materi'}
            </h2>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-100/90">
              {materiBerikut
                ? materiBerikut.ringkasan || 'Lanjutkan dari bagian yang belum kamu baca.'
                : semuaMateriDibaca
                  ? 'Semua materi sudah dibaca. Kerjakan soal untuk melihat sejauh mana pemahamanmu.'
                  : 'Materi akan muncul di sini setelah guru menambahkannya.'}
            </p>
          </div>
          <div className="p-6">
            {materiBerikut ? (
              <>
                <ProgressBar
                  nilai={persentase.materi}
                  label="Materi dibaca"
                  sublabel={`${materiDibaca.length} dari ${totalMateri} submateri`}
                />
                <Link
                  to={`/materi?buka=${materiBerikut.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
                >
                  Buka materi <ArrowRight size={16} />
                </Link>
              </>
            ) : semuaMateriDibaca ? (
              <Link
                to="/latihan"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
              >
                <ClipboardList size={16} /> Kerjakan latihan <ArrowRight size={16} />
              </Link>
            ) : (
              <p className="text-xs text-slate-500">
                Sambil menunggu, kamu bisa membuka menu lain lewat navigasi di samping.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-600">
                Progress keseluruhan
              </p>
              <p className="mt-1 text-4xl font-extrabold text-navy-900">{persentase.keseluruhan}%</p>
            </div>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <TrendingUp size={20} />
            </span>
          </div>

          <ProgressBar nilai={persentase.keseluruhan} className="mt-4" />

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
            <div>
              <p className="text-lg font-extrabold text-navy-900">
                {materiDibaca.length}<span className="text-xs text-slate-400">/{totalMateri}</span>
              </p>
              <p className="text-[10px] font-semibold text-slate-500">Materi</p>
            </div>
            <div title="Jumlah soal yang sudah kamu jawab di sesi aktif saat ini">
              <p className="text-lg font-extrabold text-navy-900">{soalSesi}</p>
              <p className="text-[10px] font-semibold text-slate-500">Soal sesi ini</p>
            </div>
            <div title="Poin pengumpulan latihan terakhir (poin didapat/poin maks)">
              <p className="text-lg font-extrabold text-navy-900">{skorTerakhir}</p>
              <p className="text-[10px] font-semibold text-slate-500">Skor</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
