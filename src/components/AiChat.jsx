import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Sparkles, X } from 'lucide-react'
import { deteksiIntent, saranPertanyaan, tanyaTutor } from '../lib/ai'
import { tanyaGemini } from '../lib/aiApi'
import { useAuth } from '../lib/authContext'
import { usePreview } from '../lib/previewContext'
import { supabase } from '../lib/supabase'

const GAGAL = 'Maaf, AI sedang tidak bisa dihubungi. Coba lagi sebentar ya.'
const BATAS_PERTANYAAN = 5
const JENDELA_KUOTA = 10 * 60 * 1000
const KUNCI_KUOTA = 'electralearn-ai-kuota'
const PESAN_LIMIT = `Limit pertanyaan tercapai. Kamu sudah memakai ${BATAS_PERTANYAAN} pertanyaan dalam 10 menit. Tunggu beberapa saat lagi, ya.`

function kunciKuota(userId) {
  return userId ? `${KUNCI_KUOTA}:${userId}` : KUNCI_KUOTA
}

/** Baca kuota dari browser. Jendela 10 menit dihitung dari pertanyaan pertama. */
function bacaKuota(userId) {
  const kunci = kunciKuota(userId)
  const sekarang = Date.now()
  try {
    const mentah = localStorage.getItem(kunci)
    if (mentah) {
      const data = JSON.parse(mentah)
      if (Number.isFinite(data?.mulai) && Number.isFinite(data?.jumlah)) {
        if (sekarang - data.mulai < JENDELA_KUOTA) {
          return {
            mulai: data.mulai,
            jumlah: Math.max(0, Math.min(BATAS_PERTANYAAN, data.jumlah)),
          }
        }
      }
    }
  } catch {
    // localStorage bisa diblokir; pakai kuota baru.
  }
  const awal = { mulai: sekarang, jumlah: 0 }
  try { localStorage.setItem(kunci, JSON.stringify(awal)) } catch { /* abaikan */ }
  return awal
}

function simpanKuota(userId, data) {
  try { localStorage.setItem(kunciKuota(userId), JSON.stringify(data)) } catch { /* abaikan */ }
}

function formatDetik(total) {
  const menit = Math.floor(total / 60)
  const detik = total % 60
  return `${menit}:${String(detik).padStart(2, '0')}`
}

function sambutan(konteks) {
  const konteksTeks = typeof konteks === 'string' ? konteks : konteks?.teks
  return (
    'Halo! Saya ElectraLearn AI, tutor gelombang elektromagnetikmu.\n\n' +
    'Saya menjawab dari materi, soal, dan spektrum di database. Kalau perlu, saya juga bisa menjelaskan fisika terkait di luar database. Pertanyaan di luar topik akan saya tolak dengan sopan. Ada yang ingin ditanyakan?' +
    (konteksTeks ? `\n\n[Konteks: ${konteksTeks}]` : '')
  )
}

