/**
 * Data tujuh wilayah spektrum elektromagnetik.
 * Rentang frekuensi memakai pendekatan logaritmik yang umum dipakai di buku teks SMA.
 */
export const SPEKTRUM = [
  {
    id: 'radio',
    nama: 'Gelombang Radio',
    singkatan: 'Radio',
    fMin: 1e4,
    fMax: 1e9,
    rentangFrekuensi: '10⁴ – 10⁹ Hz',
    rentangPanjang: '> 0,1 m',
    warna: '#38BDF8',
    ikon: 'radio',
    deskripsi:
      'Frekuensi paling rendah dengan panjang gelombang paling panjang. Mudah menjangkau area luas karena dapat merambat mengikuti permukaan bumi dan dipantulkan ionosfer.',
    sumber: 'Pemancar radio dan televisi, antena komunikasi, radar jarak jauh.',
    manfaat: [
      'Siaran radio AM/FM dan televisi',
      'Komunikasi maritim, penerbangan, dan amatir',
      'Radar untuk navigasi dan pengawasan cuaca',
    ],
    dampak:
      'Umumnya aman pada daya normal. Paparan daya sangat tinggi dapat menghangatkan jaringan tubuh, sehingga petugas pemancar memakai batas paparan keselamatan.',
    contoh: ['Radio FM 100 MHz', 'TV analog', 'Radio amatir'],
  },
  {
    id: 'mikro',
    nama: 'Gelombang Mikro',
    singkatan: 'Mikro',
    fMin: 1e9,
    fMax: 1e12,
    rentangFrekuensi: '10⁹ – 10¹² Hz',
    rentangPanjang: '0,1 mm – 0,1 m',
    warna: '#22D3EE',
    ikon: 'wifi',
    deskripsi:
      'Panjang gelombangnya sudah cukup pendek sehingga bisa dipancarkan dalam berkas sempit dan membawa banyak informasi.',
    sumber: 'Oven microwave, router Wi-Fi, telepon seluler, satelit komunikasi, radar.',
    manfaat: [
      'Memasak dan memanaskan makanan secara cepat',
      'Wi-Fi, Bluetooth, dan jaringan seluler',
      'Komunikasi satelit dan GPS',
    ],
    dampak:
      'Dapat menimbulkan efek pemanasan pada jaringan tubuh. Oven microwave aman selama pintu dan segelnya tidak rusak.',
    contoh: ['Wi-Fi 2,4 GHz', 'Microwave 2,45 GHz', 'Radar cuaca'],
  },
  {
    id: 'inframerah',
    nama: 'Inframerah',
    singkatan: 'Inframerah',
    fMin: 1e12,
    fMax: 3.8e14,
    rentangFrekuensi: '10¹² – 3,8 × 10¹⁴ Hz',
    rentangPanjang: '780 nm – 0,1 mm',
    warna: '#FB923C',
    ikon: 'thermometer',
    deskripsi:
      'Berada tepat di bawah frekuensi cahaya merah yang masih bisa dilihat mata. Inframerah sangat terkait dengan panas atau radiasi termal.',
    sumber: 'Benda hangat, tubuh manusia, matahari, remot kontrol, kamera termal.',
    manfaat: [
      'Remot kontrol televisi dan perangkat elektronik',
      'Kamera termal dan pengukur suhu tanpa kontak',
      'Terapi fisik dan pengeringan cat',
    ],
    dampak:
      'Paparan kuat dapat menyebabkan luka bakar pada kulit dan kerusakan retina mata, meskipun cahayanya tidak terlihat.',
    contoh: ['Remot TV', 'Termometer inframerah', 'Kamera night vision'],
  },
  {
    id: 'tampak',
    nama: 'Cahaya Tampak',
    singkatan: 'Cahaya',
    fMin: 3.8e14,
    fMax: 7.9e14,
    rentangFrekuensi: '3,8 × 10¹⁴ – 7,9 × 10¹⁴ Hz',
    rentangPanjang: '380 – 750 nm',
    warna: '#FBBF24',
    gradient:
      'linear-gradient(90deg, #ef4444 0%, #f97316 17%, #facc15 34%, #22c55e 51%, #06b6d4 68%, #3b82f6 84%, #a855f7 100%)',
    ikon: 'sun',
    deskripsi:
      'Satu-satunya bagian spektrum yang dapat dilihat mata manusia. Merah memiliki frekuensi terendah, ungu memiliki frekuensi tertinggi.',
    sumber: 'Matahari, lampu LED, lampu pijar, layar perangkat, api.',
    manfaat: [
      'Penglihatan dan pencahayaan',
      'Fotosintesis tumbuhan',
      'Serat optik dan laser untuk komunikasi',
    ],
    dampak:
      'Cahaya biru kuat dari layar dapat menyebabkan lelah mata. Sinar laser berdaya tinggi berbahaya bagi retina.',
    contoh: ['Pelangi', 'Lampu LED', 'Laser pointer'],
  },
  {
    id: 'ultraviolet',
    nama: 'Ultraviolet',
    singkatan: 'UV',
    fMin: 7.9e14,
    fMax: 1e17,
    rentangFrekuensi: '7,9 × 10¹⁴ – 10¹⁷ Hz',
    rentangPanjang: '10 – 380 nm',
    warna: '#A78BFA',
    ikon: 'shield',
    deskripsi:
      'Frekuensinya lebih tinggi dari cahaya ungu sehingga tidak terlihat. UV memiliki energi yang cukup untuk mengubah molekul, termasuk DNA.',
    sumber: 'Matahari, lampu UV, mesin las busur listrik, lampu kills bakteri.',
    manfaat: [
      'Pembentukan vitamin D dalam kulit',
      'Sterilisasi alat dan air',
      'Pencahayaan fluoresen dan deteksi tanda tangan',
    ],
    dampak:
      'Paparan berlebih menyebabkan sunburn, penuaan kulit, katarak, dan meningkatkan risiko kanker kulit.',
    contoh: ['Sinar matahari', 'Lampu UV sterilisasi', 'Las listrik'],
  },
  {
    id: 'sinar-x',
    nama: 'Sinar-X',
    singkatan: 'Sinar-X',
    fMin: 1e17,
    fMax: 1e20,
    rentangFrekuensi: '10¹⁷ – 10²⁰ Hz',
    rentangPanjang: '0,001 – 10 nm',
    warna: '#818CF8',
    ikon: 'scan',
    deskripsi:
      'Daya tembusnya sangat tinggi, tetapi jaringan tubuh menyerapnya dengan tingkat berbeda sehingga bisa membentuk bayangan dalam.',
    sumber: 'Tabung sinar-X, mesin CT scan, perangkat sinar-X bandara, benda astronomi.',
    manfaat: [
      'Rontgen dan CT scan untuk diagnosis medis',
      'Pemeriksaan bagasi di bandara',
      'Analisis struktur kristal dan material',
    ],
    dampak:
      'Termasuk radiasi pengion. Paparan berlebih dapat merusak DNA dan meningkatkan risiko kanker, sehingga dosisnya dibatasi ketat.',
    contoh: ['Rontgen dada', 'CT scan', 'Pemindai bandara'],
  },
  {
    id: 'gamma',
    nama: 'Sinar Gamma',
    singkatan: 'Gamma',
    fMin: 1e20,
    fMax: 1e24,
    rentangFrekuensi: '> 10²⁰ Hz',
    rentangPanjang: '< 0,001 nm',
    warna: '#FB7185',
    ikon: 'atom',
    deskripsi:
      'Frekuensi dan energi tertinggi dalam spektrum. Dihasilkan oleh proses nuklir dan peristiwa kosmik yang sangat energik.',
    sumber: 'Peluruhan inti radioaktif, reaksi nuklir, supernova, lubang hitam.',
    manfaat: [
      'Radioterapi untuk membunuh sel kanker',
      'Sterilisasi peralatan medis dan makanan',
      'Pencitraan PET dan pengukuran ketebalan industri',
    ],
    dampak:
      'Sangat berbahaya karena daya tembus dan energinya tinggi. Harus ditangani dengan perisai timbal dan pengawasan ketat.',
    contoh: ['Radioterapi kanker', 'Sumber Co-60', 'Ledakan supernova'],
  },
]
