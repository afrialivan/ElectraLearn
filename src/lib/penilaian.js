/** Poin soal. Data lama tanpa poin dianggap 1 poin. */
export function poinSoal(soal) {
  const poin = Math.round(Number(soal?.poin))
  return Number.isFinite(poin) && poin > 0 ? poin : 1
}

/**
 * Hitung poin mentah per soal.
 * PG: benar = poin penuh, salah = 0.
 * Essay: skor AI 0-100 dikonversi ke poin maksimal soal.
 */
export function hitungPenilaian({
  soalObjektif = [],
  soalEssay = [],
  jawabanObjektif = {},
  hasilEssay = {},
} = {}) {
  const rincianObjektif = {}
  let poinObjektif = 0
  let poinObjektifMaks = 0

  soalObjektif.forEach((soal) => {
    const poin = poinSoal(soal)
    const dipilih = jawabanObjektif?.[soal.id]
    const benar = dipilih !== undefined && dipilih !== null && Number(dipilih) === Number(soal.jawaban)
    const didapat = benar ? poin : 0
    poinObjektif += didapat
    poinObjektifMaks += poin
    rincianObjektif[soal.id] = { poin, didapat, benar }
  })

  const rincianEssay = {}
  let poinEssay = 0
  let poinEssayMaks = 0

  soalEssay.forEach((soal) => {
    const poin = poinSoal(soal)
    const hasil = hasilEssay?.[soal.id] ?? null
    const skor = Number(hasil?.skor)
    const didapat = Number.isFinite(skor)
      ? Math.max(0, Math.min(poin, Math.round((skor / 100) * poin)))
      : 0
    poinEssay += didapat
    poinEssayMaks += poin
    rincianEssay[soal.id] = {
      poin,
      didapat,
      skor: Number.isFinite(skor) ? Math.max(0, Math.min(100, Math.round(skor))) : null,
    }
  })

  const poinDidapat = poinObjektif + poinEssay
  const poinMaks = poinObjektifMaks + poinEssayMaks

  return {
    rincian: { objektif: rincianObjektif, essay: rincianEssay },
    poinDidapat,
    poinMaks,
    poinObjektif,
    poinObjektifMaks,
    poinEssay,
    poinEssayMaks,
    nilaiObjektif: poinObjektifMaks ? Math.round((poinObjektif / poinObjektifMaks) * 100) : 0,
    nilaiEssay: poinEssayMaks ? Math.round((poinEssay / poinEssayMaks) * 100) : null,
  }
}

/** Label skor akhir: hasil baru memakai poin mentah, data lama memakai nilai 0-100. */
export function labelSkorAkhir(hasil) {
  if (hasil?.poin_maks != null) {
    return `${Number(hasil.poin_didapat) || 0}/${Number(hasil.poin_maks) || 0}`
  }
  if (hasil?.nilai_akhir != null) return String(hasil.nilai_akhir)
  return '—'
}
