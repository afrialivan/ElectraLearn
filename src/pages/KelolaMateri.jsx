import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Check,
  FileImage,
  ImagePlus,
  Info,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { formatUkuran, namaTanpaEkstensi, validasiGambar } from '../lib/gambar'
import { estimasiPenyimpanan, hapusGambar, simpanGambar } from '../lib/gambarDB'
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
  const {
    materiKustom,
    materiBawaan,
    daftarMateri,
    tambahMateri,
    ubahMateri,
    hapusMateri,
    kembalikanMateri,
    penggunaan,
    ukuranGambar,
    batasPenyimpanan,
  } = useMateri()

  const [editingId, setEditingId] = useState(() =>
    editDariUrl && daftarMateri.some((m) => m.id === editDariUrl) ? editDariUrl : null,
  )
  const [form, setForm] = useState(() => dariMateri(daftarMateri.find((m) => m.id === editDariUrl)))
  const [notif, setNotif] = useState(null)
  const [memproses, setMemproses] = useState(false)
  const [kuota, setKuota] = useState(null)
  const tersimpanRef = useRef(
    new Set(
      (daftarMateri.find((m) => m.id === editDariUrl)?.gambar ?? [])
        .map((g) => g.id)
        .filter(Boolean),
    ),
  )

  const muatKuota = useCallback(() => {
    estimasiPenyimpanan().then((hasil) => { if (hasil) setKuota(hasil) })
  }, [])

  useEffect(() => { muatKuota() }, [muatKuota])

  /** Hapus hanya gambar baru yang belum sempat disimpan bersama materinya. */
  const hapusSementara = useCallback(async (daftar) => {
    await Promise.all(
      daftar
        .filter((g) => g.id && !tersimpanRef.current.has(g.id))
        .map((g) => hapusGambar(g.id).catch(() => {})),
    )
  }, [])

  // Bersihkan gambar yang dibatalkan/ditinggalkan, termasuk saat pindah halaman.
  const formGambarRef = useRef(form.gambar)
  formGambarRef.current = form.gambar
  useEffect(() => () => { void hapusSementara(formGambarRef.current) }, [hapusSementara])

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
        const meta = await simpanGambar(file)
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
      if (ditambah.length) pesan.push(`${ditambah.length} gambar asli ditambahkan (tanpa kompresi).`)
      if (gagal.length) pesan.push(gagal.join(' '))
      setNotif({ jenis: ditambah.length ? 'sukses' : 'gagal', teks: pesan.join(' ') })
    }
    setMemproses(false)
    muatKuota()
  }

  const hapusGambarFormasi = (i) =>
    setForm((prev) => ({ ...prev, gambar: prev.gambar.filter((_, idx) => idx !== i) }))

  const simpan = (event) => {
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

    const hasil = editingId ? ubahMateri(editingId, data) : tambahMateri(data)
    if (!hasil.ok) {
      setNotif({ jenis: 'gagal', teks: hasil.pesan })
      return
    }
    tersimpanRef.current = new Set(data.gambar.map((g) => g.id).filter(Boolean))
    navigate('/materi')
  }

  const hapus = (m) => {
    if (!window.confirm(`Hapus materi "${m.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return
    const hasil = hapusMateri(m.id)
    setNotif(
      hasil.ok
        ? { jenis: 'sukses', teks: `Materi "${m.judul}" dihapus.` }
        : { jenis: 'gagal', teks: hasil.pesan },
    )
  }

  const kembalikan = (m) => {
    if (!window.confirm(`Kembalikan "${m.judul}" ke isi bawaan? Perubahan Anda akan dihapus.`)) return
    const hasil = kembalikanMateri(m.id)
    setNotif(
      hasil.ok
        ? { jenis: 'sukses', teks: `Materi "${m.judul}" dikembalikan ke versi bawaan.` }
        : { jenis: 'gagal', teks: hasil.pesan },
    )
  }

  const mulaiBaru = async () => {
    await hapusSementara(form.gambar)
    tersimpanRef.current = new Set()
    setEditingId(null)
    setForm(formKosong)
    setNotif(null)
  }

  const edit = async (m) => {
    await hapusSementara(form.gambar)
    tersimpanRef.current = new Set((m.gambar ?? []).map((g) => g.id).filter(Boolean))
    setEditingId(m.id)
    setForm(dariMateri(m))
    setNotif(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const batalkan = async () => {
    await hapusSementara(form.gambar)
    navigate('/materi')
  }

  const persenPenyimpanan = Math.min(100, Math.round((penggunaan / batasPenyimpanan) * 100))
  const persenKuota = kuota?.quota ? Math.min(100, Math.round((kuota.usage / kuota.quota) * 100)) : 0
  const jumlahGambar = form.gambar.length

  return (
    <div>
      <PageHeader
        kicker="Konten & Personalisasi"
        judul="Kelola Materi"
        deskripsi="Tambah materi baru atau edit materi bawaan sesuai kebutuhan Anda. Perubahan disimpan lokal di browser, tampil di halaman Materi, ikut dihitung dalam progres, dan dipakai AI sebagai konteks."
        icon={PenLine}
        aksi={<Tombol to="/materi" variant="sekunder" icon={ArrowLeft}>Kembali ke Materi</Tombol>}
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
                {editingId && !editingId.startsWith('kustom-')
                  ? 'Materi bawaan disimpan sebagai versi lokal. Tombol Reset mengembalikan isi aslinya.'
                  : 'Isi sesuai kebutuhan Anda. Gambar disimpan apa adanya, tampil utuh, dan bisa diperbesar.'}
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
            <h2 className="text-sm font-extrabold text-navy-900">Penyimpanan browser</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Teks materi tersimpan di <b>localStorage</b>. Gambar asli — tanpa kompresi, tanpa pengecilan
              resolusi, dan formatnya dipertahankan — tersimpan di <b>IndexedDB</b> pada perangkat ini.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex justify-between text-[11px] font-bold">
                  <span className="text-slate-600">Metadata: {formatUkuran(penggunaan)}</span>
                  <span className="text-slate-400">{persenPenyimpanan}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${persenPenyimpanan > 80 ? 'bg-rose-500' : 'bg-brand-500'}`}
                    style={{ width: `${persenPenyimpanan}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">Batas aman metadata ± {formatUkuran(batasPenyimpanan)}</p>
              </div>
              <div className="rounded-xl bg-brand-50/70 px-3 py-2.5 text-[11px] text-brand-800">
                <span className="font-extrabold">{formatUkuran(ukuranGambar)}</span> gambar tersimpan utuh.
                Klik gambar di halaman Materi untuk melihat ukuran aslinya.
              </div>
              {kuota?.quota > 0 && (
                <div>
                  <div className="mb-1.5 flex justify-between text-[11px] font-bold">
                    <span className="text-slate-600">Total browser: {formatUkuran(kuota.usage)} / {formatUkuran(kuota.quota)}</span>
                    <span className="text-slate-400">{persenKuota}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${persenKuota > 85 ? 'bg-rose-500' : 'bg-cyan-500'}`}
                      style={{ width: `${persenKuota}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy-900">Materi Bawaan</h2>
              <Badge tone="kuning">
                {materiBawaan.filter((m) => m.diubah).length} diedit
              </Badge>
            </div>
            <ul className="scrollbar-tipis max-h-80 space-y-2 overflow-y-auto pr-1">
              {materiBawaan.map((m, i) => (
                <li key={m.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-start gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-[10px] font-extrabold text-slate-500">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-navy-800">{m.judul}</p>
                      <p className="text-[10px] text-slate-500">
                        {m.diubah
                          ? `Versi lokal · ${m.gambar?.length ?? 0} gambar`
                          : 'Versi bawaan'}
                      </p>
                    </div>
                    {m.diubah && <Badge tone="kuning">Diedit</Badge>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button onClick={() => edit(m)} className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-[10px] font-bold text-brand-700">
                      Edit
                    </button>
                    {m.diubah && (
                      <button onClick={() => kembalikan(m)} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-700">
                        <RotateCcw size={11} /> Reset
                      </button>
                    )}
                    <Link to={`/materi?buka=${m.id}`} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600">
                      Lihat
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-slate-400">
              Perubahan materi bawaan disimpan lokal dan bisa dikembalikan kapan saja.
            </p>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy-900">Materi Anda</h2>
              <Badge tone="biru">{materiKustom.length}</Badge>
            </div>
            {materiKustom.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-[11px] text-slate-500">
                Belum ada materi tambahan. Isi form di sebelah kiri untuk membuat yang pertama.
              </p>
            ) : (
              <ul className="space-y-2">
                {materiKustom.map((m) => (
                  <li key={m.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start gap-2">
                      <BookOpen size={15} className="mt-0.5 shrink-0 text-brand-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-navy-800">{m.judul}</p>
                        <p className="text-[10px] text-slate-500">
                          {(m.paragraf ?? []).length} paragraf · {(m.gambar ?? []).length} gambar
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-2">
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
          </Card>

          <Card className="border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-5">
            <div className="flex items-center gap-2 text-cyan-700">
              <Info size={16} />
              <h3 className="text-xs font-extrabold">Semua edit ikut dipakai AI</h3>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              Saat Anda menekan <b>Tanya AI</b> pada materi bawaan yang diedit maupun materi tambahan, tutor akan menjawab berdasarkan isi materi yang Anda tulis.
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
