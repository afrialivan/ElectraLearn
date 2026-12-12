import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, RefreshCw, RotateCcw, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Badge, Card } from '../../components/ui'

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

function toneNilai(nilai) {
  if (nilai == null) return 'abu'
  if (nilai >= 75) return 'hijau'
  if (nilai >= 50) return 'kuning'
  return 'merah'
}

function labelPilihan(soal, indeks) {
  if (indeks === undefined || indeks === null) return 'Tidak dijawab'
  return `${String.fromCharCode(65 + Number(indeks))}. ${soal.pilihan?.[indeks] ?? ''}`
}

export default function HasilLatihan() {
  const [siswa, setSiswa] = useState([])
  const [hasil, setHasil] = useState([])
  const [soal, setSoal] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [notif, setNotif] = useState(null)
  const [detail, setDetail] = useState(null)

  const muat = useCallback(async () => {
    if (!supabase) {
      setMemuat(false)
      return
    }
    setMemuat(true)
    const [profilRes, hasilRes, soalRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id,username,nama,kelas')
        .eq('role', 'siswa')
        .order('username', { ascending: true }),
      supabase.from('hasil_latihan').select('*'),
      supabase.from('soal').select('id,jenis,data,urutan').order('urutan', { ascending: true }),
    ])
    const galat = profilRes.error ?? hasilRes.error ?? soalRes.error
    if (galat) setNotif({ jenis: 'gagal', teks: galat.message })
    setSiswa(profilRes.data ?? [])
    setHasil(hasilRes.data ?? [])
    setSoal(soalRes.data ?? [])
    setMemuat(false)
  }, [])

  useEffect(() => { void muat() }, [muat])

  const hasilMap = useMemo(() => new Map(hasil.map((h) => [h.user_id, h])), [hasil])
  const daftar = useMemo(
    () => siswa.map((s) => ({ ...s, hasil: hasilMap.get(s.id) ?? null })),
    [siswa, hasilMap],
  )
  const sudah = daftar.filter((s) => s.hasil).length
  const rata = sudah
    ? Math.round(daftar.reduce((total, s) => total + (s.hasil?.nilai_akhir ?? 0), 0) / sudah)
    : 0

  const bukaDetail = (s) => {
    if (!s.hasil) return
    const objektif = soal
      .filter((baris) => baris.jenis === 'objektif')
      .map((baris) => {
        const data = baris.data ?? {}
        const dipilih = s.hasil.jawaban_objektif?.[baris.id]
        return {
          ...data,
          id: baris.id,
          dipilih,
          benar: dipilih === data.jawaban,
        }
      })
    const essay = soal
      .filter((baris) => baris.jenis === 'essay')
      .map((baris) => ({
        ...(baris.data ?? {}),
        id: baris.id,
        jawaban: s.hasil.jawaban_essay?.[baris.id] ?? '',
        hasil: s.hasil.hasil_essay?.[baris.id] ?? null,
      }))
    setDetail({ siswa: s, hasil: s.hasil, objektif, essay })
  }

  const reset = async (s) => {
    if (!s.hasil) return
    if (!window.confirm(`Reset jawaban ${s.username}? Siswa bisa mengerjakan ulang.`)) return
    const { error } = await supabase.from('hasil_latihan').delete().eq('user_id', s.id)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    setNotif({ jenis: 'sukses', teks: `Jawaban ${s.username} sudah direset.` })
    if (detail?.siswa?.id === s.id) setDetail(null)
    await muat()
  }

  return (
    <div className="space-y-5">
      {notif && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Total siswa</p>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">{siswa.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Sudah mengerjakan</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-600">{sudah}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Rata-rata nilai akhir</p>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">{rata}</p>
          <p className="mt-1 text-[10px] text-slate-400">Skala 0–100</p>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-navy-900">Hasil Latihan Siswa</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Lihat jawaban dan reset agar siswa bisa mengerjakan ulang.</p>
          </div>
          <button onClick={muat} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600">
            <RefreshCw size={13} /> Muat ulang
          </button>
        </div>

        {memuat ? (
          <p className="p-6 text-center text-xs text-slate-500">Memuat hasil...</p>
        ) : daftar.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">Belum ada siswa.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {daftar.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-navy-900">{s.username}</p>
                  <p className="truncate text-[11px] text-slate-500">{s.nama || '-'} · {s.kelas || '-'}</p>
                </div>
                <Badge tone={s.hasil ? 'hijau' : 'abu'}>{s.hasil ? 'Sudah' : 'Belum'}</Badge>
                {s.hasil ? (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-600">Objektif {s.hasil.nilai_objektif}</span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-600">Essay {s.hasil.nilai_essay ?? '—'}</span>
                    <span className="rounded-lg bg-brand-50 px-2 py-1 font-extrabold text-brand-700">Akhir {s.hasil.nilai_akhir}</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">Belum mengumpulkan</span>
                )}
                {s.hasil && (
                  <>
                    <span className="text-[10px] text-slate-400">{waktu(s.hasil.dikumpulkan_pada)}</span>
                    <button onClick={() => bukaDetail(s)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700">
                      <Eye size={13} /> Detail
                    </button>
                    <button onClick={() => reset(s)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600">
                      <RotateCcw size={13} /> Reset
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {detail && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setDetail(null)} aria-label="Tutup detail" />
          <Card className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">Hasil Latihan</p>
                <h2 className="mt-1 text-lg font-extrabold text-navy-900">{detail.siswa.nama || detail.siswa.username}</h2>
                <p className="text-[11px] text-slate-500">{detail.siswa.username} · {detail.siswa.kelas || '-'} · {waktu(detail.hasil.dikumpulkan_pada)}</p>
              </div>
              <button onClick={() => setDetail(null)} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold text-slate-500">Nilai objektif</p>
                <p className="mt-1 text-xl font-extrabold text-navy-900">{detail.hasil.nilai_objektif}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold text-slate-500">Nilai essay</p>
                <p className="mt-1 text-xl font-extrabold text-navy-900">{detail.hasil.nilai_essay ?? '—'}</p>
              </div>
              <div className="rounded-xl bg-brand-50 p-3">
                <p className="text-[10px] font-semibold text-brand-700">Nilai akhir</p>
                <p className="mt-1 text-xl font-extrabold text-brand-700">{detail.hasil.nilai_akhir}</p>
              </div>
            </div>

            {detail.objektif.length > 0 && (
              <div className="mt-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pilihan ganda</h3>
                {detail.objektif.map((q, i) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="max-w-2xl text-xs font-semibold leading-relaxed text-navy-900">{i + 1}. {q.pertanyaan}</p>
                      <Badge tone={q.dipilih == null ? 'abu' : q.benar ? 'hijau' : 'merah'}>
                        {q.dipilih == null ? 'Tidak dijawab' : q.benar ? 'Benar' : 'Salah'}
                      </Badge>
                    </div>
                    <div className="mt-2 grid gap-1 text-[11px] text-slate-600 sm:grid-cols-2">
                      <p>Jawaban siswa: <b className={q.benar ? 'text-emerald-700' : 'text-rose-700'}>{labelPilihan(q, q.dipilih)}</b></p>
                      <p>Kunci: <b className="text-emerald-700">{labelPilihan(q, q.jawaban)}</b></p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {detail.essay.length > 0 && (
              <div className="mt-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Essay</h3>
                {detail.essay.map((q, i) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold leading-relaxed text-navy-900">{i + 1}. {q.pertanyaan}</p>
                    <div className="mt-2 rounded-lg bg-slate-50 p-3">
                      <p className="text-[10px] font-bold text-slate-500">Jawaban siswa</p>
                      <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">{q.jawaban || 'Tidak dijawab.'}</p>
                    </div>
                    {q.hasil ? (
                      <div className="mt-2 rounded-lg border border-slate-200 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={toneNilai(q.hasil.skor)}>{q.hasil.skor}/100</Badge>
                          {q.hasil.grade && <Badge tone="abu">{q.hasil.grade}</Badge>}
                        </div>
                        {q.hasil.penjelasan && <p className="mt-2 text-[11px] leading-relaxed text-slate-600">{q.hasil.penjelasan}</p>}
                        {Array.isArray(q.hasil.saran) && q.hasil.saran.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                            {q.hasil.saran.map((saran, idx) => <li key={idx}>{saran}</li>)}
                          </ul>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-slate-400">Tidak dinilai.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
