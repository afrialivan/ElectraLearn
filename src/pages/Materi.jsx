import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  HeartHandshake,
  Lightbulb,
  Palette,
  PenLine,
  Radio,
  Sigma,
  Sparkles,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useMateri } from '../lib/materiContext'
import { useProgress } from '../lib/progress'
import { AiDrawer } from '../components/AiChat'
import GambarMateri from '../components/GambarMateri'
import { Badge, Card, PageHeader, Tombol } from '../components/ui'

const ICON = {
  sparkles: Sparkles,
  zap: Zap,
  activity: Activity,
  sigma: Sigma,
  palette: Palette,
  radio: Radio,
  'heart-handshake': HeartHandshake,
  'triangle-alert': TriangleAlert,
}

function KotakVisual({ children, keterangan }) {
  return (
    <div className="overflow-hidden rounded-xl border border-brand-100 bg-gradient-to-b from-brand-50/70 to-white">
      <div className="p-3">{children}</div>
      <p className="border-t border-brand-100 bg-white/70 px-3 py-2 text-center text-[10px] font-semibold text-brand-700">
        {keterangan}
      </p>
    </div>
  )
}

function MateriVisual({ type }) {
  if (type === 'rumus') {
    return (
      <KotakVisual keterangan="Rumus utama gelombang elektromagnetik">
        <div className="flex flex-wrap items-center justify-center gap-3 py-6 text-center">
          <span className="rounded-xl bg-white px-4 py-3 text-xl font-extrabold text-brand-600 shadow-sm ring-1 ring-brand-100">c</span>
          <span className="text-2xl font-extrabold text-navy-900">=</span>
          <span className="rounded-xl bg-white px-4 py-3 text-xl font-extrabold text-cyan-600 shadow-sm ring-1 ring-brand-100">f</span>
          <span className="text-2xl font-extrabold text-navy-900">×</span>
          <span className="rounded-xl bg-white px-4 py-3 text-xl font-extrabold text-violet-600 shadow-sm ring-1 ring-brand-100">λ</span>
        </div>
      </KotakVisual>
    )
  }

  if (type === 'spektrum') {
    const warna = ['#38BDF8', '#22D3EE', '#FB923C', '#FBBF24', '#A78BFA', '#818CF8', '#FB7185']
    return (
      <KotakVisual keterangan="Frekuensi meningkat dari kiri ke kanan">
        <div className="space-y-2 py-4">
          <div className="flex h-8 overflow-hidden rounded-lg">
            {warna.map((w) => <div key={w} className="flex-1" style={{ background: w }} />)}
          </div>
          <div className="flex justify-between text-[9px] font-bold text-slate-500">
            <span>Radio</span><span>Cahaya</span><span>Gamma</span>
          </div>
        </div>
      </KotakVisual>
    )
  }

  if (type === 'sumber') {
    return (
      <KotakVisual keterangan="Sumber alami dan buatan">
        <div className="grid grid-cols-2 gap-2 py-3 text-center text-[11px] font-bold">
          <div className="rounded-lg bg-amber-50 p-3 text-amber-700">☀ Matahari</div>
          <div className="rounded-lg bg-brand-50 p-3 text-brand-700">◉ Antena</div>
          <div className="rounded-lg bg-cyan-50 p-3 text-cyan-700">✦ Atom</div>
          <div className="rounded-lg bg-violet-50 p-3 text-violet-700">⌁ Tabung sinar-X</div>
        </div>
      </KotakVisual>
    )
  }

  if (type === 'manfaat') {
    const items = [
      ['📡', 'Komunikasi'], ['❤', 'Kesehatan'], ['🍽', 'Memasak'], ['🧭', 'Navigasi'],
    ]
    return (
      <KotakVisual keterangan="Gelombang elektromagnetik di sekitar kita">
        <div className="grid grid-cols-2 gap-2 py-3">
          {items.map(([emoji, tulisan]) => (
            <div key={tulisan} className="rounded-lg bg-white p-3 text-center text-[11px] font-bold text-navy-800 shadow-sm ring-1 ring-slate-100">
              <span className="text-xl">{emoji}</span><p className="mt-1">{tulisan}</p>
            </div>
          ))}
        </div>
      </KotakVisual>
    )
  }

  if (type === 'bahaya') {
    return (
      <KotakVisual keterangan="Pahami risikonya, gunakan dengan bijak">
        <div className="flex items-center gap-4 py-5">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-500"><TriangleAlert size={32} /></span>
          <p className="text-[11px] leading-relaxed text-slate-600">
            Frekuensi tinggi ≈ energi besar. Batasi paparan, perbesar jarak, dan gunakan perisai.
          </p>
        </div>
      </KotakVisual>
    )
  }

  if (type === 'pembentukan') {
    return (
      <KotakVisual keterangan="Muatan bergetar → medan berubah → gelombang merambat">
        <svg viewBox="0 0 300 150" className="w-full">
          <circle cx="55" cy="75" r="18" fill="#0A69C4" />
          <text x="55" y="81" textAnchor="middle" fontSize="20" fontWeight="800" fill="white">+</text>
          <path d="M 55 50 C 20 30, 20 10, 55 8" fill="none" stroke="#22D3EE" strokeWidth="3" markerEnd="url(#panahM)" />
          <defs><marker id="panahM" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#22D3EE" /></marker></defs>
          {[28, 48, 68].map((r) => <ellipse key={r} cx="55" cy="75" rx={r} ry={r * 0.55} fill="none" stroke="#7CCBFC" strokeWidth="2" opacity={0.9 - r / 110} />)}
          <path d="M 120 75 Q 145 40 170 75 T 220 75 T 270 75" fill="none" stroke="#0A69C4" strokeWidth="3" />
          <text x="195" y="125" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0A69C4">gelombang merambat →</text>
        </svg>
      </KotakVisual>
    )
  }

  // definisi & karakteristik
  return (
    <KotakVisual keterangan={type === 'definisi' ? 'Medan listrik ⟂ medan magnet ⟂ arah rambat' : 'Gelombang transversal dengan panjang gelombang λ'}>
      <svg viewBox="0 0 300 150" className="w-full">
        <line x1="10" y1="75" x2="290" y2="75" stroke="#CBD5E1" strokeDasharray="5 5" />
        <path d="M 10 75 Q 26 30 42 75 T 74 75 T 106 75 T 138 75 T 170 75 T 202 75 T 234 75 T 266 75 T 298 75" fill="none" stroke="#0A69C4" strokeWidth="3" />
        <path d="M 10 75 Q 26 105 42 75 T 74 75 T 106 75 T 138 75 T 170 75 T 202 75 T 234 75 T 266 75 T 298 75" fill="none" stroke="#22D3EE" strokeWidth="3" strokeDasharray="6 4" />
        <text x="14" y="24" fontSize="11" fontWeight="800" fill="#0A69C4">E</text>
        <text x="14" y="122" fontSize="11" fontWeight="800" fill="#22D3EE">B</text>
        <line x1="42" y1="140" x2="106" y2="140" stroke="#0B1F3A" strokeWidth="1.5" />
        <text x="74" y="135" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0B1F3A">λ</text>
      </svg>
    </KotakVisual>
  )
}

