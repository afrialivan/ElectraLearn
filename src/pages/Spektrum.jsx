import { useState } from 'react'
import { ArrowRight, Info, Radio, ShieldAlert, Sun, Waves } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSpektrum } from '../lib/spektrum'
import { Badge, Card, PageHeader } from '../components/ui'

export default function Spektrum() {
  const { spektrum: SPEKTRUM, memuat } = useSpektrum()
  const [pilih, setPilih] = useState(0)
  const aktif = SPEKTRUM[Math.min(pilih, SPEKTRUM.length - 1)]

  const header = (
    <PageHeader
      kicker="Visualisasi Interaktif"
      judul="Spektrum Elektromagnetik"
      deskripsi="Klik salah satu wilayah spektrum untuk melihat frekuensi, panjang gelombang, sumber, manfaat, dan potensi dampaknya. Urutan disusun dari frekuensi terendah ke tertinggi."
      icon={Waves}
      aksi={<Link to="/simulasi" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Coba di Simulasi <ArrowRight size={16} /></Link>}
    />
  )

  if (memuat) {
    return <div>{header}<Card className="p-8 text-center text-sm text-slate-500">Memuat spektrum dari database…</Card></div>
  }
  if (!aktif) {
    return <div>{header}<Card className="p-8 text-center text-sm text-slate-500">Data spektrum belum tersedia di database.</Card></div>
  }

  return (
    <div>
      {header}

      <Card className="overflow-hidden p-5 sm:p-7">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-slate-500">Frekuensi rendah → tinggi</p>
          <p className="hidden text-[11px] text-slate-400 sm:block">Panjang gelombang memendek →</p>
        </div>

        <div className="flex h-20 overflow-hidden rounded-xl shadow-inner sm:h-24">
          {SPEKTRUM.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setPilih(i)}
              title={s.nama}
              aria-label={`Pilih ${s.nama}`}
              className={`group relative flex-1 transition-all duration-300 ${
                pilih === i ? 'z-10 scale-y-105 ring-4 ring-navy-900 ring-offset-2' : 'opacity-80 hover:opacity-100'
              }`}
              style={{ background: s.gradient ?? s.warna }}
            >
              <span className="absolute inset-x-0 bottom-1 truncate px-1 text-[8px] font-extrabold text-white drop-shadow sm:text-[10px]">
                {s.singkatan}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1 sm:grid-cols-7">
          {SPEKTRUM.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setPilih(i)}
              className={`rounded-lg px-1 py-1.5 text-[9px] font-bold transition sm:text-[10px] ${
                pilih === i ? 'bg-navy-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {s.singkatan}
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 px-4 py-3 text-[11px] leading-relaxed text-brand-800">
          <Info size={15} className="mt-0.5 shrink-0" />
          <p>Skala spektrum ini bersifat logaritmik. Cahaya tampak hanya menempati pita sangat sempit, namun merupakan satu-satunya bagian yang bisa dilihat mata manusia.</p>
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden animasi-muncul" key={aktif.id}>
        <div className="h-2" style={{ background: aktif.gradient ?? aktif.warna }} />
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span
                className="grid h-14 w-14 place-items-center rounded-2xl text-white shadow-lg"
                style={{ background: aktif.warna }}
              >
                <Radio size={24} />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">
                  Wilayah {pilih + 1} dari {SPEKTRUM.length}
                </p>
                <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">{aktif.nama}</h2>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge tone="biru">{aktif.rentangFrekuensi}</Badge>
              <Badge tone="cyan">λ {aktif.rentangPanjang}</Badge>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-600">{aktif.deskripsi}</p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-extrabold text-navy-900">Contoh sumber</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{aktif.sumber}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {aktif.contoh.map((c) => <Badge key={c} tone="abu">{c}</Badge>)}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="flex items-center gap-2 text-xs font-extrabold text-emerald-800">
                <Sun size={15} /> Manfaat
              </p>
              <ul className="mt-2 space-y-1.5">
                {aktif.manfaat.map((m) => (
                  <li key={m} className="flex gap-2 text-xs leading-relaxed text-slate-600">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{m}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-extrabold text-amber-900">Potensi dampak</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{aktif.dampak}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              onClick={() => setPilih((p) => Math.max(0, p - 1))}
              disabled={pilih === 0}
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
            >
              ← Sebelumnya
            </button>
            <span className="text-[11px] font-bold text-slate-400">{aktif.rentangFrekuensi}</span>
            <button
              onClick={() => setPilih((p) => Math.min(SPEKTRUM.length - 1, p + 1))}
              disabled={pilih === SPEKTRUM.length - 1}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              Berikutnya →
            </button>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SPEKTRUM.map((s, i) => (
          <button key={s.id} onClick={() => setPilih(i)} className="text-left">
            <Card className={`h-full p-4 transition hover:-translate-y-0.5 ${pilih === i ? 'border-brand-400 ring-2 ring-brand-100' : ''}`}>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: s.warna }} />
                <p className="text-xs font-extrabold text-navy-900">{s.nama}</p>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-brand-600">{s.rentangFrekuensi}</p>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{s.manfaat[0]}</p>
            </Card>
          </button>
        ))}
      </div>
    </div>
  )
}
