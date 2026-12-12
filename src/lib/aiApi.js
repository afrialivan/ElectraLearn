import { supabase } from './supabase'

const url = import.meta.env.VITE_SUPABASE_URL

async function panggil(body) {
  if (!supabase || !url) throw new Error('Supabase belum dikonfigurasi.')
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sesi login habis. Silakan masuk lagi.')

  const pembatal = new AbortController()
  const batas = setTimeout(() => pembatal.abort(), 35_000)
  try {
    const respons = await fetch(`${url}/functions/v1/chat-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify(body),
      signal: pembatal.signal,
    })
    const hasil = await respons.json().catch(() => ({}))
    if (!respons.ok) throw new Error(hasil.error ?? 'Gagal memanggil layanan AI.')
    return hasil
  } finally {
    clearTimeout(batas)
  }
}

/** Tanya Gemini lewat Edge Function. Kunci API tetap di server. */
export async function tanyaGemini(pertanyaan, konteks = {}, riwayat = []) {
  const hasil = await panggil({ pertanyaan, konteks, riwayat })
  if (!hasil.jawaban) throw new Error('Jawaban AI kosong.')
  return hasil.jawaban
}

/** Minta Gemini menilai essay berdasarkan rubrik soal. */
export async function nilaiEssay(soal, jawaban, dasar) {
  const hasil = await panggil({
    mode: 'nilai',
    soal: {
      pertanyaan: soal?.pertanyaan ?? '',
      konsep: soal?.konsep ?? '',
      contohJawaban: soal?.contohJawaban ?? '',
      rubrikOtomatis: Boolean(soal?.rubrikOtomatis),
      kataKunci: (soal?.kataKunci ?? []).map(({ label, bobot }) => ({ label, bobot })),
    },
    jawaban,
    dasar: { skor: dasar?.skor ?? 0, benar: dasar?.benar ?? [], kurang: dasar?.kurang ?? [] },
  })
  if (!hasil.hasil) throw new Error('Hasil penilaian kosong.')
  return hasil.hasil
}
