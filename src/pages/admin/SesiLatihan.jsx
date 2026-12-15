import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import { Badge, Card, PageHeader, Tombol } from '../../components/ui'
import FormSoal, { formKosongSoal } from '../../components/FormSoal'
import ImportSoal from '../../components/ImportSoal'
import HasilSesi from '../../components/HasilSesi'
import { hitungPoinMaks, soalDariSesi, urutkanSoal } from '../../lib/sesi'
import { ambilDaftarKelas } from '../../lib/kelas'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/authContext'

const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'
const LABEL = 'block text-[11px] font-extrabold text-slate-600'

const TAB_STATUS = [
  { id: 'draft', label: 'Draft' },
  { id: 'aktif', label: 'Sesi Aktif' },
  { id: 'ditutup', label: 'Selesai' },
]

function statusBadge(status) {
  if (status === 'aktif') return <Badge tone="hijau">Aktif</Badge>
  if (status === 'ditutup') return <Badge tone="abu">Selesai</Badge>
  return <Badge tone="kuning">Draft</Badge>
}

function labelStatus(status) {
  if (status === 'aktif') return 'Sesi Aktif'
  if (status === 'ditutup') return 'Selesai'
  return 'Draft'
}

function waktu(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function InfoItem({ label, children }) {
  return (
    <div>
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 text-xs font-bold text-navy-900">{children}</p>
    </div>
  )
}

export default function SesiLatihanPage() {
  const { profil } = useAuth()
  const [params, setParams] = useSearchParams()
  const [sesiList, setSesiList] = useState([])
  const [kelasOpsi, setKelasOpsi] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [notif, setNotif] = useState(null)
  const [tabStatus, setTabStatus] = useState('')
  const [modalBuat, setModalBuat] = useState(false)
  const [formBuat, setFormBuat] = useState({ nama: '', kelas: '' })
  const [formDraft, setFormDraft] = useState({ nama: '', kelas: '' })
  const [importOpen, setImportOpen] = useState(false)
  const [modalTambahBuka, setModalTambahBuka] = useState(false)
  const [memproses, setMemproses] = useState(false)
  const [hitungDetail, setHitungDetail] = useState(null)
  const [tabDetail, setTabDetail] = useState('soal')

  const sesiId = params.get('sesi')
  const sesiDetail = useMemo(
    () => sesiList.find((s) => s.id === sesiId) ?? null,
    [sesiList, sesiId],
  )

  const muat = useCallback(async () => {
    if (!supabase) { setMemuat(false); return }
    setMemuat(true)
    try {
      const [sesiRes, daftarKelas] = await Promise.all([
        supabase.from('sesi_latihan').select('*').order('created_at', { ascending: false }),
        ambilDaftarKelas(),
      ])
      setSesiList(sesiRes.data ?? [])
      setKelasOpsi((daftarKelas ?? []).map((k) => k.nama))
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
  const selesai = useMemo(() => sesiList.filter((s) => s.status === 'ditutup'), [sesiList])

  const perStatus = useMemo(
    () => ({ draft: drafts, aktif: aktif ? [aktif] : [], ditutup: selesai }),
    [drafts, aktif, selesai],
  )

  // Tab default mengikuti kondisi: sesi aktif → draft → selesai.
  useEffect(() => {
    if (memuat || tabStatus) return
    if (aktif) setTabStatus('aktif')
    else if (drafts.length) setTabStatus('draft')
    else setTabStatus('ditutup')
  }, [memuat, aktif, drafts.length, tabStatus])

  // Sinkronkan form pengaturan draft dengan sesi yang dibuka.
  useEffect(() => {
    if (!sesiDetail) return
    setFormDraft({ nama: sesiDetail.nama, kelas: sesiDetail.kelas ?? '' })
  }, [sesiDetail?.id, sesiDetail?.nama, sesiDetail?.kelas])

  const hitungBelumKumpul = useCallback(async (target) => {
    if (!supabase || !target) return { total: 0, sudah: 0, belum: 0 }
    let qSiswa = supabase.from('profiles').select('id').eq('role', 'siswa').eq('aktif', true)
    if (target.kelas) qSiswa = qSiswa.eq('kelas', target.kelas)
    const [siswaRes, hasilRes] = await Promise.all([
      qSiswa,
      supabase.from('hasil_latihan').select('user_id').eq('sesi_id', target.id),
    ])
    const sudahU = new Set((hasilRes.data ?? []).map((h) => h.user_id))
    // Total = gabungan siswa target + yang sudah mengumpulkan, agar angka
    // tetap konsisten walau siswa sudah pindah kelas/nonaktif setelah ujian.
    const gabungan = new Set([...(siswaRes.data ?? []).map((p) => p.id), ...sudahU])
    return {
      total: gabungan.size,
      sudah: sudahU.size,
      belum: Math.max(0, gabungan.size - sudahU.size),
    }
  }, [])

  useEffect(() => {
    if (!sesiDetail) { setHitungDetail(null); return }
    let hidup = true
    hitungBelumKumpul(sesiDetail).then((r) => { if (hidup) setHitungDetail(r) })
    return () => { hidup = false }
  }, [sesiDetail, hitungBelumKumpul])

  const bukaSesi = (sesi, tabAwal = 'soal') => {
    setTabDetail(tabAwal)
    setParams((prev) => {
      const baru = new URLSearchParams(prev)
      baru.set('tab', 'sesi')
      baru.set('sesi', sesi.id)
      return baru
    })
    setNotif(null)
  }

  const kembali = () => {
    setTabDetail('soal')
    setParams((prev) => {
      const baru = new URLSearchParams(prev)
      baru.delete('sesi')
      baru.set('tab', 'sesi')
      return baru
    })
  }

  const segarkanHitung = useCallback(() => {
    if (!sesiDetail) return
    hitungBelumKumpul(sesiDetail).then(setHitungDetail)
  }, [sesiDetail, hitungBelumKumpul])

  const buatSesi = async (event) => {
    event.preventDefault()
    if (!formBuat.nama.trim()) {
      setNotif({ jenis: 'gagal', teks: 'Nama sesi wajib diisi.' })
      return
    }
    if (aktif) {
      setNotif({ jenis: 'gagal', teks: 'Sudah ada sesi aktif. Tutup dulu sesi yang berjalan sebelum membuat draft baru.' })
      return
    }
    setMemproses(true)
    setNotif(null)
    try {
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
      setModalBuat(false)
      setNotif({ jenis: 'sukses', teks: `Sesi "${data.nama}" dibuat. Sekarang tambahkan soalnya.` })
      await muat()
      bukaSesi(data)
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const simpanPengaturan = async () => {
    if (!sesiDetail) return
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
        .eq('id', sesiDetail.id)
      if (error) throw error
      setNotif({ jenis: 'sukses', teks: 'Nama & kelas sesi disimpan.' })
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const updateSoalSesi = async (soalBaru) => {
    if (!sesiDetail) throw new Error('Sesi tidak ditemukan. Muat ulang halaman lalu coba lagi.')
    const soalUrut = urutkanSoal(soalBaru)
    const poinMaks = hitungPoinMaks(soalUrut)
    const { data, error } = await supabase
      .from('sesi_latihan')
      .update({ soal: soalUrut, poin_maks: poinMaks, updated_at: new Date().toISOString() })
      .eq('id', sesiDetail.id)
      .select('id,soal,poin_maks,status')
      .single()
    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error('Sesi tidak ditemukan atau tidak bisa diubah. Muat ulang halaman lalu coba lagi.')
      }
      throw error
    }
    if (!data) {
      throw new Error('Sesi tidak ditemukan atau tidak bisa diubah. Muat ulang halaman lalu coba lagi.')
    }
    // Pakai baris hasil update supaya kartu Soal Sesi langsung akurat.
    setSesiList((prev) => prev.map((s) => (s.id === data.id ? { ...s, ...data } : s)))
    setNotif({ jenis: 'sukses', teks: `Soal disimpan (${soalUrut.length} soal, ${poinMaks} poin).` })
  }

  const simpanSoalBaru = async ({ id, jenis, data }) => {
    const soalExisting = soalDariSesi(sesiDetail)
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
    const soalBaru = soalDariSesi(sesiDetail).filter((s) => s.id !== idSoal)
    try {
      await updateSoalSesi(soalBaru)
      setNotif({ jenis: 'sukses', teks: 'Soal dihapus dari sesi.' })
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  const pindahSoal = async (index, arah) => {
    const soal = soalDariSesi(sesiDetail)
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

  const onImport = async (soalHasil, _poinMaks, info) => {
    await updateSoalSesi(soalHasil)
    if (info?.dilewati > 0) {
      setNotif({
        jenis: 'sukses',
        teks: `${info.ditambah} soal ditambahkan, ${info.dilewati} dilewati karena sudah ada di sesi.`,
      })
    }
  }

  const mulaiSesiTarget = async (target) => {
    if (!target) return
    const soalTarget = soalDariSesi(target)
    if (!soalTarget.length) {
      bukaSesi(target)
      setNotif({ jenis: 'gagal', teks: `Sesi "${target.nama}" belum punya soal. Tambahkan soal dulu.` })
      return
    }
    if (aktif && aktif.id !== target.id) {
      if (!window.confirm(`Sesi aktif "${aktif.nama}" akan ditutup. Mulai sesi "${target.nama}"?`)) return
    }
    setMemproses(true)
    setNotif(null)
    try {
      if (aktif && aktif.id !== target.id) {
        const { error: errTutup } = await supabase
          .from('sesi_latihan')
          .update({ status: 'ditutup', ditutup_pada: new Date().toISOString() })
          .eq('id', aktif.id)
        if (errTutup) throw errTutup
      }
      const { error } = await supabase
        .from('sesi_latihan')
        .update({
          status: 'aktif',
          dimulai_pada: new Date().toISOString(),
          ditutup_pada: null,
          poin_maks: hitungPoinMaks(soalTarget),
          updated_at: new Date().toISOString(),
        })
        .eq('id', target.id)
      if (error) throw error
      setNotif({ jenis: 'sukses', teks: `Sesi "${target.nama}" dimulai. Siswa sudah bisa mengerjakan.` })
      setTabStatus('aktif')
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const tutupSesiTarget = useCallback(async (target) => {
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
      setTabStatus('ditutup')
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }, [hitungBelumKumpul, muat])

  const hapusSesi = async (target) => {
    try {
      const { count } = await supabase
        .from('hasil_latihan')
        .select('*', { count: 'exact', head: true })
        .eq('sesi_id', target.id)
      const jumlah = count ?? 0
      const peringatanAktif = target.status === 'aktif'
        ? ' Sesi ini sedang aktif; siswa akan langsung kehilangan akses.'
        : ''
      const konfirmasi = jumlah > 0
        ? `Hapus sesi "${target.nama}" beserta ${jumlah} jawaban siswa? Tindakan ini permanen.${peringatanAktif}`
        : `Hapus sesi "${target.nama}"?${peringatanAktif}`
      if (!window.confirm(konfirmasi)) return

      setMemproses(true)
      setNotif(null)

      if (jumlah > 0) {
        const { error: errHasil } = await supabase
          .from('hasil_latihan')
          .delete()
          .eq('sesi_id', target.id)
        if (errHasil) throw errHasil
      }

      const { error } = await supabase.from('sesi_latihan').delete().eq('id', target.id)
      if (error) {
        if (error.code === '23503') {
          throw new Error(`Sesi "${target.nama}" masih punya jawaban siswa. Coba reset jawaban siswa di tab Hasil, lalu hapus lagi.`)
        }
        throw error
      }
      setNotif({
        jenis: 'sukses',
        teks: jumlah > 0
          ? `Sesi "${target.nama}" dan ${jumlah} jawaban siswa dihapus.`
          : `Sesi "${target.nama}" dihapus.`,
      })
      if (sesiId === target.id) kembali()
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const soalDetail = soalDariSesi(sesiDetail)
  const poinDetail = hitungPoinMaks(soalDetail)
  const daftarStatus = perStatus[tabStatus] ?? []

  return (
    <div>
      <PageHeader
        kicker="Kontrol Ujian"
        judul="Sesi Latihan"
        deskripsi={
          sesiDetail
            ? 'Detail sesi: susun soal saat draft, mulai sesi untuk membuka ujian, lalu tutup setelah selesai.'
            : 'Buat sesi, susun soalnya, lalu mulai. Buka detail sesi untuk melihat soal, status pengumpulan, dan hasilnya.'
        }
        icon={Play}
        aksi={
          sesiDetail ? (
            <Tombol onClick={kembali} variant="sekunder" icon={ArrowLeft}>Kembali ke Daftar</Tombol>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Tombol to="/admin?tab=soal" variant="sekunder" icon={Copy}>Bank Soal</Tombol>
              <Tombol onClick={() => setModalBuat(true)} icon={Plus}>Buat Sesi</Tombol>
            </div>
          )
        }
      />

      {notif && (
        <div className={`mb-5 rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      {memuat ? (
        <Card className="p-8 text-center text-sm text-slate-500">Memuat sesi…</Card>
      ) : sesiDetail ? (
        /* ================= LEVEL 2: DETAIL SESI ================= */
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-navy-900">{sesiDetail.nama}</h2>
                  {statusBadge(sesiDetail.status)}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {sesiDetail.status === 'draft' && 'Sesi masih draft. Soal dan kelas masih bisa diubah, siswa belum bisa mengerjakan.'}
                  {sesiDetail.status === 'aktif' && 'Sesi sedang berjalan. Siswa kelas target bisa mengerjakan; soal terkunci.'}
                  {sesiDetail.status === 'ditutup' && 'Sesi sudah selesai. Tidak ada lagi pengumpulan jawaban.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {sesiDetail.status === 'draft' && (
                  <button
                    onClick={() => void mulaiSesiTarget(sesiDetail)}
                    disabled={memproses || soalDetail.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-60"
                  >
                    <Play size={13} /> Mulai Sesi
                  </button>
                )}
                {sesiDetail.status === 'aktif' && (
                  <>
                    <button
                      onClick={() => setTabDetail('hasil')}
                      className="rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700"
                    >
                      Lihat Hasil
                    </button>
                    <button
                      onClick={() => void tutupSesiTarget(sesiDetail)}
                      disabled={memproses}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 disabled:opacity-60"
                    >
                      <Square size={13} /> Tutup Sesi
                    </button>
                  </>
                )}
                {sesiDetail.status === 'ditutup' && (
                  <button
                    onClick={() => setTabDetail('hasil')}
                    className="rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700"
                  >
                    Lihat Hasil
                  </button>
                )}
                <button
                  onClick={() => void hapusSesi(sesiDetail)}
                  disabled={memproses}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 disabled:opacity-60"
                >
                  <Trash2 size={13} /> Hapus
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 lg:grid-cols-6">
              <InfoItem label="Kelas">{sesiDetail.kelas ? `Kelas ${sesiDetail.kelas}` : 'Semua kelas'}</InfoItem>
              <InfoItem label="Soal">{soalDetail.length} soal</InfoItem>
              <InfoItem label="Poin maks">{sesiDetail.poin_maks || poinDetail} poin</InfoItem>
              <InfoItem label="Dibuat">{waktu(sesiDetail.created_at)}</InfoItem>
              <InfoItem label="Dimulai">{waktu(sesiDetail.dimulai_pada)}</InfoItem>
              <InfoItem label="Ditutup">{waktu(sesiDetail.ditutup_pada)}</InfoItem>
            </div>

            {hitungDetail && sesiDetail.status !== 'draft' && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3">
                <Badge tone="hijau">{hitungDetail.sudah} sudah mengumpulkan</Badge>
                <Badge tone={hitungDetail.belum ? 'merah' : 'abu'}>{hitungDetail.belum} belum</Badge>
                <span className="text-[11px] text-slate-500">dari {hitungDetail.total} siswa</span>
              </div>
            )}
          </Card>

          {sesiDetail.status !== 'draft' && (
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setTabDetail('soal')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  tabDetail === 'soal' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Soal ({soalDetail.length})
              </button>
              <button
                onClick={() => setTabDetail('hasil')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  tabDetail === 'hasil' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Hasil{hitungDetail ? ` (${hitungDetail.sudah})` : ''}
              </button>
            </div>
          )}

          {sesiDetail.status !== 'draft' && tabDetail === 'hasil' ? (
            <HasilSesi sesi={sesiDetail} onBerubah={segarkanHitung} />
          ) : (
            <>
          {sesiDetail.status === 'draft' && (
            <Card className="p-5">
              <h3 className="text-sm font-extrabold text-navy-900">Nama &amp; Kelas Sesi</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL} htmlFor="edit-nama">Nama sesi</label>
                  <input
                    id="edit-nama"
                    value={formDraft.nama}
                    onChange={(e) => setFormDraft({ ...formDraft, nama: e.target.value })}
                    className={`mt-1.5 ${INPUT}`}
                  />
                </div>
                <div>
                  <label className={LABEL} htmlFor="edit-kelas">Target kelas</label>
                  <select
                    id="edit-kelas"
                    value={formDraft.kelas}
                    onChange={(e) => setFormDraft({ ...formDraft, kelas: e.target.value })}
                    className={`mt-1.5 ${INPUT}`}
                  >
                    <option value="">Semua kelas</option>
                    {kelasOpsi.map((k) => (<option key={k} value={k}>{k}</option>))}
                  </select>
                </div>
              </div>
              <button
                onClick={() => void simpanPengaturan()}
                disabled={memproses}
                className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-60"
              >
                Simpan Perubahan
              </button>
            </Card>
          )}

          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-navy-900">
                Soal Sesi <span className="text-slate-400">({soalDetail.length} soal · {poinDetail} poin)</span>
              </h3>
              {sesiDetail.status === 'draft' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setImportOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-200"
                  >
                    <Copy size={13} /> Impor Soal
                  </button>
                  <button
                    onClick={() => setModalTambahBuka(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700 hover:bg-brand-100"
                  >
                    <Plus size={13} /> Tambah Soal
                  </button>
                </div>
              )}
            </div>

            {soalDetail.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                {sesiDetail.status === 'draft'
                  ? <>Belum ada soal. Gunakan tombol <b>Tambah Soal</b> atau <b>Impor Soal</b> di kanan atas.</>
                  : 'Sesi ini tidak memiliki soal.'}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {soalDetail.map((baris, i) => (
                  <div key={baris.id} className="flex items-start gap-3 p-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-extrabold text-slate-500">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={baris.jenis === 'essay' ? 'ungu' : 'biru'}>{baris.jenis}</Badge>
                        <Badge tone="kuning">
                          {Number(baris.data?.poin) > 0 ? Math.round(Number(baris.data.poin)) : 1} poin
                        </Badge>
                        {baris.jenis === 'essay' && baris.data?.topik && (
                          <span className="text-[10px] text-slate-400">{baris.data.topik}</span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-semibold text-navy-800">{baris.data?.pertanyaan}</p>
                      {sesiDetail.status === 'draft' && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            onClick={() => void pindahSoal(i, -1)}
                            disabled={i === 0 || memproses}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                          >
                            <ArrowUp size={11} /> Naik
                          </button>
                          <button
                            onClick={() => void pindahSoal(i, 1)}
                            disabled={i === soalDetail.length - 1 || memproses}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                          >
                            Turun <ArrowDown size={11} />
                          </button>
                          <button
                            onClick={() => void hapusSoal(baris.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700"
                          >
                            <Trash2 size={11} /> Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
            </>
          )}
        </div>
      ) : (
        /* ================= LEVEL 1: DAFTAR SESI ================= */
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {TAB_STATUS.map((t) => {
              const jumlah = perStatus[t.id]?.length ?? 0
              const dipilih = tabStatus === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTabStatus(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    dipilih
                      ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${dipilih ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {jumlah}
                  </span>
                </button>
              )
            })}
          </div>

          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy-900">
                {labelStatus(tabStatus)} <span className="text-slate-400">({daftarStatus.length})</span>
              </h2>
              <button
                onClick={() => setModalBuat(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700"
              >
                <Plus size={13} /> Buat Sesi
              </button>
            </div>

            {daftarStatus.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                {tabStatus === 'draft' && 'Belum ada draft. Klik "Buat Sesi" untuk mulai menyusun ujian.'}
                {tabStatus === 'aktif' && 'Tidak ada sesi yang sedang berjalan. Mulai sesi dari tab Draft.'}
                {tabStatus === 'ditutup' && 'Belum ada sesi yang selesai.'}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {daftarStatus.map((sesi) => (
                  <div key={sesi.id} className="flex flex-wrap items-center gap-2 py-3">
                    <button
                      onClick={() => bukaSesi(sesi)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-extrabold text-navy-900 hover:text-brand-700">{sesi.nama}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {sesi.kelas ? `Kelas ${sesi.kelas}` : 'Semua kelas'} · {soalDariSesi(sesi).length} soal · {sesi.poin_maks} poin
                        {sesi.status === 'aktif' && sesi.dimulai_pada ? ` · Dimulai ${waktu(sesi.dimulai_pada)}` : ''}
                        {sesi.status === 'ditutup' && sesi.ditutup_pada ? ` · Ditutup ${waktu(sesi.ditutup_pada)}` : ''}
                      </p>
                    </button>
                    {statusBadge(sesi.status)}
                    {sesi.status === 'draft' && (
                      <button
                        onClick={() => void mulaiSesiTarget(sesi)}
                        disabled={memproses}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 disabled:opacity-60"
                      >
                        <Play size={11} /> Mulai
                      </button>
                    )}
                    {sesi.status === 'aktif' && (
                      <button
                        onClick={() => void tutupSesiTarget(sesi)}
                        disabled={memproses}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-600 disabled:opacity-60"
                      >
                        <Square size={11} /> Tutup
                      </button>
                    )}
                    {sesi.status === 'ditutup' && (
                      <button
                        onClick={() => bukaSesi(sesi, 'hasil')}
                        className="rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700"
                      >
                        Lihat Hasil
                      </button>
                    )}
                    <button
                      onClick={() => bukaSesi(sesi)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700"
                    >
                      <Pencil size={11} /> Buka
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {modalBuat && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <button className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setModalBuat(false)} aria-label="Tutup" />
          <Card className="relative w-full max-w-md p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">Sesi Baru</p>
                <h2 className="mt-1 text-lg font-extrabold text-navy-900">Buat Sesi</h2>
                <p className="mt-1 text-[11px] text-slate-500">Sesi dibuat sebagai draft. Setelah dibuat, Bapak langsung masuk ke detail untuk menyusun soal.</p>
              </div>
              <button onClick={() => setModalBuat(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500" aria-label="Tutup">
                <X size={17} />
              </button>
            </div>
            <form onSubmit={buatSesi} className="mt-4 space-y-3">
              <div>
                <label className={LABEL} htmlFor="nama-sesi">Nama sesi</label>
                <input
                  id="nama-sesi"
                  value={formBuat.nama}
                  onChange={(e) => setFormBuat({ ...formBuat, nama: e.target.value })}
                  placeholder="Mis. Ulangan Gelombang EM - Bab 1"
                  className={`mt-1.5 ${INPUT}`}
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="kelas-sesi">Target kelas</label>
                <select
                  id="kelas-sesi"
                  value={formBuat.kelas}
                  onChange={(e) => setFormBuat({ ...formBuat, kelas: e.target.value })}
                  className={`mt-1.5 ${INPUT}`}
                >
                  <option value="">Semua kelas</option>
                  {kelasOpsi.map((k) => (<option key={k} value={k}>{k}</option>))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalBuat(false)} className="rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={memproses}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Plus size={14} /> Buat Sesi
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {importOpen && sesiDetail && (
        <ImportSoal
          buka={importOpen}
          tutup={() => setImportOpen(false)}
          sesi={sesiDetail}
          onImport={onImport}
          memuat={memproses}
        />
      )}

      {modalTambahBuka && sesiDetail && (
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
              key={`draft-modal-${sesiDetail.id}`}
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
