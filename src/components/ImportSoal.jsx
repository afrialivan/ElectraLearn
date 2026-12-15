import { useEffect, useState } from 'react'
import { Copy, Download, Upload, X, Check, Plus, Minus, ChevronRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { soalBankKeSesi, soalSesiKeBaru, urutkanSoal, hitungPoinMaks } from '../lib/sesi'
import { Badge, Card, Tombol } from '../components/ui'

/**
 * Modal impor soal ke sesi dari Bank Soal atau sesi lain.
 * Props:
 * - buka: boolean
 * - tutup: () => void
 * - sesi: sesi target (draft) — dipakai untuk mengekstrak soal existing & menghindari duplikasi id
 * - onImport(soalBaru): array soal baru untuk menggantikan/menambah ke sesi
 * - memuat: parent loading flag
 */
export default function ImportSoal({ buka, tutup, sesi, onImport, memuat = false }) {
  if (!buka) return null

  const [bankSoal, setBankSoal] = useState([])
  const [sesiLain, setSesiLain] = useState([])
  const [sumber, setSumber] = useState('bank') // 'bank' | 'sesi'
  const [sesiSumberId, setSesiSumberId] = useState('')
  const [mode, setMode] = useState('tambah') // 'ganti' | 'tambah' | 'pilih'
  const [pilihIds, setPilihIds] = useState(new Set())
  const [notif, setNotif] = useState(null)

  useEffect(() => {
    if (!buka || !supabase) return
    let aktif = true
    async function ambil() {
      const [bankRes, sesiRes] = await Promise.all([
        supabase.from('soal').select('id,jenis,data,urutan').eq('aktif', true).order('urutan', { ascending: true }),
        supabase.from('sesi_latihan').select('id,nama,soal,poin_maks').neq('id', sesi.id).order('created_at', { ascending: false }),
      ])
      if (!aktif) return
      setBankSoal(bankRes.data ?? [])
      setSesiLain(sesiRes.data ?? [])
    }
    void ambil()
    return () => { aktif = false }
  }, [buka, sesi.id])

  const soalTarget = Array.isArray(sesi?.soal) ? sesi.soal : []

  const sumberData = sumber === 'bank' ? bankSoal : sesiLain.find((s) => s.id === sesiSumberId)
  const soalSumber = sumber === 'bank'
    ? bankSoal
    : sumberData ? sumberData.soal : []

  const soalSumberView = soalSumber
    .filter((s) => s && s.data)
    .map((s, idx) => ({
      ...s,
      urutan: s.urutan ?? idx,
    }))
    .sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0))

  const togglePilih = (id) => {
    setPilihIds((prev) => {
      const baru = new Set(prev)
      if (baru.has(id)) baru.delete(id)
      else baru.add(id)
      return baru
    })
  }

  const pilihSemua = () => {
    const ids = new Set(soalSumberView.map((s) => s.id))
    setPilihIds(ids)
  }

  const hapusPilih = () => {
    setPilihIds(new Set())
  }

  const gabungSoal = (soalExisting, soalBaru, modeGabung) => {
    if (modeGabung === 'ganti') {
      return soalBaru
    }
    const existingIds = new Set(soalExisting.map((s) => s.id))
    const filteredBaru = soalBaru.filter((s) => !existingIds.has(s.id))
    // 'tambah' dan 'pilih' sama-sama menambahkan; soalDiPilih sudah disaring
    // sesuai centang pada mode pilih.
    return [...soalExisting, ...filteredBaru]
  }

  const konversiSoal = (soalSumber, isBank) => {
    if (isBank) {
      return soalSumber.map((s, i) => soalBankKeSesi(s, i))
    }
    return soalSumber.map((s, i) => soalSesiKeBaru(s, i))
  }

  const prosesImpor = async () => {
    if (sesi?.status && sesi.status !== 'draft') {
      setNotif({ jenis: 'gagal', teks: 'Sesi ini sudah dimulai/selesai, jadi soal terkunci. Muat ulang daftar sesi lalu coba lagi.' })
      return
    }
    if (!sesiSumberId && sumber === 'sesi' && soalSumberView.length) {
      setNotif({ jenis: 'gagal', teks: 'Pilih sesi sumber.' })
      return
    }
    if (mode === 'pilih' && pilihIds.size === 0) {
      setNotif({ jenis: 'gagal', teks: 'Pilih minimal satu soal.' })
      return
    }

    let soalDipilih = soalSumberView
    if (mode === 'pilih') {
      soalDipilih = soalSumberView.filter((s) => pilihIds.has(s.id))
    }

    const isBank = sumber === 'bank'
    const soalBaru = konversiSoal(soalDipilih, isBank)
    const soalGabung = gabungSoal(soalTarget, soalBaru, mode)
    const soalUrut = urutkanSoal(soalGabung)

    // Hitung yang benar-benar masuk, bukan jumlah soal sumber.
    const jumlahSebelum = mode === 'ganti' ? 0 : soalTarget.length
    const ditambah = soalUrut.length - jumlahSebelum
    const dilewati = mode === 'ganti' ? 0 : soalDipilih.length - ditambah

    if (ditambah === 0) {
      setNotif({
        jenis: 'info',
        teks: 'Semua soal dari sumber ini sudah ada di sesi. Tidak ada yang ditambahkan.',
      })
      return
    }

    const poinMaks = hitungPoinMaks(soalUrut)

    try {
      await onImport(soalUrut, poinMaks, { ditambah, dilewati })
      setPilihIds(new Set())
      tutup()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={tutup} aria-label="Tutup" />
      <Card className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">Impor Soal</p>
            <h2 className="mt-1 text-lg font-extrabold text-navy-900">Tambah soal dari bank atau sesi lain</h2>
          </div>
          <button onClick={tutup} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-500">
            <X size={17} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <span className={KELAS_LABEL}>Sumber</span>
            <div className="mt-1.5 flex gap-2">
              <button
                type="button"
                onClick={() => { setSumber('bank'); setMode('tambah'); setPilihIds(new Set()); }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${sumber === 'bank' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                Bank Soal ({bankSoal.length})
              </button>
              <button
                type="button"
                onClick={() => { setSumber('sesi'); setMode('tambah'); setPilihIds(new Set()); }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${sumber === 'sesi' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                Sesi Lain
              </button>
            </div>
          </div>

          {sumber === 'sesi' && sesiLain.length > 0 && (
            <div>
              <label className={KELAS_LABEL} htmlFor="sesi-sumber">Pilih sesi</label>
              <select
                id="sesi-sumber"
                value={sesiSumberId}
                onChange={(e) => { setSesiSumberId(e.target.value); setPilihIds(new Set()); }}
                className={`mt-1.5 w-full ${KELAS_INPUT}`}
              >
                <option value="">— Pilih sesi —</option>
                {sesiLain.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.soal?.length ?? 0} soal, {s.poin_maks} poin)
                  </option>
                ))}
              </select>
            </div>
          )}

          {sumber === 'sesi' && sesiLain.length === 0 && (
            <p className="text-xs text-slate-500">Belum ada sesi lain.</p>
          )}

          <div>
            <span className={KELAS_LABEL}>Mode impor</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setMode('ganti'); setPilihIds(new Set()); }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${mode === 'ganti' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                <Copy size={13} className="mr-1" /> Ganti semua
              </button>
              <button
                type="button"
                onClick={() => { setMode('tambah'); setPilihIds(new Set()); }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${mode === 'tambah' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                <Plus size={13} className="mr-1" /> Tambah semua
              </button>
              <button
                type="button"
                onClick={() => { setMode('pilih'); }}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${mode === 'pilih' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                <Download size={13} className="mr-1" /> Pilih &amp; tambah
              </button>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              {mode === 'ganti' && 'Semua soal sesi ini akan digantikan.'}
              {mode === 'tambah' && 'Semua soal sumber ditambahkan ke akhir (ID yang sama diabaikan).'}
              {mode === 'pilih' && 'Centang soal yang ingin ditambahkan.'}
            </p>
          </div>

          <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {soalSumberView.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">Tidak ada soal di sumber ini.</p>
            ) : (
              soalSumberView.map((s) => {
                const diSesi = soalTarget.some((t) => t.id === s.id)
                const dipilih = pilihIds.has(s.id)
                return (
                  <div
                    key={s.id}
                    className={`flex items-start gap-3 p-3 transition ${dipilih ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
                  >
                    <div className="mt-1 flex items-center gap-2">
                      {mode === 'pilih' && (
                        <input
                          type="checkbox"
                          checked={dipilih}
                          onChange={() => togglePilih(s.id)}
                          className="h-4 w-4 accent-brand-600"
                        />
                      )}
                      <Badge tone={s.jenis === 'essay' ? 'ungu' : 'biru'}>{s.jenis}</Badge>
                      <Badge tone="kuning">{Number(s.data?.poin) > 0 ? Math.round(Number(s.data.poin)) : 1} poin</Badge>
                      {diSesi && <Badge tone="abu">Sudah di sesi</Badge>}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-navy-800 line-clamp-2">{s.data?.pertanyaan}</p>
                  </div>
                )
              })
            )}
          </div>

          {mode === 'pilih' && pilihIds.size > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand-700">{pilihIds.size} soal dipilih</span>
              <button
                type="button"
                onClick={hapusPilih}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600"
              >
                <X size={11} /> Hapus pilihan
              </button>
            </div>
          )}

          {notif && (
            <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${
              notif.jenis === 'sukses'
                ? 'bg-emerald-50 text-emerald-700'
                : notif.jenis === 'info'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-rose-50 text-rose-700'
            }`}>
              {notif.teks}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={tutup} className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50">
            Tutup
          </button>
          <button
            type="button"
            onClick={prosesImpor}
            disabled={memuat || !soalSumberView.length || (mode === 'pilih' && pilihIds.size === 0)}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            Impor
          </button>
        </div>
      </Card>
    </div>
  )
}

const KELAS_LABEL = 'block text-[11px] font-extrabold text-slate-600'
const KELAS_INPUT =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'
