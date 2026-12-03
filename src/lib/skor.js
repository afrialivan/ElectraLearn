export function hitungPersenSkor(entri) {
  const total = Number(entri?.total) || 100
  const skor = Number(entri?.skor) || 0

  // Data lama menyimpan skor objektif sebagai persen, bukan jumlah benar.
  const persen = entri?.jenis === 'objektif' && skor > total
    ? skor
    : (skor / total) * 100

  return Math.max(0, Math.min(100, Math.round(persen)))
}

export function rapikanDetailAktivitas(aktivitas) {
  const detail = aktivitas?.detail ?? ''
  if (aktivitas?.jenis !== 'skor') return detail

  const cocok = /^Menyimpan skor (\d+)\/(\d+)$/.exec(detail)
  if (!cocok) return detail

  const skor = Number(cocok[1])
  const total = Number(cocok[2]) || 100
  const persen = skor > total ? skor : Math.round((skor / total) * 100)
  return `Menyimpan nilai ${Math.min(100, persen)}%`
}
