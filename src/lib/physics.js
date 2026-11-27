// Konstanta dan helper fisika untuk ElectraLearn.

/** Kecepatan cahaya di ruang hampa (m/s), dibulatkan untuk keperluan pembelajaran. */
export const C = 3e8

/** Tetapan Planck (J·s) dan konversi ke eV, sebagai informasi tambahan. */
export const H = 6.626e-34
export const EV_PER_HZ = 4.1357e-15

export const SLIDER_MIN = 4 // 10^4 Hz
export const SLIDER_MAX = 22 // 10^22 Hz

const SUPER = {
  0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴',
  5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹',
  '-': '⁻',
}

export function pangkat(n) {
  return String(n)
    .split('')
    .map((d) => SUPER[d] ?? d)
    .join('')
}

export function formatIlmuh(value, digits = 2) {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return `0 × 10${pangkat(0)}`
  const eksponen = Math.floor(Math.log10(Math.abs(value)))
  const mantisa = value / 10 ** eksponen
  return `${mantisa.toFixed(digits).replace('.', ',')} × 10${pangkat(eksponen)}`
}

const SATUAN_FREKUENSI = [
  [1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'],
  [1e6, 'MHz'], [1e3, 'kHz'], [1, 'Hz'],
]

export function formatFrekuensi(f) {
  if (!Number.isFinite(f)) return '—'
  const [faktor, satuan] =
    SATUAN_FREKUENSI.find(([batas]) => f >= batas) ?? [1, 'Hz']
  const nilai = f / faktor
  const angka =
    nilai >= 100 ? nilai.toFixed(0) : nilai >= 10 ? nilai.toFixed(1) : nilai.toFixed(2)
  return `${angka.replace('.', ',')} ${satuan}`
}

const SATUAN_PANJANG = [
  [1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'],
  [1e-9, 'nm'], [1e-12, 'pm'], [1e-15, 'fm'],
]

export function formatPanjang(meter) {
  if (!Number.isFinite(meter)) return '—'
  const [faktor, satuan] =
    SATUAN_PANJANG.find(([batas]) => meter >= batas) ?? [1e-15, 'fm']
  const nilai = meter / faktor
  const angka =
    nilai >= 100 ? nilai.toFixed(0) : nilai >= 10 ? nilai.toFixed(1) : nilai.toFixed(2)
  return `${angka.replace('.', ',')} ${satuan}`
}

export function panjangGelombang(frekuensi) {
  return C / frekuensi
}

export function sliderKeFrekuensi(eksponen) {
  return 10 ** eksponen
}

export function frekuensiKeSlider(frekuensi) {
  return Math.log10(frekuensi)
}

export function energiEV(frekuensi) {
  return frekuensi * EV_PER_HZ
}

/** Mengubah frekuensi menjadi informasi lengkap yang dipakai di simulasi & AI. */
export function infoGelombang(frekuensi, daftarSpektrum) {
  const f = Math.min(10 ** SLIDER_MAX, Math.max(10 ** SLIDER_MIN, frekuensi))
  const lambda = panjangGelombang(f)
  const band =
    daftarSpektrum.find((s) => f >= s.fMin && f < s.fMax) ??
    daftarSpektrum[daftarSpektrum.length - 1]

  return {
    f,
    lambda,
    band,
    fTeks: formatFrekuensi(f),
    lambdaTeks: formatPanjang(lambda),
    fIlmuh: formatIlmuh(f, 2),
    lambdaIlmuh: formatIlmuh(lambda, 2),
    energi: energiEV(f),
    energiTeks: `${formatIlmuh(energiEV(f), 2)} eV`,
  }
}
