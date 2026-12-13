import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Info,
  PenLine,
  Save,
  X,
} from 'lucide-react'
import { useMateri } from '../lib/materiContext'
import { bersihkanHtml, htmlKeParagraf, materiKeHtml, ringkasanDariHtml } from '../lib/materiHtml'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

const EditorMateri = lazy(() => import('../components/EditorMateri'))

const formKosong = {
  judul: '',
  ringkasan: '',
  kontenHtml: '',
}

function dariMateri(m) {
  if (!m) return { ...formKosong }
  const htmlTersimpan = typeof m.kontenHtml === 'string' ? m.kontenHtml.trim() : ''
  return {
    judul: m.judul ?? '',
    ringkasan: m.ringkasan ?? '',
    kontenHtml: htmlTersimpan || materiKeHtml(m),
  }
}

function jumlahGambar(m) {
  return (String(m.kontenHtml ?? '').match(/<img\b/gi) ?? []).length || (m.gambar ?? []).length
}

export default function KelolaMateri() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editDariUrl = params.get('edit')
  const { daftarMateri, tambahMateri, ubahMateri, hapusMateri, pindahMateri } = useMateri()

  const [editingId, setEditingId] = useState(() =>
    editDariUrl && daftarMateri.some((m) => m.id === editDariUrl) ? editDariUrl : null,
  )
  const [form, setForm] = useState(() => dariMateri(daftarMateri.find((m) => m.id === editDariUrl)))
  const [notif, setNotif] = useState(null)
  const [memproses, setMemproses] = useState(false)

  const ubah = (kunci, nilai) => setForm((prev) => ({ ...prev, [kunci]: nilai }))

  const simpan = async (event) => {
    event.preventDefault()
    const judul = form.judul.trim()
    const html = bersihkanHtml(form.kontenHtml)
    const paragraf = htmlKeParagraf(html)
    const adaGambar = /<img\b/i.test(html)

    if (!judul) {
      setNotif({ jenis: 'gagal', teks: 'Judul materi wajib diisi.' })
      return
    }
    if (!paragraf.length && !adaGambar) {
      setNotif({ jenis: 'gagal', teks: 'Tulis isi materi atau sisipkan gambar terlebih dahulu.' })
      return
    }

    const data = {
      judul,
      ikon: 'sparkles',
      visual: 'definisi',
      ringkasan: form.ringkasan.trim() || ringkasanDariHtml(html).slice(0, 160) || `Materi ${judul}`,
      kontenHtml: html,
      paragraf,
      poin: [],
      contoh: [],
      gambar: [],
    }

    setMemproses(true)
    try {
      const hasil = editingId ? await ubahMateri(editingId, data) : await tambahMateri(data)
      if (!hasil.ok) {
        setNotif({ jenis: 'gagal', teks: hasil.pesan })
        return
      }
      navigate('/admin?tab=materi')
    } finally {
      setMemproses(false)
    }
  }

  const hapus = async (m) => {
    if (!window.confirm(`Hapus materi "${m.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return
    const hasil = await hapusMateri(m.id)
    setNotif(
      hasil.ok
        ? { jenis: 'sukses', teks: `Materi "${m.judul}" dihapus.` }
        : { jenis: 'gagal', teks: hasil.pesan },
    )
  }

  const pindah = async (m, arah) => {
    const hasil = await pindahMateri(m.id, arah)
    if (!hasil.ok) setNotif({ jenis: 'gagal', teks: hasil.pesan })
  }

  const mulaiBaru = () => {
    setEditingId(null)
    setForm({ ...formKosong })
    setNotif(null)
  }

  const edit = (m) => {
    setEditingId(m.id)
    setForm(dariMateri(m))
    setNotif(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const batalkan = () => {
    navigate('/admin?tab=materi')
  }

  return (
    <div>
      <PageHeader
        kicker="Konten & Personalisasi"
        judul="Kelola Materi"
        deskripsi="Tulis materi dengan editor seperti Word: bold, ukuran font, daftar, dan gambar langsung di dalam teks. Perubahan disinkronkan ke Supabase, gambar disimpan di Cloudinary, dan isi materi dipakai AI sebagai konteks."
        icon={PenLine}
        aksi={<Tombol to="/admin?tab=materi" variant="sekunder" icon={ArrowLeft}>Kembali ke Admin</Tombol>}
      />

      {notif && (
        <div
          className={`mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold ${
            notif.jenis === 'sukses'
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-rose-50 text-rose-800'
          }`}
        >
          {notif.jenis === 'sukses' ? <Check size={15} className="mt-0.5" /> : <Info size={15} className="mt-0.5" />}
          <span className="flex-1">{notif.teks}</span>
          <button onClick={() => setNotif(null)} aria-label="Tutup notifikasi"><X size={14} /></button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-navy-900">
                {editingId ? 'Edit materi' : 'Materi baru'}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Poin penting, contoh, dan gambar bisa langsung ditulis di dalam editor.
              </p>
            </div>
            {editingId && (
              <button onClick={mulaiBaru} className="rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600">
                + Materi baru
              </button>
            )}
          </div>

          <form onSubmit={simpan} className="space-y-5">
            <div>
              <Label>Judul materi *</Label>
              <Input
                value={form.judul}
                onChange={(e) => ubah('judul', e.target.value)}
                placeholder="Misalnya: Efek Doppler pada Gelombang Elektromagnetik"
              />
            </div>

            <div>
              <Label>Ringkasan singkat</Label>
              <Input
                value={form.ringkasan}
                onChange={(e) => ubah('ringkasan', e.target.value)}
                placeholder="Satu kalimat inti materi. Jika kosong, diambil dari isi materi."
              />
            </div>

            <div>
              <Label>Isi materi *</Label>
              <Suspense
                fallback={(
                  <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-400">
                    Memuat editor…
                  </div>
                )}
              >
                <EditorMateri
                  key={editingId ?? 'baru'}
                  value={form.kontenHtml}
                  onChange={(html) => ubah('kontenHtml', html)}
                />
              </Suspense>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Gunakan toolbar untuk bold, ukuran font, daftar, dan gambar. Semua format tampil di halaman siswa.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <Tombol type="submit" icon={Save} disabled={memproses}>
                {memproses ? 'Menyimpan…' : editingId ? 'Simpan Perubahan' : 'Simpan Materi'}
              </Tombol>
              <Tombol type="button" onClick={batalkan} variant="sekunder">Batal</Tombol>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-extrabold text-navy-900">Penyimpanan cloud</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Format dan teks materi tersimpan sebagai HTML di <b>Supabase</b>. Gambar asli — tanpa kompresi
              dan tanpa pengecilan resolusi — diunggah ke <b>Cloudinary</b>, lalu alamatnya ikut tersimpan
              di dalam materi. Tidak ada data materi yang disimpan di browser.
            </p>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy-900">Daftar Materi</h2>
              <Badge tone="biru">{daftarMateri.length} materi</Badge>
            </div>
            {daftarMateri.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-[11px] text-slate-500">
                Belum ada materi. Isi form di sebelah kiri untuk membuat yang pertama.
              </p>
            ) : (
              <ul className="scrollbar-tipis max-h-[36rem] space-y-2 overflow-y-auto pr-1">
                {daftarMateri.map((m, i) => (
                  <li key={m.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start gap-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-[10px] font-extrabold text-slate-500">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-navy-800">{m.judul}</p>
                        <p className="text-[10px] text-slate-500">
                          {(m.paragraf ?? []).length} blok · {jumlahGambar(m)} gambar
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        onClick={() => pindah(m, -1)}
                        disabled={i === 0}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                      >
                        <ArrowUp size={11} /> Naik
                      </button>
                      <button
                        onClick={() => pindah(m, 1)}
                        disabled={i === daftarMateri.length - 1}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                      >
                        Turun <ArrowDown size={11} />
                      </button>
                      <button onClick={() => edit(m)} className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-[10px] font-bold text-brand-700">
                        Edit
                      </button>
                      <button onClick={() => hapus(m)} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700">
                        Hapus
                      </button>
                      <Link to={`/materi?buka=${m.id}`} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600">
                        Lihat
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[10px] text-slate-400">
              Urutan tersimpan di Supabase dan langsung dipakai di halaman Materi.
            </p>
          </Card>

          <Card className="border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-5">
            <div className="flex items-center gap-2 text-cyan-700">
              <Info size={16} />
              <h3 className="text-xs font-extrabold">Semua edit ikut dipakai AI</h3>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              Saat Anda menekan <b>Tanya AI</b> pada materi mana pun, tutor akan menjawab berdasarkan teks yang Anda tulis di editor.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Label({ children, className = '' }) {
  return <p className={`mb-1.5 text-xs font-extrabold text-navy-800 ${className}`}>{children}</p>
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
    />
  )
}
