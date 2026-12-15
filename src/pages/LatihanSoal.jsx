import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Bot, Check, CheckCircle2, ClipboardList, Clock, Lightbulb, Loader2, RotateCcw, X, XCircle } from 'lucide-react'
import { gabungNilai, periksaEssay } from '../lib/ai'
import { nilaiEssay } from '../lib/aiApi'
import { hitungPenilaian, labelSkorAkhir } from '../lib/penilaian'
import { soalDariSesi } from '../lib/sesi'
import { useAuth } from '../lib/authContext'
import { usePreview } from '../lib/previewContext'
import { useProgress } from '../lib/progress'
import { supabase } from '../lib/supabase'
import { AiDrawer } from '../components/AiChat'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

function toneSkor(skor) {
  if (skor >= 85) return 'hijau'
  if (skor >= 70) return 'biru'
  if (skor >= 50) return 'kuning'
  return 'merah'
}

function waktuKumpul(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function statusSesiBadge(status) {
  if (status === 'aktif') return <Badge tone="hijau">Aktif</Badge>
  if (status === 'ditutup') return <Badge tone="abu">Ditutup</Badge>
  if (status === 'draft') return <Badge tone="kuning">Draft</Badge>
  return null
}

export default function LatihanSoal() {
  const profil = useAuth()
  const { profil: profilData } = profil
  const { catatSoal, simpanSkor } = useProgress()
  const { session } = useAuth()
  const { preview } = usePreview()
  const userId = session?.user?.id

  const profilKelas = profilData?.kelas ?? null
  const profilRole = profilData?.role ?? 'siswa'

  // Sesi yang dipilih (aktif/ditutup dari terakhir dibuka, atau draft terbaru jika belum dimulai)
  const [sesiAktif, setSesiAktif] = useState(null)
  const [sesiIdTerakhirDibuka, setSesiIdTerakhirDibuka] = useState(null)
  const [memuatSesi, setMemuatSesi] = useState(Boolean(supabase))
  const [adaSesiBaru, setAdaSesiBaru] = useState(false)

  // Soal dari sesi.se soal
  const [SOAL_OBJEKTIF, setSOAL_OBJEKTIF] = useState([])
  const [SOAL_ESSAY, setSOAL_ESSAY] = useState([])

  const [memuatHasil, setMemuatHasil] = useState(false)
  const [sudahKirim, setSudahKirim] = useState(false)
  const [sesiDitutup, setSesiDitutup] = useState(false)
  const [pilihan, setPilihan] = useState({})
  const [essay, setEssay] = useState({})
  const [hasilEssay, setHasilEssay] = useState({})
  const [hasilTersimpan, setHasilTersimpan] = useState(null)
  const [menilai, setMenilai] = useState(false)
  const [pesanGalat, setPesanGalat] = useState('')
  const [aiBuka, setAiBuka] = useState(false)
  const [konteksAi, setKonteksAi] = useState({})
  const refSesiDiproses = useRef(null)
  const refSesiAktif = useRef(null)

  // Polling sesi aktif setiap 5 detik
  useEffect(() => {
    if (!supabase || !userId) {
      setMemuatSesi(false)
      return
    }
    let aktifLoop = true

    const muatSesi = async () => {
      try {
        // Ambil sesi aktif yang sesuai kelas siswa atau semua kelas
        const { data: semuaSesi } = await supabase
          .from('sesi_latihan')
          .select('*')
          .order('dimulai_pada', { ascending: false, nullsLast: true })
          .order('created_at', { ascending: false })

        if (!aktifLoop) return
        const list = semuaSesi ?? []

        // Filter berdasarkan kelas (null = semua kelas)
        const kelasSiswa = preview ? null : profilKelas
        const kandidat = list.find((s) => {
          if (preview) return s.status === 'aktif'
          if (s.kelas === null) return s.status === 'aktif'
          if (s.kelas) return s.kelas === kelasSiswa && s.status === 'aktif'
          return false
        })

        if (kandidat) {
          if (sesiIdTerakhirDibuka && sesiIdTerakhirDibuka !== kandidat.id) {
            setAdaSesiBaru(true)
          }
          const prevRef = refSesiAktif.current
          if (!prevRef || prevRef.id !== kandidat.id || prevRef.status !== kandidat.status) {
            setSesiAktif(kandidat)
          }
          refSesiAktif.current = kandidat
          setSesiIdTerakhirDibuka(kandidat.id)
          setMemuatSesi(false)
          return
        }

        // Tidak ada sesi aktif untuk kelas ini: cari sesi terakhir (ditutup) untuk tampilkan hasil, atau draft terbaru untuk layar tunggu
        const terakhirDitutup = list.find((s) => {
          if (s.kelas && preview) return s.status === 'ditutup'
          if (s.kelas === null) return s.status === 'ditutup'
          return s.kelas === kelasSiswa && s.status === 'ditutup'
        })
        const draftTerbaru = list.find((s) => {
          if (s.kelas && preview) return s.status === 'draft'
          if (s.kelas === null) return s.status === 'draft'
          return s.kelas === kelasSiswa && s.status === 'draft'
        })

        const target = terakhirDitutup || draftTerbaru || null
        if (target) {
          const prevRef2 = refSesiAktif.current
          if (!prevRef2 || prevRef2.id !== target.id || prevRef2.status !== target.status) {
            setSesiAktif(target)
          }
          refSesiAktif.current = target
          setSesiIdTerakhirDibuka(target.id)
          setSesiDitutup(target.status === 'ditutup')
        } else {
          refSesiAktif.current = null
          setSesiAktif(null)
        }
        setMemuatSesi(false)
      } catch (err) {
        if (!aktifLoop) return
        console.warn('Gagal memuat sesi:', err)
        setMemuatSesi(false)
      }
    }

    void muatSesi()
    const interval = setInterval(muatSesi, 5000)
    return () => { aktifLoop = false; clearInterval(interval) }
  }, [supabase, userId, preview, profilKelas])

  // Ketika sesiAktif berubah (id saja), siapkan soal dan muat hasil
  useEffect(() => {
    if (!sesiAktif) {
      refSesiDiproses.current = null
      setSOAL_OBJEKTIF([])
      setSOAL_ESSAY([])
      return
    }

    if (refSesiDiproses.current === sesiAktif.id) {
      // Sesi yang sama (hanya polling): jangan reset jawaban.
      return
    }
    refSesiDiproses.current = sesiAktif.id

    const soalSesi = soalDariSesi(sesiAktif)
    const obj = []
    const ess = []
    soalSesi.forEach((baris) => {
      if (baris.jenis === 'objektif') obj.push(baris.data)
      else ess.push(baris.data)
    })
    setSOAL_OBJEKTIF(obj.filter(Boolean))
    setSOAL_ESSAY(ess.filter(Boolean))

    if (preview || !supabase || !userId) {
      setSudahKirim(false)
      setPilihan({})
      setEssay({})
      setHasilEssay({})
      setHasilTersimpan(null)
      setMemuatHasil(false)
      return
    }

    let aktif = true
    setMemuatHasil(true)
    setPesanGalat('')

    const ambilHasil = async () => {
      const kolomBaru =
        'user_id,sesi_id,kelas,soal_snapshot,jawaban_objektif,jawaban_essay,hasil_essay,benar_objektif,total_objektif,nilai_objektif,nilai_essay,nilai_akhir,poin_didapat,poin_maks,rincian_poin,dikumpulkan_pada'
      const kolomLama =
        'user_id,jawaban_objektif,jawaban_essay,hasil_essay,benar_objektif,total_objektif,nilai_objektif,nilai_essay,nilai_akhir,dikumpulkan_pada'

      let respons = await supabase
        .from('hasil_latihan')
        .select(kolomBaru)
        .eq('sesi_id', sesiAktif.id)
        .eq('user_id', userId)
        .maybeSingle()
      if (respons.error && /poin_didapat|poin_maks|rincian_poin/.test(respons.error.message ?? '')) {
        respons = await supabase
          .from('hasil_latihan')
          .select(kolomLama)
          .eq('sesi_id', sesiAktif.id)
          .eq('user_id', userId)
          .maybeSingle()
      }
      if (!aktif) return
      if (respons.error) console.warn('Gagal memuat hasil latihan:', respons.error)
      const data = respons.data
      if (data) {
        setPilihan(data.jawaban_objektif ?? {})
        setEssay(data.jawaban_essay ?? {})
        setHasilEssay(data.hasil_essay ?? {})
        setHasilTersimpan(data)
        setSudahKirim(true)
      } else {
        setPilihan({})
        setEssay({})
        setHasilEssay({})
        setHasilTersimpan(null)
        setSudahKirim(false)
      }
      setMemuatHasil(false)
    }

    void ambilHasil().catch((err) => {
      if (!aktif) return
      console.warn('Gagal memuat hasil latihan:', err)
      setMemuatHasil(false)
    })

    return () => { aktif = false }
  }, [sesiAktif, preview, userId, supabase])

  const benar = SOAL_OBJEKTIF.filter((s) => pilihan[s.id] === s.jawaban).length
  const skorTampil = hasilTersimpan ? labelSkorAkhir(hasilTersimpan) : '—'
  const tanggalKumpul = waktuKumpul(hasilTersimpan?.dikumpulkan_pada)
  const essaySiap = SOAL_ESSAY.filter((s) => (essay[s.id] ?? '').trim().length >= 10).length

  const kumpulkan = async () => {
    if (menilai || sudahKirim || memuatHasil) return
    if (!sesiAktif || sesiAktif.status !== 'aktif') {
      setPesanGalat('Sesi belum aktif atau sudah ditutup. Muat ulang halaman.')
      return
    }

    setMenilai(true)
    setPesanGalat('')

    try {
      const hasil = {}
      for (const soal of SOAL_ESSAY) {
        const jawaban = (essay[soal.id] ?? '').trim()
        if (jawaban.length < 10) continue

        const lokal = periksaEssay(jawaban, soal)
        let nilai = { ...lokal, sumber: 'lokal' }
        try {
          nilai = gabungNilai(lokal, await nilaiEssay(soal, jawaban, lokal))
        } catch {
          // Offline atau Edge Function gagal: pakai rubrik lokal.
        }
        hasil[soal.id] = nilai
      }

      const penilaian = hitungPenilaian({
        soalObjektif: SOAL_OBJEKTIF,
        soalEssay: SOAL_ESSAY,
        jawabanObjektif: pilihan,
        hasilEssay: hasil,
      })

      const dataHasil = {
        user_id: userId,
        sesi_id: sesiAktif.id,
        kelas: sesiAktif.kelas ?? profilKelas ?? null,
        soal_snapshot: soalDariSesi(sesiAktif),
        jawaban_objektif: pilihan,
        jawaban_essay: essay,
        hasil_essay: hasil,
        benar_objektif: benar,
        total_objektif: SOAL_OBJEKTIF.length,
        nilai_objektif: penilaian.nilaiObjektif,
        nilai_essay: penilaian.nilaiEssay,
        nilai_akhir: penilaian.poinDidapat,
        poin_didapat: penilaian.poinDidapat,
        poin_maks: penilaian.poinMaks,
        rincian_poin: penilaian.rincian,
      }

      if (!preview) {
        if (!supabase || !userId) throw new Error('Sesi login tidak valid.')
        const { error } = await supabase.from('hasil_latihan').insert(dataHasil)
        if (error) {
          if (error.code === '23505') {
            setSudahKirim(true)
            setPesanGalat('Kamu sudah mengumpulkan jawaban. Muat ulang halaman untuk melihat hasil.')
            return
          }
          throw error
        }
      }

      setHasilEssay(hasil)
      setHasilTersimpan({ ...dataHasil, dikumpulkan_pada: new Date().toISOString() })
      setSudahKirim(true)
      catatSoal(Object.keys(pilihan).length + Object.keys(hasil).length)
      if (penilaian.poinObjektifMaks) {
        simpanSkor({
          skor: penilaian.poinObjektif,
          total: penilaian.poinObjektifMaks,
          jenis: 'objektif',
        })
      }
      for (const soal of SOAL_ESSAY) {
        const rincian = penilaian.rincian.essay[soal.id]
        if (rincian && rincian.skor !== null) {
          simpanSkor({
            skor: rincian.didapat,
            total: rincian.poin,
            jenis: 'essay',
            topik: soal.topik,
          })
        }
      }
    } catch (err) {
      const pesan = String(err?.message ?? '')
      setPesanGalat(
        /poin_didapat|poin_maks|rincian_poin/.test(pesan)
          ? 'Kolom poin hasil latihan belum ada di Supabase. Jalankan schema.sql terbaru, lalu coba lagi.'
          : err.message ?? 'Gagal menyimpan jawaban. Coba lagi.',
      )
    } finally {
      setMenilai(false)
    }
  }

  const ulangi = () => {
    if (!preview) return
    setPilihan({})
    setEssay({})
    setHasilEssay({})
    setHasilTersimpan(null)
    setSudahKirim(false)
    setPesanGalat('')
  }

  const tanyaSoal = (soal) => {
    setKonteksAi({
      teks: `Sedang mengerjakan soal: ${soal.pertanyaan}`,
      mode: 'latihan',
      soalAktif: soal,
      sudahKirim,
    })
    setAiBuka(true)
  }

  const cegahSalin = (event) => event.preventDefault()

  const semuaSoal = [
    ...SOAL_OBJEKTIF.map((s) => ({ id: s.id, jenis: 'objektif', data: s })),
    ...SOAL_ESSAY.map((s) => ({ id: s.id, jenis: 'essay', data: s })),
  ]

  const sesiStatus = sesiAktif?.status
  const sesiBelumMulai = sesiStatus === 'draft'

  return (
    <div>
      <PageHeader
        kicker="Uji Pemahamanmu"
        judul="Latihan Soal"
        deskripsi="Kerjakan soal pilihan ganda dan essay sekali saja per sesi. Soal tidak dapat disalin, dan jawaban essay harus ditulis sendiri."
        icon={ClipboardList}
        aksi={<Badge tone="biru">{SOAL_OBJEKTIF.length} objektif · {SOAL_ESSAY.length} essay</Badge>}
      />

      {sesiAktif && adaSesiBaru && sesiStatus === 'aktif' && (
        <div className="mb-5 rounded-xl bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-800">
          Ada sesi baru dari guru. Halaman ini dimuat ulang otomatis.
        </div>
      )}

      {sesiAktif && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div>
            <p className="text-sm font-extrabold text-navy-900">{sesiAktif.nama}</p>
            <p className="text-[11px] text-slate-500">
              {sesiAktif.kelas ? `Kelas ${sesiAktif.kelas}` : 'Semua kelas'}
              {sesiAktif.poin_maks ? ` · ${sesiAktif.poin_maks} poin maks` : ''}
            </p>
          </div>
          <div className="ml-auto">{statusSesiBadge(sesiStatus)}</div>
        </div>
      )}

      {memuatSesi || memuatHasil ? (
        <Card className="p-8 text-center text-sm text-slate-500">Memuat sesi dan status pengerjaan…</Card>
      ) : sesiBelumMulai ? (
        <Card className="p-8 text-center">
          <Clock size={28} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-navy-800">Menunggu guru memulai sesi</p>
          <p className="mt-1 text-xs text-slate-500">
            Guru belum memulai sesi. Halaman ini akan terbarui otomatis begitu sesi aktif.
          </p>
          <div className="mt-4">
            <Tombol onClick={() => window.location.reload()} variant="sekunder" icon={RotateCcw}>Muat Ulang</Tombol>
          </div>
        </Card>
      ) : sesiAktif && sesiStatus === 'ditutup' && !sudahKirim ? (
        <Card className="p-8 text-center">
          <ClipboardList size={28} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-navy-800">Sesi sudah ditutup</p>
          <p className="mt-1 text-xs text-slate-500">
            Guru menutup sesi ini. Kamu tidak bisa mengumpulkan jawaban lagi.
          </p>
        </Card>
      ) : SOAL_OBJEKTIF.length === 0 && SOAL_ESSAY.length === 0 ? (
        <Card className="p-8 text-center">
          <ClipboardList size={28} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-bold text-navy-800">Belum ada soal</p>
          <p className="mt-1 text-xs text-slate-500">
            Admin belum menambah soal di sesi ini. Latihan akan muncul setelah soal tersedia.
          </p>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white px-5 py-4">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Bagian A · Pilihan Ganda & Perhitungan</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Pilih satu jawaban untuk setiap soal.</p>
              </div>
              {sudahKirim && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold text-slate-600">Skor akhir: <b className="text-lg text-brand-600">{skorTampil}</b></span>
                  {tanggalKumpul && <span className="text-[10px] text-slate-400">Dikumpulkan {tanggalKumpul}</span>}
                  {preview && (
                    <button
                      onClick={ulangi}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200"
                    >
                      <RotateCcw size={13} /> Ulangi
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {SOAL_OBJEKTIF.map((s, i) => {
                const dipilih = pilihan[s.id]
                const jawabBenar = dipilih === s.jawaban
                const poin = Number(s.poin) > 0 ? Math.round(Number(s.poin)) : 1
                return (
                  <div key={s.id} className="p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-700">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={s.tipe === 'hitung' ? 'kuning' : 'biru'}>
                            {s.tipe === 'hitung' ? 'Perhitungan' : 'Konsep'}
                          </Badge>
                          <Badge tone="abu">{poin} poin</Badge>
                          {sudahKirim && (
                            dipilih === undefined
                              ? <Badge tone="abu">Tidak dijawab</Badge>
                              : jawabBenar
                                ? <Badge tone="hijau"><Check size={12} /> Benar</Badge>
                                : <Badge tone="merah"><X size={12} /> Kurang tepat</Badge>
                          )}
                        </div>
                        <p
                          className="mt-2 select-none text-sm font-semibold leading-relaxed text-navy-800"
                          onCopy={cegahSalin}
                          onCut={cegahSalin}
                          onContextMenu={cegahSalin}
                        >
                          {s.pertanyaan}
                        </p>

                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                          {s.pilihan.map((pil, idx) => {
                            const gaya = sudahKirim
                              ? idx === s.jawaban
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                : idx === dipilih
                                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                                  : 'border-slate-200 text-slate-400'
                              : dipilih === idx
                                ? 'border-brand-500 bg-brand-50 text-brand-900 ring-2 ring-brand-100'
                                : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                            return (
                              <button
                                key={idx}
                                disabled={sudahKirim || sesiStatus !== 'aktif'}
                                onClick={() => setPilihan((prev) => ({ ...prev, [s.id]: idx }))}
                                className={`flex select-none items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold leading-relaxed transition disabled:cursor-not-allowed ${gaya}`}
                              >
                                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${dipilih === idx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span className="flex-1">{pil}</span>
                                {sudahKirim && idx === s.jawaban && <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />}
                                {sudahKirim && idx === dipilih && idx !== s.jawaban && <XCircle size={15} className="shrink-0 text-rose-600" />}
                              </button>
                            )
                          })}
                        </div>

                        {sudahKirim && (
                          <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-900">
                            <Lightbulb size={15} className="mt-0.5 shrink-0" />
                            <p><b>Pembahasan:</b> {s.pembahasan}</p>
                          </div>
                        )}

                        {sudahKirim && (
                          <button onClick={() => tanyaSoal(s)} className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:text-brand-800">
                            <Bot size={13} /> Minta petunjuk dari AI
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
              <p className="text-[11px] text-slate-500">
                {Object.keys(pilihan).length} dari {SOAL_OBJEKTIF.length} soal dijawab
              </p>
            </div>
          </Card>

          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-navy-900">Bagian B · Soal Essay</h2>
                <p className="text-sm text-slate-500">Tulis penjelasan dengan kalimatmu sendiri. Paste dinonaktifkan. Semua essay dinilai setelah kamu mengumpulkan.</p>
              </div>
              <button onClick={() => {
                setKonteksAi({
                  teks: 'Sedang mengerjakan soal essay gelombang elektromagnetik.',
                  mode: 'latihan',
                  soalAktif: SOAL_ESSAY[0] ?? null,
                  sudahKirim,
                })
                setAiBuka(true)
              }} className={`inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-brand-700 ring-1 ring-brand-200 ${sudahKirim ? '' : 'hidden'}`}>
                <Bot size={15} /> Tanya AI dulu
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {SOAL_ESSAY.map((s, i) => (
                <Card
                  key={s.id}
                  className={`flex flex-col p-5 ${SOAL_ESSAY.length % 2 === 1 && i === SOAL_ESSAY.length - 1 ? 'lg:col-span-2' : ''}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="ungu" className="bg-violet-50">Essay {i + 1}</Badge>
                    <Badge tone="abu">{Number(s.poin) > 0 ? Math.round(Number(s.poin)) : 1} poin</Badge>
                    {s.topik && <Badge tone="abu">{s.topik}</Badge>}
                  </div>
                  <p
                    className="mt-3 select-none text-sm font-semibold leading-relaxed text-navy-800"
                    onCopy={cegahSalin}
                    onCut={cegahSalin}
                    onContextMenu={cegahSalin}
                  >
                    {s.pertanyaan}
                  </p>
                  <textarea
                    value={essay[s.id] ?? ''}
                    onChange={(e) => setEssay((prev) => ({ ...prev, [s.id]: e.target.value }))}
                    onPaste={cegahSalin}
                    onDrop={cegahSalin}
                    disabled={sudahKirim || sesiStatus !== 'aktif'}
                    rows={7}
                    placeholder="Tulis jawabanmu sendiri di sini. Jelaskan dengan kalimat lengkap..."
                    className="mt-4 w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-navy-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-70"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">{(essay[s.id] ?? '').trim().length} karakter</span>
                    <span className="text-[11px] text-slate-400">{(essay[s.id] ?? '').trim().length < 10 ? 'Minimal 10 karakter untuk dinilai' : 'Siap dinilai'}</span>
                  </div>

                  {sudahKirim && (
                    hasilEssay[s.id] ? (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-navy-900">Ringkasan penilaian</p>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={toneSkor(hasilEssay[s.id].skor)}>
                              {hasilEssay[s.id].skor}/100 · {hasilEssay[s.id].grade}
                            </Badge>
                            <Badge tone={hasilEssay[s.id].sumber === 'gemini' ? 'cyan' : 'abu'}>
                              {hasilEssay[s.id].sumber === 'gemini' ? 'Dinilai Gemini' : 'Rubrik lokal'}
                            </Badge>
                          </div>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-slate-600 whitespace-pre-line">{hasilEssay[s.id].penjelasan}</p>
                        {hasilEssay[s.id].contohJawaban && (
                          <div className="mt-3 rounded-xl bg-brand-50 p-3">
                            <p className="text-[11px] font-extrabold text-navy-900">Jawaban ideal</p>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{hasilEssay[s.id].contohJawaban}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
                        Essay ini tidak dinilai karena jawabannya kosong atau kurang dari 10 karakter.
                      </p>
                    )
                  )}
                </Card>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4">
              <div>
                <p className="text-[11px] text-slate-500">
                  {Object.keys(pilihan).length}/{SOAL_OBJEKTIF.length} PG dijawab · {essaySiap}/{SOAL_ESSAY.length} essay siap dinilai
                </p>
                {sudahKirim && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Skor akhir: <b className="text-brand-700">{skorTampil}</b>
                  </p>
                )}
                {pesanGalat && <p className="mt-1 text-[11px] font-semibold text-rose-600">{pesanGalat}</p>}
              </div>
              {!sudahKirim ? (
                <Tombol onClick={kumpulkan} disabled={menilai || memuatHasil || sesiStatus !== 'aktif'} icon={menilai ? undefined : CheckCircle2}>
                  {menilai ? (
                    <span className="inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin" /> Menilai jawaban…</span>
                  ) : (
                    'Kumpulkan Semua Jawaban'
                  )}
                </Tombol>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {preview && <Tombol onClick={ulangi} variant="sekunder" icon={RotateCcw}>Ulangi</Tombol>}
                  <Tombol to="/progress" icon={ArrowRight}>Lihat Progress</Tombol>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {menilai && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="flex flex-col items-center gap-4 p-8">
            <Loader2 size={40} className="animate-spin text-brand-600" />
            <p className="text-sm font-bold text-navy-900">Sedang menilai jawabanmu...</p>
          </Card>
        </div>
      )}

      <AiDrawer
        buka={aiBuka}
        tutup={() => setAiBuka(false)}
        konteks={{ ...konteksAi, soal: semuaSoal }}
        judul="Tutor AI · Bantuan Soal"
      />
    </div>
  )
}
