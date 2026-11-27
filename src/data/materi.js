/** Delapan submateri Gelombang Elektromagnetik untuk siswa SMA Kelas XII. */
export const MATERI = [
  {
    id: 'pengertian',
    judul: 'Pengertian Gelombang Elektromagnetik',
    ikon: 'sparkles',
    visual: 'definisi',
    ringkasan:
      'Gelombang yang terbentuk dari medan listrik dan medan magnet yang bergetar saling tegak lurus.',
    paragraf: [
      'Gelombang elektromagnetik adalah gelombang yang dihasilkan oleh getaran medan listrik dan medan magnet yang saling berhubungan. Kedua medan ini bergetar secara bersamaan dan arah getarnya saling tegak lurus, serta tegak lurus terhadap arah rambatnya.',
      'Berbeda dengan gelombang mekanik seperti gelombang air atau suara, gelombang elektromagnetik tidak memerlukan medium untuk merambat. Itulah sebabnya cahaya matahari dan sinyal radio dapat menembus ruang hampa angkasa sampai ke bumi.',
      'Contoh gelombang elektromagnetik di sekitarmu sangat banyak: cahaya, gelombang radio, gelombang mikro Wi-Fi, inframerah remot, ultraviolet matahari, sinar-X di rumah sakit, dan sinar gamma.',
    ],
    poin: [
      { judul: 'Medan listrik dan magnet', isi: 'Keduanya bergetar secara periodik dan saling menguatkan.' },
      { judul: 'Arah getar', isi: 'Medan listrik ⟂ medan magnet ⟂ arah perambatan gelombang.' },
      { judul: 'Tanpa medium', isi: 'Dapat merambat dalam ruang hampa maupun dalam bahan.' },
      { judul: 'Sifat gelombang', isi: 'Memiliki frekuensi, panjang gelombang, periode, dan amplitudo.' },
    ],
    contoh: ['Cahaya matahari', 'Sinyal Wi-Fi', 'Siaran radio', 'Rontgen'],
  },
  {
    id: 'pembentukan',
    judul: 'Pembentukan Gelombang Elektromagnetik',
    ikon: 'zap',
    visual: 'pembentukan',
    ringkasan:
      'Muatan listrik yang berakselerasi memunculkan medan magnet berubah, yang lalu menimbulkan medan listrik baru.',
    paragraf: [
      'Segalanya dimulai dari muatan listrik yang bergerak berakselerasi, misalnya elektron yang bergetar di dalam antena. Muatan yang bergerak menghasilkan medan magnet. Karena gerakannya berubah-ubah, medan magnet yang dihasilkan juga berubah.',
      'Medan magnet yang berubah akan menginduksi medan listrik, sesuai hukum Faraday. Medan listrik yang berubah kembali menginduksi medan magnet, sesuai hukum Ampère–Maxwell. Proses saling membangkitkan ini merambat menjauh dari sumber sebagai gelombang.',
      'Maka, gelombang elektromagnetik bukanlah "benda" yang bergerak, melainkan gangguan medan yang merambat. Energi yang dibawa gelombang berasal dari kerja sumber yang menggetarkan muatan.',
    ],
    poin: [
      { judul: 'Sumber', isi: 'Muatan listrik yang berakselerasi atau bergetar.' },
      { judul: 'Rantai sebab-akibat', isi: 'Medan listrik berubah → medan magnet berubah → medan listrik baru, dan seterusnya.' },
      { judul: 'Hukum yang mendasari', isi: 'Hukum Faraday dan hukum Ampère–Maxwell.' },
      { judul: 'Arah rambat', isi: 'Dapat ditentukan dengan aturan tangan kanan untuk arah medan listrik, magnet, dan rambat.' },
    ],
    contoh: ['Elektron bergetar di antena pemancar', 'Transisi elektron dalam atom yang memancarkan cahaya'],
  },
  {
    id: 'karakteristik',
    judul: 'Karakteristik Gelombang Elektromagnetik',
    ikon: 'activity',
    visual: 'karakteristik',
    ringkasan:
      'Merambat lurus, mengalami pemantulan, pembiasan, difraksi, interferensi, dan memiliki sifat transversal.',
    paragraf: [
      'Gelombang elektromagnetik termasuk gelombang transversal: arah getar medannya tegak lurus dengan arah rambat. Gelombang ini juga membawa energi dan momentum, sehingga dapat mendorong benda sangat ringan, fenomena yang dikenal sebagai tekanan radiasi.',
      'Seperti gelombang pada umumnya, gelombang elektromagnetik mengalami pemantulan (misalnya cahaya pada cermin), pembiasan (cahaya membengkok saat masuk air), difraksi (melewati celah sempit), dan interferensi (dua gelombang saling menguatkan atau melemahkan).',
      'Di ruang hampa, semua gelombang elektromagnetik memiliki kecepatan yang sama, yaitu kecepatan cahaya c ≈ 3 × 10⁸ m/s, berapapun frekuensinya. Di dalam medium seperti air atau kaca, kecepatannya menjadi lebih kecil.',
    ],
    poin: [
      { judul: 'Transversal', isi: 'Getaran medan tegak lurus arah rambat.' },
      { judul: 'Kecepatan tetap di hampa', isi: 'c ≈ 3 × 10⁸ m/s untuk seluruh spektrum.' },
      { judul: 'Sifat gelombang', isi: 'Pemantulan, pembiasan, difraksi, interferensi, polarisasi.' },
      { judul: 'Membawa energi', isi: 'Energi naik seiring frekuensi: E = h·f.' },
    ],
    contoh: ['Cahaya dipantulkan cermin', 'Sedotan tampak bengkok di dalam gelas', 'Layar LCD memakai polarisasi'],
  },
  {
    id: 'hubungan',
    judul: 'Hubungan Kecepatan, Frekuensi, dan Panjang Gelombang',
    ikon: 'sigma',
    visual: 'rumus',
    ringkasan: 'c = f × λ. Pada kecepatan tetap, frekuensi dan panjang gelombang berbanding terbalik.',
    paragraf: [
      'Dalam satu detik, gelombang menjalani f getaran. Setiap getaran menempuh jarak satu panjang gelombang λ. Maka jarak yang ditempuh per detik, yaitu kecepatan c, sama dengan frekuensi dikali panjang gelombang: c = f × λ.',
      'Karena c bernilai tetap di ruang hampa, menaikkan frekuensi akan memendekkan panjang gelombang, dan sebaliknya. Hubungan ini disebut berbanding terbalik. Maka gelombang radio yang frekuensinya rendah memiliki panjang gelombang sangat panjang, sedangkan sinar gamma yang frekuensinya tinggi memiliki panjang gelombang sangat pendek.',
      'Dari rumus utama kita juga bisa mencari f = c / λ atau λ = c / f. Perhatikan satuan: f dalam hertz (Hz), λ dalam meter (m), dan c dalam meter per detik (m/s).',
    ],
    poin: [
      { judul: 'Rumus utama', isi: 'c = f × λ' },
      { judul: 'Turunan', isi: 'f = c / λ dan λ = c / f' },
      { judul: 'Berbanding terbalik', isi: 'f naik ⇒ λ turun, dengan c tetap.' },
      { judul: 'Satuan', isi: 'c (m/s), f (Hz = 1/s), λ (m).' },
    ],
    contoh: [
      'f = 100 MHz ⇒ λ = 3 m',
      'f = 5 × 10¹⁴ Hz ⇒ λ = 6 × 10⁻⁷ m = 600 nm',
    ],
  },
  {
    id: 'spektrum',
    judul: 'Spektrum Elektromagnetik',
    ikon: 'palette',
    visual: 'spektrum',
    ringkasan:
      'Urutan seluruh jenis gelombang elektromagnetik berdasarkan frekuensi atau panjang gelombangnya.',
    paragraf: [
      'Spektrum elektromagnetik adalah rentang seluruh gelombang elektromagnetik yang disusun dari frekuensi terendah hingga tertinggi. Urutannya: gelombang radio, gelombang mikro, inframerah, cahaya tampak, ultraviolet, sinar-X, dan sinar gamma.',
      'Semakin ke kanan dalam urutan itu, frekuensi dan energi meningkat, sedangkan panjang gelombangnya menyusut. Cahaya tampak hanya merupakan jendela sangat sempit di tengah spektrum yang bisa dilihat manusia.',
      'Batas antarwilayah sebenarnya bukan garis tajam, melainkan transisi bertahap. Pembagian ini dibuat untuk memudahkan kita mempelajari sifat dan penggunaan masing-masing gelombang.',
    ],
    poin: [
      { judul: 'Urutan frekuensi', isi: 'Radio < mikro < inframerah < cahaya < UV < sinar-X < gamma.' },
      { judul: 'Energi', isi: 'E = h·f, sehingga makin tinggi frekuensi makin besar energinya.' },
      { judul: 'Cahaya tampak', isi: 'Merah paling rendah frekuensinya, ungu paling tinggi.' },
      { judul: 'Batas tidak tajam', isi: 'Tiap wilayah bertransisi secara bertahap.' },
    ],
    contoh: ['Radio FM → Wi-Fi → remot TV → pelangi → sinar matahari → rontgen → radioterapi'],
  },
  {
    id: 'sumber',
    judul: 'Sumber Gelombang Elektromagnetik',
    ikon: 'radio',
    visual: 'sumber',
    ringkasan:
      'Sumber alami dan buatan, mulai dari matahari hingga antena dan tabung sinar-X.',
    paragraf: [
      'Sumber alami terbesar adalah matahari yang memancarkan hampir seluruh wilayah spektrum, terutama cahaya tampak, inframerah, dan ultraviolet. Benda hangat juga memancarkan radiasi inframerah, sedangkan proses nuklir di alam semesta menghasilkan sinar gamma.',
      'Sumber buatan dibuat sesuai kebutuhan. Antena pemancar menghasilkan gelombang radio dan mikro dengan menggetarkan elektron. Lampu menghasilkan cahaya tampak. Tabung sinar-X menghasilkan sinar-X dengan menembakkan elektron berkecepatan tinggi ke logam.',
      'Pada dasarnya, semua benda bersuhu di atas nol mutlak memancarkan radiasi elektromagnetik. Jenis dan intensitasnya ditentukan oleh suhu dan sifat permukaannya.',
    ],
    poin: [
      { judul: 'Alami', isi: 'Matahari, benda hangat, petir, bintang, peluruhan radioaktif.' },
      { judul: 'Buatan', isi: 'Antena, oven microwave, lampu LED, laser, tabung sinar-X.' },
      { judul: 'Sumber umum', isi: 'Muatan yang berakselerasi di dalam sumber.' },
      { judul: 'Radiasi termal', isi: 'Semua benda hangat memancarkan inframerah.' },
    ],
    contoh: ['Matahari', 'Antena BTS', 'Oven microwave', 'Lampu LED', 'Mesin rontgen'],
  },
  {
    id: 'manfaat',
    judul: 'Manfaat dalam Kehidupan Sehari-hari',
    ikon: 'heart-handshake',
    visual: 'manfaat',
    ringkasan:
      'Komunikasi, kesehatan, memasak, navigasi, dan teknologi sehari-hari bergantung pada spektrum ini.',
    paragraf: [
      'Hampir tidak ada sisi kehidupan modern yang lepas dari gelombang elektromagnetik. Radio dan televisi menyampaikan informasi, Wi-Fi dan seluler menghubungkan kita ke internet, satelit GPS membantu navigasi, dan serat optik mengirim data dengan kecepatan tinggi memakai cahaya.',
      'Di bidang kesehatan, sinar-X dan CT scan membantu dokter melihat bagian dalam tubuh tanpa operasi. Ultraviolet dipakai untuk sterilisasi, inframerah untuk mengukur suhu, dan sinar gamma untuk radioterapi kanker.',
      'Dalam rumah tangga, oven microwave memanaskan makanan, remot televisi memakai inframerah, dan lampu LED menerangi ruangan. Memahami spektrum membantu kita memakai teknologi ini secara bijak.',
    ],
    poin: [
      { judul: 'Komunikasi', isi: 'Radio, TV, Wi-Fi, seluler, satelit, serat optik.' },
      { judul: 'Kesehatan', isi: 'Rontgen, CT scan, radioterapi, sterilisasi UV.' },
      { judul: 'Rumah tangga', isi: 'Microwave, remot inframerah, lampu, pengering.' },
      { judul: 'Industri & riset', isi: 'Radar, pengukuran ketebalan, analisis material.' },
    ],
    contoh: ['Navigasi Google Maps', 'Pemeriksaan bagasi bandara', 'Termometer digital'],
  },
  {
    id: 'bahaya',
    judul: 'Potensi Dampak dan Bahaya',
    ikon: 'triangle-alert',
    visual: 'bahaya',
    ringkasan:
      'Risiko terbesar muncul pada frekuensi tinggi karena energinya mampu mengionisasi molekul tubuh.',
    paragraf: [
      'Gelombang elektromagnetik dibedakan menjadi radiasi non-pengion dan radiasi pengion. Radio, mikro, inframerah, dan cahaya tampak termasuk non-pengion: energinya terlalu rendah untuk melepaskan elektron dari atom, tetapi dapat menimbulkan efek pemanasan.',
      'Ultraviolet, sinar-X, dan sinar gamma termasuk radiasi pengion. Energinya cukup untuk merusak ikatan molekul dan DNA. Paparan berlebih dapat menyebabkan kanker, katarak, kerusakan kulit, dan gangguan sistem imun.',
      'Bahaya tidak hanya ditentukan oleh jenis gelombang, tetapi juga oleh intensitas, lama paparan, dan jarak. Prinsip perlindungannya sederhana: batasi waktu, perbesar jarak, dan gunakan perisai yang sesuai, misalnya pakaian pelindung atau timbal untuk sinar-X.',
    ],
    poin: [
      { judul: 'Non-pengion', isi: 'Frekuensi rendah, terutama memberi efek panas.' },
      { judul: 'Pengion', isi: 'UV, sinar-X, gamma: dapat merusak DNA.' },
      { judul: 'Faktor risiko', isi: 'Intensitas, durasi paparan, dan jarak dari sumber.' },
      { judul: 'Perlindungan', isi: 'Batasi waktu, jaga jarak, gunakan perisai.' },
    ],
    contoh: [
      'Memakai tabir surya saat terik',
      'Tidak menatap laser langsung',
      'Petugas rontgen memakai apron timbal',
    ],
  },
]
