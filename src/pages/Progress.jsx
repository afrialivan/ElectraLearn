import { ChartNoAxesCombined, Clock3, RotateCcw, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import RiwayatAktivitas from '../components/RiwayatAktivitas'
import { Badge, Card, PageHeader, ProgressBar } from '../components/ui'
import { usePreview } from '../lib/previewContext'
import { useProgress } from '../lib/progress'
import { hitungNilaiSkor, skorLatihan } from '../lib/skor'

function tanggalSingkat(iso) {
  if (!iso) return ''
  const tanggal = new Date(iso)
  if (Number.isNaN(tanggal.getTime())) return ''
  return tanggal.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function labelJenis(jenis) {
  if (jenis === 'objektif') return 'Latihan objektif (data lama)'
  return 'Latihan'
}

export default function Progress() {
  const {
    persentase,
    materiDibaca,
    totalMateri,
    simulasiDipakai,
    soalDikerjakan,
    skor,
    aktivitas,
    resetProgress,
  } = useProgress()
  const { preview } = usePreview()

  const daftarSkor = skorLatihan(skor)
  const grafik = daftarSkor.slice(-8).map((s, i) => ({
    nilai: hitungNilaiSkor(s),
    label: s.jenis === 'objektif' ? 'Ob' : 'Lt',
    id: s.waktu ?? `skor-${i}`,
    waktu: s.waktu,
    judul: `${labelJenis(s.jenis)}${s.sesi ? ` · ${s.sesi}` : ''}`,
  }))
  const rata = grafik.length
    ? Math.round(grafik.reduce((jumlah, g) => jumlah + g.nilai, 0) / grafik.length)
    : null
  const adaData = materiDibaca.length > 0
    || simulasiDipakai > 0
    || soalDikerjakan > 0
    || daftarSkor.length > 0
    || aktivitas.length > 0

  const reset = () => {
    if (window.confirm('Reset seluruh progres belajarmu? Tindakan ini tidak bisa dibatalkan.')) {
      resetProgress()
    }
  }

  return (
    <div>
      <PageHeader
        kicker="Catatan Belajarmu"
        judul="Progress Belajar"
        deskripsi="Materi, latihan, dan skor yang sudah kamu kumpulkan."
        icon={ChartNoAxesCombined}
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 bg-navy-900 px-6 py-5 text-white">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/15 text-cyan-300">
                <Trophy size={21} />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-200">
                  Progress keseluruhan
                </p>
                <p className="mt-0.5 text-xl font-extrabold">{persentase.keseluruhan}% tercapai</p>
              </div>
            </div>
            <div className="space-y-5 p-6">
              <ProgressBar
                nilai={persentase.materi}
                label="Materi"
                sublabel={`${materiDibaca.length} dari ${totalMateri} submateri`}
              />
              <ProgressBar
                nilai={persentase.simulasi}
                label="Simulasi"
                sublabel={`${simulasiDipakai} dari target 3 kali penggunaan`}
                warna="cyan"
              />
              <ProgressBar
                nilai={persentase.latihan}
                label="Latihan soal"
                sublabel={`${soalDikerjakan} soal dari target 8`}
                warna="ungu"
              />
              <ProgressBar
                nilai={persentase.essay}
                label="Nilai essay"
                sublabel={persentase.essay ? 'Sudah ada nilai essay' : 'Belum ada nilai essay'}
                warna="hijau"
              />
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] leading-relaxed text-slate-500">
                Persentase keseluruhan adalah rata-rata dari empat komponen di atas. Simulasi dan latihan dihitung sampai targetnya.
              </p>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Grafik skor</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Delapan penilaian terakhir · Lt = latihan, Ob = data lama
                </p>
              </div>
              {rata != null && <Badge tone="biru">Rata-rata {rata}</Badge>}
            </div>

            {grafik.length ? (
              <>
                <div className="mt-6 flex h-44 items-end gap-3 border-b border-slate-200 px-2">
                  {grafik.map((g, i) => (
                    <div
                      key={`${g.id}-${i}`}
                      className="flex flex-1 flex-col items-center justify-end gap-2"
                      title={`${g.judul}${g.waktu ? ` · ${tanggalSingkat(g.waktu)}` : ''} · Nilai ${g.nilai}`}
                    >
                      <span className="text-[10px] font-extrabold text-brand-700">{g.nilai}</span>
                      <div
                        className={`w-full max-w-10 rounded-t-lg transition-all duration-500 ${
                          g.nilai >= 75 ? 'bg-brand-500' : g.nilai >= 50 ? 'bg-cyan-400' : 'bg-amber-300'
                        }`}
                        style={{ height: `${Math.max(6, g.nilai)}%` }}
                      />
                      <span className="text-[9px] font-bold text-slate-400">{g.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] text-slate-400">
                    Arahkan kursor ke batang untuk melihat tanggal dan jenis penilaian.
                  </p>
                  <Link to="/latihan" className="text-xs font-extrabold text-brand-600 hover:text-brand-800">
                    Kerjakan latihan →
                  </Link>
                </div>
              </>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
                <p className="text-xs text-slate-500">
                  Belum ada skor. Kerjakan latihan soal untuk mulai mengisi grafik ini.
                </p>
                <Link
                  to="/latihan"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
                >
                  Kerjakan latihan
                </Link>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Clock3 size={17} className="text-brand-600" />
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Riwayat aktivitas</h2>
                <p className="text-[11px] text-slate-500">Delapan aktivitas terakhir</p>
              </div>
            </div>
            <div className="mt-5">
              <RiwayatAktivitas aktivitas={aktivitas} batas={8} />
            </div>
          </Card>

          {adaData && !preview && (
            <Card className="border-rose-100 bg-rose-50/50 p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
                  <RotateCcw size={17} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-navy-900">Reset progres</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Menghapus catatan materi, simulasi, soal, skor, dan riwayat aktivitas. Tindakan ini tidak bisa dibatalkan.
                  </p>
                  <button
                    onClick={reset}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50"
                  >
                    <RotateCcw size={13} /> Reset semua progres
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
