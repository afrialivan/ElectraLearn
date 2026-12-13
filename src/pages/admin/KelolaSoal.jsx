import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { buatRubrikOtomatis } from '../../lib/ai'
import { supabase } from '../../lib/supabase'
import { Badge, Card, Tombol } from '../../components/ui'

const KELAS_INPUT =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'
const KELAS_LABEL = 'block text-[11px] font-extrabold text-slate-600'

const formKosong = {
  id: '',
  jenis: 'objektif',
  tipe: 'konsep',
  pertanyaan: '',
  pilihan: ['', '', '', ''],
  jawaban: 0,
  poin: 1,
  pembahasan: '',
  topik: '',
  contohJawaban: '',
}

function dariBaris(baris) {
  const d = baris.data ?? {}
  const pilihan = Array.isArray(d.pilihan) && d.pilihan.length >= 2 ? d.pilihan : ['', '', '', '']
  return {
    id: baris.id,
    jenis: baris.jenis,
    tipe: d.tipe === 'hitung' ? 'hitung' : 'konsep',
    pertanyaan: d.pertanyaan ?? '',
    pilihan,
    jawaban: Number(d.jawaban ?? 0),
    poin: Number(d.poin) > 0 ? Math.round(Number(d.poin)) : 1,
    pembahasan: d.pembahasan ?? '',
    topik: d.topik ?? '',
    contohJawaban: d.contohJawaban || d.konsep || '',
  }
}

function PesanError({ children }) {
  if (!children) return null
  return <p className="mt-1 text-[11px] font-semibold text-rose-600">{children}</p>
}

