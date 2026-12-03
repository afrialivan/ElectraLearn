import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { FileSpreadsheet, KeyRound, Trash2, Users } from 'lucide-react'
import { aturSiswa, buatSiswa, hapusSiswa, importSiswa } from '../../lib/adminApi'
import { useAuth } from '../../lib/authContext'
import { supabase } from '../../lib/supabase'
import { Badge, Card, PageHeader } from '../../components/ui'
import KelolaMateri from '../KelolaMateri'
import KelolaSoal from './KelolaSoal'

const TAB = [
  { id: 'siswa', label: 'Siswa' },
  { id: 'materi', label: 'Materi' },
  { id: 'soal', label: 'Soal' },
  { id: 'pengaturan', label: 'Pengaturan' },
]

const formKosong = { nis: '', nama: '', kelas: '' }

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams()
  const tab = TAB.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'siswa'
  const { profil, changePassword } = useAuth()
  const [siswa, setSiswa] = useState([])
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

  const pilihTab = (id) => setParams(id === 'siswa' ? {} : { tab: id })

  const tambah = async (event) => {
    event.preventDefault()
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
      const { hasil } = await importSiswa(rows)
      const sukses = hasil.filter((h) => h.status === 'sukses').length
      const gagal = hasil.length - sukses
      setNotif({
        jenis: sukses ? 'sukses' : 'gagal',
        teks: `Import selesai: ${sukses} berhasil, ${gagal} gagal. Password awal: belajar.`,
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
      <PageHeader
        kicker="Kontrol Penuh"
        judul="Dashboard Admin"
        deskripsi={`Masuk sebagai ${profil?.nama || profil?.username || 'admin'}. Kelola akun siswa, materi, soal, dan password admin di sini.`}
        icon={Users}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TAB.map((t) => (
          <button
            key={t.id}
            onClick={() => pilihTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === t.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notif && (
        <div className={`mb-5 rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      {tab === 'siswa' && (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-navy-900">Daftar Siswa</h2>
              <Badge tone="biru">{siswa.length} akun</Badge>
            </div>
            {siswa.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Belum ada siswa. Tambah manual atau import Excel.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {siswa.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-navy-900">{s.username}</p>
                      <p className="truncate text-[11px] text-slate-500">{s.nama || '-'} · {s.kelas || '-'}</p>
                    </div>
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
            )}
          </Card>

          <div className="space-y-5">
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
                <input
                  value={form.kelas}
                  onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                  placeholder="Kelas"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-400"
                />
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
                Kolom: <b>NIS</b>, <b>Nama</b>, <b>Kelas</b>. NIS jadi username, password awal <b>belajar</b>.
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