export default function Materi() {
  const [params] = useSearchParams()
  const bukaId = params.get('buka')
  const { daftarMateri, totalMateri } = useMateri()
  const [aktif, setAktif] = useState(() => {
    const indeks = daftarMateri.findIndex((m) => m.id === bukaId)
    return indeks >= 0 ? indeks : 0
  })
  const [aiBuka, setAiBuka] = useState(false)
  const { tandaiMateri, materiDibaca } = useProgress()
  const materi = daftarMateri[aktif] ?? daftarMateri[0]
  const IconMateri = ICON[materi.ikon] ?? BookOpen

  useEffect(() => {
    tandaiMateri(materi.id, materi.judul)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materi.id])

  return (
    <div>
      <PageHeader
        kicker="Materi Bertahap"
        judul="Gelombang Elektromagnetik"
        deskripsi={`Pelajari ${totalMateri} submateri satu per satu. Buka bagian yang belum kamu pahami, lalu tanya AI kapan saja jika ada konsep yang membingungkan.`}
        icon={BookOpen}
        aksi={
          <>
            <Tombol to="/kelola-materi" variant="sekunder" icon={PenLine}>Kelola Materi</Tombol>
            <Tombol onClick={() => setAiBuka(true)} variant="gelap" icon={Bot}>Tanya AI</Tombol>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-3">
            <p className="px-2 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
              Daftar Submateri
            </p>
            <div className="space-y-1">
              {daftarMateri.map((m, i) => {
                const Icon = ICON[m.ikon] ?? BookOpen
                const sudah = materiDibaca.includes(m.id)
                return (
                  <button
                    key={m.id}
                    onClick={() => setAktif(i)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                      i === aktif ? 'bg-brand-600 text-white shadow-md' : 'text-slate-600 hover:bg-brand-50'
                    }`}
                  >
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] ${i === aktif ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {sudah && i !== aktif ? <Check size={14} /> : String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">{m.judul}</span>
                    <Icon size={14} className={i === aktif ? 'text-cyan-200' : 'text-slate-300'} />
                  </button>
                )
              })}
            </div>
          </Card>
          <p className="mt-3 px-2 text-[11px] text-slate-500">
            {materiDibaca.length} dari {totalMateri} submateri telah dibaca.
          </p>
        </div>

        <div className="space-y-5 animasi-muncul" key={materi.id}>
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white px-5 py-4 sm:px-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/20">
                <IconMateri size={21} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">
                  Submateri {aktif + 1} dari {totalMateri}
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-navy-900 sm:text-xl">{materi.judul}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {materi.kustom && <Badge tone="ungu"><PenLine size={12} /> Materi tambahan</Badge>}
                {materi.diubah && <Badge tone="kuning"><PenLine size={12} /> Diedit</Badge>}
                <Badge tone="cyan"><Check size={12} /> Sudah dibaca</Badge>
              </div>
            </div>

            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.6fr_1fr]">
              <div>
                <div className="rounded-xl border-l-4 border-cyan-400 bg-cyan-50/60 px-4 py-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700">Inti materi</p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-navy-800">{materi.ringkasan}</p>
                </div>

                <div className="mt-5 space-y-3">
                  {materi.paragraf.map((p, i) => (
                    <p key={i} className="text-sm leading-[1.8] text-slate-600">{p}</p>
                  ))}
                </div>

                <div className="mt-6">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-navy-900">
                    <Lightbulb size={16} className="text-amber-500" /> Poin penting
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {materi.poin.map((poin) => (
                      <div key={poin.judul} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-xs font-extrabold text-brand-700">{poin.judul}</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{poin.isi}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {materi.gambar?.length > 0 && (
                  <div className="space-y-3">
                    {materi.gambar.map((gambar, i) => (
                      <GambarMateri key={gambar.id ?? gambar.src ?? i} gambar={gambar} judul={materi.judul} />
                    ))}
                  </div>
                )}
                {materi.visual !== 'gambar' && <MateriVisual type={materi.visual} />}
                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-2 text-xs font-extrabold text-navy-900">Contoh di sekitarmu</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {materi.contoh.map((c) => <Badge key={c} tone="abu">{c}</Badge>)}
                  </div>
                </div>
                <button
                  onClick={() => setAiBuka(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-navy-800"
                >
                  <Bot size={16} className="text-cyan-300" /> Tanya AI tentang materi ini
                </button>
                <Tombol to={`/kelola-materi?edit=${materi.id}`} variant="sekunder" icon={PenLine} className="w-full">
                  Edit materi ini
                </Tombol>
              </div>
            </div>
          </Card>

          <div className="flex items-center justify-between gap-3">
            <Tombol
              variant="sekunder"
              icon={ArrowLeft}
              onClick={() => setAktif((a) => Math.max(0, a - 1))}
              className={aktif === 0 ? 'pointer-events-none opacity-40' : ''}
            >
              Sebelumnya
            </Tombol>
            <span className="text-xs font-bold text-slate-400">{aktif + 1} / {totalMateri}</span>
            <Tombol
              icon={ArrowRight}
              onClick={() => setAktif((a) => Math.min(totalMateri - 1, a + 1))}
              className={aktif === totalMateri - 1 ? 'pointer-events-none opacity-40' : ''}
            >
              Berikutnya
            </Tombol>
          </div>
        </div>
      </div>

      <AiDrawer
        buka={aiBuka}
        tutup={() => setAiBuka(false)}
        konteks={{
          teks: `Sedang mempelajari materi: ${materi.judul}.`,
          materi: {
            judul: materi.judul,
            ringkasan: materi.ringkasan,
            paragraf: materi.paragraf ?? [],
            poin: materi.poin ?? [],
            contoh: materi.contoh ?? [],
          },
        }}
      />
    </div>
  )
}
