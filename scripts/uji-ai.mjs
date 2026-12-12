import assert from 'node:assert/strict'
import { buatRubrikOtomatis, gabungNilai, periksaEssay, tanyaTutor } from '../src/lib/ai.js'

const spektrum = [
  { id: 'radio', nama: 'Gelombang Radio', fMin: 1e4, fMax: 1e9, rentangFrekuensi: '10⁴–10⁹ Hz', rentangPanjang: '> 0,1 m', manfaat: ['Siaran radio'], dampak: 'Aman pada daya normal.' },
  { id: 'mikro', nama: 'Gelombang Mikro', fMin: 1e9, fMax: 1e12, rentangFrekuensi: '10⁹–10¹² Hz', rentangPanjang: '0,1 mm–0,1 m', manfaat: ['Wi-Fi', 'Oven microwave'], dampak: 'Dapat menghangatkan jaringan.' },
  { id: 'inframerah', nama: 'Inframerah', fMin: 1e12, fMax: 3.8e14, rentangFrekuensi: '10¹²–3,8 × 10¹⁴ Hz', rentangPanjang: '780 nm–0,1 mm', manfaat: ['Remot TV'], dampak: 'Umumnya aman.' },
  { id: 'tampak', nama: 'Cahaya Tampak', fMin: 3.8e14, fMax: 7.9e14, rentangFrekuensi: '3,8–7,9 × 10¹⁴ Hz', rentangPanjang: '380–780 nm', manfaat: ['Penerangan'], dampak: 'Aman pada intensitas normal.' },
  { id: 'ultraviolet', nama: 'Ultraviolet', fMin: 7.9e14, fMax: 3e16, rentangFrekuensi: '10¹⁵ Hz', rentangPanjang: '10–380 nm', manfaat: ['Sterilisasi'], dampak: 'Merusak DNA sel.' },
  { id: 'sinar-x', nama: 'Sinar-X', fMin: 3e16, fMax: 1e20, rentangFrekuensi: '10¹⁶–10²⁰ Hz', rentangPanjang: '0,01–10 nm', manfaat: ['Rontgen'], dampak: 'Radiasi pengion.' },
  { id: 'gamma', nama: 'Sinar Gamma', fMin: 1e20, fMax: 1e23, rentangFrekuensi: '> 10²⁰ Hz', rentangPanjang: '< 0,01 nm', manfaat: ['Radioterapi'], dampak: 'Radiasi pengion paling energik.' },
]

const materi = [
  {
    id: 'pengertian',
    judul: 'Pengertian Gelombang Elektromagnetik',
    ringkasan: 'Gelombang dari medan listrik dan medan magnet yang saling membangkitkan.',
    paragraf: [
      'Gelombang elektromagnetik tidak memerlukan medium untuk merambat, sehingga cahaya bisa menembus ruang hampa.',
    ],
    poin: [{ judul: 'Tanpa medium', isi: 'Dapat merambat dalam ruang hampa.' }],
    contoh: ['Cahaya matahari'],
  },
  {
    id: 'hubungan',
    judul: 'Hubungan Kecepatan, Frekuensi, dan Panjang Gelombang',
    ringkasan: 'Di ruang hampa berlaku c = f × λ.',
    paragraf: ['Karena c tetap, frekuensi dan panjang gelombang berbanding terbalik.'],
    poin: [{ judul: 'Rumus turunan', isi: 'λ = c / f dan f = c / λ.' }],
    contoh: [],
  },
]

const soalAktif = {
  id: 'o3',
  jenis: 'objektif',
  data: {
    id: 'o3',
    pertanyaan: 'Jika frekuensi diperbesar dua kali, bagaimana panjang gelombangnya?',
    konsep: 'c = f × λ, jadi f dan λ berbanding terbalik.',
    pembahasan: 'Karena c tetap, f naik dan λ turun menjadi setengah.',
  },
}

const hasilEssay = {
  skor: 45,
  grade: 'Cukup',
  benar: ['Medan listrik'],
  kurang: ['Tanpa medium'],
}

function cek(nama, jawaban, potongan) {
  assert.ok(
    jawaban.includes(potongan),
    `${nama}: tidak menemukan "${potongan}"\n${jawaban}`,
  )
  console.log(`✓ ${nama}`)
}

function cekTidakTahu(nama, jawaban) {
  cek(nama, jawaban, 'saya tidak tahu')
}

