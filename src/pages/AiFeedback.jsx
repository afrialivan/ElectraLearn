import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Check,
  ClipboardList,
  Lightbulb,
  Quote,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react'
import { AiDrawer } from '../components/AiChat'
import { Badge, Card, Kosong, PageHeader, Tombol } from '../components/ui'

function ambilHasil() {
  try {
    const mentah = sessionStorage.getItem('electralearn-feedback')
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
}

export default function AiFeedback() {
  const navigate = useNavigate()
  const [data] = useState(ambilHasil)
  const [aiBuka, setAiBuka] = useState(false)

  if (!data?.hasil) {
    return (
      <div>
        <PageHeader
          kicker="Penilaian AI"
          judul="AI Feedback"
          deskripsi="Di sini kamu melihat masukan detail untuk jawaban essay-mu."
          icon={Sparkles}
        />
        <Kosong
          icon={ClipboardList}
          judul="Belum ada jawaban yang dinilai"
          deskripsi="Kerjakan soal essay di halaman Latihan Soal, lalu klik tombol Periksa dengan AI. Feedbacknya akan muncul di sini."
          aksi={<Tombol to="/latihan" icon={ArrowRight}>Ke Latihan Soal</Tombol>}
        />
      </div>
    )
  }

  const { soal, hasil } = data

  return (
    <div>
      <PageHeader
        kicker="Penilaian AI"
        judul="Feedback Jawaban Essay"
        deskripsi="Feedback ini dibuat berdasarkan apa yang benar-benar kamu tulis. Fokus pada bagian yang perlu diperbaiki, lalu coba jawab lagi."
        icon={Sparkles}
        aksi={<Tombol to="/latihan" variant="sekunder" icon={RotateCcw}>Kembali ke Latihan</Tombol>}
      />

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="bg-navy-900 px-5 py-3 text-white">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-200">Hasil penilaian</p>
            </div>
            <div className="flex flex-col items-center px-5 py-6">
              <div
                className="grid h-36 w-36 place-items-center rounded-full"
                style={{ background: `conic-gradient(#0A69C4 ${hasil.skor}%, #E2E8F0 0)` }}
              >
                <div className="grid h-28 w-28 place-items-center rounded-full bg-white text-center shadow-inner">
                  <div>
                    <p className="text-3xl font-extrabold text-navy-900">{hasil.skor}</p>
                    <p className="text-[10px] font-bold text-slate-400">dari 100</p>
                  </div>
                </div>
              </div>
              <Badge
                tone={hasil.skor >= 85 ? 'hijau' : hasil.skor >= 70 ? 'biru' : hasil.skor >= 50 ? 'kuning' : 'merah'}
                className="mt-4"
              >
                <Sparkles size={12} /> {hasil.grade}
              </Badge>
              <div className="mt-5 grid w-full grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="text-lg font-extrabold text-emerald-700">{hasil.benar.length}</p>
                  <p className="text-[10px] font-bold text-emerald-700/70">Konsep benar</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-lg font-extrabold text-amber-700">{hasil.kurang.length}</p>
                  <p className="text-[10px] font-bold text-amber-700/70">Perlu ditambah</p>
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-slate-500">{hasil.jumlahKata} kata terdeteksi</p>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs font-extrabold text-navy-900">Soal yang dijawab</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{soal.pertanyaan}</p>
          </Card>
        </div>

        <div className="space-y-4 animasi-muncul">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><Target size={18} /></span>
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Ringkasan penilaian</h2>
                <p className="text-[11px] text-slate-500">Disesuaikan dengan isi jawabanmu</p>
              </div>
            </div>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
              {hasil.penjelasan.split('\n\n').map((par, i) => <p key={i}>{par}</p>)}
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-emerald-100 p-5">
              <h3 className="flex items-center gap-2 text-xs font-extrabold text-emerald-800">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50"><Check size={15} /></span>
                Bagian yang sudah benar
              </h3>
              {hasil.benar.length ? (
                <ul className="mt-3 space-y-2">
                  {hasil.benar.map((b) => (
                    <li key={b} className="flex gap-2 text-xs leading-relaxed text-slate-600">
                      <Check size={14} className="mt-0.5 shrink-0 text-emerald-500" />{b}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-slate-500">Belum ada. Itu tidak apa-apa—mulai dari saran di bawah.</p>
              )}
            </Card>

            <Card className="border-amber-100 p-5">
              <h3 className="flex items-center gap-2 text-xs font-extrabold text-amber-800">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50"><X size={15} /></span>
                Bagian yang masih kurang
              </h3>
              {hasil.kurang.length ? (
                <ul className="mt-3 space-y-2">
                  {hasil.kurang.map((b) => (
                    <li key={b} className="flex gap-2 text-xs leading-relaxed text-slate-600">
                      <X size={14} className="mt-0.5 shrink-0 text-amber-500" />{b}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-slate-500">Semua konsep penting sudah kamu sertakan. Kerja bagus!</p>
              )}
            </Card>
          </div>

          <Card className="p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-xs font-extrabold text-navy-900">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-cyan-50 text-cyan-600"><Lightbulb size={16} /></span>
              Saran perbaikan
            </h3>
            <ol className="mt-3 space-y-2">
              {hasil.saran.map((s, i) => (
                <li key={i} className="flex gap-3 text-xs leading-relaxed text-slate-600">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[10px] font-extrabold text-brand-700">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </Card>

          <Card className="border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-xs font-extrabold text-navy-900">
              <Quote size={16} className="text-brand-600" /> Contoh jawaban yang lebih tepat
            </h3>
            <p className="mt-3 text-xs leading-[1.85] text-slate-700">{hasil.contohJawaban}</p>
            <p className="mt-3 text-[11px] italic text-slate-500">Gunakan ini sebagai perbandingan, bukan untuk dihafal ya.</p>
          </Card>

          <Card className="p-5">
            <h3 className="text-xs font-extrabold text-navy-900">Jawaban yang kamu kirim</h3>
            <p className="mt-2 rounded-xl bg-slate-50 p-4 text-xs leading-[1.8] text-slate-600 whitespace-pre-line">{hasil.jawaban}</p>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Tombol onClick={() => navigate('/latihan')} variant="gelap" icon={RotateCcw}>Coba Jawab Lagi</Tombol>
            <Tombol onClick={() => setAiBuka(true)} icon={Bot}>Tanya AI Lebih Lanjut</Tombol>
            <Tombol to="/progress" variant="sekunder" icon={TrendingUp}>Lihat Progress</Tombol>
          </div>
        </div>
      </div>

      <AiDrawer
        buka={aiBuka}
        tutup={() => setAiBuka(false)}
        judul="Tanya AI · Feedback Essay"
        konteks={{
          teks: `Soal: ${soal.pertanyaan}. Jawaban murid: ${hasil.jawaban}. ${data.ringkas}. Konsep: ${soal.konsep}`,
          mode: 'latihan',
        }}
      />
    </div>
  )
}
