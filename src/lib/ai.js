/**
 * Tutor lokal ElectraLearn.
 * Semua fakta diambil dari data Supabase yang dikirim lewat `konteks`.
 * Tidak ada pengetahuan hardcoded. Kalau tidak ada sumber, jawab "tidak tahu".
 */

import { C, formatFrekuensi, formatIlmuh, formatPanjang, infoGelombang } from './physics.js'

const SUPER = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
}

const STOP = new Set([
  'apa', 'apakah', 'bagaimana', 'mengapa', 'kenapa', 'yang', 'dan', 'atau', 'itu',
  'ini', 'untuk', 'dari', 'dalam', 'dengan', 'pada', 'tentang', 'jelaskan',
  'jelaskanlah', 'ceritakan', 'sebutkan', 'berikan', 'bisa', 'boleh', 'saya',
  'kamu', 'dia', 'mereka', 'ada', 'adalah', 'jadi', 'maka', 'kalau', 'jika',
  'supaya', 'agar', 'sangat', 'lebih', 'paling', 'tidak', 'bukan', 'hanya',
  'lagi', 'sudah', 'belum', 'ataukah', 'nih', 'ya', 'dong', 'dulk',
])

const ALIAS_BAND = {
  radio: ['radio', 'radio fm', 'siaran radio', 'tv analog'],
  mikro: ['mikro', 'gelombang mikro', 'microwave', 'wifi', 'wi-fi', 'wi fi', 'oven microwave'],
  inframerah: ['inframerah', 'infra merah', 'remot', 'termometer inframerah'],
  tampak: ['cahaya tampak', 'cahaya', 'tampak', 'merah', 'ungu', 'warna'],
  ultraviolet: ['ultraviolet', 'uv', 'sinar uv', 'sinar ultraviolet'],
  'sinar-x': ['sinar-x', 'sinar x', 'rontgen', 'x-ray', 'x ray'],
  gamma: ['gamma', 'sinar gamma'],
}

const SATUAN_F = {
  hz: 1, khz: 1e3, mhz: 1e6, ghz: 1e9, thz: 1e12, phz: 1e15, ehz: 1e18, ezh: 1e18,
}

const SATUAN_P = {
  m: 1, cm: 1e-2, mm: 1e-3, 'µm': 1e-6, um: 1e-6, nm: 1e-9, pm: 1e-12,
}

