/** Bank soal latihan ElectraLearn: objektif + essay. */

export const SOAL_OBJEKTIF = [
  {
    id: 'o1',
    tipe: 'konsep',
    pertanyaan:
      'Apa yang membentuk gelombang elektromagnetik sehingga dapat merambat tanpa medium?',
    pilihan: [
      'Getaran partikel medium yang saling mendesak',
      'Medan listrik dan medan magnet yang saling membangkitkan',
      'Perpindahan panas dari benda panas ke benda dingin',
      'Gerakan muatan listrik yang tetap tidak berubah arah',
    ],
    jawaban: 1,
    pembahasan:
      'Medan listrik yang berubah membangkitkan medan magnet, lalu medan magnet yang berubah membangkitkan medan listrik lagi. Rantai ini merambat sendiri sehingga tidak memerlukan medium.',
  },
  {
    id: 'o2',
    tipe: 'konsep',
    pertanyaan: 'Berapakah kecepatan gelombang elektromagnetik di ruang hampa?',
    pilihan: ['3 × 10⁶ m/s', '3 × 10⁸ m/s', '340 m/s', '1,5 × 10⁸ m/s'],
    jawaban: 1,
    pembahasan:
      'Semua gelombang elektromagnetik di ruang hampa merambat dengan kecepatan cahaya, c ≈ 3 × 10⁸ m/s, tidak bergantung pada frekuensinya.',
  },
  {
    id: 'o3',
    tipe: 'konsep',
    pertanyaan:
      'Jika frekuensi suatu gelombang elektromagnetik diperbesar dua kali sementara c tetap, bagaimana panjang gelombangnya?',
    pilihan: [
      'Menjadi dua kali lebih panjang',
      'Tetap sama',
      'Menjadi setengah kali panjang semula',
      'Menjadi empat kali lebih panjang',
    ],
    jawaban: 2,
    pembahasan:
      'Berlaku c = f × λ. Karena c tetap, f dan λ berbanding terbalik. Jika f dikali 2, λ dibagi 2.',
  },
  {
    id: 'o4',
    tipe: 'hitung',
    pertanyaan:
      'Sebuah cahaya merah memiliki frekuensi 5 × 10¹⁴ Hz. Berapakah panjang gelombangnya? (c = 3 × 10⁸ m/s)',
    pilihan: [
      '6 × 10⁻⁷ m',
      '6 × 10⁻⁶ m',
      '1,5 × 10⁷ m',
      '3 × 10⁻⁷ m',
    ],
    jawaban: 0,
    pembahasan:
      'λ = c / f = (3 × 10⁸) / (5 × 10¹⁴) = 0,6 × 10⁻⁶ m = 6 × 10⁻⁷ m = 600 nm.',
  },
  {
    id: 'o5',
    tipe: 'hitung',
    pertanyaan:
      'Gelombang radio memiliki panjang gelombang 3 m. Berapakah frekuensinya?',
    pilihan: ['10⁶ Hz', '10⁸ Hz', '10¹⁰ Hz', '3 × 10⁸ Hz'],
    jawaban: 1,
    pembahasan:
      'f = c / λ = (3 × 10⁸) / 3 = 10⁸ Hz = 100 MHz, termasuk wilayah gelombang radio.',
  },
  {
    id: 'o6',
    tipe: 'konsep',
    pertanyaan: 'Urutan spektrum elektromagnetik dari frekuensi terendah ke tertinggi adalah …',
    pilihan: [
      'Gamma → sinar-X → UV → cahaya → inframerah → mikro → radio',
      'Radio → mikro → inframerah → cahaya → UV → sinar-X → gamma',
      'Radio → cahaya → mikro → inframerah → UV → gamma → sinar-X',
      'Inframerah → radio → mikro → cahaya → UV → sinar-X → gamma',
    ],
    jawaban: 1,
    pembahasan:
      'Frekuensi naik dan panjang gelombang turun dari radio menuju gamma. Cahaya tampak berada di antara inframerah dan ultraviolet.',
  },
  {
    id: 'o7',
    tipe: 'konsep',
    pertanyaan: 'Teknologi berikut yang memanfaatkan gelombang mikro adalah …',
    pilihan: ['Remot televisi', 'Oven microwave dan Wi-Fi', 'Lampu LED', 'Mesin rontgen'],
    jawaban: 1,
    pembahasan:
      'Oven microwave memanaskan air dalam makanan, sedangkan Wi-Fi memakai gelombang mikro untuk mengirim data. Remot memakai inframerah, LED memakai cahaya tampak, rontgen memakai sinar-X.',
  },
  {
    id: 'o8',
    tipe: 'konsep',
    pertanyaan:
      'Paparan ultraviolet berlebih berbahaya terutama karena …',
    pilihan: [
      'Menurunkan kecepatan cahaya di udara',
      'Mengubah panjang gelombang menjadi lebih panjang',
      'Merusak DNA sel dan meningkatkan risiko kanker kulit',
      'Membuat benda menjadi bermuatan listrik statis',
    ],
    jawaban: 2,
    pembahasan:
      'Ultraviolet termasuk radiasi pengion dengan energi cukup untuk merusak ikatan molekul dan DNA sel kulit.',
  },
]

