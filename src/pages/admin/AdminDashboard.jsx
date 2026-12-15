import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { FileSpreadsheet, KeyRound, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { aturSiswa, buatSiswa, hapusSiswa, importSiswa } from '../../lib/adminApi'
import { ambilDaftarKelas, bandingKelas, cariKelas, hapusKelas, renameKelas, tambahKelas } from '../../lib/kelas'
import { useAuth } from '../../lib/authContext'
import { supabase } from '../../lib/supabase'
import { Badge, Card, PageHeader } from '../../components/ui'
import KelolaMateri from '../KelolaMateri'
import KelolaSoal from './KelolaSoal'
import SesiLatihan from './SesiLatihan'
import HasilLatihan from './HasilLatihan'

const TAB = [
  { id: 'siswa', label: 'Siswa' },
  { id: 'materi', label: 'Materi' },
  { id: 'soal', label: 'Bank Soal' },
  { id: 'sesi', label: 'Sesi' },
  { id: 'hasil', label: 'Hasil' },
  { id: 'pengaturan', label: 'Pengaturan' },
]

const formKosong = { nis: '', nama: '', kelas: '' }

export default function AdminDashboard() {
  const [params] = useSearchParams()
  const tab = TAB.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'siswa'
  const { profil, changePassword } = useAuth()
  const [siswa, setSiswa] = useState([])
  const [daftarKelas, setDaftarKelas] = useState([])
  const [filterKelas, setFilterKelas] = useState('semua')
  const [cari, setCari] = useState('')
  const [kelasBaru, setKelasBaru] = useState('')
  const [kelasFormBaru, setKelasFormBaru] = useState('')
  const [editKelasId, setEditKelasId] = useState(null)
  const [editKelasNama, setEditKelasNama] = useState('')
  const [memprosesKelas, setMemprosesKelas] = useState(false)
  const [form, setForm] = useState(formKosong)
  const [notif, setNotif] = useState(null)
  const [memproses, setMemproses] = useState(false)
  const [kataLama, setKataLama] = useState('')
  const [kataBaru, setKataBaru] = useState('')

  const muatSiswa = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('profiles')
      .select('id,username,nama,kelas,aktif')
      .eq('role', 'siswa')
      .order('username', { ascending: true })
    if (error) setNotif({ jenis: 'gagal', teks: error.message })
    else setSiswa(data ?? [])
  }, [])

  useEffect(() => { void muatSiswa() }, [muatSiswa])

  const muatKelas = useCallback(async () => {
    try {
      setDaftarKelas(await ambilDaftarKelas())
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }, [])

  useEffect(() => { void muatKelas() }, [muatKelas])

  const submitKelasBaru = async (event) => {
    event?.preventDefault()
    const nama = kelasBaru.trim()
    if (!nama) return
    setMemprosesKelas(true)
    setNotif(null)
    try {
      await tambahKelas(nama)
      setKelasBaru('')
      setNotif({ jenis: 'sukses', teks: `Kelas "${nama}" ditambahkan.` })
      await muatKelas()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemprosesKelas(false)
    }
  }

  const submitKelasDariForm = async () => {
    const nama = kelasFormBaru.trim()
    if (!nama) return
    setMemprosesKelas(true)
    setNotif(null)
    try {
      const baris = await tambahKelas(nama)
      setKelasFormBaru('')
      setForm((f) => ({ ...f, kelas: baris.nama }))
      setNotif({ jenis: 'sukses', teks: `Kelas "${baris.nama}" ditambahkan dan dipilih.` })
      await muatKelas()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemprosesKelas(false)
    }
  }

  const submitRenameKelas = async (k) => {
    const namaBaru = editKelasNama.trim()
    if (!namaBaru || namaBaru === k.nama) {
      setEditKelasId(null)
      return
    }
    setMemprosesKelas(true)
    setNotif(null)
    try {
      await renameKelas(k, namaBaru)
      setEditKelasId(null)
      setNotif({ jenis: 'sukses', teks: `Kelas "${k.nama}" diganti menjadi "${namaBaru}". Siswa dan sesi draft ikut diperbarui.` })
      await Promise.all([muatKelas(), muatSiswa()])
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemprosesKelas(false)
    }
  }

  const submitHapusKelas = async (k) => {
    if (!window.confirm(`Hapus kelas "${k.nama}"?`)) return
    setMemprosesKelas(true)
    setNotif(null)
    try {
      await hapusKelas(k)
      setNotif({ jenis: 'sukses', teks: `Kelas "${k.nama}" dihapus.` })
      await muatKelas()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemprosesKelas(false)
    }
  }

  const pindahKelas = async (s, kelasBaruNilai) => {
    const tujuan = kelasBaruNilai || null
    if (tujuan === (s.kelas || null)) return
    const { error } = await supabase.from('profiles').update({ kelas: tujuan }).eq('id', s.id)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    setNotif({ jenis: 'sukses', teks: `${s.username} dipindah ke kelas ${tujuan || '(tanpa kelas)'}.` })
    await muatSiswa()
  }

  const opsiFilterKelas = useMemo(() => {
    const nama = daftarKelas.map((k) => k.nama)
    const ekstra = [...new Set(siswa.map((s) => s.kelas).filter(Boolean))]
      .filter((n) => !nama.includes(n))
      .sort(bandingKelas)
    return [...nama, ...ekstra]
  }, [daftarKelas, siswa])

  const nilaiFilter = opsiFilterKelas.includes(filterKelas) ? filterKelas : 'semua'

  const kataCari = useMemo(
    () => cari.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [cari],
  )

  /** Saring siswa berdasarkan NIS (username), nama, dan kelas sekaligus. */
  const siswaTersaring = useMemo(() => {
    const perKelas = nilaiFilter === 'semua' ? siswa : siswa.filter((s) => s.kelas === nilaiFilter)
    if (!kataCari.length) return perKelas
    return perKelas.filter((s) => {
      const teks = `${s.username ?? ''} ${s.nama ?? ''} ${s.kelas ?? ''}`.toLowerCase()
      return kataCari.every((kata) => teks.includes(kata))
    })
  }, [siswa, nilaiFilter, kataCari])

  const grupSiswa = useMemo(() => {
    const grup = daftarKelas.map((k) => ({ nama: k.nama, anggota: [] }))
    const peta = new Map(grup.map((g) => [g.nama, g]))
    const tanpa = []
    for (const s of siswaTersaring) {
      const g = s.kelas ? peta.get(s.kelas) : null
      if (g) g.anggota.push(s)
      else if (s.kelas) {
        // Kelas warisan yang belum ada di daftar master.
        const baru = { nama: s.kelas, anggota: [s] }
        grup.push(baru)
        peta.set(s.kelas, baru)
      } else tanpa.push(s)
    }
    const hasilGrup = grup
      .filter((g) => g.anggota.length > 0)
      .sort((a, b) => bandingKelas(a.nama, b.nama))
    if (tanpa.length) hasilGrup.push({ nama: 'Tanpa Kelas', anggota: tanpa })
    return hasilGrup
  }, [siswaTersaring, daftarKelas])

  const tambah = async (event) => {
    event.preventDefault()
    if (form.kelas === '__baru__') {
      setNotif({ jenis: 'gagal', teks: 'Simpan kelas barunya dulu lewat tombol "Simpan kelas", atau pilih kelas yang sudah ada.' })
      return
    }
    if (!form.kelas) {
      setNotif({ jenis: 'gagal', teks: 'Pilih kelas dulu.' })
      return
    }
    setMemproses(true)
    setNotif(null)
    try {
      await buatSiswa(form)
      setNotif({ jenis: 'sukses', teks: `Akun ${form.nis} dibuat. Password awal: belajar.` })
      setForm(formKosong)
      await muatSiswa()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const impor = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMemproses(true)
    setNotif(null)
    try {
      const buffer = await file.arrayBuffer()
      const buku = XLSX.read(buffer, { type: 'array' })
      const lembar = buku.Sheets[buku.SheetNames[0]]
      const baris = XLSX.utils.sheet_to_json(lembar, { defval: '' })
      const rows = baris.map((b) => ({
        nis: b.NIS ?? b.nis ?? b.Nis ?? '',
        nama: b.Nama ?? b.nama ?? '',
        kelas: b.Kelas ?? b.kelas ?? '',
      }))
      if (!rows.length) throw new Error('File Excel tidak ada baris siswa.')

      // Kelas wajib dan harus sudah terdaftar. Baris yang kelasnya kosong /
      // belum terdaftar digagalkan per baris (dilaporkan per NIS), sisanya di-import.
      const valid = []
      const gagalKelas = []
      for (const r of rows) {
        const nisLabel = String(r.nis || '(NIS kosong)')
        const cocok = cariKelas(daftarKelas, r.kelas)
        if (!String(r.kelas ?? '').trim()) {
          gagalKelas.push({ username: nisLabel, status: 'gagal', error: 'Kelas kosong' })
        } else if (!cocok) {
          gagalKelas.push({ username: nisLabel, status: 'gagal', error: `Kelas "${String(r.kelas).trim()}" belum terdaftar` })
        } else {
          valid.push({ ...r, kelas: cocok.nama })
        }
      }

      let hasil = [...gagalKelas]
      if (valid.length) {
        const res = await importSiswa(valid)
        hasil = [...(res.hasil ?? []), ...gagalKelas]
      }
      const sukses = hasil.filter((h) => h.status === 'sukses').length
      const gagal = hasil.filter((h) => h.status === 'gagal')
      const rincian = gagal.slice(0, 5).map((h) => `• ${h.username}: ${h.error ?? 'gagal'}`).join('\n')
      const sisa = gagal.length > 5 ? `\n…dan ${gagal.length - 5} baris gagal lainnya.` : ''
      setNotif({
        jenis: sukses ? 'sukses' : 'gagal',
        teks: `Import selesai: ${sukses} berhasil, ${gagal.length} gagal.${rincian ? `\n${rincian}${sisa}` : ''}\nPassword awal: belajar.`,
      })
      await muatSiswa()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const ubahStatus = async (s) => {
    try {
      await aturSiswa(s.username, !s.aktif)
      await muatSiswa()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  const hapus = async (s) => {
    if (!window.confirm(`Hapus akun ${s.username}?`)) return
    try {
      await hapusSiswa(s.username)
      await muatSiswa()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  const gantiPassword = async (event) => {
    event.preventDefault()
    setNotif(null)
    const { error } = await changePassword(kataLama, kataBaru)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    setKataLama('')
    setKataBaru('')
    setNotif({ jenis: 'sukses', teks: 'Password admin berhasil diubah.' })
  }

  return (
    <div>
      {/* <PageHeader
        kicker="Kontrol Penuh"
        judul="Dashboard Admin"
        deskripsi={`Masuk sebagai ${profil?.nama || profil?.username || 'admin'}. Kelola akun siswa, materi, soal, hasil latihan, dan password admin di sini.`}
        icon={Users}
      /> */}

      {notif && (
        <div className={`mb-5 whitespace-pre-line rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      {tab === 'siswa' && (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-navy-900">Daftar Siswa</h2>
              <div className="flex items-center gap-2">
                <select
                  value={nilaiFilter}
                  onChange={(e) => setFilterKelas(e.target.value)}
                  title="Filter per kelas"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-600 outline-none focus:border-brand-400"
                >
                  <option value="semua">Semua Kelas</option>
                  {opsiFilterKelas.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <Badge tone="biru">{siswaTersaring.length} akun</Badge>
              </div>
            </div>

            <div className="relative mt-3">
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari NIS, nama, atau kelas…"
                aria-label="Cari siswa berdasarkan NIS, nama, atau kelas"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-9 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              {cari && (
                <button
                  type="button"
                  onClick={() => setCari('')}
                  title="Hapus pencarian"
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {grupSiswa.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                {siswa.length === 0
                  ? 'Belum ada siswa. Tambah manual atau import Excel.'
                  : cari.trim()
                    ? `Tidak ada siswa yang cocok dengan "${cari.trim()}".`
                    : `Tidak ada siswa di kelas "${nilaiFilter}".`}
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {grupSiswa.map((g) => (
                  <div key={g.nama}>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">{g.nama}</h3>
                      <Badge tone="biru">{g.anggota.length} siswa</Badge>
                    </div>
                    <div className="mt-2 divide-y divide-slate-100">
                      {g.anggota.map((s) => (
                        <div key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-navy-900">{s.username}</p>
                            <p className="truncate text-[11px] text-slate-500">{s.nama || '-'}</p>
                          </div>
                          <select
                            value={s.kelas ?? ''}
                            onChange={(e) => void pindahKelas(s, e.target.value)}
                            title="Pindah kelas"
                            className="max-w-[150px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 outline-none focus:border-brand-400"
                          >
                            <option value="">Tanpa kelas</option>
                            {s.kelas && !daftarKelas.some((k) => k.nama === s.kelas) && (
                              <option value={s.kelas}>{s.kelas}</option>
                            )}
                            {daftarKelas.map((k) => (
                              <option key={k.id ?? k.nama} value={k.nama}>{k.nama}</option>
                            ))}
                          </select>
                          <Badge tone={s.aktif ? 'hijau' : 'kuning'}>{s.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
                          <button onClick={() => ubahStatus(s)} className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                            {s.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button onClick={() => hapus(s)} className="rounded-lg bg-rose-50 p-2 text-rose-600" aria-label={`Hapus ${s.username}`}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-navy-900">Kelola Kelas</h2>
              <form onSubmit={submitKelasBaru} className="mt-3 flex gap-2">
                <input
                  value={kelasBaru}
                  onChange={(e) => setKelasBaru(e.target.value)}
                  placeholder="Nama kelas baru, mis. XII RPL 1"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                />
                <button
                  type="submit"
                  disabled={memprosesKelas || !kelasBaru.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Plus size={13} /> Tambah
                </button>
              </form>
              {daftarKelas.length === 0 ? (
                <p className="mt-3 text-[11px] text-slate-500">Belum ada kelas. Tambahkan kelas pertama lewat form di atas — kelas wajib dipilih saat membuat akun siswa.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {daftarKelas.map((k) => {
                    const jml = siswa.filter((s) => s.kelas === k.nama).length
                    if (editKelasId === k.id && k.id) {
                      return (
                        <form
                          key={k.id ?? k.nama}
                          onSubmit={(e) => { e.preventDefault(); void submitRenameKelas(k) }}
                          className="flex items-center gap-2 py-2"
                        >
                          <input
                            value={editKelasNama}
                            onChange={(e) => setEditKelasNama(e.target.value)}
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-brand-400"
                            autoFocus
                          />
                          <button type="submit" disabled={memprosesKelas} className="rounded-lg bg-brand-600 px-2 py-1 text-[10px] font-bold text-white disabled:opacity-60">Simpan</button>
                          <button type="button" onClick={() => setEditKelasId(null)} className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">Batal</button>
                        </form>
                      )
                    }
                    return (
                      <div key={k.id ?? k.nama} className="flex flex-wrap items-center gap-2 py-2">
                        <p className="min-w-0 flex-1 truncate text-xs font-extrabold text-navy-900">{k.nama}</p>
                        <Badge tone="biru">{jml} siswa</Badge>
                        <button
                          onClick={() => { setEditKelasId(k.id); setEditKelasNama(k.nama) }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600"
                        >
                          <Pencil size={11} /> Ubah nama
                        </button>
                        <button
                          onClick={() => void submitHapusKelas(k)}
                          disabled={memprosesKelas}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-600 disabled:opacity-60"
                        >
                          <Trash2 size={11} /> Hapus
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-navy-900">Tambah Siswa</h2>
              <form onSubmit={tambah} className="mt-4 space-y-3">
                <input
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  placeholder="NIS"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                  required
                />
                <input
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Nama siswa"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                />
                <div>
                  <select
                    value={form.kelas}
                    onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                    required
                  >
                    <option value="" disabled>Pilih kelas</option>
                    {daftarKelas.map((k) => (
                      <option key={k.id ?? k.nama} value={k.nama}>{k.nama}</option>
                    ))}
                    <option value="__baru__">+ Tambah kelas baru…</option>
                  </select>
                  {form.kelas === '__baru__' && (
                    <div className="mt-2 flex gap-2">
                      <input
                        value={kelasFormBaru}
                        onChange={(e) => setKelasFormBaru(e.target.value)}
                        placeholder="Nama kelas baru"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                      />
                      <button
                        type="button"
                        onClick={() => void submitKelasDariForm()}
                        disabled={memprosesKelas || !kelasFormBaru.trim()}
                        className="rounded-xl bg-slate-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                      >
                        Simpan kelas
                      </button>
                    </div>
                  )}
                  {daftarKelas.length === 0 && form.kelas !== '__baru__' && (
                    <p className="mt-1 text-[10px] text-slate-400">Belum ada kelas — buat lewat Kelola Kelas atau pilihan “Tambah kelas baru”.</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={memproses}
                  className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  Buat akun · password belajar
                </button>
              </form>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2 text-navy-900">
                <FileSpreadsheet size={17} className="text-emerald-600" />
                <h2 className="text-sm font-extrabold">Import Excel</h2>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Kolom: <b>NIS</b>, <b>Nama</b>, <b>Kelas</b>. NIS jadi username, password awal <b>belajar</b>. Kolom Kelas wajib dan harus sudah terdaftar di <b>Kelola Kelas</b>; baris dengan kelas kosong/belum terdaftar akan digagalkan dan dilaporkan per NIS.
              </p>
              <label className="mt-3 block cursor-pointer rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50 px-4 py-5 text-center text-xs font-bold text-emerald-700">
                {memproses ? 'Memproses…' : 'Pilih file .xlsx'}
                <input type="file" accept=".xlsx" onChange={impor} disabled={memproses} className="hidden" />
              </label>
            </Card>
          </div>
        </div>
      )}

      {tab === 'materi' && <KelolaMateri />}

      {tab === 'soal' && <KelolaSoal />}

      {tab === 'sesi' && <SesiLatihan />}

      {tab === 'hasil' && <HasilLatihan />}

      {tab === 'pengaturan' && (
        <Card className="max-w-lg p-5">
          <div className="flex items-center gap-2 text-navy-900">
            <KeyRound size={17} className="text-brand-600" />
            <h2 className="text-sm font-extrabold">Ganti Password Admin</h2>
          </div>
          <form onSubmit={gantiPassword} className="mt-4 space-y-3">
            <input
              type="password"
              value={kataLama}
              onChange={(e) => setKataLama(e.target.value)}
              placeholder="Password saat ini"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
              required
            />
            <input
              type="password"
              value={kataBaru}
              onChange={(e) => setKataBaru(e.target.value)}
              placeholder="Password baru"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
              required
            />
            <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white">
              Simpan Password
            </button>
          </form>
          <p className="mt-3 text-[11px] text-slate-500">Siswa tidak diberi menu ganti password.</p>
        </Card>
      )}
    </div>
  )
}
