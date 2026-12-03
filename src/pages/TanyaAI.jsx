import { Bot, Lightbulb, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react'
import { AiChat } from '../components/AiChat'
import { usePengetahuan } from '../lib/pengetahuan'
import { Card, PageHeader } from '../components/ui'

const PANDUAN = [
  { icon: Lightbulb, judul: 'Menjelaskan konsep', desc: 'Definisi, pembentukan, karakteristik, dan rumus dijelaskan dari dasar.' },
  { icon: MessageCircle, judul: 'Contoh & analogi', desc: 'Setiap penjelasan dilengkapi contoh dari kehidupan sehari-hari.' },
  { icon: ShieldCheck, judul: 'Petunjuk bertahap', desc: 'Saat kamu mengerjakan soal, AI memberi langkah, bukan jawaban akhir.' },
]

export default function TanyaAI() {
  const pengetahuan = usePengetahuan()

  return (
    <div>
      <PageHeader
        kicker="Tutor Pendamping"
        judul="Tanya ElectraLearn AI"
        deskripsi="Punya pertanyaan tentang gelombang elektromagnetik? Tanya saja. AI menjawab dari materi, soal, dan spektrum di database, dan bisa menambah penjelasan fisika yang relevan di luar database. Pertanyaan di luar topik akan ditolak dengan sopan."
        icon={Bot}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_290px]">
        <Card className="flex h-[72vh] min-h-[540px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-navy-900 px-4 py-4 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400">
              <Sparkles size={19} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-extrabold">ElectraLearn AI</p>
              <p className="flex items-center gap-1.5 text-[11px] text-brand-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online · siap membantu
              </p>
            </div>
          </div>
          <AiChat className="min-h-0 flex-1" konteks={pengetahuan} />
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-extrabold text-navy-900">AI ini bisa membantu apa?</h2>
            <div className="mt-4 space-y-4">
              {PANDUAN.map(({ icon: Icon, judul, desc }) => (
                <div key={judul} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon size={17} /></span>
                  <div>
                    <p className="text-xs font-extrabold text-navy-800">{judul}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-5">
            <p className="text-xs font-extrabold text-navy-900">Tips bertanya</p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              Ajukan pertanyaan yang spesifik, misalnya “Kenapa panjang gelombang menyusut kalau frekuensi naik?” daripada “Jelaskan semua”.
            </p>
          </Card>

          <Card className="p-5">
            <p className="text-xs font-extrabold text-navy-900">Topik populer</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
              {['c = f × λ', 'spektrum', 'sinar gamma', 'Wi-Fi', 'radiasi pengion', 'rumus hitung'].map((t) => (
                <span key={t} className="rounded-lg bg-slate-100 px-2 py-1 font-semibold">{t}</span>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
