import { useMateri } from './materiContext'
import { useSoal } from './soal'
import { useSpektrum } from './spektrum'

/** Satu sumber fakta untuk AI: materi, soal, dan spektrum dari Supabase. */
export function usePengetahuan() {
  const { daftarMateri } = useMateri()
  const { soal } = useSoal()
  const { spektrum } = useSpektrum()

  return { materi: daftarMateri, soal, spektrum }
}
