import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, RefreshCw, RotateCcw, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { hitungPenilaian, labelSkorAkhir } from '../lib/penilaian'
import { soalDariSesi } from '../lib/sesi'
import { Badge, Card } from './ui'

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

function labelPilihan(soal, indeks) {
  if (indeks === undefined || indeks === null) return 'Tidak dijawab'
  return `${String.fromCharCode(65 + Number(indeks))}. ${soal.pilihan?.[indeks] ?? ''}`
}

/**
 * Skor dan jawaban siswa untuk satu sesi. Dipakai di dalam detail sesi
 * supaya guru tidak perlu pindah menu.
 */
export default function HasilSesi({ sesi, onBerubah }) {
  const [siswa, setSiswa] = useState([])
  const [hasil, setHasil] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [notif, setNotif] = useState(null)
  const [detail, setDetail] = useState(null)

  const muat = useCallback(async () => {
    if (!supabase || !sesi) { setMemuat(false); return }
    setMemuat(true)
    try {
      const [profilRes, hasilRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id,username,nama,kelas')
          .eq('role', 'siswa')
          .order('username', { ascending: true }),
        supabase.from('hasil_latihan').select('*').eq('sesi_id', sesi.id),
      ])
      setSiswa(profilRes.data ?? [])
      setHasil(hasilRes.data ?? [])
      const galat = profilRes.error ?? hasilRes.error
      if (galat) setNotif({ jenis: 'gagal', teks: galat.message })
    } catch (err) {
      setNotif({ jenis: 'gagal', teks: err.message })
    } finally {
      setMemuat(false)
    }
  }, [sesi])

  useEffect(() => { void muat() }, [muat])

  const hasilMap = useMemo(
    () => new Map(hasil.map((h) => [h.user_id, h])),
    [hasil],
  )

  const daftar = useMemo(() => {
    const dasar = sesi?.kelas ? siswa.filter((s) => s.kelas === sesi.kelas) : siswa
    // Sertakan siswa yang sudah mengumpulkan walau kelasnya sudah berubah.
    const sudahIds = new Set(dasar.map((s) => s.id))
    const luar = sesi?.kelas
      ? siswa.filter((s) => !sudahIds.has(s.id) && hasilMap.has(s.id))
      : []
    return [...dasar, ...luar].map((s) => ({ ...s, hasil: hasilMap.get(s.id) ?? null }))
  }, [siswa, sesi, hasilMap])

  const sudah = daftar.filter((s) => s.hasil).length
  const belum = daftar.length - sudah

  const hasilAda = daftar.filter((s) => s.hasil)
  const hasilPoin = hasilAda.filter((s) => s.hasil.poin_maks != null)
  const hasilLama = hasilAda.filter((s) => s.hasil.poin_maks == null)
  const semuaPoin = hasilAda.length > 0 && hasilPoin.length === hasilAda.length
  const semuaLama = hasilAda.length > 0 && hasilLama.length === hasilAda.length
  const rataPoin = semuaPoin
    ? Math.round(
        (hasilPoin.reduce((total, s) => total + (Number(s.hasil.poin_didapat) || 0), 0) / hasilPoin.length) * 10,
      ) / 10
    : null
  const poinMaksSama = semuaPoin && hasilPoin.every(
    (s) => Number(s.hasil.poin_maks) === Number(hasilPoin[0].hasil.poin_maks),
  )
    ? Number(hasilPoin[0].hasil.poin_maks)
    : null
  const rataLama = semuaLama
    ? Math.round(hasilLama.reduce((total, s) => total + (Number(s.hasil.nilai_akhir) || 0), 0) / hasilLama.length)
    : null

  const bukaDetail = (s) => {
    if (!s.hasil || !sesi) return

    let soalObjektif = []
    let soalEssay = []

    // Prefer snapshot dari hasil, fallback ke soal sesi.
    const snapshot = s.hasil.soal_snapshot && Array.isArray(s.hasil.soal_snapshot) && s.hasil.soal_snapshot.length
      ? s.hasil.soal_snapshot
      : soalDariSesi(sesi)

    snapshot.forEach((baris) => {
      const data = { ...(baris.data ?? {}), id: baris.id ?? baris.data?.id }
      if (baris.jenis === 'objektif') soalObjektif.push(data)
      else soalEssay.push(data)
    })

    const penilaian = hitungPenilaian({
      soalObjektif,
      soalEssay,
      jawabanObjektif: s.hasil.jawaban_objektif ?? {},
      hasilEssay: s.hasil.hasil_essay ?? {},
    })
    const punyaPoin = s.hasil.poin_maks != null
    const rincian = punyaPoin
      ? (s.hasil.rincian_poin && (s.hasil.rincian_poin.objektif || s.hasil.rincian_poin.essay)
          ? s.hasil.rincian_poin
          : penilaian.rincian)
      : null

    const objektif = soalObjektif.map((data) => {
      const dipilih = s.hasil.jawaban_objektif?.[data.id]
      const r = rincian?.objektif?.[data.id]
      return {
        ...data,
        dipilih,
        benar: dipilih !== undefined && dipilih !== null && Number(dipilih) === Number(data.jawaban),
        poin: r?.poin ?? null,
        didapat: r?.didapat ?? null,
      }
    })

    const essay = soalEssay.map((data) => {
      const r = rincian?.essay?.[data.id]
      return {
        ...data,
        jawaban: s.hasil.jawaban_essay?.[data.id] ?? '',
        hasil: s.hasil.hasil_essay?.[data.id] ?? null,
        poin: r?.poin ?? null,
        didapat: r?.didapat ?? null,
      }
    })

    setDetail({ siswa: s, hasil: s.hasil, objektif, essay, sesi })
  }

  const reset = async (s) => {
    if (!s.hasil || !sesi) return
    if (!window.confirm(`Reset jawaban ${s.username} untuk sesi "${sesi.nama}"? Jawaban yang tersimpan akan dihapus.`)) return
    const { error } = await supabase
      .from('hasil_latihan')
      .delete()
      .eq('sesi_id', sesi.id)
      .eq('user_id', s.id)
    if (error) {
      setNotif({ jenis: 'gagal', teks: error.message })
      return
    }
    setNotif({ jenis: 'sukses', teks: `Jawaban ${s.username} pada sesi "${sesi.nama}" sudah direset.` })
    if (detail?.siswa?.id === s.id) setDetail(null)
    await muat()
    onBerubah?.()
  }

  return (
    <div className="space-y-4">
      {notif && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${notif.jenis === 'sukses' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {notif.teks}
        </div>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-navy-900">Hasil Siswa</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Skor, jawaban, dan kunci untuk sesi ini. Reset hanya berlaku untuk sesi ini.
            </p>
          </div>
          <button
            onClick={() => { void muat(); onBerubah?.() }}
            disabled={memuat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600 disabled:opacity-60"
          >
            <RefreshCw size={13} /> Muat ulang
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="hijau">{sudah} sudah mengumpulkan</Badge>
          <Badge tone={belum ? 'merah' : 'abu'}>{belum} belum</Badge>
          <Badge tone="biru">
            Rata-rata {rataPoin != null
              ? `${rataPoin}${poinMaksSama != null ? `/${poinMaksSama}` : ''}`
              : rataLama != null
                ? rataLama
                : '—'}
          </Badge>
          <span className="text-[11px] text-slate-500">dari {daftar.length} siswa · {sesi?.poin_maks ?? 0} poin maks</span>
        </div>

        {memuat ? (
          <p className="p-6 text-center text-xs text-slate-500">Memuat hasil…</p>
        ) : daftar.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            Belum ada siswa untuk sesi ini.
          </p>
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
                  <>
                    <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-extrabold text-brand-700">
                      {s.hasil.poin_maks != null ? 'Skor' : 'Nilai'} {labelSkorAkhir(s.hasil)}
                    </span>
                    <span className="text-[10px] text-slate-400">{waktu(s.hasil.dikumpulkan_pada)}</span>
                    <button onClick={() => bukaDetail(s)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-700">
                      <Eye size={13} /> Detail
                    </button>
                    <button onClick={() => void reset(s)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600">
                      <RotateCcw size={13} /> Reset
                    </button>
                  </>
                ) : (
                  <span className="text-[11px] text-slate-400">Belum mengumpulkan</span>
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
                <p className="text-[11px] text-slate-500">
                  {detail.siswa.username} · {detail.siswa.kelas || '-'} · {waktu(detail.hasil.dikumpulkan_pada)}
                  {detail.sesi ? ` · Sesi: ${detail.sesi.nama}` : ''}
                </p>
              </div>
              <button onClick={() => setDetail(null)} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-500" aria-label="Tutup detail">
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-brand-50 p-4">
              <p className="text-[10px] font-semibold text-brand-700">Skor akhir</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-700">{labelSkorAkhir(detail.hasil)}</p>
              {detail.hasil.poin_maks != null ? (
                <p className="mt-1 text-[11px] font-semibold text-brand-700">
                  {detail.hasil.poin_didapat} dari {detail.hasil.poin_maks} poin
                </p>
              ) : (
                <p className="mt-1 text-[11px] font-semibold text-brand-700">Data lama (0–100)</p>
              )}
            </div>

            {detail.objektif.length > 0 && (
              <div className="mt-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pilihan ganda</h3>
                {detail.objektif.map((q, i) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="max-w-2xl text-xs font-semibold leading-relaxed text-navy-900">{i + 1}. {q.pertanyaan}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {q.poin != null && (
                          <Badge tone="abu">{q.didapat}/{q.poin} poin</Badge>
                        )}
                        <Badge tone={q.dipilih == null ? 'abu' : q.benar ? 'hijau' : 'merah'}>
                          {q.dipilih == null ? 'Tidak dijawab' : q.benar ? 'Benar' : 'Salah'}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-2 grid gap-1 text-[11px] text-slate-600 sm:grid-cols-2">
                      <p>Jawaban siswa: <b className={q.benar ? 'text-emerald-700' : 'text-rose-700'}>{labelPilihan(q, q.dipilih)}</b></p>
                      <p>Kunci: <b className="text-emerald-700">{labelPilihan(q, q.jawaban)}</b></p>
                    </div>
                    {q.pembahasan && (
                      <div className="mt-2 rounded-lg bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
                        <p><b>Pembahasan:</b> {q.pembahasan}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {detail.essay.length > 0 && (
              <div className="mt-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Essay</h3>
                {detail.essay.map((q, i) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="max-w-2xl text-xs font-semibold leading-relaxed text-navy-900">{i + 1}. {q.pertanyaan}</p>
                      {q.poin != null && <Badge tone="abu">{q.didapat}/{q.poin} poin</Badge>}
                    </div>
                    <div className="mt-2 rounded-lg bg-slate-50 p-3">
                      <p className="text-[10px] font-bold text-slate-500">Jawaban siswa</p>
                      <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">{q.jawaban || 'Tidak dijawab.'}</p>
                    </div>
                    {(q.contohJawaban || q.konsep) && (
                      <div className="mt-2 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
                        <p className="text-[10px] font-bold text-emerald-700">Jawaban ideal / kunci</p>
                        <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-emerald-900">{q.contohJawaban || q.konsep}</p>
                      </div>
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