cekTidakTahu('DB kosong → tidak tahu', tanyaTutor('Apa itu gelombang elektromagnetik?', {}))
cek(
  'Materi dari DB',
  tanyaTutor('Apa itu gelombang elektromagnetik?', { materi }),
  'Pengertian Gelombang Elektromagnetik',
)
cek(
  'Hitung f → λ',
  tanyaTutor('Hitung panjang gelombang untuk f = 5 × 10¹⁴ Hz', { spektrum }),
  '600 nm',
)
cek(
  'Hitung f → λ menyebut band',
  tanyaTutor('Hitung panjang gelombang untuk f = 5 × 10¹⁴ Hz', { spektrum }),
  'Cahaya Tampak',
)
cek(
  'Bandingkan sinar-X dan gamma',
  tanyaTutor('Apa bedanya sinar-X dan sinar gamma?', { spektrum }),
  'Energi: Sinar Gamma lebih tinggi',
)
cek(
  'Manfaat band dari DB',
  tanyaTutor('Apa manfaat gelombang mikro?', { spektrum }),
  'Wi-Fi',
)
cekTidakTahu(
  'Pertanyaan di luar data → tidak tahu',
  tanyaTutor('Siapa presiden Indonesia tahun 2030?', { materi, spektrum }),
)
cekTidakTahu(
  'Band tidak ada di DB → tidak tahu',
  tanyaTutor('Apa manfaat gelombang mikro?', { spektrum: [] }),
)
cekTidakTahu(
  'Band tanpa tabel spektrum tetap tidak tahu walau ada materi',
  tanyaTutor('Apa manfaat gelombang mikro?', { materi }),
)
cekTidakTahu(
  'Bandingkan tanpa tabel spektrum tetap tidak tahu',
  tanyaTutor('Apa bedanya sinar-X dan gamma?', { materi }),
)
cek(
  'Rumus dari materi DB',
  tanyaTutor('Jelaskan rumus c = f × λ!', { materi }),
  'λ = c / f',
)
cek(
  'Bahaya spesifik dari band DB',
  tanyaTutor('Mengapa ultraviolet berbahaya?', { spektrum }),
  'Merusak DNA sel',
)
cek(
  'Petunjuk soal dari DB',
  tanyaTutor('Bantu kerjakan soal ini', { soalAktif }),
  'berbanding terbalik',
)
cek(
  'Pembahasan soal dari DB',
  tanyaTutor('Apa pembahasan soal ini?', { soalAktif }),
  'f naik dan λ turun',
)
cek(
  'Feedback essay dari DB',
  tanyaTutor('Kenapa nilai saya rendah?', { hasilEssay }),
  'Tanpa medium',
)

const soalEssayUji = {
  id: 'e-uji',
  pertanyaan: 'Jelaskan hubungan c = f × λ.',
  konsep: 'c = f × λ, jadi f dan λ berbanding terbalik.',
  contohJawaban: 'c = f × λ dengan c tetap.',
  kataKunci: [
    { label: 'Rumus c = f × λ', kata: ['c = f'], bobot: 3 },
    { label: 'Berbanding terbalik', kata: ['berbanding terbalik'], bobot: 2 },
  ],
}
const essayLokal = periksaEssay(
  'Karena c tetap, rumusnya c = f × λ sehingga frekuensi dan panjang gelombang berbanding terbalik. '.repeat(4),
  soalEssayUji,
)
assert.equal(essayLokal.rincian.length, 2)
assert.ok(essayLokal.rincian.every((r) => r.dapat))
assert.equal(essayLokal.skor, 100)

const rubrikOtomatis = buatRubrikOtomatis(
  'Gelombang elektromagnetik terbentuk dari medan listrik dan medan magnet yang saling membangkitkan. Gelombang ini tidak memerlukan medium.',
)
assert.ok(rubrikOtomatis.length > 0)
assert.ok(rubrikOtomatis.some((k) => k.kata.includes('medan')))

const soalEssayOtomatis = {
  ...soalEssayUji,
  kataKunci: rubrikOtomatis,
  rubrikOtomatis: true,
}
const essayOtomatis = periksaEssay(
  'Gelombang elektromagnetik berasal dari medan listrik dan medan magnet yang saling membangkitkan sehingga bisa merambat tanpa medium. '.repeat(4),
  soalEssayOtomatis,
)
assert.equal(essayOtomatis.rubrikOtomatis, true)
assert.ok(essayOtomatis.skor > 0)

const naik = gabungNilai({ ...essayLokal, skor: 70 }, { skor: 100, penjelasan: 'gemini', saran: ['a'] })
assert.equal(naik.skor, 80)
assert.equal(naik.sumber, 'gemini')
assert.equal(naik.penjelasan, 'gemini')
assert.deepEqual(naik.benar, essayLokal.benar)
assert.deepEqual(naik.rincian, essayLokal.rincian)
assert.equal(gabungNilai({ ...essayLokal, skor: 70 }, { skor: -5 }).skor, 60)
assert.equal(gabungNilai(essayLokal, null).sumber, 'lokal')
assert.equal(gabungNilai(essayLokal, { skor: 'abc' }).sumber, 'lokal')
assert.equal(gabungNilai({ ...essayOtomatis, skor: 0 }, { skor: 90 }).skor, 90)
assert.equal(gabungNilai({ ...essayLokal, rubrikOtomatis: false, skor: 0 }, { skor: 90 }).skor, 10)
console.log('✓ Rubrik essay & gabung nilai')

console.log('Semua uji AI lulus.')