export default function KelolaSoal() {
  const [daftar, setDaftar] = useState([])
  const [form, setForm] = useState(formKosong)
  const [notif, setNotif] = useState(null)
  const [errors, setErrors] = useState({})
  const [memproses, setMemproses] = useState(false)
  const [mengurutkan, setMengurutkan] = useState(false)

  const muat = async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('soal')
      .select('id,jenis,data,urutan,aktif')
      .order('urutan', { ascending: true })
    if (error) setNotif({ jenis: 'gagal', teks: error.message })
    else setDaftar(data ?? [])
  }

  useEffect(() => { void muat() }, [])

  const ubah = (kunci, nilai) => {
    setForm((prev) => ({ ...prev, [kunci]: nilai }))
    setErrors((prev) => ({ ...prev, [kunci]: undefined }))
  }

  const pilihJenis = (jenis) => {
    setForm((prev) => ({ ...prev, jenis }))
    setErrors({})
  }

  const pilih = (i, nilai) => {
    setForm((prev) => ({
      ...prev,
      pilihan: prev.pilihan.map((p, idx) => (idx === i ? nilai : p)),
    }))
    setErrors((prev) => ({ ...prev, pilihan: undefined, jawaban: undefined }))
  }

  const tambahPilihan = () => {
    if (form.pilihan.length >= 6) return
    setForm((prev) => ({ ...prev, pilihan: [...prev.pilihan, ''] }))
    setErrors((prev) => ({ ...prev, pilihan: undefined, jawaban: undefined }))
  }

  const hapusPilihan = (i) => {
    if (form.pilihan.length <= 2) return
    setForm((prev) => {
      const pilihan = prev.pilihan.filter((_, idx) => idx !== i)
      let jawaban = Number(prev.jawaban)
      if (jawaban === i) jawaban = 0
      else if (jawaban > i) jawaban -= 1
      return { ...prev, pilihan, jawaban }
    })
    setErrors((prev) => ({ ...prev, pilihan: undefined, jawaban: undefined }))
  }

  const validasi = () => {
    const err = {}
    if (!form.pertanyaan.trim()) err.pertanyaan = 'Pertanyaan wajib diisi.'
    const poin = Number(form.poin)
    if (!Number.isInteger(poin) || poin < 1) err.poin = 'Poin harus bilangan bulat minimal 1.'

    if (form.jenis === 'objektif') {
      if (form.pilihan.length < 2) err.pilihan = 'Minimal dua pilihan jawaban.'
      else if (form.pilihan.some((p) => !p.trim())) err.pilihan = 'Semua pilihan yang tampil harus diisi atau dihapus.'
      if (!form.pilihan[form.jawaban]?.trim()) err.jawaban = 'Pilih jawaban yang benar.'
    } else if (!form.contohJawaban.trim()) {
      err.contohJawaban = 'Jawaban ideal wajib diisi.'
    }

    setErrors(err)
    return Object.keys(err).length === 0
  }

  const resetForm = () => {
    setForm(formKosong)
    setErrors({})
    setNotif(null)
  }

  const simpan = async (event) => {
    event.preventDefault()
    if (memproses) return
    setNotif(null)
    if (!validasi()) {
      setNotif({ jenis: 'gagal', teks: 'Periksa kembali isian yang ditandai.' })
      return
    }

    setMemproses(true)
    try {
      const id = form.id || `soal-${Date.now()}`
      const poin = Math.max(1, Math.round(Number(form.poin) || 1))
      const data = form.jenis === 'objektif'
        ? {
            id,
            tipe: form.tipe === 'hitung' ? 'hitung' : 'konsep',
            pertanyaan: form.pertanyaan.trim(),
            pilihan: form.pilihan.map((p) => p.trim()),
            jawaban: Number(form.jawaban),
            poin,
            pembahasan: form.pembahasan.trim(),
          }
        : (() => {
            const jawabanIdeal = form.contohJawaban.trim()
            return {
              id,
              tipe: 'essay',
              topik: form.topik.trim(),
              pertanyaan: form.pertanyaan.trim(),
              poin,
              kataKunci: buatRubrikOtomatis(jawabanIdeal),
              rubrikOtomatis: true,
              konsep: jawabanIdeal,
              contohJawaban: jawabanIdeal,
            }
          })()

      const lama = form.id ? daftar.find((s) => s.id === form.id) : null
      const urutan = lama
        ? lama.urutan
        : daftar.reduce((max, s) => Math.max(max, s.urutan ?? 0), -1) + 1

      const { error } = await supabase.from('soal').upsert({
        id,
        jenis: form.jenis,
        data,
        urutan,
        aktif: lama ? lama.aktif : true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' })

      if (error) throw error

      setNotif({ jenis: 'sukses', teks: form.id ? 'Soal diperbarui.' : 'Soal ditambahkan.' })
      setForm(formKosong)
      setErrors({})
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const edit = (baris) => {
    setForm(dariBaris(baris))
    setErrors({})
    setNotif(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hapus = async (id) => {
    if (!window.confirm('Hapus soal ini?')) return
    const { error } = await supabase.from('soal').delete().eq('id', id)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    if (form.id === id) {
      setForm(formKosong)
      setErrors({})
    }
    setNotif({ jenis: 'sukses', teks: 'Soal dihapus.' })
    await muat()
  }

  const ubahAktif = async (baris) => {
    const { error } = await supabase
      .from('soal')
      .update({ aktif: !baris.aktif })
      .eq('id', baris.id)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    setNotif({ jenis: 'sukses', teks: `Soal ${baris.aktif ? 'dinonaktifkan' : 'diaktifkan'}.` })
    await muat()
  }

  const pindah = async (index, arah) => {
    const tujuan = index + arah
    if (mengurutkan || tujuan < 0 || tujuan >= daftar.length) return

    const baru = [...daftar]
    ;[baru[index], baru[tujuan]] = [baru[tujuan], baru[index]]

    setMengurutkan(true)
    try {
      const hasil = await Promise.all(
        baru.map((baris, i) =>
          supabase.from('soal').update({ urutan: i }).eq('id', baris.id),
        ),
      )
      const gagal = hasil.find((r) => r.error)
      if (gagal) throw gagal.error
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMengurutkan(false)
    }
  }

  const totalPoinAktif = daftar
    .filter((baris) => baris.aktif)
    .reduce((total, baris) => total + (Number(baris.data?.poin) > 0 ? Math.round(Number(baris.data.poin)) : 1), 0)

  return (
    <div className="space-y-5">
      {notif && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-navy-900">{form.id ? 'Edit soal' : 'Tambah soal'}</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {form.id ? 'Perubahan langsung tersimpan ke database.' : 'Isi soal baru, lalu simpan.'}
              </p>
            </div>
            {form.id && <Badge tone="kuning">Mode edit</Badge>}
          </div>

          <form onSubmit={simpan} className="mt-4 space-y-4">
            <div>
              <span className={KELAS_LABEL}>Jenis soal</span>
              <div className="mt-1.5 flex gap-2">
                {[
                  { id: 'objektif', label: 'Pilihan ganda' },
                  { id: 'essay', label: 'Essay' },
                ].map((j) => (
                  <button
                    type="button"
                    key={j.id}
                    onClick={() => pilihJenis(j.id)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${form.jenis === j.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                  >
                    {j.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={KELAS_LABEL} htmlFor="pertanyaan">Pertanyaan</label>
              <textarea
                id="pertanyaan"
                value={form.pertanyaan}
                onChange={(e) => ubah('pertanyaan', e.target.value)}
                placeholder="Tulis pertanyaan"
                rows={3}
                className={`mt-1.5 w-full ${KELAS_INPUT}`}
              />
              <PesanError>{errors.pertanyaan}</PesanError>
            </div>

            <div>
              <label className={KELAS_LABEL} htmlFor="poin">
                {form.jenis === 'objektif' ? 'Poin jika benar' : 'Poin maksimal'}
              </label>
              <input
                id="poin"
                type="number"
                min="1"
                step="1"
                value={form.poin}
                onChange={(e) => ubah('poin', e.target.value)}
                className={`mt-1.5 w-32 ${KELAS_INPUT}`}
              />
              <PesanError>{errors.poin}</PesanError>
              <p className="mt-1 text-[10px] text-slate-400">
                Skor akhir siswa dihitung dari total poin yang didapat.
              </p>
            </div>

            {form.jenis === 'objektif' ? (
              <div className="space-y-4">
                <div>
                  <span className={KELAS_LABEL}>Tipe</span>
                  <div className="mt-1.5 flex gap-2">
                    {[
                      { id: 'konsep', label: 'Konsep' },
                      { id: 'hitung', label: 'Perhitungan' },
                    ].map((t) => (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => ubah('tipe', t.id)}
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${form.tipe === t.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={KELAS_LABEL}>Pilihan jawaban</span>
                    <span className="text-[10px] text-slate-400">Klik radio di kiri untuk jawaban benar</span>
                  </div>
                  <div className="mt-1.5 space-y-2">
                    {form.pilihan.map((pil, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <label className="flex shrink-0 cursor-pointer items-center gap-2" title="Jadikan jawaban benar">
                          <input
                            type="radio"
                            name="jawaban-benar"
                            checked={Number(form.jawaban) === i}
                            onChange={() => ubah('jawaban', i)}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span className={`grid h-6 w-6 place-items-center rounded-md text-[10px] font-extrabold ${Number(form.jawaban) === i ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                            {String.fromCharCode(65 + i)}
                          </span>
                        </label>
                        <input
                          value={pil}
                          onChange={(e) => pilih(i, e.target.value)}
                          placeholder={`Pilihan ${String.fromCharCode(65 + i)}`}
                          className={`min-w-0 flex-1 ${KELAS_INPUT}`}
                        />
                        <button
                          type="button"
                          onClick={() => hapusPilihan(i)}
                          disabled={form.pilihan.length <= 2}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          aria-label={`Hapus pilihan ${String.fromCharCode(65 + i)}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={tambahPilihan}
                      disabled={form.pilihan.length >= 6}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 disabled:opacity-40"
                    >
                      <Plus size={13} /> Tambah pilihan
                    </button>
                    <span className="text-[10px] text-slate-400">{form.pilihan.length}/6 pilihan</span>
                  </div>
                  <PesanError>{errors.pilihan}</PesanError>
                  <PesanError>{errors.jawaban}</PesanError>
                </div>

                <div>
                  <label className={KELAS_LABEL} htmlFor="pembahasan">Pembahasan (opsional)</label>
                  <textarea
                    id="pembahasan"
                    value={form.pembahasan}
                    onChange={(e) => ubah('pembahasan', e.target.value)}
                    placeholder="Jelaskan mengapa jawaban itu benar"
                    rows={3}
                    className={`mt-1.5 w-full ${KELAS_INPUT}`}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className={KELAS_LABEL} htmlFor="contohJawaban">Jawaban ideal</label>
                <textarea
                  id="contohJawaban"
                  value={form.contohJawaban}
                  onChange={(e) => ubah('contohJawaban', e.target.value)}
                  placeholder="Tulis jawaban ideal. Jawaban ini dipakai untuk menilai dan ditampilkan ke siswa setelah submit."
                  rows={8}
                  className={`mt-1.5 w-full ${KELAS_INPUT}`}
                />
                <PesanError>{errors.contohJawaban}</PesanError>
                <p className="mt-1 text-[10px] text-slate-400">
                  Kata kunci penilaian dibuat otomatis dari jawaban ini.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <Tombol type="submit" icon={form.id ? Pencil : Plus} disabled={memproses}>
                {memproses ? 'Menyimpan…' : form.id ? 'Simpan Perubahan' : 'Tambah Soal'}
              </Tombol>
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-extrabold text-navy-900">Daftar Soal</h2>
            <Badge tone="biru">{daftar.length} soal · {totalPoinAktif} poin aktif</Badge>
          </div>
          {daftar.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">Belum ada soal di database.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {daftar.map((baris, i) => (
                <div key={baris.id} className="flex items-start gap-3 p-4">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-extrabold text-slate-500">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={baris.jenis === 'essay' ? 'ungu' : 'biru'}>{baris.jenis}</Badge>
                      <Badge tone={baris.aktif ? 'hijau' : 'abu'}>{baris.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
                      <Badge tone="kuning">
                        {Number(baris.data?.poin) > 0 ? Math.round(Number(baris.data.poin)) : 1} poin
                      </Badge>
                      {baris.jenis === 'essay' && baris.data?.topik && (
                        <span className="text-[10px] text-slate-400">{baris.data.topik}</span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-semibold text-navy-800">{baris.data?.pertanyaan}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button
                        onClick={() => pindah(i, -1)}
                        disabled={i === 0 || mengurutkan}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                      >
                        <ArrowUp size={11} /> Naik
                      </button>
                      <button
                        onClick={() => pindah(i, 1)}
                        disabled={i === daftar.length - 1 || mengurutkan}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-40"
                      >
                        Turun <ArrowDown size={11} />
                      </button>
                      <button
                        onClick={() => ubahAktif(baris)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600"
                      >
                        {baris.aktif ? <><EyeOff size={11} /> Nonaktifkan</> : <><Eye size={11} /> Aktifkan</>}
                      </button>
                      <button
                        onClick={() => edit(baris)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700"
                      >
                        <Pencil size={11} /> Edit
                      </button>
                      <button
                        onClick={() => hapus(baris.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700"
                      >
                        <Trash2 size={11} /> Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
