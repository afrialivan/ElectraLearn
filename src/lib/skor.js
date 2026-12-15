export function hitungNilaiSkor(entri) {
  const total = Number(entri?.total) || 100
  const skor = Number(entri?.skor) || 0

  // Data lama menyimpan skor objektif sebagai persen, bukan jumlah benar.
  const persen = entri?.jenis === 'objektif' && skor > total
    ? skor
    : (skor / total) * 100

  return Math.max(0, Math.min(100, Math.round(persen)))
}

/**
 * Skor yang mewakili satu pengumpulan latihan.
 * Data baru memakai `sesi`; data lama memakai `objektif`.
 * Entri `essay` lama adalah nilai per soal, jadi tidak dicampur ke grafik.
 */
export function skorLatihan(skor = []) {
  return (Array.isArray(skor) ? skor : []).filter(
    (s) => s?.jenis === 'sesi' || s?.jenis === 'objektif',
  )
}

/** Rata-rata skor per pengumpulan, atau null bila belum ada. */
export function hitungRataSkor(skor = []) {
  const daftar = skorLatihan(skor)
  if (!daftar.length) return null
  const total = daftar.reduce((jumlah, s) => jumlah + hitungNilaiSkor(s), 0)
  return Math.round(total / daftar.length)
}

export function rapikanDetailAktivitas(aktivitas) {
  const detail = aktivitas?.detail ?? ''
  if (aktivitas?.jenis !== 'skor') return detail

  const cocok = /^Menyimpan skor (\d+)\/(\d+)$/.exec(detail)
  if (!cocok) return detail

  const skor = Number(cocok[1])
  const total = Number(cocok[2]) || 100
  const nilai = skor > total ? skor : Math.round((skor / total) * 100)
  return `Menyimpan nilai ${Math.min(100, nilai)}`
}