export function AiChat({ konteks = {}, judul = 'ElectraLearn AI', className = '' }) {
  const { session } = useAuth()
  const { preview } = usePreview()
  const userId = session?.user?.id
  const [pesan, setPesan] = useState(() => [{ dari: 'ai', teks: sambutan(konteks), id: 'sambutan' }])
  const [input, setInput] = useState('')
  const [mengetik, setMengetik] = useState(false)
  const [kuota, setKuota] = useState(() => bacaKuota(userId))
  const [detik, setDetik] = useState(() => Math.max(0, Math.ceil((kuota.mulai + JENDELA_KUOTA - Date.now()) / 1000)))
  const bawah = useRef(null)
  const sisa = preview ? BATAS_PERTANYAAN : Math.max(0, BATAS_PERTANYAAN - kuota.jumlah)

  useEffect(() => {
    bawah.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [pesan, mengetik])

  useEffect(() => {
    setKuota(bacaKuota(userId))
    setPesan([{ dari: 'ai', teks: sambutan(konteks), id: 'sambutan' }])
  }, [userId])

  useEffect(() => {
    if (!supabase || !userId || preview) return undefined
    let aktif = true

    supabase
      .from('ai_chat')
      .select('id,pertanyaan,jawaban,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (!aktif) return
        if (error) {
          console.warn('Gagal memuat riwayat AI:', error)
          return
        }
        const baris = [...(data ?? [])].reverse()
        if (!baris.length) return
        const lampau = baris.flatMap((r) => [
          { dari: 'murid', teks: r.pertanyaan, id: `m-${r.id}` },
          { dari: 'ai', teks: r.jawaban, id: `a-${r.id}` },
        ])
        setPesan((prev) => {
          const awal = prev[0]?.id === 'sambutan' ? [prev[0]] : []
          const sisa = awal.length ? prev.slice(1) : prev
          return [...awal, ...lampau, ...sisa]
        })
      })

    return () => { aktif = false }
  }, [userId, preview])

  useEffect(() => {
    if (sisa > 0) return undefined
    const perbarui = () => {
      const baru = bacaKuota(userId)
      setKuota((prev) => (prev.mulai === baru.mulai && prev.jumlah === baru.jumlah ? prev : baru))
      setDetik(Math.max(0, Math.ceil((baru.mulai + JENDELA_KUOTA - Date.now()) / 1000)))
    }
    perbarui()
    const id = setInterval(perbarui, 1000)
    return () => clearInterval(id)
  }, [sisa, userId])

  const pakaiKuota = () => {
    if (preview) return true
    const data = bacaKuota(userId)
    if (BATAS_PERTANYAAN - data.jumlah <= 0) return false
    const baru = { mulai: data.mulai, jumlah: data.jumlah + 1 }
    simpanKuota(userId, baru)
    setKuota(baru)
    return true
  }

  const kirim = async (teks) => {
    const pertanyaan = String(teks ?? input).trim()
    if (!pertanyaan || mengetik) return

    const dataKuota = bacaKuota(userId)
    if (!preview && BATAS_PERTANYAAN - dataKuota.jumlah <= 0) {
      setPesan((prev) => [...prev, { dari: 'ai', teks: PESAN_LIMIT, id: `l-${Date.now()}`, gagal: true }])
      setInput('')
      return
    }

    const riwayat = pesan
      .filter((p) => p.id !== 'sambutan' && !p.gagal)
      .slice(-8)
      .map((p) => ({ peran: p.dari, teks: p.teks }))

    setPesan((prev) => [...prev, { dari: 'murid', teks: pertanyaan, id: `m-${Date.now()}` }])
    setInput('')
    setMengetik(true)

    const balasan = { dari: 'ai', teks: '', id: `a-${Date.now()}` }
    let berhasil = false
    if (deteksiIntent(pertanyaan, konteks) === 'hitung') {
      balasan.teks = tanyaTutor(pertanyaan, konteks)
      berhasil = true
    } else {
      try {
        balasan.teks = await tanyaGemini(pertanyaan, konteks, riwayat)
        berhasil = true
      } catch {
        balasan.teks = GAGAL
        balasan.gagal = true
      }
    }

    if (berhasil) pakaiKuota()

    if (berhasil && !preview && supabase && userId) {
      void supabase
        .from('ai_chat')
        .insert({
          user_id: userId,
          pertanyaan,
          jawaban: balasan.teks,
        })
        .then(({ error }) => {
          if (error) console.warn('Gagal menyimpan riwayat AI:', error)
        })
    }

    setPesan((prev) => [...prev, balasan])
    setMengetik(false)
  }

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11px] ${sisa === 0 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-slate-100 bg-white text-slate-500'}`}>
        <span className="font-semibold">
          {preview
            ? 'Mode pratinjau: kuota AI tidak dihitung.'
            : sisa === 0
              ? 'Limit pertanyaan tercapai. Tunggu beberapa saat lagi.'
              : `Sisa ${sisa} dari ${BATAS_PERTANYAAN} pertanyaan`}
        </span>
        <span className={sisa === 0 ? 'font-semibold' : 'text-slate-400'}>
          {sisa === 0 ? `Coba lagi dalam ${formatDetik(detik)}` : 'Reset tiap 10 menit'}
        </span>
      </div>

      <div className="scrollbar-tipis min-h-0 flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-brand-50/60 to-white p-4 sm:p-5">
        {pesan.map((p) =>
          p.dari === 'ai' ? (
            <div key={p.id} className="flex items-start gap-2.5 animasi-muncul">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-cyan-400 text-white shadow-md">
                <Bot size={17} />
              </span>
              <div className={`max-w-[88%] rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-relaxed shadow-sm whitespace-pre-line ${p.gagal ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-navy-800'}`}>
                <p className={`mb-1.5 text-[10px] font-extrabold uppercase tracking-wider ${p.gagal ? 'text-amber-600' : 'text-brand-600'}`}>
                  {judul}
                </p>
                {p.teks}
              </div>
            </div>
          ) : (
            <div key={p.id} className="flex justify-end animasi-muncul">
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-3 text-sm leading-relaxed text-white shadow-md whitespace-pre-line">
                {p.teks}
              </div>
            </div>
          ),
        )}

        {mengetik && (
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-cyan-400 text-white">
              <Bot size={17} />
            </span>
            <div className="flex gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2 w-2 animate-bounce rounded-full bg-brand-400"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {pesan.length === 1 && sisa > 0 && (
          <div className="ml-10 flex flex-wrap gap-2">
            {saranPertanyaan().map((saran) => (
              <button
                key={saran}
                onClick={() => kirim(saran)}
                className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-400 hover:bg-brand-50"
              >
                {saran}
              </button>
            ))}
          </div>
        )}
        <div ref={bawah} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          kirim()
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sisa === 0}
          placeholder={sisa === 0 ? 'Limit tercapai. Tunggu beberapa saat lagi.' : 'Tulis pertanyaanmu tentang gelombang elektromagnetik…'}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Pertanyaan untuk AI"
        />
        <button
          type="submit"
          disabled={sisa === 0 || !input.trim() || mengetik}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Kirim pertanyaan"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}

/** Panel AI yang bisa dibuka dari halaman materi, simulasi, dan latihan. */
export function AiDrawer({ buka, tutup, konteks, judul = 'ElectraLearn AI' }) {
  useEffect(() => {
    if (!buka) return undefined
    const padaTekan = (e) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', padaTekan)
    return () => window.removeEventListener('keydown', padaTekan)
  }, [buka, tutup])

  if (!buka) return null

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm" onClick={tutup} aria-label="Tutup AI" />
      <div className="relative flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl animasi-muncul">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-navy-900 px-4 py-4 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400">
            <Sparkles size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold">{judul}</p>
            <p className="text-[11px] text-brand-200">Tutor pendamping belajarmu</p>
          </div>
          <button
            onClick={tutup}
            className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>
        <AiChat konteks={konteks} judul={judul} className="min-h-0 flex-1" />
      </div>
    </div>
  )
}
