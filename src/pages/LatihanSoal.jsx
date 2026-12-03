import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardList,
  Lightbulb,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react'
import { gabungNilai, periksaEssay } from '../lib/ai'
import { nilaiEssay } from '../lib/aiApi'
import { usePreview } from '../lib/previewContext'
import { useProgress } from '../lib/progress'
import { supabase } from '../lib/supabase'
import { AiDrawer } from '../components/AiChat'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

function toneSkor(skor) {
  if (skor >= 85) return 'hijau'
  if (skor >= 70) return 'biru'
  if (skor >= 50) return 'kuning'
  return 'merah'
}

export default function LatihanSoal() {
  const { catatSoal, simpanSkor } = useProgress()
  const { preview } = usePreview()
  const [SOAL_OBJEKTIF, setSOAL_OBJEKTIF] = useState([])
  const [SOAL_ESSAY, setSOAL_ESSAY] = useState([])
  const [memuat, setMuat] = useState(true)
  const [sudahKirim, setSudahKirim] = useState(() => {
    if (preview) return false
    try {
      return JSON.parse(localStorage.getItem('latihan-sudahKirim') || 'false')
    } catch {
      return false
    }
  })
  const [pilihan, setPilihan] = useState(() => {
    if (preview) return {}
    try {
      return JSON.parse(localStorage.getItem('latihan-pilihan') || '{}')
    } catch {
      return {}
    }
  })
  const [essay, setEssay] = useState(() => {
    if (preview) return {}
    try {
      return JSON.parse(localStorage.getItem('latihan-essay') || '{}')
    } catch {
      return {}
    }
  })
  const [hasilEssay, setHasilEssay] = useState(() => {
    if (preview) return {}
    try {
      return JSON.parse(localStorage.getItem('latihan-hasilEssay') || '{}')
    } catch {
      return {}
    }
  })
  const [menilai, setMenilai] = useState(false)
  const [aiBuka, setAiBuka] = useState(false)
  const [konteksAi, setKonteksAi] = useState({})

  useEffect(() => {
    if (preview) return
    localStorage.setItem('latihan-sudahKirim', JSON.stringify(sudahKirim))
    localStorage.setItem('latihan-pilihan', JSON.stringify(pilihan))
    localStorage.setItem('latihan-essay', JSON.stringify(essay))
    localStorage.setItem('latihan-hasilEssay', JSON.stringify(hasilEssay))
  }, [sudahKirim, pilihan, essay, hasilEssay, preview])

  useEffect(() => {
    if (!supabase) {
      setMuat(false)
      return
    }
    let aktif = true

    const jalankan = async () => {
      const { data, error } = await supabase
        .from('soal')
        .select('jenis,data')
        .eq('aktif', true)
        .order('urutan', { ascending: true })
      if (!aktif) return
      if (error) console.warn('Gagal memuat soal dari Supabase:', error)
      const baris = data ?? []
      setSOAL_OBJEKTIF(baris.filter((s) => s.jenis === 'objektif').map((s) => s.data).filter(Boolean))
      setSOAL_ESSAY(baris.filter((s) => s.jenis === 'essay').map((s) => s.data).filter(Boolean))
      setMuat(false)
    }

    void jalankan().catch((err) => {
      console.warn('Gagal memuat soal dari Supabase:', err)
      if (aktif) setMuat(false)
    })
    return () => { aktif = false }
  }, [])

  const benar = SOAL_OBJEKTIF.filter((s) => pilihan[s.id] === s.jawaban).length
  const skor = SOAL_OBJEKTIF.length ? Math.round((benar / SOAL_OBJEKTIF.length) * 100) : 0
  const essaySiap = SOAL_ESSAY.filter((s) => (essay[s.id] ?? '').trim().length >= 10).length

  const kumpulkan = async () => {
    if (menilai || sudahKirim) return
    setMenilai(true)

    try {
      const hasil = {}
      for (const soal of SOAL_ESSAY) {
        const jawaban = (essay[soal.id] ?? '').trim()
        if (jawaban.length < 10) continue

        const lokal = periksaEssay(jawaban, soal)
        let nilai = { ...lokal, sumber: 'lokal' }
        try {
          nilai = gabungNilai(lokal, await nilaiEssay(soal, jawaban, lokal))
        } catch {
          // Offline atau Edge Function gagal: pakai rubrik lokal.
        }
        hasil[soal.id] = nilai
        simpanSkor({ skor: nilai.skor, total: 100, jenis: 'essay', topik: soal.topik })
      }

      catatSoal(Object.keys(pilihan).length + Object.keys(hasil).length)
      if (SOAL_OBJEKTIF.length) {
        simpanSkor({ skor: benar, total: SOAL_OBJEKTIF.length, jenis: 'objektif' })
      }

      setHasilEssay(hasil)
      setSudahKirim(true)
    } finally {
      setMenilai(false)
    }
  }

  const ulangi = () => {
    setPilihan({})
    setEssay({})
    setHasilEssay({})
    setSudahKirim(false)
    if (preview) return
    localStorage.removeItem('latihan-sudahKirim')
    localStorage.removeItem('latihan-pilihan')
    localStorage.removeItem('latihan-essay')
    localStorage.removeItem('latihan-hasilEssay')
  }

  const tanyaSoal = (soal) => {
    setKonteksAi({
      teks: `Sedang mengerjakan soal: ${soal.pertanyaan}`,
      mode: 'latihan',
      soalAktif: soal,
      sudahKirim,
    })
    setAiBuka(true)
  }

  const semuaSoal = [
    ...SOAL_OBJEKTIF.map((s) => ({ id: s.id, jenis: 'objektif', data: s })),
    ...SOAL_ESSAY.map((s) => ({ id: s.id, jenis: 'essay', data: s })),
  ]

  return (
    <div>
      <PageHeader
        kicker="Uji Pemahamanmu"
        judul="Latihan Soal"
        deskripsi="Kerjakan soal pilihan ganda dan essay, lalu kumpulkan semuanya untuk melihat feedback."
        icon={ClipboardList}
        aksi={<Badge tone="biru">{SOAL_OBJEKTIF.length} objektif · {SOAL_ESSAY.length} essay</Badge>}
      />

      {memuat ? (
        <Card className="p-8 text-center text-sm text-slate-500">Memuat soal dari database…</Card>
      ) : SOAL_OBJEKTIF.length === 0 && SOAL_ESSAY.length === 0 ? (
        <Card className="p-8 text-center">
          <ClipboardList size={28} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-navy-800">Belum ada soal</p>
          <p className="mt-1 text-xs text-slate-500">
            Admin belum menambah soal di dashboard. Latihan akan muncul setelah soal tersedia.
          </p>
        </Card>
      ) : (
        <>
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
                onClick={ulangi}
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
                        dipilih === undefined
                          ? <Badge tone="abu">Tidak dijawab</Badge>
                          : jawabBenar
                            ? <Badge tone="hijau"><Check size={12} /> Benar</Badge>
                            : <Badge tone="merah"><X size={12} /> Kurang tepat</Badge>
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

                    {sudahKirim && (
                      <button onClick={() => tanyaSoal(s)} className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:text-brand-800">
                        <Bot size={13} /> Minta petunjuk dari AI
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
          <p className="text-[11px] text-slate-500">
            {Object.keys(pilihan).length} dari {SOAL_OBJEKTIF.length} soal dijawab
          </p>
        </div>
      </Card>

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Bagian B · Soal Essay</h2>
            <p className="text-sm text-slate-500">Tulis penjelasan dengan kalimatmu sendiri. Semua essay dinilai setelah kamu mengumpulkan.</p>
          </div>
          <button onClick={() => {
            setKonteksAi({
              teks: 'Sedang mengerjakan soal essay gelombang elektromagnetik.',
              mode: 'latihan',
              soalAktif: SOAL_ESSAY[0] ?? null,
              sudahKirim,
            })
            setAiBuka(true)
          }} className={`inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-brand-700 ring-1 ring-brand-200 ${sudahKirim ? '' : 'hidden'}`}>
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
                disabled={sudahKirim}
                rows={7}
                placeholder="Tulis jawabanmu di sini. Jelaskan dengan kalimat lengkap..."
                className="mt-4 w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-70"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">{(essay[s.id] ?? '').trim().length} karakter</span>
                <span className="text-[11px] text-slate-400">{(essay[s.id] ?? '').trim().length < 10 ? 'Minimal 10 karakter untuk dinilai' : 'Siap dinilai'}</span>
              </div>

              {sudahKirim && (
                hasilEssay[s.id] ? (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-navy-900">Ringkasan penilaian</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={toneSkor(hasilEssay[s.id].skor)}>
                          {hasilEssay[s.id].skor}/100 · {hasilEssay[s.id].grade}
                        </Badge>
                        <Badge tone={hasilEssay[s.id].sumber === 'gemini' ? 'cyan' : 'abu'}>
                          {hasilEssay[s.id].sumber === 'gemini' ? 'Dinilai Gemini' : 'Rubrik lokal'}
                        </Badge>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-600 whitespace-pre-line">{hasilEssay[s.id].penjelasan}</p>
                    {hasilEssay[s.id].contohJawaban && (
                      <div className="mt-3 rounded-xl bg-brand-50 p-3">
                        <p className="text-[11px] font-extrabold text-navy-900">Contoh jawaban yang tepat</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{hasilEssay[s.id].contohJawaban}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
                    Essay ini tidak dinilai karena jawabannya kosong atau kurang dari 10 karakter.
                  </p>
                )
              )}
            </Card>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-[11px] text-slate-500">
            {Object.keys(pilihan).length}/{SOAL_OBJEKTIF.length} PG dijawab · {essaySiap}/{SOAL_ESSAY.length} essay siap dinilai
          </p>
          {!sudahKirim ? (
            <Tombol onClick={kumpulkan} disabled={menilai} icon={menilai ? undefined : CheckCircle2}>
              {menilai ? (
                <span className="inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin" /> Menilai jawaban…</span>
              ) : (
                'Kumpulkan Semua Jawaban'
              )}
            </Tombol>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Tombol onClick={ulangi} variant="sekunder" icon={RotateCcw}>Ulangi</Tombol>
              <Tombol to="/progress" icon={ArrowRight}>Lihat Progress</Tombol>
            </div>
          )}
        </div>
      </div>
        </>
      )}

        {menilai && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
            <Card className="flex flex-col items-center gap-4 p-8">
              <Loader2 size={40} className="animate-spin text-brand-600" />
              <p className="text-sm font-bold text-navy-900">Sedang menilai jawabanmu...</p>
            </Card>
          </div>
        )}

      <AiDrawer
        buka={aiBuka}
        tutup={() => setAiBuka(false)}
        konteks={{ ...konteksAi, soal: semuaSoal }}
        judul="Tutor AI · Bantuan Soal"
      />
    </div>
  )
}
