import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, Pencil, Play, Plus, Square, Trash2, X } from 'lucide-react'
import { Badge, Card, PageHeader, Tombol } from '../../components/ui'
import FormSoal, { formKosongSoal, dariBarisSoal } from '../../components/FormSoal'
import ImportSoal from '../../components/ImportSoal'
import { hitungPoinMaks, soalDariSesi, urutkanSoal } from '../../lib/sesi'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/authContext'

const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'
const LABEL = 'block text-[11px] font-extrabold text-slate-600'

function statusBadge(sesi) {
  if (!sesi) return null
  if (sesi.status === 'aktif') return <Badge tone="hijau">Aktif</Badge>
  if (sesi.status === 'ditutup') return <Badge tone="abu">Ditutup</Badge>
  return <Badge tone="kuning">Draft</Badge>
}

export default function SesiLatihanPage() {
  const { profil } = useAuth()
  const [sesiList, setSesiList] = useState([])
  const [kelasOpsi, setKelasOpsi] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [notif, setNotif] = useState(null)
  const [formBuat, setFormBuat] = useState({ nama: '', kelas: '' })
  const [editId, setEditId] = useState(null)
  const [formDraft, setFormDraft] = useState({ nama: '', kelas: '' })
  const [importOpen, setImportOpen] = useState(false)
  const [modalTambahBuka, setModalTambahBuka] = useState(false)
  const [memproses, setMemproses] = useState(false)
  const [hitung, setHitung] = useState(null)

  const muat = useCallback(async () => {
    if (!supabase) { setMemuat(false); return }
    setMemuat(true)
    try {
      const [sesiRes, profilRes] = await Promise.all([
        supabase.from('sesi_latihan').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('kelas').eq('role', 'siswa').eq('aktif', true),
      ])
      setSesiList(sesiRes.data ?? [])
      const kelas = [...new Set((profilRes.data ?? []).map((p) => p.kelas).filter(Boolean))].sort()
      setKelasOpsi(kelas)
      if (sesiRes.error) setNotif({ jenis: 'gagal', teks: sesiRes.error.message })
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemuat(false)
    }
  }, [])

  useEffect(() => { void muat() }, [muat])

  const aktif = useMemo(() => sesiList.find((s) => s.status === 'aktif') ?? null, [sesiList])
  const drafts = useMemo(() => sesiList.filter((s) => s.status === 'draft'), [sesiList])
  const closed = useMemo(() => sesiList.filter((s) => s.status === 'ditutup'), [sesiList])
  const sesiEdit = useMemo(() => sesiList.find((s) => s.id === editId) ?? null, [sesiList, editId])

  const buatSesi = async (event) => {
    event.preventDefault()
    if (!formBuat.nama.trim()) {
      setNotif({ jenis: 'gagal', teks: 'Nama sesi wajib diisi.' })
      return
    }
    setMemproses(true)
    setNotif(null)
    try {
      if (aktif) throw new Error('Sudah ada sesi aktif. Tutup dulu sesi yang berjalan.')
      const { data, error } = await supabase
        .from('sesi_latihan')
        .insert({
          nama: formBuat.nama.trim(),
          kelas: formBuat.kelas || null,
          status: 'draft',
          soal: [],
          poin_maks: 0,
          dibuat_oleh: profil?.id ?? null,
          updated_at: new Date().toISOString(),
        })
        .select('*')
        .single()
      if (error) throw error
      setFormBuat({ nama: '', kelas: '' })
      setNotif({ jenis: 'sukses', teks: `Sesi "${data.nama}" dibuat.` })
      setEditId(data.id)
      setFormDraft({ nama: data.nama, kelas: data.kelas ?? '' })
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const pilihDraft = (sesi) => {
    setEditId(sesi.id)
    setFormDraft({ nama: sesi.nama, kelas: sesi.kelas ?? '' })
  }

  const simpanPengaturan = async () => {
    if (!editId) return
    if (!formDraft.nama.trim()) {
      setNotif({ jenis: 'gagal', teks: 'Nama sesi wajib diisi.' })
      return
    }
    setMemproses(true)
    setNotif(null)
    try {
      const { error } = await supabase
        .from('sesi_latihan')
        .update({ nama: formDraft.nama.trim(), kelas: formDraft.kelas || null, updated_at: new Date().toISOString() })
        .eq('id', editId)
      if (error) throw error
      setNotif({ jenis: 'sukses', teks: 'Pengaturan sesi disimpan.' })
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const updateSoalSesi = async (soalBaru) => {
    if (!editId) return
    const soalUrut = urutkanSoal(soalBaru)
    const poinMaks = hitungPoinMaks(soalUrut)
    const { error } = await supabase
      .from('sesi_latihan')
      .update({ soal: soalUrut, poin_maks: poinMaks, updated_at: new Date().toISOString() })
      .eq('id', editId)
    if (error) throw error
    setNotif({ jenis: 'sukses', teks: `Soal disimpan (${soalUrut.length} soal, ${poinMaks} poin).` })
    await muat()
  }

  const simpanSoalBaru = async ({ id, jenis, data }) => {
    const soalExisting = soalDariSesi(sesiEdit)
    const ada = soalExisting.some((s) => s.id === id)
    const urutan = ada
      ? soalExisting.find((s) => s.id === id).urutan
      : soalExisting.reduce((max, s) => Math.max(max, s.urutan ?? 0), -1) + 1
    const baris = { id, jenis, data, urutan }
    const soalBaru = ada
      ? soalExisting.map((s) => (s.id === id ? baris : s))
      : [...soalExisting, baris]
    await updateSoalSesi(soalBaru)
  }

  const hapusSoal = async (idSoal) => {
    if (!window.confirm('Hapus soal ini dari sesi?')) return
    const soalBaru = soalDariSesi(sesiEdit).filter((s) => s.id !== idSoal)
    try {
      await updateSoalSesi(soalBaru)
      setNotif({ jenis: 'sukses', teks: 'Soal dihapus dari sesi.' })
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  const pindahSoal = async (index, arah) => {
    const soal = soalDariSesi(sesiEdit)
    const tujuan = index + arah
    if (tujuan < 0 || tujuan >= soal.length) return
    const baru = [...soal]
    ;[baru[index], baru[tujuan]] = [baru[tujuan], baru[index]]
    try {
      await updateSoalSesi(baru)
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  const bukaImport = () => setImportOpen(true)

  const onImport = async (soalHasil, poinMaks) => {
    void poinMaks
    await updateSoalSesi(soalHasil)
  }

  const mulaiSesiTarget = async (target) => {
    if (!target) return
    const soalTarget = soalDariSesi(target)
    if (!soalTarget.length) {
      setNotif({ jenis: 'gagal', teks: `Sesi "${target.nama}" belum punya soal. Tambahkan soal dulu.` })
      pilihDraft(target)
      return
    }
    if (aktif && aktif.id !== target.id) {
      if (!window.confirm(`Sesi aktif "${aktif.nama}" akan ditutup. Mulai sesi "${target.nama}"?`)) return
    }
    setMemproses(true)
    setNotif(null)
    try {
      if (aktif && aktif.id !== target.id) {
        const { error: errTutup } = await supabase.from('sesi_latihan').update({ status: 'ditutup', ditutup_pada: new Date().toISOString() }).eq('id', aktif.id)
        if (errTutup) throw errTutup
      }
      const { error } = await supabase
        .from('sesi_latihan')
        .update({ status: 'aktif', dimulai_pada: new Date().toISOString(), ditutup_pada: null, poin_maks: hitungPoinMaks(soalTarget), updated_at: new Date().toISOString() })
        .eq('id', target.id)
      if (error) throw error
      setNotif({ jenis: 'sukses', teks: `Sesi "${target.nama}" dimulai.` })
      if (editId === target.id) setEditId(null)
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const mulaiSesi = () => mulaiSesiTarget(sesiEdit)

  const hitungBelumKumpul = async (target) => {
    if (!supabase || !target) return { total: 0, sudah: 0, belum: 0 }
    let qSiswa = supabase.from('profiles').select('id').eq('role', 'siswa').eq('aktif', true)
    if (target.kelas) qSiswa = qSiswa.eq('kelas', target.kelas)
    const [siswaRes, hasilRes] = await Promise.all([
      qSiswa,
      supabase.from('hasil_latihan').select('user_id').eq('sesi_id', target.id),
    ])
    const total = siswaRes.data?.length ?? 0
    const sudahU = new Set((hasilRes.data ?? []).map((h) => h.user_id))
    const sudah = sudahU.size
    return { total, sudah, belum: Math.max(0, total - sudah) }
  }

  const tandaTutup = useCallback(async (target) => {
    const info = await hitungBelumKumpul(target)
    const pesan = info.belum > 0
      ? `Tutup sesi ini? Masih ${info.belum} siswa belum mengumpulkan. Siswa yang belum mengumpulkan tidak bisa mengirim lagi.`
      : 'Tutup sesi ini? Semua siswa dalam kelas target sudah mengumpulkan.'
    if (!window.confirm(pesan)) return
    setMemproses(true)
    setNotif(null)
    try {
      const { error } = await supabase
        .from('sesi_latihan')
        .update({ status: 'ditutup', ditutup_pada: new Date().toISOString() })
        .eq('id', target.id)
      if (error) throw error
      setNotif({ jenis: 'sukses', teks: `Sesi "${target.nama}" ditutup.` })
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }, [muat])

  const hapusSesi = async (target) => {
    const konfirmasi = target.status === 'draft'
      ? `Hapus draft sesi "${target.nama}"?`
      : `Hapus sesi "${target.nama}"? Hasilnya juga harus dihapus dulu agar tidak terblokir foreign key.`
    if (!window.confirm(konfirmasi)) return
    setMemproses(true)
    setNotif(null)
    try {
      const { error } = await supabase.from('sesi_latihan').delete().eq('id', target.id)
      if (error) throw error
      if (editId === target.id) setEditId(null)
      setNotif({ jenis: 'sukses', teks: `Sesi "${target.nama}" dihapus.` })
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const muatHitungAktif = async () => {
    if (!aktif) { setHitung(null); return }
    setHitung(await hitungBelumKumpul(aktif))
  }

  useEffect(() => { void muatHitungAktif() }, [muatHitungAktif])

  const soalEditBaru = soalDariSesi(sesiEdit)
  const poinEdit = hitungPoinMaks(soalEditBaru)

  return (
    <div>
      <PageHeader
        kicker="Kontrol Ujian"
        judul="Sesi Latihan"
        deskripsi="Buat draft sesi, susun soalnya (tulis baru, impor dari Bank Soal atau sesi lain), lalu mulai dan tutup sesi. Siswa hanya bisa mengerjakan sesi aktif, satu kali per sesi."
        icon={Play}
        aksi={
          <div className="flex flex-wrap gap-2">
            <Tombol to="/admin?tab=soal" variant="sekunder" icon={Copy}>Bank Soal</Tombol>
            <Tombol to={aktif ? `/admin?tab=hasil&sesi=${aktif.id}` : '/admin?tab=hasil'} variant="sekunder">Lihat Hasil</Tombol>
          </div>
        }
      />

      {notif && (
        <div className={`mb-5 rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      {memuat ? (
        <Card className="p-8 text-center text-sm text-slate-500">Memuat sesi…</Card>
      ) : (
        <div className="space-y-5">
          {/* Sesi aktif */}
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Sesi Aktif</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Hanya satu sesi aktif dalam satu waktu. Siswa melihat soal hanya setelah guru memulai sesi.</p>
              </div>
              {aktif && <Badge tone="hijau">Berjalan</Badge>}
            </div>

            {aktif ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-navy-900">{aktif.nama}</p>
                  {statusBadge(aktif)}
                  <Badge tone="biru">{aktif.kelas ? `Kelas ${aktif.kelas}` : 'Semua kelas'}</Badge>
                  <Badge tone="kuning">{aktif.poin_maks} poin maks</Badge>
                  <Badge tone="abu">{soalDariSesi(aktif).length} soal</Badge>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Dimulai {aktif.dimulai_pada ? new Date(aktif.dimulai_pada).toLocaleString('id-ID') : '-'}
                  {hitung && ` · Sudah mengumpulkan ${hitung.sudah}/${hitung.total} siswa (${hitung.belum} belum)`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to={`/admin?tab=hasil&sesi=${aktif.id}`} className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700">Lihat Hasil</Link>
                  <button
                    onClick={() => void tandaTutup(aktif)}
                    disabled={memproses}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 disabled:opacity-60"
                  >
                    <Square size={14} /> Tutup Sesi
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                Belum ada sesi aktif. Buat draft di bawah, susun soalnya, lalu tekan <b>Mulai Sesi</b>.
              </p>
            )}
          </Card>

          {/* Buat draft */}
          <Card className="p-5">
            <h2 className="text-sm font-extrabold text-navy-900">Buat Sesi Draft</h2>
            <form onSubmit={buatSesi} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL} htmlFor="nama-sesi">Nama sesi</label>
                <input id="nama-sesi" value={formBuat.nama} onChange={(e) => setFormBuat({ ...formBuat, nama: e.target.value })} placeholder="Mis. Ulangan Gelombang EM - Bab 1" className={`mt-1.5 ${INPUT}`} required />
              </div>
              <div>
                <label className={LABEL} htmlFor="kelas-sesi">Target kelas</label>
                <select id="kelas-sesi" value={formBuat.kelas} onChange={(e) => setFormBuat({ ...formBuat, kelas: e.target.value })} className={`mt-1.5 ${INPUT}`}>
                  <option value="">Semua kelas</option>
                  {kelasOpsi.map((k) => (<option key={k} value={k}>{k}</option>))}
                </select>
              </div>
              <button type="submit" disabled={memproses} className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                <Plus size={16} /> Buat Draft
              </button>
            </form>
          </Card>

          {/* Editor draft */}
          {sesiEdit && sesiEdit.status === 'draft' && (
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-navy-900">Edit Draft: {sesiEdit.nama}</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">Soal bisa diubah hanya saat draft. Setelah sesi dimulai, soal dikunci dan siswa kelas target langsung bisa melihat soal.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => void mulaiSesi()}
                    disabled={memproses || soalEditBaru.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <Play size={13} /> Mulai Sesi ({poinEdit} poin)
                  </button>
                  <button onClick={() => setImportOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600">
                    <Copy size={13} /> Impor <span aria-hidden="true">→</span>
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600"
                  >
                    <ArrowUp size={13} /> Tutup Editor
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL} htmlFor="edit-nama">Nama sesi</label>
                  <input id="edit-nama" value={formDraft.nama} onChange={(e) => setFormDraft({ ...formDraft, nama: e.target.value })} className={`mt-1.5 ${INPUT}`} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="edit-kelas">Target kelas</label>
                  <select id="edit-kelas" value={formDraft.kelas} onChange={(e) => setFormDraft({ ...formDraft, kelas: e.target.value })} className={`mt-1.5 ${INPUT}`}>
                    <option value="">Semua kelas</option>
                    {kelasOpsi.map((k) => (<option key={k} value={k}>{k}</option>))}
                  </select>
                </div>
              </div>
              <button onClick={() => void simpanPengaturan()} disabled={memproses} className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-60">
                Simpan Nama &amp; Kelas
              </button>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Soal di sesi ini ({soalEditBaru.length} soal · {poinEdit} poin)</h3>
                  <button
                    onClick={() => setModalTambahBuka(true)}
                    disabled={memproses}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <Plus size={14} /> Tambah Soal
                  </button>
                </div>

                {soalEditBaru.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">Belum ada soal. Klik <b>Tambah Soal</b> untuk menulis soal baru, atau <b>Impor</b> dari Bank Soal di atas.</p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {soalEditBaru.map((baris, i) => (
                      <div key={baris.id} className="flex items-start gap-3 p-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-extrabold text-slate-500">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={baris.jenis === 'essay' ? 'ungu' : 'biru'}>{baris.jenis}</Badge>
                            <Badge tone="kuning">{Number(baris.data?.poin) > 0 ? Math.round(Number(baris.data.poin)) : 1} poin</Badge>
                            {baris.jenis === 'essay' && baris.data?.topik && (<span className="text-[10px] text-slate-400">{baris.data.topik}</span>)}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs font-semibold text-navy-800">{baris.data?.pertanyaan}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <button onClick={() => void pindahSoal(i, -1)} disabled={i === 0 || memproses} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40">
                              <ArrowUp size={11} /> Naik
                            </button>
                            <button onClick={() => void pindahSoal(i, 1)} disabled={i === soalEditBaru.length - 1 || memproses} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40">
                              Turun <ArrowDown size={11} />
                            </button>
                            <button onClick={() => void hapusSoal(baris.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">
                              <Trash2 size={11} /> Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            </Card>
          )}

          {/* Daftar draft */}
          <Card className="p-5">
            <h2 className="text-sm font-extrabold text-navy-900">Draft Sesi ({drafts.length})</h2>
            {drafts.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">Belum ada draft. Buat draft baru di atas.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {drafts.map((sesi) => (
                  <div key={sesi.id} className="flex flex-wrap items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-navy-900">{sesi.nama}</p>
                      <p className="truncate text-[11px] text-slate-500">{sesi.kelas ? `Kelas ${sesi.kelas}` : 'Semua kelas'} · {soalDariSesi(sesi).length} soal · {sesi.poin_maks} poin</p>
                    </div>
                    {statusBadge(sesi)}
                    <button onClick={() => void mulaiSesiTarget(sesi)} disabled={memproses} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 disabled:opacity-60">
                      <Play size={11} /> Mulai
                    </button>
                    <button onClick={() => pilihDraft(sesi)} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">
                      <Pencil size={11} /> Edit
                    </button>
                    <button onClick={() => void hapusSesi(sesi)} disabled={memproses} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 disabled:opacity-60">
                      <Trash2 size={11} /> Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Riwayat ditutup */}
          {closed.length > 0 && (
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-navy-900">Riwayat Sesi Ditutup ({closed.length})</h2>
              <div className="mt-3 divide-y divide-slate-100">
                {closed.map((sesi) => (
                  <div key={sesi.id} className="flex flex-wrap items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-navy-900">{sesi.nama}</p>
                      <p className="truncate text-[11px] text-slate-500">{sesi.kelas ? `Kelas ${sesi.kelas}` : 'Semua kelas'} · {sesi.poin_maks} poin · Ditutup {sesi.ditutup_pada ? new Date(sesi.ditutup_pada).toLocaleString('id-ID') : '-'}</p>
                    </div>
                    {statusBadge(sesi)}
                    <Link to={`/admin?tab=hasil&sesi=${sesi.id}`} className="rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">Lihat Hasil</Link>
                    <button onClick={() => void hapusSesi(sesi)} disabled={memproses} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 disabled:opacity-60">
                      <Trash2 size={11} /> Hapus
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Semua sesi */}
          {sesiList.length > 0 && (
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-navy-900">Semua Sesi</h2>
              <div className="mt-3 divide-y divide-slate-100">
                {sesiList.map((sesi) => (
                  <div key={sesi.id} className="flex flex-wrap items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-navy-900">{sesi.nama}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {sesi.kelas ? `Kelas ${sesi.kelas}` : 'Semua kelas'} · {soalDariSesi(sesi).length} soal · {sesi.poin_maks} poin ·
                        {sesi.status === 'aktif' && sesi.dimulai_pada ? ` Dimulai ${new Date(sesi.dimulai_pada).toLocaleString('id-ID')}` : ''}
                        {sesi.status === 'ditutup' && sesi.dimulai_pada ? ` Dimulai ${new Date(sesi.dimulai_pada).toLocaleString('id-ID')}` : ''}
                        {sesi.status === 'ditutup' && sesi.ditutup_pada ? ` · Ditutup ${new Date(sesi.ditutup_pada).toLocaleString('id-ID')}` : ''}
                      </p>
                    </div>
                    {statusBadge(sesi)}
                    {sesi.status === 'aktif' && (
                      <Link to={`/admin?tab=hasil&sesi=${sesi.id}`} className="rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">Hasil</Link>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {importOpen && sesiEdit && (
        <ImportSoal
          buka={importOpen}
          tutup={() => setImportOpen(false)}
          sesi={sesiEdit}
          onImport={onImport}
          memuat={memproses}
        />
      )}

      {modalTambahBuka && sesiEdit && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <button className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setModalTambahBuka(false)} aria-label="Tutup tambah soal" />
          <Card className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">Tambah Soal</p>
                <h2 className="mt-1 text-lg font-extrabold text-navy-900">Soal baru untuk sesi ini</h2>
                <p className="mt-1 text-[11px] text-slate-500">Soal langsung jadi milik sesi ini dan tidak mengubah Bank Soal.</p>
              </div>
              <button onClick={() => setModalTambahBuka(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500" aria-label="Tutup">
                <X size={17} />
              </button>
            </div>
            <FormSoal
              key={`draft-modal-${editId}`}
              awal={formKosongSoal}
              judul="Detail soal"
              deskripsi="Isi detail soal, lalu simpan ke sesi ini."
              memproses={memproses}
              onSimpan={async (hasil) => { await simpanSoalBaru(hasil); setModalTambahBuka(false) }}
              onBatal={() => setModalTambahBuka(false)}
            />
          </Card>
        </div>
      )}
    </div>
  )
}
