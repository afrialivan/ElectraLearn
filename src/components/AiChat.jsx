import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Sparkles, X } from 'lucide-react'
import { saranPertanyaan, tanyaTutor } from '../lib/ai'

function sambutan(konteks) {
  const konteksTeks = typeof konteks === 'string' ? konteks : konteks?.teks
  return (
    'Halo! Saya ElectraLearn AI, tutor gelombang elektromagnetikmu.\n\n' +
    'Saya akan menjelaskan konsep langkah demi langkah dan membantu kamu memahami kesalahan, bukan sekadar memberi jawaban akhir. Ada yang ingin ditanyakan?' +
    (konteksTeks ? `\n\n[Konteks: ${konteksTeks}]` : '')
  )
}

export function AiChat({ konteks = {}, judul = 'ElectraLearn AI', className = '' }) {
  const [pesan, setPesan] = useState(() => [{ dari: 'ai', teks: sambutan(konteks), id: 'sambutan' }])
  const [input, setInput] = useState('')
  const [mengetik, setMengetik] = useState(false)
  const bawah = useRef(null)
  const timer = useRef(null)

  useEffect(() => {
    bawah.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [pesan, mengetik])

  useEffect(() => () => clearTimeout(timer.current), [])

  const kirim = (teks) => {
    const pertanyaan = String(teks ?? input).trim()
    if (!pertanyaan || mengetik) return
    setPesan((prev) => [...prev, { dari: 'murid', teks: pertanyaan, id: `m-${Date.now()}` }])
    setInput('')
    setMengetik(true)
    timer.current = setTimeout(() => {
      setPesan((prev) => [
        ...prev,
        { dari: 'ai', teks: tanyaTutor(pertanyaan, konteks), id: `a-${Date.now()}` },
      ])
      setMengetik(false)
    }, 420)
  }

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className="scrollbar-tipis min-h-0 flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-brand-50/60 to-white p-4 sm:p-5">
        {pesan.map((p) =>
          p.dari === 'ai' ? (
            <div key={p.id} className="flex items-start gap-2.5 animasi-muncul">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-cyan-400 text-white shadow-md">
                <Bot size={17} />
              </span>
              <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-navy-800 shadow-sm whitespace-pre-line">
                <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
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

        {pesan.length === 1 && (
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
          placeholder="Tulis pertanyaanmu tentang gelombang elektromagnetik…"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          aria-label="Pertanyaan untuk AI"
        />
        <button
          type="submit"
          disabled={!input.trim() || mengetik}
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
