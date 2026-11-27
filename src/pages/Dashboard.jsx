import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardList,
  Clock3,
  PenLine,
  Radio,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProgress } from '../lib/progress'
import { Card, PageHeader, ProgressBar } from '../components/ui'

const MENU = [
  { to: '/materi', label: 'Materi', desc: 'Submateri lengkap', icon: BookOpen, tone: 'bg-brand-50 text-brand-600' },
  { to: '/kelola-materi', label: 'Kelola Materi', desc: 'Edit & tambah materi', icon: PenLine, tone: 'bg-cyan-50 text-cyan-600' },
  { to: '/simulasi', label: 'Simulasi', desc: 'Eksperimen frekuensi', icon: SlidersHorizontal, tone: 'bg-cyan-50 text-cyan-600' },
  { to: '/latihan', label: 'Latihan Soal', desc: 'Objektif & essay', icon: ClipboardList, tone: 'bg-violet-50 text-violet-600' },
  { to: '/tanya-ai', label: 'Tanya AI', desc: 'Tutor pendamping', icon: Bot, tone: 'bg-emerald-50 text-emerald-600' },
  { to: '/progress', label: 'Progress Belajar', desc: 'Lihat perkembanganmu', icon: TrendingUp, tone: 'bg-amber-50 text-amber-600' },
]

const LABEL_AKTIVITAS = {
  materi: 'Materi',
  simulasi: 'Simulasi',
  latihan: 'Latihan',
  skor: 'Skor',
}

function waktuRelatif(iso) {
  const selisih = Date.now() - new Date(iso).getTime()
  const menit = Math.floor(selisih / 60000)
  if (menit < 1) return 'Baru saja'
  if (menit < 60) return `${menit} menit lalu`
  const jam = Math.floor(menit / 60)
  if (jam < 24) return `${jam} jam lalu`
  return `${Math.floor(jam / 24)} hari lalu`
}

export default function Dashboard() {
  const { persentase, materiDibaca, totalMateri, soalDikerjakan, skor, aktivitas } = useProgress()
  const rataSkor = skor.length
    ? Math.round(skor.reduce((a, s) => a + (s.skor / (s.total || 100)) * 100, 0) / skor.length)
    : 0

  return (
    <div>
      <PageHeader
        kicker="Ruang Belajar Murid"
        judul="Dashboard Belajar"
        deskripsi="Selamat datang di ElectraLearn! Lanjutkan perjalananmu memahami gelombang elektromagnetik. Setiap langkah kecil yang kamu ambil tercatat di sini."
        icon={Sparkles}
        aksi={<Link to="/materi" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Lanjutkan Belajar <ArrowRight size={16} /></Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">Progres Keseluruhan</p>
              <div className="mt-2 flex items-end gap-3">
                <span className="text-4xl font-extrabold">{persentase.keseluruhan}%</span>
                <span className="pb-1 text-xs text-brand-200"> dari seluruh aktivitas belajar</span>
              </div>
            </div>
            <div className="grid gap-5 p-6 sm:grid-cols-2">
              <ProgressBar nilai={persentase.materi} label="Materi dibaca" sublabel={`${materiDibaca.length} dari ${totalMateri} submateri`} />
              <ProgressBar nilai={persentase.simulasi} label="Simulasi" sublabel={`${persentase.simulasi}% dari target 3 kali`} warna="cyan" />
              <ProgressBar nilai={persentase.latihan} label="Soal dikerjakan" sublabel={`${soalDikerjakan} soal objektif`} warna="ungu" />
              <ProgressBar nilai={persentase.essay} label="Essay dinilai AI" sublabel={skor.length ? 'Sudah ada feedback' : 'Belum ada feedback'} warna="hijau" />
            </div>
          </Card>

          <div>
            <h2 className="mb-3 text-sm font-extrabold text-navy-900">Menu Pembelajaran</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {MENU.map(({ to, label, desc, icon: Icon, tone }) => (
                <Link key={to} to={to} className="group">
                  <Card className="flex h-full items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand-300">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-navy-900 group-hover:text-brand-700">{label}</p>
                      <p className="truncate text-[11px] text-slate-500">{desc}</p>
                    </div>
                    <ArrowRight size={15} className="ml-auto shrink-0 text-slate-300 group-hover:text-brand-500" />
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <p className="text-xs font-semibold text-slate-500">Soal dikerjakan</p>
              <p className="mt-1 text-2xl font-extrabold text-navy-900">{soalDikerjakan}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold text-slate-500">Rata-rata skor</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-600">{rataSkor}<span className="text-sm">%</span></p>
            </Card>
          </div>

          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <Clock3 size={17} className="text-brand-600" />
              <h2 className="text-sm font-extrabold text-navy-900">Aktivitas Terbaru</h2>
            </div>
            {aktivitas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
                <Radio size={22} className="mx-auto text-slate-300" />
                <p className="mt-2 text-xs text-slate-500">Belum ada aktivitas. Mulai dari materi pertama, yuk!</p>
                <Link to="/materi" className="mt-3 inline-block text-xs font-bold text-brand-600">Buka Materi →</Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {aktivitas.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400 ring-4 ring-cyan-50" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-navy-800">{LABEL_AKTIVITAS[a.jenis] ?? a.jenis}</p>
                      <p className="truncate text-[11px] text-slate-500">{a.detail}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">{waktuRelatif(a.waktu)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><Bot size={19} /></span>
            <h3 className="mt-3 text-sm font-extrabold text-navy-900">Ada yang bikin bingung?</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Tanya AI kapan saja. Tutor kami menjelaskan pelan-pelan dan tidak langsung memberi jawaban akhir.
            </p>
            <Link to="/tanya-ai" className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-brand-600">Tanya AI sekarang <ArrowRight size={13} /></Link>
          </Card>
        </div>
      </div>
    </div>
  )
}