export const SOAL_ESSAY = [
  {
    id: 'e1',
    tipe: 'essay',
    topik: 'Pembentukan gelombang',
    pertanyaan:
      'Jelaskan bagaimana gelombang elektromagnetik terbentuk dan mengapa gelombang ini tidak memerlukan medium untuk merambat!',
    kataKunci: [
      { label: 'Muatan berakselerasi/bergetar sebagai sumber', kata: ['muatan', 'elektron', 'akselerasi', 'bergetar'], bobot: 2 },
      { label: 'Medan listrik', kata: ['medan listrik', 'listrik'], bobot: 2 },
      { label: 'Medan magnet', kata: ['medan magnet', 'magnet'], bobot: 2 },
      { label: 'Saling membangkitkan/berubah', kata: ['membangkitkan', 'berubah', 'menginduksi', 'saling'], bobot: 2 },
      { label: 'Arah saling tegak lurus', kata: ['tegak lurus', 'tegaklurus', 'siku'], bobot: 1 },
      { label: 'Tidak memerlukan medium / bisa di hampa', kata: ['tidak memerlukan medium', 'tanpa medium', 'hampa', 'ruang hampa', 'vakum'], bobot: 2 },
      { label: 'Contoh cahaya atau sinyal', kata: ['cahaya', 'radio', 'matahari', 'wi-fi', 'sinyal'], bobot: 1 },
    ],
    konsep:
      'Gelombang elektromagnetik lahir dari muatan yang berakselerasi. Perubahan medan listrik membangkitkan medan magnet dan sebaliknya, membentuk rantai yang merambat. Karena yang bergetar adalah medan, bukan partikel material, gelombang ini bisa menjalani ruang hampa.',
    contohJawaban:
      'Gelombang elektromagnetik terbentuk ketika muatan listrik, misalnya elektron di antena, bergerak berakselerasi atau bergetar. Getaran muatan menghasilkan medan listrik yang berubah; medan listrik yang berubah membangkitkan medan magnet, lalu medan magnet yang berubah membangkitkan medan listrik lagi. Kedua medan ini saling tegak lurus dan merambat menjauh dari sumber. Karena yang bergetar adalah medan, bukan partikel zat, gelombang ini tidak memerlukan medium dan dapat merambat melalui ruang hampa. Contohnya adalah cahaya matahari yang sampai ke bumi.',
  },
  {
    id: 'e2',
    tipe: 'essay',
    topik: 'Hubungan c = f × λ',
    pertanyaan:
      'Jelaskan hubungan antara kecepatan rambat, frekuensi, dan panjang gelombang suatu gelombang elektromagnetik! Apa yang terjadi pada panjang gelombang jika frekuensinya dinaikkan?',
    kataKunci: [
      { label: 'Rumus c = f × λ', kata: ['c = f', 'c=f', 'c = f ×', 'c=f×', 'c = f .', 'kecepatan = frekuensi'], bobot: 3 },
      { label: 'Nilai kecepatan cahaya 3 × 10⁸ m/s', kata: ['3 x 10', '3 × 10', '3.10', '300000', '3 10⁸'], bobot: 2 },
      { label: 'Satuan meter per detik (m/s)', kata: ['m/s', 'meter per detik', 'ms⁻¹'], bobot: 1 },
      { label: 'Frekuensi dan panjang gelombang berbanding terbalik', kata: ['berbanding terbalik', 'terbalik', 'naik', 'menurun', 'mendek', 'memperkecil'], bobot: 2 },
      { label: 'Penjelasan f naik menyebabkan λ turun', kata: ['panjang gelombang menjadi', 'panjang gelombang turun', 'panjang gelombang jadi', 'lambda turun', 'λ turun', 'menjadi lebih pendek', 'jadi lebih pendek', 'lebih pendek', 'semakin pendek', 'memendek'], bobot: 2 },
      { label: 'Karena c tetap/konstan di ruang hampa', kata: ['tetap', 'konstan', 'hampa'], bobot: 2 },
      { label: 'Konsep energi atau contoh spektrum', kata: ['energi', 'radio', 'gamma', 'mikro', 'cahaya', 'uv'], bobot: 1 },
    ],
    konsep:
      'Dalam satu detik gelombang melakukan f getaran dan setiap getaran menempuh satu panjang gelombang λ, sehingga c = f × λ. Di ruang hampa c tetap 3 × 10⁸ m/s, sehingga f dan λ berbanding terbalik: jika f naik, λ turun. Frekuensi yang tinggi juga berarti energi gelombang lebih besar.',
    contohJawaban:
      'Kecepatan rambat c, frekuensi f, dan panjang gelombang λ dihubungkan oleh c = f × λ. Di ruang hampa, c bernilai tetap sekitar 3 × 10⁸ m/s. Karena c konstan, f dan λ berbanding terbalik: ketika frekuensi dinaikkan, panjang gelombangnya menjadi lebih pendek, dan sebaliknya. Misalnya gelombang radio berfrekuensi rendah memiliki panjang gelombang panjang, sedangkan sinar gamma berfrekuensi sangat tinggi memiliki panjang gelombang sangat pendek serta energi yang lebih besar.',
  },
]
