/**
 * Mesin AI lokal ElectraLearn.
 * Seluruh fungsi murni dan sinkron: tidak memerlukan API key atau internet.
 * Antarmukanya sengaja dibuat sederhana agar nanti bisa diganti pemanggil API.
 */

function normalisasi(teks = '') {
  return String(teks)
    .toLowerCase()
    .replace(/λ/g, ' lambda ')
    .replace(/×/g, ' x ')
    .replace(/[^\p{L}\p{N}\s=.,/+\-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function daftar(items) {
  if (items.length <= 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} dan ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`
}

function grade(skor) {
  if (skor >= 85) return 'Sangat baik'
  if (skor >= 70) return 'Baik'
  if (skor >= 50) return 'Cukup'
  return 'Perlu latihan'
}

/**
 * Menilai jawaban essay berdasarkan konsep kunci, struktur, dan kelengkapan kalimat.
 * Feedback yang dikembalikan selalu merujuk pada apa yang benar-benar ditulis murid.
 */
export function periksaEssay(jawaban = '', soal) {
  const teks = normalisasi(jawaban)
  const jumlahKata = teks.split(/\s+/).filter(Boolean).length
  const ketemu = []
  const belum = []
  let dapat = 0
  let total = 0

  ;(soal?.kataKunci ?? []).forEach((kunci) => {
    total += kunci.bobot
    const ada = kunci.kata.some((alias) => teks.includes(normalisasi(alias)))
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

  const penjelasan = `${bagianBenar} ${bagianKurang}\n\n${soal?.konsep ?? ''}`.trim()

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
    penjelasan,
    saran,
    contohJawaban: soal?.contohJawaban ?? '',
    jawaban,
    jumlahKata,
  }
}

const PENGETAHUAN = {
  definisi: {
    judul: 'Pengertian gelombang elektromagnetik',
    langkah: [
      'Gelombang elektromagnetik adalah gelombang yang terbentuk dari medan listrik dan medan magnet yang bergetar bersama.',
      'Arah getar medan listrik dan medan magnet saling tegak lurus, dan keduanya tegak lurus terhadap arah rambat gelombang.',
      'Karena yang bergetar adalah medan, bukan partikel zat, gelombang ini tidak butuh medium. Itu sebabnya cahaya bisa menembus ruang hampa.',
    ],
    contoh: 'Cahaya matahari, gelombang radio, Wi-Fi, dan sinar-X semuanya adalah gelombang elektromagnetik.',
  },
  pembentukan: {
    judul: 'Bagaimana gelombang elektromagnetik terbentuk?',
    langkah: [
      'Mulai dari muatan listrik yang bergetar atau berakselerasi, misalnya elektron di dalam antena.',
      'Muatan yang bergerak menghasilkan medan magnet. Karena gerakannya berubah, medan magnetnya juga berubah.',
      'Medan magnet yang berubah membangkitkan medan listrik (Hukum Faraday), lalu medan listrik yang berubah membangkitkan medan magnet lagi (Hukum Ampère–Maxwell).',
      'Rantai saling membangkitkan ini merambat menjauh dari sumber sebagai gelombang elektromagnetik.',
    ],
    contoh: 'Bayangkan elektron di antena radio yang bergetar jutaan kali per detik. Getaran itulah yang melepaskan sinyal radio.',
  },
  karakteristik: {
    judul: 'Karakteristik gelombang elektromagnetik',
    langkah: [
      'Bersifat transversal: arah getar medan tegak lurus arah rambat.',
      'Di ruang hampa, kecepatannya selalu c ≈ 3 × 10⁸ m/s untuk semua frekuensi.',
      'Mengalami pemantulan, pembiasan, difraksi, interferensi, dan polarisasi seperti gelombang pada umumnya.',
      'Membawa energi. Makin tinggi frekuensinya, makin besar energinya (E = h × f).',
    ],
    contoh: 'Sedotan yang tampak bengkok dalam gelas adalah contoh pembiasan cahaya.',
  },
  rumus: {
    judul: 'Hubungan c, f, dan λ',
    langkah: [
      'Dalam 1 detik, gelombang bergetar sebanyak f kali. Tiap getaran menempuh jarak λ, maka c = f × λ.',
      'Rumus turunannya: f = c / λ dan λ = c / f.',
      'Di ruang hampa c tetap, sehingga f dan λ berbanding terbalik. Jika f naik, λ turun.',
      'Satuan yang dipakai: c dalam m/s, f dalam Hz, λ dalam m.',
    ],
    contoh: 'f = 5 × 10¹⁴ Hz ⇒ λ = (3 × 10⁸)/(5 × 10¹⁴) = 6 × 10⁻⁷ m = 600 nm.',
  },
  spektrum: {
    judul: 'Spektrum elektromagnetik',
    langkah: [
      'Urutan dari frekuensi terendah ke tertinggi: radio → mikro → inframerah → cahaya tampak → ultraviolet → sinar-X → gamma.',
      'Makin ke kanan, frekuensi dan energi naik, sedangkan panjang gelombang turun.',
      'Cahaya tampak hanya bagian sangat sempit: merah frekuensinya paling rendah, ungu paling tinggi.',
      'Batas antarwilayah bersifat bertahap, bukan garis tajam.',
    ],
    contoh: 'Wi-Fi memakai mikro, remot memakai inframerah, rontgen memakai sinar-X.',
  },
  bahaya: {
    judul: 'Dampak dan bahaya gelombang elektromagnetik',
    langkah: [
      'Radio, mikro, inframerah, dan cahaya termasuk non-pengion. Energinya rendah, efek utamanya adalah pemanasan.',
      'Ultraviolet, sinar-X, dan gamma termasuk pengion. Energinya cukup untuk merusak DNA sel.',
      'Risiko ditentukan oleh jenis gelombang, intensitas, lama paparan, dan jarak dari sumber.',
      'Lindungi diri dengan membatasi waktu, menjaga jarak, dan memakai perisai yang sesuai.',
    ],
    contoh: 'Memakai tabir surya saat matahari terik dan apron timbal saat pemeriksaan rontgen.',
  },
  manfaat: {
    judul: 'Manfaat gelombang elektromagnetik',
    langkah: [
      'Komunikasi: radio, televisi, Wi-Fi, seluler, satelit, dan serat optik.',
      'Kesehatan: rontgen, CT scan, sterilisasi ultraviolet, dan radioterapi sinar gamma.',
      'Kehidupan sehari-hari: oven microwave, remot inframerah, lampu LED, dan termometer digital.',
    ],
    contoh: 'Saat kamu membuka Wi-Fi, sebenarnya kamu memakai gelombang mikro untuk bertukar data.',
  },
  simulasi: {
    judul: 'Membaca hasil simulasi',
    langkah: [
      'Perhatikan nilai frekuensi f di slider, lalu lihat panjang gelombang λ yang dihitung dari λ = c / f.',
      'Cocokkan nilai f dengan wilayah spektrum untuk mengetahui jenis gelombangnya.',
      'Bentuk gelombang di layar mengikuti panjang gelombang: makin rapat gelombangnya, makin tinggi frekuensinya.',
      'Terakhir, kaitkan jenis gelombang itu dengan manfaat dan potensi dampaknya.',
    ],
    contoh: 'Coba geser slider ke kanan: frekuensi naik, gelombang makin rapat, dan jenisnya berubah dari radio menuju gamma.',
  },
  soal: {
    judul: 'Bertahap, bukan jawaban instan',
    langkah: [
      'Sebagai tutor, saya akan memberi petunjuk dulu supaya kamu bisa berlatih berpikir, bukan sekadar menyalin jawaban.',
      'Langkah 1: baca pertanyaan dan temukan besaran yang diketahui (misalnya f atau λ).',
      'Langkah 2: pilih rumus yang sesuai. Untuk gelombang elektromagnetik, gunakan c = f × λ.',
      'Langkah 3: substitusikan angka beserta satuan, lalu hitung dan cek kembali masuk akal tidaknya hasilnya.',
    ],
    contoh: 'Coba tulis jawabanmu sendiri, lalu gunakan tombol Periksa dengan AI agar saya bisa memberi masukan yang spesifik.',
  },
}

const URUTAN_INTEN = [
  ['simulasi', /simulasi|slider|hasil simulasi|grafik gelombang|perubahan frekuensi/i],
  ['soal', /soal|jawaban|jawab|kerjakan|pembahasan|petunjuk|hint|nilai saya|skor saya/i],
  ['bahaya', /bahaya|dampak|risiko|kanker|berbahaya|tidak aman|pengion|radiasi/i],
  ['manfaat', /manfaat|kegunaan|digunakan untuk|aplikasi|fungsi/i],
  ['spektrum', /spektrum|jenis|urutan|radio|mikro|inframerah|ultraviolet|\buv\b|sinar[- ]?x|gamma|cahaya tampak|warna/i],
  ['rumus', /rumus|hubungan|hitung|perhitungan|panjang gelombang|frekuensi|c\s*=\s*f|lambda|λ/i],
  ['pembentukan', /terbentuk|pembentukan|bagaimana|mengapa|medan listrik|medan magnet|induksi/i],
  ['karakteristik', /karakteristik|sifat|ciri|transversal|merambat|kecepatan/i],
  ['definisi', /pengertian|definisi|apa itu|apakah|artinya|mengerti/i],
]

export function deteksiIntent(pertanyaan) {
  for (const [id, pola] of URUTAN_INTEN) {
    if (pola.test(pertanyaan)) return id
  }
  return null
}

/** Narasi otomatis untuk hasil simulasi yang sedang dilihat murid. */
export function jelajahSimulasi(info) {
  if (!info?.band) return 'Geser slider frekuensi untuk melihat penjelasan otomatis.'
  return (
    `Saat ini kamu memilih ${info.band.nama} dengan frekuensi ${info.fTeks} ` +
    `(${info.fIlmuh} Hz). Memakai c = f × λ, panjang gelombangnya adalah ` +
    `λ = c / f = ${info.lambdaTeks} (${info.lambdaIlmuh} m).\n\n` +
    `Karena ${info.band.nama} berada di wilayah itu, gelombang ini biasa dipakai untuk ` +
    `${info.band.manfaat[0].toLowerCase()}. ${info.band.dampak}`
  )
}

/** Memilih bagian materi yang paling relevan dengan pertanyaan murid. */
function jawabDariMateri(pertanyaan, materi) {
  const judul = materi.judul || 'materi ini'
  const potongan = [
    ...(materi.paragraf ?? []).map((teks) => ({ teks, bobot: 1 })),
    ...(materi.poin ?? []).map((p) => ({ teks: `${p.judul}: ${p.isi}`, bobot: 2 })),
    ...(materi.contoh ?? []).map((c) => ({ teks: `Contoh: ${c}`, bobot: 1 })),
  ]

  const kataTanya = normalisasi(pertanyaan).split(' ').filter((k) => k.length > 3)
  const urutan = potongan
    .map((item) => {
      const isi = normalisasi(item.teks)
      const cocok = kataTanya.filter((k) => isi.includes(k)).length
      return { ...item, skor: cocok * item.bobot }
    })
    .sort((a, b) => b.skor - a.skor)

  const pilihan = urutan.filter((item) => item.skor > 0).slice(0, 3)
  const isiTerpilih = (pilihan.length ? pilihan : urutan.slice(0, 2)).map((item) => `• ${item.teks}`)

  const hasil = [
    `Berdasarkan materi "${judul}" yang kamu baca, ini bagian yang paling relevan dengan pertanyaanmu:`,
    '',
    ...isiTerpilih,
  ]
  if (materi.ringkasan) hasil.push('', `Ringkasnya: ${materi.ringkasan}`)
  hasil.push('', 'Kalau masih ada yang membingungkan, sebutkan bagiannya ya. Saya siap menjelaskan lebih lanjut.')
  return hasil.join('\n')
}

/**
 * Menjawab pertanyaan murid sebagai tutor.
 * @param {string} pertanyaan teks pertanyaan
 * @param {object} konteks opsional: { teks, info, mode, materi }
 */
export function tanyaTutor(pertanyaan = '', konteks = {}) {
  const q = String(pertanyaan).trim()
  if (!q) {
    return 'Silakan ketik pertanyaanmu tentang gelombang elektromagnetik. Saya siap membantu menjelaskan konsep, rumus, atau langkah menyelesaikan soal.'
  }

  const ctxTeks = typeof konteks === 'string' ? konteks : konteks?.teks || ''
  const info = typeof konteks === 'object' ? konteks.info : null
  const materi = typeof konteks === 'object' ? konteks.materi : null
  const intent = deteksiIntent(q)

  if (!intent) {
    if (materi) return jawabDariMateri(q, materi)
    return (
      'Pertanyaan menarik! Saya bisa membantu menjelaskan:\n' +
      '• Pengertian dan pembentukan gelombang elektromagnetik\n' +
      '• Karakteristik serta rumus c = f × λ\n' +
      '• Spektrum, manfaat, dan bahayanya\n' +
      '• Petunjuk mengerjakan soal langkah demi langkah\n\n' +
      'Coba sebutkan bagian yang paling ingin kamu bahas, ya.'
    )
  }

  if (materi && intent !== 'soal') {
    return jawabDariMateri(q, materi)
  }

  const pengetahuan = PENGETAHUAN[intent]
  const bagian = [
    `${pengetahuan.judul}`,
    '',
    ...pengetahuan.langkah.map((l, i) => `${i + 1}. ${l}`),
    '',
    `Contoh: ${pengetahuan.contoh}`,
  ]

  if (intent === 'soal') {
    bagian.splice(
      1,
      0,
      'Saya tidak akan langsung memberi kunci jawaban karena kamu sedang berlatih. Ikuti petunjuk ini dulu:',
    )
  }

  const butuhInfo = intent === 'simulasi' || intent === 'rumus'
  if (info && butuhInfo) {
    bagian.push('', 'Dari simulasi yang sedang kamu lihat: ' + jelajahSimulasi(info))
  }

  if (ctxTeks && intent === 'soal') {
    bagian.push('', `Konteks percakapan: ${ctxTeks}`)
  }
  if (materi && intent === 'soal') {
    bagian.push('', `Materi terkait: ${materi.ringkasan || materi.judul}`)
  }

  return bagian.join('\n')
}

export function saranPertanyaan() {
  return [
    'Apa itu gelombang elektromagnetik?',
    'Bagaimana gelombang elektromagnetik terbentuk?',
    'Jelaskan rumus c = f × λ!',
    'Apa bedanya sinar-X dan sinar gamma?',
    'Mengapa ultraviolet berbahaya?',
    'Bantu saya mengerjakan soal perhitungan',
  ]
}

export function ringkasFeedback(hasil) {
  if (!hasil) return ''
  return `Nilai essay: ${hasil.skor}/100 (${hasil.grade}). ${hasil.benar.length} konsep benar, ${hasil.kurang.length} konsep perlu ditambah.`
}
