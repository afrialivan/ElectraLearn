import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImageOff, Maximize2, X } from 'lucide-react'
import { buatObjectURL } from '../lib/gambarDB'
import { formatUkuran } from '../lib/gambar'

/** Mengubah id gambar di IndexedDB menjadi object URL yang siap dipakai <img>. */
export function useSumberGambar(gambar) {
  const [sumber, setSumber] = useState(gambar?.src ?? null)
  const [status, setStatus] = useState(gambar?.src || gambar?.id ? 'memuat' : 'kosong')

  useEffect(() => {
    let aktif = true
    let urlDibuat = null

    if (!gambar || (!gambar.src && !gambar.id)) {
      setSumber(null)
      setStatus('kosong')
      return undefined
    }

    if (gambar.src) {
      setSumber(gambar.src)
      setStatus('siap')
      return undefined
    }

    setStatus('memuat')
    buatObjectURL(gambar.id)
      .then((url) => {
        if (!aktif) {
          if (url) URL.revokeObjectURL(url)
          return
        }
        urlDibuat = url
        setSumber(url)
        setStatus(url ? 'siap' : 'gagal')
      })
      .catch(() => { if (aktif) setStatus('gagal') })

    return () => {
      aktif = false
      if (urlDibuat) URL.revokeObjectURL(urlDibuat)
    }
  }, [gambar?.id, gambar?.src])

  return { sumber, status }
}

function Lightbox({ gambar, sumber, tutup }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') tutup() }
    window.addEventListener('keydown', onKey)
    const sebelumnya = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = sebelumnya
    }
  }, [tutup])

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-navy-950/95 p-4 backdrop-blur-sm"
      onClick={tutup}
      role="presentation"
    >
      <div className="absolute right-4 top-4 flex items-center gap-3">
        <span className="hidden text-[11px] font-semibold text-white/60 sm:block">
          Klik di luar gambar atau tekan Esc untuk menutup
        </span>
        <button
          type="button"
          onClick={tutup}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          aria-label="Tutup gambar"
        >
          <X size={20} />
        </button>
      </div>
      <img
        src={sumber}
        alt={gambar?.alt || 'Gambar materi'}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[86vh] max-w-[94vw] rounded-lg object-contain shadow-2xl"
      />
      {(gambar?.caption || gambar?.nama) && (
        <p className="mt-3 max-w-2xl text-center text-xs leading-relaxed text-white/80" onClick={(e) => e.stopPropagation()}>
          {gambar.caption || gambar.nama}
        </p>
      )}
      {gambar?.tipe && (
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/40">
          {gambar.tipe.split('/')[1] ?? gambar.tipe}
          {gambar.ukuran ? ` · ${formatUkuran(gambar.ukuran)}` : ''} · ukuran asli
        </p>
      )}
    </div>,
    document.body,
  )
}

/** Gambar materi utuh tanpa crop, bisa diklik untuk melihat resolusi aslinya. */
export default function GambarMateri({ gambar, judul = 'Materi', className = '' }) {
  const [lightbox, setLightbox] = useState(false)
  const { sumber, status } = useSumberGambar(gambar)
  const alt = gambar?.alt || `Ilustrasi ${judul}`

  useEffect(() => { setLightbox(false) }, [gambar?.id, gambar?.src])

  if (!gambar || status === 'kosong') return null

  return (
    <>
      <figure className={`overflow-hidden rounded-xl border border-brand-100 bg-white ${className}`}>
        {status === 'memuat' && (
          <div className="flex h-32 items-center justify-center bg-slate-50 text-[11px] font-semibold text-slate-400">
            Memuat gambar…
          </div>
        )}
        {status === 'gagal' && (
          <div className="flex h-32 flex-col items-center justify-center gap-2 bg-rose-50 text-[11px] font-semibold text-rose-600">
            <ImageOff size={22} />
            Gambar tidak dapat dimuat
          </div>
        )}
        {status === 'siap' && sumber && (
          <button
            type="button"
            onClick={() => setLightbox(true)}
            className="group relative block w-full bg-slate-50"
            aria-label={`Lihat ukuran penuh: ${alt}`}
          >
            <img src={sumber} alt={alt} className="block h-auto w-full object-contain" />
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-navy-950/70 px-2 py-1 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100">
              <Maximize2 size={12} /> Lihat ukuran penuh
            </span>
          </button>
        )}
        {(gambar.caption || gambar.nama) && (
          <figcaption className="border-t border-slate-100 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
            {gambar.caption || gambar.nama}
          </figcaption>
        )}
      </figure>
      {lightbox && sumber && (
        <Lightbox gambar={gambar} sumber={sumber} tutup={() => setLightbox(false)} />
      )}
    </>
  )
}
