import {
  BookOpen,
  Bot,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  Clock3,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProgress } from '../lib/progress'
import { hitungNilaiSkor, rapikanDetailAktivitas } from '../lib/skor'
import { Badge, Card, PageHeader, ProgressBar, StatCard } from '../components/ui'

const LABEL = {
  materi: { teks: 'Materi dibaca', icon: BookOpen, warna: 'bg-brand-50 text-brand-600' },
  simulasi: { teks: 'Simulasi dipakai', icon: SlidersHorizontal, warna: 'bg-cyan-50 text-cyan-600' },
  latihan: { teks: 'Latihan soal', icon: ClipboardList, warna: 'bg-violet-50 text-violet-600' },
  skor: { teks: 'Skor tersimpan', icon: Trophy, warna: 'bg-amber-50 text-amber-600' },
}

function waktuLengkap(iso) {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export default function Progress() {
  const {
    persentase,
    materiDibaca,
    totalMateri,
    simulasiDipakai,
    soalDikerjakan,
    skor,
    aktivitas,
    resetProgress,
  } = useProgress()

  const grafik = skor.slice(-8).map((s) => ({
    nilai: hitungNilaiSkor(s),
    label: s.jenis === 'essay' ? 'Es' : 'Ob',
    id: s.waktu,
  }))
  const rata = grafik.length
    ? Math.round(grafik.reduce((a, g) => a + g.nilai, 0) / grafik.length)
    : 0

  const reset = () => {
    if (window.confirm('Reset seluruh progres belajarmu? Tindakan ini tidak bisa dibatalkan.')) {
      resetProgress()
    }
  }

  return (
    <div>
      <PageHeader
        kicker="Catatan Belajarmu"
        judul="Progress Belajar"
        deskripsi="Lihat sejauh mana perjalanan belajarmu: materi yang dibaca, simulasi yang dicoba, soal yang dikerjakan, serta skor yang sudah kamu capai."
        icon={ChartNoAxesCombined}
        aksi={<button onClick={reset} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-500 ring-1 ring-slate-200 hover:text-rose-600 hover:ring-rose-200"><RotateCcw size={15} /> Reset progres</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BookOpen} label="Materi dipelajari" nilai={`${materiDibaca.length}/${totalMateri}`} catatan={`${persentase.materi}% selesai`} tone="biru" />
        <StatCard icon={SlidersHorizontal} label="Simulasi digunakan" nilai={simulasiDipakai} catatan={`${persentase.simulasi}% dari target`} tone="cyan" />
        <StatCard icon={ClipboardList} label="Soal dikerjakan" nilai={soalDikerjakan} catatan="Termasuk percobaan ulang" tone="ungu" />
        <StatCard icon={Target} label="Rata-rata skor" nilai={rata} catatan={`Skala 0–100 · ${skor.length} penilaian`} tone="kuning" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 bg-navy-900 px-6 py-5 text-white">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/15 text-cyan-300"><Trophy size={21} /></span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-200">Progress keseluruhan</p>
                <p className="mt-0.5 text-xl font-extrabold">{persentase.keseluruhan}% tercapai</p>
              </div>
            </div>
            <div className="space-y-5 p-6">
              <ProgressBar nilai={persentase.materi} label="Materi" sublabel={`${materiDibaca.length} dari ${totalMateri} submateri`} />
              <ProgressBar nilai={persentase.simulasi} label="Simulasi" sublabel="Target 3 kali penggunaan" warna="cyan" />
              <ProgressBar nilai={persentase.latihan} label="Latihan soal" sublabel="Target 8 soal objektif" warna="ungu" />
              <ProgressBar nilai={persentase.essay} label="Essay dinilai AI" sublabel={skor.length ? 'Sudah mendapat feedback' : 'Belum ada'} warna="hijau" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Grafik skor latihan</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Delapan penilaian terakhir</p>
              </div>
              <Badge tone="biru">Rata-rata {rata}</Badge>
            </div>
            {grafik.length ? (
              <div className="mt-6 flex h-44 items-end gap-3 border-b border-slate-200 px-2">
                {grafik.map((g, i) => (
                  <div key={`${g.id}-${i}`} className="flex flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[10px] font-extrabold text-brand-700">{g.nilai}</span>
                    <div
                      className={`w-full max-w-10 rounded-t-lg transition-all duration-500 ${g.nilai >= 75 ? 'bg-brand-500' : g.nilai >= 50 ? 'bg-cyan-400' : 'bg-amber-300'}`}
                      style={{ height: `${Math.max(6, g.nilai)}%` }}
                      title={`${g.label}: ${g.nilai}`}
                    />
                    <span className="text-[9px] font-bold text-slate-400">{g.label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-xs text-slate-500">
                Belum ada skor. Kerjakan latihan soal untuk mulai mengisi grafik ini.
              </div>
            )}
            <Link to="/latihan" className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-brand-600">Kerjakan latihan →</Link>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Clock3 size={17} className="text-brand-600" />
              <h2 className="text-sm font-extrabold text-navy-900">Riwayat aktivitas</h2>
            </div>
            {aktivitas.length ? (
              <ol className="mt-5 space-y-4">
                {aktivitas.slice(0, 12).map((a, i) => {
                  const info = LABEL[a.jenis] ?? { teks: a.jenis, icon: Sparkles, warna: 'bg-slate-100 text-slate-600' }
                  const Icon = info.icon
                  return (
                    <li key={a.id} className="relative flex gap-3 pb-1">
                      {i < Math.min(12, aktivitas.length) - 1 && (
                        <span className="absolute left-[17px] top-9 h-full w-px bg-slate-100" />
                      )}
                      <span className={`z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${info.warna}`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-xs font-extrabold text-navy-800">{info.teks}</p>
                        <p className="truncate text-[11px] text-slate-500">{rapikanDetailAktivitas(a)}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{waktuLengkap(a.waktu)}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
                <CheckCircle2 size={24} className="mx-auto text-slate-300" />
                <p className="mt-2 text-xs text-slate-500">Aktivitas belajarmu akan tampil di sini.</p>
              </div>
            )}
          </Card>

          <Card className="border-brand-200 bg-gradient-to-br from-brand-50 to-white p-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><Bot size={19} /></span>
            <h3 className="mt-3 text-sm font-extrabold text-navy-900">Butuh dorongan belajar?</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Tanya AI bagian mana yang masih sulit. Tutor akan memberi penjelasan dan latihan kecil sesuai kebutuhanmu.
            </p>
            <Link to="/tanya-ai" className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-brand-600">Tanya AI sekarang →</Link>
          </Card>
        </div>
      </div>
    </div>
  )
}
