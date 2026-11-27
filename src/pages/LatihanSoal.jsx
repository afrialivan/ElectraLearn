import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardList,
  Lightbulb,
  RotateCcw,
  Send,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { SOAL_ESSAY, SOAL_OBJEKTIF } from '../data/soal'
import { periksaEssay, ringkasFeedback } from '../lib/ai'
import { useProgress } from '../lib/progress'
import { AiDrawer } from '../components/AiChat'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

export default function LatihanSoal() {
  const navigate = useNavigate()
  const { catatSoal, simpanSkor } = useProgress()
  const [pilihan, setPilihan] = useState({})
  const [sudahKirim, setSudahKirim] = useState(false)
  const [essay, setEssay] = useState({})
  const [aiBuka, setAiBuka] = useState(false)
  const [konteksAi, setKonteksAi] = useState({})

  const benar = SOAL_OBJEKTIF.filter((s) => pilihan[s.id] === s.jawaban).length
  const skor = Math.round((benar / SOAL_OBJEKTIF.length) * 100)

  const kumpulkan = () => {
    if (Object.keys(pilihan).length < SOAL_OBJEKTIF.length) return
    setSudahKirim(true)
    catatSoal(SOAL_OBJEKTIF.length)
    simpanSkor({ skor, total: SOAL_OBJEKTIF.length, jenis: 'objektif' })
  }

  const periksa = (soal) => {
    const jawaban = essay[soal.id] ?? ''
    if (jawaban.trim().length < 10) return
    const hasil = periksaEssay(jawaban, soal)
    simpanSkor({ skor: hasil.skor, total: 100, jenis: 'essay', topik: soal.topik })
    try {
      sessionStorage.setItem(
        'electralearn-feedback',
        JSON.stringify({ soal, hasil, ringkas: ringkasFeedback(hasil), waktu: Date.now() }),
      )
    } catch {
      // abaikan jika sessionStorage tidak tersedia
    }
    navigate('/feedback')
  }

  const tanyaSoal = (soal) => {
    setKonteksAi({
      teks: `Sedang mengerjakan soal: ${soal.pertanyaan}`,
      mode: 'latihan',
    })
    setAiBuka(true)
  }

  return (
    <div>
      <PageHeader
        kicker="Uji Pemahamanmu"
        judul="Latihan Soal"
        deskripsi="Kerjakan soal pilihan ganda dan perhitungan untuk menguji pemahamanmu. Jawablah dua soal essay dengan kalimatmu sendiri, lalu minta feedback dari AI."
        icon={ClipboardList}
        aksi={<Badge tone="biru">{SOAL_OBJEKTIF.length} objektif · {SOAL_ESSAY.length} essay</Badge>}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white px-5 py-4">
          <div>
            <h2 className="text-sm font-extrabold text-navy-900">Bagian A · Pilihan Ganda & Perhitungan</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Pilih satu jawaban untuk setiap soal.</p>
          </div>
          {sudahKirim && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-600">Skor kamu: <b className="text-lg text-brand-600">{skor}</b></span>
              <button
                onClick={() => { setPilihan({}); setSudahKirim(false) }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200"
              >
                <RotateCcw size={13} /> Ulangi
              </button>
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {SOAL_OBJEKTIF.map((s, i) => {
            const dipilih = pilihan[s.id]
            const jawabBenar = dipilih === s.jawaban
            return (
              <div key={s.id} className="p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-700">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={s.tipe === 'hitung' ? 'kuning' : 'biru'}>
                        {s.tipe === 'hitung' ? 'Perhitungan' : 'Konsep'}
                      </Badge>
                      {sudahKirim && (
                        jawabBenar ? <Badge tone="hijau"><Check size={12} /> Benar</Badge> : <Badge tone="merah"><X size={12} /> Kurang tepat</Badge>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-navy-800">{s.pertanyaan}</p>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {s.pilihan.map((pil, idx) => {
                        const gaya = sudahKirim
                          ? idx === s.jawaban
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : idx === dipilih
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : 'border-slate-200 text-slate-400'
                          : dipilih === idx
                            ? 'border-brand-500 bg-brand-50 text-brand-900 ring-2 ring-brand-100'
                            : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                        return (
                          <button
                            key={idx}
                            disabled={sudahKirim}
                            onClick={() => setPilihan((prev) => ({ ...prev, [s.id]: idx }))}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold leading-relaxed transition ${gaya}`}
                          >
                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${dipilih === idx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="flex-1">{pil}</span>
                            {sudahKirim && idx === s.jawaban && <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />}
                            {sudahKirim && idx === dipilih && idx !== s.jawaban && <XCircle size={15} className="shrink-0 text-rose-600" />}
                          </button>
                        )
                      })}
                    </div>

                    {sudahKirim && (
                      <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-900">
                        <Lightbulb size={15} className="mt-0.5 shrink-0" />
                        <p><b>Pembahasan:</b> {s.pembahasan}</p>
                      </div>
                    )}

                    <button onClick={() => tanyaSoal(s)} className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:text-brand-800">
                      <Bot size={13} /> Minta petunjuk dari AI
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4">
          <p className="text-[11px] text-slate-500">
            {Object.keys(pilihan).length} dari {SOAL_OBJEKTIF.length} soal dijawab
          </p>
          {!sudahKirim ? (
            <Tombol onClick={kumpulkan} disabled={Object.keys(pilihan).length < SOAL_OBJEKTIF.length} icon={CheckCircle2}>
              Kumpulkan & Lihat Skor
            </Tombol>
          ) : (
            <Tombol to="/progress" variant="sekunder" icon={ArrowRight}>Lihat Progress</Tombol>
          )}
        </div>
      </Card>

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Bagian B · Soal Essay</h2>
            <p className="text-sm text-slate-500">Tulis penjelasan dengan kalimatmu sendiri. AI akan menilai isi jawabanmu, bukan hanya panjangnya.</p>
          </div>
          <button onClick={() => {
            setKonteksAi({ teks: 'Sedang mengerjakan soal essay gelombang elektromagnetik.', mode: 'latihan' })
            setAiBuka(true)
          }} className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
            <Bot size={15} /> Tanya AI dulu
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {SOAL_ESSAY.map((s, i) => (
            <Card key={s.id} className="flex flex-col p-5">
              <div className="flex items-center gap-2">
                <Badge tone="ungu" className="bg-violet-50">Essay {i + 1}</Badge>
                <Badge tone="abu">{s.topik}</Badge>
              </div>
              <p className="mt-3 text-sm font-semibold leading-relaxed text-navy-800">{s.pertanyaan}</p>
              <textarea
                value={essay[s.id] ?? ''}
                onChange={(e) => setEssay((prev) => ({ ...prev, [s.id]: e.target.value }))}
                rows={7}
                placeholder="Tulis jawabanmu di sini. Jelaskan dengan kalimat lengkap..."
                className="mt-4 w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">{(essay[s.id] ?? '').trim().length} karakter</span>
                <button
                  onClick={() => periksa(s)}
                  disabled={(essay[s.id] ?? '').trim().length < 10}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-brand-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Sparkles size={15} /> Periksa dengan AI <Send size={13} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <AiDrawer buka={aiBuka} tutup={() => setAiBuka(false)} konteks={konteksAi} judul="Tutor AI · Bantuan Soal" />
    </div>
  )
}
