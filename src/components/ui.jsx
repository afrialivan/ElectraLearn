import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200/80 bg-white shadow-card ${className}`}>
      {children}
    </div>
  )
}

export function Badge({ children, tone = 'biru', className = '' }) {
  const tones = {
    biru: 'bg-brand-50 text-brand-700 ring-brand-100',
    cyan: 'bg-cyan-50 text-cyan-700 ring-cyan-100',
    hijau: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    kuning: 'bg-amber-50 text-amber-700 ring-amber-100',
    merah: 'bg-rose-50 text-rose-700 ring-rose-100',
    ungu: 'bg-violet-50 text-violet-700 ring-violet-100',
    abu: 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

export function Tombol({ to, onClick, children, variant = 'utama', icon: Icon, className = '', type = 'button', ...props }) {
  const gaya = {
    utama: 'bg-brand-600 text-white hover:bg-brand-700 shadow-lg shadow-brand-600/20',
    sekunder: 'bg-white text-navy-800 ring-1 ring-slate-200 hover:bg-slate-50',
    gelap: 'bg-navy-900 text-white hover:bg-navy-800',
    cyan: 'bg-cyan-400 text-navy-950 hover:bg-cyan-300',
    halus: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  }[variant]

  const isi = (
    <>
      {Icon && <Icon size={17} strokeWidth={2.2} />}
      <span>{children}</span>
    </>
  )

  const kelas = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 active:scale-[0.98] ${gaya} ${className}`

  if (to) {
    return (
      <Link to={to} className={kelas} {...props}>
        {isi}
      </Link>
    )
  }
  return (
    <button type={type} onClick={onClick} className={kelas} {...props}>
      {isi}
    </button>
  )
}

export function PageHeader({ icon: Icon, kicker, judul, deskripsi, aksi }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="animasi-muncul">
        {kicker && (
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">
            {kicker}
          </p>
        )}
        <h1 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
          {Icon && (
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
              <Icon size={22} />
            </span>
          )}
          {judul}
        </h1>
        {deskripsi && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{deskripsi}</p>}
      </div>
      {aksi && <div className="flex flex-wrap gap-2">{aksi}</div>}
    </div>
  )
}

export function ProgressBar({ nilai, label, sublabel, warna = 'brand', className = '' }) {
  const isi = Math.max(0, Math.min(100, nilai))
  const warnaBar = {
    brand: 'bg-brand-500',
    cyan: 'bg-cyan-400',
    hijau: 'bg-emerald-500',
    ungu: 'bg-violet-500',
    kuning: 'bg-amber-400',
  }[warna]

  return (
    <div className={className}>
      {(label || sublabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-navy-800">{label}</span>
          <span className="text-xs font-extrabold text-brand-600">{isi}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-700 ${warnaBar}`}
          style={{ width: `${isi}%` }}
        />
      </div>
      {sublabel && <p className="mt-1 text-[11px] text-slate-500">{sublabel}</p>}
    </div>
  )
}

export function StatCard({ icon: Icon, label, nilai, catatan, tone = 'biru' }) {
  const tones = {
    biru: 'bg-brand-50 text-brand-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    hijau: 'bg-emerald-50 text-emerald-600',
    kuning: 'bg-amber-50 text-amber-600',
    ungu: 'bg-violet-50 text-violet-600',
  }
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon size={20} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-0.5 text-2xl font-extrabold text-navy-900">{nilai}</p>
          {catatan && <p className="mt-1 text-[11px] text-slate-500">{catatan}</p>}
        </div>
      </div>
    </Card>
  )
}

export function Kosong({ icon: Icon, judul, deskripsi, aksi }) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500">
        <Icon size={26} />
      </span>
      <h2 className="text-lg font-extrabold text-navy-900">{judul}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">{deskripsi}</p>
      {aksi && <div className="mt-5">{aksi}</div>}
    </Card>
  )
}

export function Lanjut({ to, children = 'Lanjut' }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-600 hover:text-brand-800"
    >
      {children} <ArrowRight size={14} />
    </Link>
  )
}
