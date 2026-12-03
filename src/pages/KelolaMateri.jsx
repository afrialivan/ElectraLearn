import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  FileImage,
  ImagePlus,
  Info,
  PenLine,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { unggahGambar } from '../lib/cloudinary'
import { formatUkuran, namaTanpaEkstensi, validasiGambar } from '../lib/gambar'
import { useMateri } from '../lib/materiContext'
import { useSumberGambar } from '../components/GambarMateri'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

const BATAS_GAMBAR = 3
const BATAS_FILE = 15 * 1024 * 1024

const formKosong = {
  judul: '',
  ringkasan: '',
  paragraf: '',
  poin: [{ judul: '', isi: '' }],
  contoh: '',
  gambar: [],
}

function dariMateri(m) {
  if (!m) return formKosong
  return {
    judul: m.judul ?? '',
    ringkasan: m.ringkasan ?? '',
    paragraf: (m.paragraf ?? []).join('\n'),
    poin: (m.poin ?? []).length ? m.poin.map((p) => ({ ...p })) : [{ judul: '', isi: '' }],
    contoh: (m.contoh ?? []).join(', '),
    gambar: (m.gambar ?? []).map((g) => ({ ...g })),
  }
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

  const ubahPoin = (i, kunci, nilai) =>
    setForm((prev) => ({
      ...prev,
      poin: prev.poin.map((p, idx) => (idx === i ? { ...p, [kunci]: nilai } : p)),
    }))

  const tambahGambar = async (event) => {
    const berkas = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!berkas.length) return

    let slot = BATAS_GAMBAR - form.gambar.length
    if (slot <= 0) {
      setNotif({ jenis: 'gagal', teks: `Maksimal ${BATAS_GAMBAR} gambar per materi.` })
      return
    }

    setMemproses(true)
    const ditambah = []
    const gagal = []
    for (const file of berkas) {
      if (slot <= 0) break
      try {
        validasiGambar(file, BATAS_FILE)
        const meta = await unggahGambar(file)
        ditambah.push({ ...meta, caption: '', alt: namaTanpaEkstensi(meta.nama) })
        slot -= 1
      } catch (err) {
        gagal.push(err.message ?? `${file.name} gagal disimpan.`)
      }
    }
    if (ditambah.length) {
      setForm((prev) => ({ ...prev, gambar: [...prev.gambar, ...ditambah] }))
    }
    if (ditambah.length || gagal.length) {
      const pesan = []
      if (ditambah.length) pesan.push(`${ditambah.length} gambar diunggah ke Cloudinary (tanpa kompresi).`)
      if (gagal.length) pesan.push(gagal.join(' '))
      setNotif({ jenis: ditambah.length ? 'sukses' : 'gagal', teks: pesan.join(' ') })
    }
    setMemproses(false)
  }

  const hapusGambarFormasi = (i) =>
    setForm((prev) => ({ ...prev, gambar: prev.gambar.filter((_, idx) => idx !== i) }))

  const simpan = async (event) => {
    event.preventDefault()
    const paragraf = form.paragraf.split('\n').map((s) => s.trim()).filter(Boolean)
    const judul = form.judul.trim()

    if (!judul) {
      setNotif({ jenis: 'gagal', teks: 'Judul materi wajib diisi.' })
      return
    }
    if (!paragraf.length) {
      setNotif({ jenis: 'gagal', teks: 'Tulis minimal satu paragraf materi.' })
      return
    }

    const data = {
      judul,
      ikon: 'sparkles',
      visual: form.gambar.length ? 'gambar' : 'definisi',
      ringkasan: form.ringkasan.trim() || paragraf[0].slice(0, 160),
      paragraf,
      poin: form.poin
        .filter((p) => p.judul.trim() || p.isi.trim())
        .map((p) => ({ judul: p.judul.trim() || 'Poin penting', isi: p.isi.trim() })),
      contoh: form.contoh.split(',').map((s) => s.trim()).filter(Boolean),
      gambar: form.gambar.map((g) => ({
        ...g,
        caption: g.caption ?? '',
        alt: g.alt || 'Ilustrasi materi',
      })),
    }

    const hasil = editingId ? await ubahMateri(editingId, data) : await tambahMateri(data)
    if (!hasil.ok) {
      setNotif({ jenis: 'gagal', teks: hasil.pesan })
      return
    }
    navigate('/admin?tab=materi')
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
    setForm(formKosong)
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

  const jumlahGambar = form.gambar.length

  return (
    <div>
      <PageHeader
        kicker="Konten & Personalisasi"
        judul="Kelola Materi"
        deskripsi="Tambah, edit, hapus, dan urutkan materi dalam satu daftar. Perubahan disinkronkan ke Supabase, gambar disimpan di Cloudinary, tampil di halaman Materi, ikut dihitung dalam progres, dan dipakai AI sebagai konteks."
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
                Isi sesuai kebutuhan Anda. Gambar disimpan apa adanya, tampil utuh, dan bisa diperbesar.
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
                placeholder="Satu kalimat inti materi. Jika kosong, diambil dari paragraf pertama."
              />
            </div>

            <div>
              <Label>Isi materi *</Label>
              <textarea
                value={form.paragraf}
                onChange={(e) => ubah('paragraf', e.target.value)}
                rows={6}
                placeholder={'Tulis penjelasan di sini.\nSatu paragraf per baris.'}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed outline-none focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
              <p className="mt-1 text-[11px] text-slate-400">Tip: tekan Enter untuk memisahkan paragraf.</p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label className="mb-0">Poin penting</Label>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, poin: [...prev.poin, { judul: '', isi: '' }] }))}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600"
                >
                  <Plus size={13} /> Tambah poin
                </button>
              </div>
              <div className="space-y-2">
                {form.poin.map((p, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={p.judul}
                      onChange={(e) => ubahPoin(i, 'judul', e.target.value)}
                      placeholder="Judul poin"
                      className="w-1/3 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-400 focus:bg-white"
                    />
                    <input
                      value={p.isi}
                      onChange={(e) => ubahPoin(i, 'isi', e.target.value)}
                      placeholder="Penjelasan poin"
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-400 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, poin: prev.poin.filter((_, idx) => idx !== i) }))}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Hapus poin"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Contoh kehidupan sehari-hari</Label>
              <Input
                value={form.contoh}
                onChange={(e) => ubah('contoh', e.target.value)}
                placeholder="Pisahkan dengan koma, misalnya: radar, GPS, satelit"
              />
            </div>

            <div>
              <Label>Gambar ilustrasi ({jumlahGambar}/{BATAS_GAMBAR})</Label>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-4 py-7 text-center transition hover:border-brand-400 hover:bg-brand-50">
                <ImagePlus size={24} className="text-brand-500" />
                <span className="text-xs font-bold text-brand-700">
                  {memproses ? 'Menyimpan gambar…' : 'Klik untuk pilih gambar'}
                </span>
                <span className="text-[11px] text-slate-500">
                  JPG/PNG/WebP/GIF/AVIF/SVG · maks. {formatUkuran(BATAS_FILE)} · format & resolusi asli dipertahankan
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={tambahGambar}
                  disabled={memproses || form.gambar.length >= BATAS_GAMBAR}
                  className="hidden"
                />
              </label>

              {form.gambar.length > 0 && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {form.gambar.map((g, i) => (
                    <div key={g.id ?? g.src ?? i} className="overflow-hidden rounded-xl border border-slate-200">
                      <PratinjauGambar gambar={g} />
                      <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-2 py-1.5 text-[10px] font-semibold text-slate-500">
                        <FileImage size={12} className="shrink-0 text-brand-500" />
                        <span className="min-w-0 flex-1 truncate">{g.nama || g.alt || 'Gambar'}</span>
                        <span className="shrink-0">{formatUkuran(g.ukuran)}</span>
                        <span className="shrink-0 uppercase text-slate-400">{g.tipe?.split('/')[1] || 'gambar'}</span>
                      </div>
                      <div className="flex gap-2 p-2">
                        <input
                          value={g.caption ?? ''}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              gambar: prev.gambar.map((item, idx) =>
                                idx === i ? { ...item, caption: e.target.value } : item,
                              ),
                            }))
                          }
                          placeholder="Tulis keterangan gambar"
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] outline-none focus:border-brand-400"
                        />
                        <button
                          type="button"
                          onClick={() => hapusGambarFormasi(i)}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600"
                          aria-label="Hapus gambar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <Tombol type="submit" icon={Save} disabled={memproses}>
                {editingId ? 'Simpan Perubahan' : 'Simpan Materi'}
              </Tombol>
              <Tombol type="button" onClick={batalkan} variant="sekunder">Batal</Tombol>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-extrabold text-navy-900">Penyimpanan cloud</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Teks materi tersimpan di <b>Supabase</b>. Gambar asli — tanpa kompresi, tanpa pengecilan
              resolusi, dan formatnya dipertahankan — diunggah ke <b>Cloudinary</b>; alamatnya disimpan di Supabase.
              Tidak ada data materi yang disimpan di browser.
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
                          {(m.paragraf ?? []).length} paragraf · {(m.gambar ?? []).length} gambar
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
              Saat Anda menekan <b>Tanya AI</b> pada materi mana pun, tutor akan menjawab berdasarkan isi materi yang Anda tulis.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}

function PratinjauGambar({ gambar }) {
  const { sumber, status } = useSumberGambar(gambar)
  return (
    <div className="flex h-32 items-center justify-center bg-slate-50 p-2">
      {status === 'memuat' && <span className="text-[11px] font-semibold text-slate-400">Memuat pratinjau…</span>}
      {status === 'gagal' && <span className="text-[11px] font-semibold text-rose-500">Pratinjau gagal dimuat</span>}
      {status === 'siap' && sumber && (
        <img src={sumber} alt={gambar.alt || 'Pratinjau gambar'} className="max-h-full max-w-full object-contain" />
      )}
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
