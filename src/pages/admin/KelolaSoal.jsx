import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Badge, Card } from '../../components/ui'
import FormSoal, { formKosongSoal, dariBarisSoal } from '../../components/FormSoal'

export default function KelolaSoal() {
  const [daftar, setDaftar] = useState([])
  const [formAwal, setFormAwal] = useState(formKosongSoal)
  const [formKey, setFormKey] = useState(0)
  const [notif, setNotif] = useState(null)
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

  const simpanSoal = async ({ id, jenis, data }) => {
    if (memproses) return
    setMemproses(true)
    setNotif(null)
    try {
      const lama = daftar.find((s) => s.id === id)
      const urutan = lama ? lama.urutan : daftar.reduce((max, s) => Math.max(max, s.urutan ?? 0), -1) + 1

      const { error } = await supabase.from('soal').upsert({
        id,
        jenis,
        data,
        urutan,
        aktif: lama ? lama.aktif : true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' })

      if (error) throw error

      setNotif({ jenis: 'sukses', teks: lama ? 'Soal diperbarui.' : 'Soal ditambahkan.' })
      setFormAwal(formKosongSoal)
      setFormKey((k) => k + 1)
      await muat()
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemproses(false)
    }
  }

  const edit = (baris) => {
    setFormAwal(dariBarisSoal(baris))
    setFormKey((k) => k + 1)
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
    if (formAwal.id === id) {
      setFormAwal(formKosongSoal)
      setFormKey((k) => k + 1)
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

      <div className="mb-4 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
        <p className="font-extrabold">Bank Soal</p>
        <p className="mt-1">Soal di sini dipakai sebagai sumber untuk sesi latihan. Buka tab <b>Sesi Latihan</b> untuk membuat sesi, mengimpor soal, dan memulai ujian.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <Card className="p-5">
          <FormSoal
            key={formKey}
            awal={formAwal}
            memproses={memproses}
            judul={formAwal.id ? 'Edit soal' : 'Tambah soal'}
            deskripsi={formAwal.id ? 'Perubahan langsung tersimpan ke database.' : 'Isi soal baru, lalu simpan.'}
            onSimpan={simpanSoal}
            onBatal={() => { setFormAwal(formKosongSoal); setFormKey(k => k + 1); }}
          />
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
