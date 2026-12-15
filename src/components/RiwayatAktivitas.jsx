import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { rapikanDetailAktivitas } from '../lib/skor'

const LABEL = {
  materi: { teks: 'Materi dibaca', icon: BookOpen, warna: 'bg-brand-50 text-brand-600' },
  simulasi: { teks: 'Simulasi dipakai', icon: SlidersHorizontal, warna: 'bg-cyan-50 text-cyan-600' },
  latihan: { teks: 'Latihan soal', icon: ClipboardList, warna: 'bg-violet-50 text-violet-600' },
  skor: { teks: 'Skor tersimpan', icon: Trophy, warna: 'bg-amber-50 text-amber-600' },
}

function waktuLengkap(iso) {
  if (!iso) return '-'
  const tanggal = new Date(iso)
  if (Number.isNaN(tanggal.getTime())) return '-'
  return tanggal.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Riwayat aktivitas belajar, dipakai di Dashboard dan Progress. */
export default function RiwayatAktivitas({ aktivitas = [], batas = 8 }) {
  const daftar = (Array.isArray(aktivitas) ? aktivitas : []).slice(0, batas)

  if (!daftar.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
        <CheckCircle2 size={24} className="mx-auto text-slate-300" />
        <p className="mt-2 text-xs text-slate-500">Aktivitas belajarmu akan tampil di sini.</p>
      </div>
    )
  }

  return (
    <ol className="space-y-4">
      {daftar.map((a, i) => {
        const info = LABEL[a.jenis] ?? { teks: a.jenis, icon: Sparkles, warna: 'bg-slate-100 text-slate-600' }
        const Icon = info.icon
        return (
          <li key={a.id ?? `${a.waktu}-${i}`} className="relative flex gap-3 pb-1">
            {i < daftar.length - 1 && (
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
  )
}
