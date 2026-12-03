import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bot,
  Gauge,
  Ruler,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Waves,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { C, SLIDER_MAX, SLIDER_MIN, formatIlmuh, infoGelombang, sliderKeFrekuensi } from '../lib/physics'
import { useSpektrum } from '../lib/spektrum'
import { useProgress } from '../lib/progress'
import { AiDrawer } from '../components/AiChat'
import WaveViz from '../components/WaveViz'
import { Badge, Card, PageHeader } from '../components/ui'

const PRESET = [
  { label: 'Radio FM', e: 8 },
  { label: 'Wi-Fi', e: 9.7 },
  { label: 'Inframerah', e: 13.5 },
  { label: 'Cahaya merah', e: 14.7 },
  { label: 'UV', e: 15.8 },
  { label: 'Sinar-X', e: 18 },
  { label: 'Gamma', e: 21 },
]

export default function Simulasi() {
  const [eksponen, setEksponen] = useState(14.7)
  const [aiBuka, setAiBuka] = useState(false)
  const sudahDicatat = useRef(false)
  const { catatSimulasi } = useProgress()
  const { spektrum: SPEKTRUM, memuat } = useSpektrum()

  const info = useMemo(
    () => (SPEKTRUM.length ? infoGelombang(sliderKeFrekuensi(eksponen), SPEKTRUM) : null),
    [eksponen, SPEKTRUM],
  )

  const ubah = (nilai) => {
    setEksponen(Number(nilai))
    if (!sudahDicatat.current) {
      sudahDicatat.current = true
      catatSimulasi()
    }
  }

  const isiSlider = ((eksponen - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100

  const header = (
    <PageHeader
      kicker="Laboratorium Virtual"
      judul="Simulasi Gelombang Elektromagnetik"
      deskripsi="Geser slider frekuensi dan amati apa yang terjadi. Panjang gelombang, jenis gelombang, bentuk gelombang, manfaat, dan dampaknya akan berubah secara langsung."
      icon={SlidersHorizontal}
      aksi={<TombolAi onClick={() => setAiBuka(true)} />}
    />
  )

  if (memuat || !info) {
    return <div>{header}<Card className="p-8 text-center text-sm text-slate-500">
      {memuat ? 'Memuat spektrum dari database…' : 'Data spektrum belum tersedia di database.'}
    </Card></div>
  }

  return (
    <div>
      {header}

      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-navy-900">Slider frekuensi</p>
            <p className="text-[11px] text-slate-500">Rentang 10⁴ Hz sampai 10²² Hz (skala logaritmik)</p>
          </div>
          <Badge tone="cyan">Geser untuk bereksperimen</Badge>
        </div>

        <input
          type="range"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step="0.01"
          value={eksponen}
          onChange={(e) => ubah(e.target.value)}
          className="slider mt-6"
          style={{ '--isi': `${isiSlider}%` }}
          aria-label="Frekuensi gelombang (log10 Hz)"
        />
        <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-400">
          <span>10⁴ Hz · radio</span>
          <span>10⁸ Hz</span>
          <span>10¹² Hz</span>
          <span>10¹⁶ Hz</span>
          <span>10²⁰ Hz</span>
          <span>10²² Hz · gamma</span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {PRESET.map((p) => (
            <button
              key={p.label}
              onClick={() => ubah(p.e)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                Math.abs(eksponen - p.e) < 0.05
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-brand-600"><Gauge size={17} /><p className="text-xs font-bold">Frekuensi (f)</p></div>
          <p className="mt-3 text-2xl font-extrabold text-navy-900">{info.fTeks}</p>
          <p className="mt-1 text-[11px] text-slate-500">{info.fIlmuh} Hz</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-cyan-600"><Ruler size={17} /><p className="text-xs font-bold">Panjang gelombang (λ)</p></div>
          <p className="mt-3 text-2xl font-extrabold text-navy-900">{info.lambdaTeks}</p>
          <p className="mt-1 text-[11px] text-slate-500">{info.lambdaIlmuh} m</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-violet-600"><Waves size={17} /><p className="text-xs font-bold">Jenis gelombang</p></div>
          <div className="mt-3 flex items-center gap-2">
            <span className="h-4 w-4 rounded-full" style={{ background: info.band.warna }} />
            <p className="text-lg font-extrabold text-navy-900">{info.band.nama}</p>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Energi foton: {info.energiTeks}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-amber-600"><Zap size={17} /><p className="text-xs font-bold">Hubungan</p></div>
          <p className="mt-3 text-lg font-extrabold text-navy-900">c = f × λ</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            {info.fIlmuh} Hz × {info.lambdaIlmuh} m = {formatIlmuh(C, 0)} m/s
          </p>
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles size={17} className="text-brand-600" />
            <h2 className="text-sm font-extrabold text-navy-900">Bentuk gelombang secara langsung</h2>
          </div>
          <Badge tone={info.band.id === 'gamma' || info.band.id === 'sinar-x' ? 'merah' : 'biru'}>
            {info.band.nama}
          </Badge>
        </div>
        <div className="p-4 sm:p-5">
          <WaveViz frekuensi={info.f} warna={info.band.warna} warnaMagnet="#3B82F6" />
          <p className="mt-2 text-center text-[11px] text-slate-500">
            Makin rapat gelombang ⇒ makin tinggi frekuensi ⇒ makin pendek panjang gelombangnya.
          </p>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-emerald-600"><Sun size={18} /><h2 className="text-sm font-extrabold text-navy-900">Contoh manfaat {info.band.nama}</h2></div>
          <ul className="mt-4 space-y-2">
            {info.band.manfaat.map((m) => (
              <li key={m} className="flex gap-2 text-xs leading-relaxed text-slate-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{m}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-amber-600"><ShieldAlert size={18} /><h2 className="text-sm font-extrabold text-navy-900">Potensi dampak</h2></div>
          <p className="mt-4 text-xs leading-relaxed text-slate-600">{info.band.dampak}</p>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            Sumber: {info.band.sumber}
          </p>
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-900 p-5 text-white">
        <div>
          <p className="text-sm font-extrabold">Penjelasan dari AI untuk hasil simulasi ini</p>
          <p className="mt-1 text-xs text-brand-200">Tanyakan mengapa hasilnya begitu, atau bandingkan dengan wilayah lain.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setAiBuka(true)} className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-extrabold text-navy-950 hover:bg-cyan-300">
            <Bot size={16} /> Tanya AI tentang Simulasi
          </button>
          <Link to="/latihan" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold ring-1 ring-white/20 hover:bg-white/20">
            Latihan Soal <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <AiDrawer
        buka={aiBuka}
        tutup={() => setAiBuka(false)}
        konteks={{
          teks: `Sedang menggunakan simulasi. Frekuensi ${info.fTeks}, panjang gelombang ${info.lambdaTeks}, jenis ${info.band.nama}.`,
          info,
          spektrum: SPEKTRUM,
        }}
      />
    </div>
  )
}

function TombolAi({ onClick }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
      <Bot size={16} className="text-cyan-300" /> Tanya AI tentang Simulasi
    </button>
  )
}
