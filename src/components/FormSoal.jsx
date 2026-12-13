import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { buatRubrikOtomatis } from '../lib/ai'

const KELAS_INPUT =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'
const KELAS_LABEL = 'block text-[11px] font-extrabold text-slate-600'

export const formKosongSoal = {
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

export function dariBarisSoal(baris) {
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

/**
 * Form soal yang bisa dipakai untuk Bank Soal maupun sesi latihan.
 * `awal` = bentuk awal (untuk mode edit) atau form kosong.
 * `onSimpan` menerima `{ id, jenis, data }` dan wajib mengembalikan Promise.
 */
export default function FormSoal({
  awal,
  onSimpan,
  onBatal,
  memproses = false,
  judul = 'Tambah soal',
  deskripsi = 'Isi detail soal, lalu simpan.',
}) {
  const [form, setForm] = useState(awal)
  const [errors, setErrors] = useState({})
  const [galat, setGalat] = useState('')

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

  const simpan = async (event) => {
    event.preventDefault()
    if (memproses) return
    setGalat('')
    if (!validasi()) return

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

    try {
      await onSimpan({ id, jenis: form.jenis, data })
      setForm(formKosongSoal)
      setErrors({})
    } catch (err) {
      setGalat(String(err?.message ?? 'Gagal menyimpan soal.'))
    }
  }

  const resetForm = () => {
    setForm(formKosongSoal)
    setErrors({})
    setGalat('')
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <div>
        <span className={KELAS_LABEL}>{judul}</span>
        <p className="mt-1 text-[11px] text-slate-500">{deskripsi}</p>
      </div>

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
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${Number(form.jawaban) === i ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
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

      {galat && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-[11px] font-semibold text-rose-700">
          {galat}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <button type="submit" disabled={memproses} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
          {memproses ? 'Menyimpan…' : 'Simpan'}
        </button>
        <button
          type="button"
          onClick={onBatal}
          className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50"
        >
          Batal
        </button>
      </div>
    </form>
  )
}