function normalisasi(teks = '') {
  return String(teks)
    .toLowerCase()
    .replace(/λ/g, ' lambda ')
    .replace(/×/g, ' x ')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (d) => `^${[...d].map((c) => SUPER[c]).join('')}`)
    .replace(/[^\p{L}\p{N}\s=.,/+\-^]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function daftar(items = []) {
  const bersih = items.filter(Boolean)
  if (bersih.length <= 1) return bersih[0] ?? ''
  if (bersih.length === 2) return `${bersih[0]} dan ${bersih[1]}`
  return `${bersih.slice(0, -1).join(', ')}, dan ${bersih[bersih.length - 1]}`
}

function grade(skor) {
  if (skor >= 85) return 'Sangat baik'
  if (skor >= 70) return 'Baik'
  if (skor >= 50) return 'Cukup'
  return 'Perlu latihan'
}

function tidakTahu() {
  return 'Maaf, saya tidak tahu. Pertanyaan itu tidak bisa saya jawab dari materi, soal, dan spektrum yang tersedia di database.'
}

function kataKunci(teks = '') {
  return normalisasi(teks)
    .split(/\s+/)
    .filter((k) => k.length > 2 && !STOP.has(k) && !/^\d/.test(k))
}

function skorTeks(teks = '', kata = []) {
  const isi = normalisasi(teks)
  return kata.reduce((n, k) => n + (isi.includes(k) ? 1 : 0), 0)
}

function sebutBand(teks = '') {
  const q = normalisasi(teks)
  return Object.keys(ALIAS_BAND).filter((id) =>
    ALIAS_BAND[id].some((alias) => q.includes(normalisasi(alias))),
  )
}

function cariBand(teks = '', spektrum = []) {
  const q = normalisasi(teks)
  const disebut = new Set(sebutBand(q))
  const hasil = []
  for (const band of spektrum) {
    const nama = normalisasi(band.nama ?? '')
    const cocok = disebut.has(band.id) || (nama.length > 2 && q.includes(nama))
    if (cocok && !hasil.some((b) => b.id === band.id)) hasil.push(band)
  }
  return hasil
}

function ubahKeAngka(mantissa, eksponen, satuan, tabel) {
  const n = Number(String(mantissa).replace(',', '.'))
  if (!Number.isFinite(n)) return null
  const e = eksponen === undefined || eksponen === '' ? 0 : Number(eksponen)
  if (!Number.isFinite(e)) return null
  return n * 10 ** e * (tabel[(satuan ?? '').toLowerCase()] ?? 1)
}

function tangkapNilai(q = '') {
  const f = q.match(
    /(?:f|frekuensi|frekuensinya)\s*(?:=\s*)?(\d+(?:[.,]\d+)?)(?:\s*x\s*10\s*\^?\s*(-?\d+))?\s*(hz|khz|mhz|ghz|thz|phz|ehz|ezh)?/,
  )
  const p = q.match(
    /(?:lambda|panjang gelombang)\s*(?:=\s*)?(\d+(?:[.,]\d+)?)(?:\s*x\s*10\s*\^?\s*(-?\d+))?\s*(nm|µm|um|mm|cm|pm|m)?/,
  )
  return {
    f: f ? ubahKeAngka(f[1], f[2], f[3], SATUAN_F) : null,
    p: p ? ubahKeAngka(p[1], p[2], p[3], SATUAN_P) : null,
  }
}

/** Menilai jawaban essay berdasarkan konsep kunci dari soal di database. */
export function periksaEssay(jawaban = '', soal) {
  const teks = normalisasi(jawaban)
  const jumlahKata = teks.split(/\s+/).filter(Boolean).length
  const rubrikOtomatis = Boolean(soal?.rubrikOtomatis)
  const ketemu = []
  const belum = []
  const rincian = []
  let dapat = 0
  let total = 0

  ;(soal?.kataKunci ?? []).forEach((kunci) => {
    total += kunci.bobot
    const ada = kunci.kata.some((alias) => teks.includes(normalisasi(alias)))
    rincian.push({ label: kunci.label, bobot: kunci.bobot, dapat: ada })
    if (ada) {
      dapat += kunci.bobot
      ketemu.push(kunci.label)
    } else {
      belum.push(kunci.label)
    }
  })

  let skor = total ? Math.round((dapat / total) * 100) : 0
  if (jumlahKata < 12) skor = Math.min(skor, 35)
  else if (jumlahKata < 30) skor = Math.min(skor, 55)
  else if (jumlahKata < 55) skor = Math.min(skor, 78)
  if (jumlahKata >= 55 && skor > 0 && skor < 100) skor += 4
  skor = Math.max(0, Math.min(100, skor))

  const bagianBenar = ketemu.length
    ? `Kamu sudah menyebutkan ${daftar(ketemu)} dalam jawabanmu. Ini sudah tepat.`
    : 'Belum ada konsep kunci yang terdeteksi dari jawabanmu. Tidak apa-apa, kita perbaiki bersama.'

  const bagianKurang = belum.length
    ? `Yang belum muncul: ${daftar(belum)}.`
    : 'Seluruh konsep kunci sudah kamu sertakan dalam jawaban.'

  const penjelasan = `${bagianBenar} ${bagianKurang}\n\n${rubrikOtomatis ? '' : (soal?.konsep ?? '')}`.trim()

  const saran = []
  belum.slice(0, 3).forEach((label) => {
    saran.push(`Tambahkan satu kalimat yang menjelaskan: ${label}.`)
  })
  if (jumlahKata < 55) {
    saran.push('Kembangkan jawaban menjadi 3–5 kalimat agar alur sebab-akibatnya mudah diikuti.')
  }
  if (soal?.id === 'e2' && !/\d/.test(jawaban)) {
    saran.push('Sertakan angka c = 3 × 10⁸ m/s supaya hubungan rumusnya lebih konkret.')
  }
  saran.push('Akhiri dengan contoh sederhana dari kehidupan sehari-hari bila memungkinkan.')

  return {
    skor,
    grade: grade(skor),
    benar: ketemu,
    kurang: belum,
    rincian,
    penjelasan,
    saran,
    contohJawaban: soal?.contohJawaban ?? '',
    jawaban,
    jumlahKata,
    rubrikOtomatis,
  }
}

const STOP_RUBRIK = new Set([
  ...STOP,
  'secara', 'sebagai', 'serta', 'juga', 'masih', 'setiap', 'satu', 'dua', 'tiga',
  'empat', 'lima', 'contoh', 'contohnya', 'misalnya', 'seperti', 'antara',
  'terhadap', 'melalui', 'menjadi', 'terjadi', 'dilakukan', 'membuat', 'memberi',
  'memberikan', 'merupakan', 'memiliki', 'terdapat', 'yaitu', 'yakni', 'karena',
  'sehingga', 'ketika', 'saat', 'bagi', 'oleh', 'agar', 'supaya', 'bila', 'jika',
  'dapat', 'bisa', 'akan', 'telah', 'sudah', 'belum', 'tidak', 'bukan', 'hanya',
  'lebih', 'paling', 'sangat', 'besar', 'kecil', 'baru', 'lama', 'lain', 'lainnya',
])

/**
 * Buat rubrik otomatis dari jawaban ideal. Admin hanya perlu menulis soal dan
 * jawaban; kata kunci untuk penilaian lokal tetap tersedia tanpa form manual.
 */
export function buatRubrikOtomatis(jawaban = '') {
  const bersih = normalisasi(jawaban)
  const frekuensi = new Map()

  for (const mentah of bersih.split(/\s+/)) {
    const kata = mentah.replace(/^[=.,+^/-]+|[=.,+^/-]+$/g, '')
    if (kata.length < 4 || STOP_RUBRIK.has(kata) || /^\d/.test(kata)) continue
    frekuensi.set(kata, (frekuensi.get(kata) ?? 0) + 1)
  }

  const pilihan = [...frekuensi.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 10)

  if (!pilihan.length) {
    const cadangan = bersih
      .split(/\s+/)
      .map((kata) => kata.replace(/^[=.,+^/-]+|[=.,+^/-]+$/g, ''))
      .filter((kata) => kata.length > 1 && !STOP_RUBRIK.has(kata))
      .slice(0, 5)

    if (cadangan.length) {
      return cadangan.map((kata) => ({ label: kata, kata: [kata], bobot: 1 }))
    }
    return [{ label: 'Jawaban ideal', kata: [bersih || 'jawaban'], bobot: 1 }]
  }

  return pilihan.map(([kata]) => ({ label: kata, kata: [kata], bobot: 1 }))
}

const BATAS_GESER = 10

/** Gabungkan skor rubrik lokal dengan penilaian Gemini. */
export function gabungNilai(lokal, gemini) {
  const skorGemini = Number(gemini?.skor)
  if (!Number.isFinite(skorGemini)) return { ...lokal, sumber: 'lokal' }

  const skor = lokal?.rubrikOtomatis
    ? Math.max(0, Math.min(100, Math.round(skorGemini)))
    : Math.max(
      0,
      Math.min(100, Math.round(Math.max(lokal.skor - BATAS_GESER, Math.min(lokal.skor + BATAS_GESER, skorGemini)))),
    )
  const saran = Array.isArray(gemini?.saran) ? gemini.saran.map(String).filter(Boolean).slice(0, 4) : []

  return {
    ...lokal,
    skor,
    grade: grade(skor),
    penjelasan: String(gemini?.penjelasan ?? '').trim() || lokal.penjelasan,
    saran: saran.length ? saran : lokal.saran,
    sumber: 'gemini',
  }
}

/** Narasi untuk hasil simulasi yang sedang dilihat murid. */
export function jelajahSimulasi(info) {
  if (!info?.band) return 'Maaf, saya tidak tahu. Data simulasi belum tersedia.'
  const band = info.band
  const manfaat = Array.isArray(band.manfaat) ? band.manfaat.filter(Boolean) : []
  const bagian = [
    `Saat ini kamu memilih ${band.nama} dengan frekuensi ${info.fTeks ?? '—'} (${info.fIlmuh ?? '—'} Hz).`,
    `Memakai c = f × λ, panjang gelombangnya λ = c / f = ${info.lambdaTeks ?? '—'} (${info.lambdaIlmuh ?? '—'} m).`,
  ]
  if (manfaat.length) bagian.push(`Wilayah ini biasa dipakai untuk ${manfaat[0].toLowerCase()}.`)
  if (band.dampak) bagian.push(band.dampak)
  return bagian.join('\n\n')
}

function jawabHitung(q = '', konteks = {}) {
  const { f, p } = tangkapNilai(q)
  if (f === null && p === null) return tidakTahu()

  if (f !== null && f > 0) {
    const lambda = C / f
    const band = infoGelombang(f, konteks.spektrum ?? []).band
    return [
      'Perhitungan:',
      `Diketahui f = ${formatIlmuh(f, 2)} Hz (${formatFrekuensi(f)}).`,
      `Rumus: λ = c / f, dengan c = ${formatIlmuh(C, 0)} m/s.`,
      `λ = (${formatIlmuh(C, 0)}) / (${formatIlmuh(f, 2)}) = ${formatIlmuh(lambda, 2)} m = ${formatPanjang(lambda)}.`,
      '',
      band?.nama
        ? `Frekuensi itu termasuk ${band.nama} (${band.rentangFrekuensi ?? '-'}).`
        : 'Frekuensi itu berada di luar data spektrum yang tersedia.',
    ].join('\n')
  }

  if (p !== null && p > 0) {
    const frekuensi = C / p
    const band = infoGelombang(frekuensi, konteks.spektrum ?? []).band
    return [
      'Perhitungan:',
      `Diketahui λ = ${formatIlmuh(p, 2)} m (${formatPanjang(p)}).`,
      `Rumus: f = c / λ, dengan c = ${formatIlmuh(C, 0)} m/s.`,
      `f = (${formatIlmuh(C, 0)}) / (${formatIlmuh(p, 2)}) = ${formatIlmuh(frekuensi, 2)} Hz (${formatFrekuensi(frekuensi)}).`,
      '',
      band?.nama
        ? `Panjang gelombang itu termasuk ${band.nama} (${band.rentangPanjang ?? '-'}).`
        : 'Panjang gelombang itu berada di luar data spektrum yang tersedia.',
    ].join('\n')
  }

  return tidakTahu()
}

function jawabBand(pertanyaan = '', band, konteks = {}) {
  if (!band) return tidakTahu()
  const q = normalisasi(pertanyaan)
  const fokusBahaya = /bahaya|dampak|risiko|berbahaya|aman|kanker|pengion|tidak aman/.test(q)
  const fokusManfaat = /manfaat|kegunaan|digunakan|fungsi|aplikasi|gunanya/.test(q)
  const fokusSumber = /sumber|berasal|dari mana|asal/.test(q)
  const fokusContoh = /contoh|misal/.test(q)
  const fokusDeskripsi =
    !fokusBahaya && !fokusManfaat && !fokusSumber && !fokusContoh ||
    /apa itu|pengertian|jelaskan|tentang/.test(q)

  const bagian = [`${band.nama} — ${band.rentangFrekuensi || '-'}`]
  if (fokusDeskripsi && band.deskripsi) bagian.push(band.deskripsi)
  if (fokusSumber && band.sumber) bagian.push(`Sumber: ${band.sumber}`)

  const manfaat = Array.isArray(band.manfaat) ? band.manfaat.filter(Boolean) : []
  const contoh = Array.isArray(band.contoh) ? band.contoh.filter(Boolean) : []

  if (fokusManfaat) {
    if (manfaat.length) bagian.push(`Manfaat: ${daftar(manfaat)}.`)
    else return tidakTahu()
  }
  if (fokusBahaya) {
    if (band.dampak) bagian.push(`Dampak: ${band.dampak}`)
    else return tidakTahu()
  }
  if (fokusContoh) {
    if (contoh.length) bagian.push(`Contoh: ${daftar(contoh)}.`)
    else return tidakTahu()
  }

  if (bagian.length === 1) {
    if (band.deskripsi) bagian.push(band.deskripsi)
    else return tidakTahu()
  }
  if (band.rentangPanjang) bagian.push(`Panjang gelombang: ${band.rentangPanjang}.`)
  if (konteks.info?.band?.id === band.id && konteks.info.fTeks) {
    bagian.push(`Pada slider saat ini: f = ${konteks.info.fTeks}, λ = ${konteks.info.lambdaTeks ?? '-'}.`)
  }
  return bagian.join('\n')
}

function jawabBandingkan(a = null, b = null, konteks = {}) {
  if (!a || !b || a.id === b.id) return tidakTahu()
  const urutan = konteks.spektrum ?? []
  const ia = urutan.findIndex((s) => s.id === a.id)
  const ib = urutan.findIndex((s) => s.id === b.id)
  const manfaatA = Array.isArray(a.manfaat) ? a.manfaat.filter(Boolean) : []
  const manfaatB = Array.isArray(b.manfaat) ? b.manfaat.filter(Boolean) : []

  const bagian = [
    `Perbandingan ${a.nama} dan ${b.nama}:`,
    `• Frekuensi — ${a.nama}: ${a.rentangFrekuensi ?? '-'}; ${b.nama}: ${b.rentangFrekuensi ?? '-'}.`,
    `• Panjang gelombang — ${a.nama}: ${a.rentangPanjang ?? '-'}; ${b.nama}: ${b.rentangPanjang ?? '-'}.`,
  ]
  if (ia >= 0 && ib >= 0) {
    const tinggi = ia > ib ? a : b
    const rendah = ia > ib ? b : a
    bagian.push(`• Energi: ${tinggi.nama} lebih tinggi daripada ${rendah.nama} karena frekuensinya lebih besar.`)
  }
  if (manfaatA.length && manfaatB.length) {
    bagian.push(`• Manfaat ${a.nama}: ${daftar(manfaatA)}.`)
    bagian.push(`• Manfaat ${b.nama}: ${daftar(manfaatB)}.`)
  }
  if (a.dampak || b.dampak) {
    bagian.push(`• Dampak ${a.nama}: ${a.dampak ?? '-'}`)
    bagian.push(`• Dampak ${b.nama}: ${b.dampak ?? '-'}`)
  }
  return bagian.join('\n')
}

function jawabSpektrum(konteks = {}) {
  const daftarBand = konteks.spektrum ?? []
  if (!daftarBand.length) return tidakTahu()
  return [
    'Urutan spektrum dari frekuensi terendah ke tertinggi:',
    ...daftarBand.map(
      (s) => `• ${s.nama}: ${s.rentangFrekuensi ?? '-'} (${s.rentangPanjang ?? '-'})`,
    ),
  ].join('\n')
}

function jawabMateri(pertanyaan = '', konteks = {}) {
  const kata = kataKunci(pertanyaan)
  if (!kata.length) return tidakTahu()

  const sumber = [...(konteks.materi ?? [])]
  if (konteks.materiAktif && !sumber.some((m) => m.id === konteks.materiAktif.id)) {
    sumber.unshift(konteks.materiAktif)
  }
  if (!sumber.length) return tidakTahu()

  const aktifId = konteks.materiAktif?.id
  const terbaik = sumber
    .map((m) => ({
      materi: m,
      skor: skorTeks(
        [m.judul, m.ringkasan, ...(m.paragraf ?? []), ...(m.poin ?? []).map((p) => `${p.judul} ${p.isi}`), ...(m.contoh ?? [])].join(' '),
        kata,
      ) + (m.id === aktifId ? 1 : 0),
    }))
    .sort((a, b) => b.skor - a.skor)[0]

  if (!terbaik || terbaik.skor === 0) return tidakTahu()

  const m = terbaik.materi
  const potongan = [
    ...(m.paragraf ?? []).map((teks) => ({ teks, bobot: 1 })),
    ...(m.poin ?? []).map((p) => ({ teks: `${p.judul}: ${p.isi}`, bobot: 2 })),
    ...(m.contoh ?? []).map((c) => ({ teks: `Contoh: ${c}`, bobot: 1 })),
  ]
    .map((item) => ({ ...item, skor: skorTeks(item.teks, kata) * item.bobot }))
    .filter((item) => item.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, 3)

  if (!potongan.length) return tidakTahu()

  const hasil = [
    `Berdasarkan materi "${m.judul || 'ini'}" di database:`,
    '',
    ...potongan.map((item) => `• ${item.teks}`),
  ]
  if (m.ringkasan) hasil.push('', `Ringkasnya: ${m.ringkasan}`)
  return hasil.join('\n')
}

function jawabSoal(pertanyaan = '', konteks = {}) {
  const q = normalisasi(pertanyaan)
  const tersedia = konteks.soal ?? []
  let soal = konteks.soalAktif ?? null

  if (!soal && tersedia.length) {
    const kata = kataKunci(q)
    soal = tersedia
      .map((s) => ({ s, skor: skorTeks(s.data?.pertanyaan ?? '', kata) }))
      .sort((a, b) => b.skor - a.skor)[0]?.s ?? null
    if (!soal || skorTeks(soal.data?.pertanyaan ?? '', kata) === 0) return tidakTahu()
  }
  if (!soal) return tidakTahu()

  const data = soal.data ?? soal
  const judul = data.pertanyaan ? ` soal "${data.pertanyaan}"` : ''
  const mintaPembahasan =
    konteks.sudahDikirim ||
    /pembahasan|jawaban yang benar|kunci jawaban|kenapa salah|mengapa salah|kenapa jawabannya/.test(q)

  if (mintaPembahasan) {
    const pembahasan = data.pembahasan ?? data.konsep
    if (!pembahasan) return tidakTahu()
    return `Pembahasan${judul}:\n${pembahasan}`
  }

  const konsep = data.konsep ?? data.pembahasan
  if (!konsep) return tidakTahu()
  return [
    `Petunjuk${judul}:`,
    '1. Baca pertanyaan dan tandai besaran atau kata kunci yang diberikan.',
    `2. Konsep kunci dari database: ${konsep}`,
    '3. Cocokkan konsep itu dengan pilihan jawaban, lalu tulis alasanmu sendiri.',
    'Kalau ingin pembahasan lengkap, kumpulkan jawabanmu dulu atau tanyakan "pembahasan soal ini".',
  ].join('\n')
}

function jawabFeedback(konteks = {}) {
  const hasil = konteks.hasilEssay
  if (!hasil || !Number.isFinite(Number(hasil.skor))) return tidakTahu()
  const benar = Array.isArray(hasil.benar) ? hasil.benar : []
  const kurang = Array.isArray(hasil.kurang) ? hasil.kurang : []
  const soal = konteks.soalEssayAktif ?? konteks.soalAktif ?? null
  const data = soal?.data ?? soal

  const bagian = [`Nilai essay kamu ${hasil.skor}/100 (${hasil.grade ?? grade(Number(hasil.skor))}).`]
  if (benar.length) bagian.push(`Sudah tepat: ${daftar(benar)}.`)
  if (kurang.length) bagian.push(`Belum muncul: ${daftar(kurang)}.`)
  if (data?.konsep) bagian.push(`Konsep kunci: ${data.konsep}`)
  if (data?.contohJawaban && kurang.length) bagian.push(`Contoh jawaban: ${data.contohJawaban}`)

  if (bagian.length === 1) return tidakTahu()
  return bagian.join('\n')
}

export function deteksiIntent(pertanyaan = '', konteks = {}) {
  const q = normalisasi(pertanyaan)
  const ctx = typeof konteks === 'string' ? { teks: konteks } : konteks ?? {}
  if (!q) return 'tidakTahu'

  const { f, p } = tangkapNilai(q)
  const adaAngka = (f !== null && f > 0) || (p !== null && p > 0)
  const mintaHitung =
    /hitung|berapa|berapakah|tentukan|carilah|nilai/.test(q) ||
    /^(f|frekuensi|lambda|panjang gelombang)\s*=/.test(q)
  if (adaAngka && mintaHitung) return 'hitung'

  if (ctx.hasilEssay && /nilai|skor|feedback|kenapa|salah|kurang|benar|nilai saya/.test(q)) {
    return 'feedback'
  }

  if (ctx.info && /simulasi|slider|hasil ini|gelombang ini|sedang kamu lihat/.test(q)) {
    return 'simulasi'
  }

  const disebut = sebutBand(q)
  if (/bedanya|perbedaan|\bvs\b|versus/.test(q) && disebut.length >= 2) return 'bandingkan'
  if (/rumus|hubungan|persamaan|c\s*=\s*f/.test(q)) return 'rumus'
  if (disebut.length >= 1) return 'band'

  if (/spektrum|urutan.*frekuensi|jenis-jenis|wilayah/.test(q)) return 'spektrum'

  if (ctx.soalAktif && /soal|jawab|kerjakan|pembahasan|petunjuk|bantu|nilai|skor/.test(q)) {
    return 'soal'
  }

  return 'materi'
}

export function tanyaTutor(pertanyaan = '', konteks = {}) {
  const q = String(pertanyaan).trim()
  if (!q) return tidakTahu()

  const ctx = typeof konteks === 'string' ? { teks: konteks } : konteks ?? {}
  const n = normalisasi(q)
  const intent = deteksiIntent(q, ctx)

  switch (intent) {
    case 'hitung':
      return jawabHitung(n, ctx)
    case 'feedback':
      return jawabFeedback(ctx)
    case 'simulasi':
      return jelajahSimulasi(ctx.info)
    case 'bandingkan': {
      const band = cariBand(n, ctx.spektrum ?? [])
      return jawabBandingkan(band[0], band[1], ctx)
    }
    case 'band': {
      const band = cariBand(n, ctx.spektrum ?? [])[0] ?? null
      return band ? jawabBand(q, band, ctx) : tidakTahu()
    }
    case 'rumus':
      return jawabMateri('rumus hubungan kecepatan frekuensi panjang gelombang c = f lambda', ctx)
    case 'spektrum':
      return jawabSpektrum(ctx)
    case 'soal':
      return jawabSoal(q, ctx)
    case 'materi':
      return jawabMateri(q, ctx)
    default:
      return tidakTahu()
  }
}

export function saranPertanyaan() {
  return [
    'Apa itu gelombang elektromagnetik?',
    'Bagaimana gelombang elektromagnetik terbentuk?',
    'Jelaskan rumus c = f × λ!',
    'Hitung panjang gelombang untuk f = 5 × 10¹⁴ Hz',
    'Apa bedanya sinar-X dan sinar gamma?',
    'Apa manfaat gelombang mikro?',
  ]
}
