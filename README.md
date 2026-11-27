# ElectraLearn

Media pembelajaran interaktif **Fisika SMA Kelas XII — Gelombang Elektromagnetik**, dilengkapi tutor AI lokal.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite (biasanya `http://localhost:5173`).

Untuk membuat versi produksi:

```bash
npm run build
npm run preview
```

## Halaman

| Rute | Halaman |
| --- | --- |
| `/` | Beranda |
| `/dashboard` | Dashboard murid |
| `/materi` | Submateri bertahap (bawaan + buatan sendiri) |
| `/kelola-materi` | Tambah/edit materi (termasuk bawaan), upload gambar, reset |
| `/spektrum` | Spektrum elektromagnetik interaktif |
| `/simulasi` | Simulasi slider frekuensi + visualisasi gelombang |
| `/latihan` | Soal objektif & essay |
| `/feedback` | Feedback AI untuk jawaban essay |
| `/tanya-ai` | Chat tutor AI |
| `/progress` | Progress belajar |

## Fitur utama

- **Simulasi real-time:** slider frekuensi 10⁴–10²² Hz (skala log), menghitung `λ = c / f`, mengklasifikasikan jenis gelombang, serta menampilkan bentuk gelombang yang dianimasikan dengan SVG.
- **Spektrum interaktif:** tujuh wilayah spektrum dengan frekuensi, panjang gelombang, sumber, manfaat, dan dampak.
- **AI lokal berbasis aturan:** tidak memerlukan API key atau internet. `src/lib/ai.js` berisi tiga fungsi utama: `periksaEssay`, `tanyaTutor`, dan `jelajahSimulasi`. Feedback essay dibuat dari konsep kunci yang benar-benar muncul di jawaban murid, bukan jawaban tetap.
- **Tutor bertahap:** saat konteksnya sedang mengerjakan soal, AI memberi petunjuk langkah demi langkah dan tidak langsung memberi kunci jawaban.
- **Materi buatan sendiri & edit materi bawaan:** halaman **Kelola Materi** menyediakan form judul, ringkasan, paragraf, poin penting, contoh, dan upload hingga 3 gambar. Semua materi (termasuk 8 materi bawaan) bisa diedit. Perubahan materi bawaan disimpan sebagai versi lokal di `localStorage` (`electralearn-materi-override-v1`) dan bisa dikembalikan ke isi asli lewat tombol **Reset**. Semua hasil edit tampil di halaman Materi, ikut dihitung progres, dan dipakai sebagai konteks jawaban AI.
- **Gambar utuh & format asli:** gambar disimpan sebagai file asli di **IndexedDB** (`electralearn-db`) tanpa kompresi, tanpa pengecilan resolusi, dan tanpa konversi format (JPG/PNG/WebP/GIF/AVIF/SVG tetap apa adanya, termasuk transparansi & animasi). Batas 15 MB per file. Di halaman Materi gambar tampil sesuai rasio aslinya (tanpa crop) dan bisa diklik untuk dibuka dalam lightbox ukuran penuh. Metadata teks tetap di `localStorage` dengan batas aman ±3,5 MB.
- **Progress persisten:** materi yang dibaca, simulasi yang dipakai, jumlah soal, skor, dan riwayat aktivitas disimpan di `localStorage`. Penyebut materi mengikuti jumlah materi yang ada.

## Struktur singkat

```
src/
  data/        materi.js, spektrum.js, soal.js
  lib/         physics.js, ai.js, gambar.js, gambarDB.js, materiContext.jsx, progress.jsx
  components/  Layout, ui, WaveViz, AiChat, GambarMateri
  pages/       sepuluh halaman aplikasi
```

## Catatan

- AI di sini adalah simulasi berbasis aturan yang berjalan sepenuhnya di browser. Antarmuka `src/lib/ai.js` sengaja dibuat sebagai fungsi murni agar mudah diganti dengan panggilan API nyata kemudian.
- Seluruh ilustrasi, diagram, dan ikon dibuat dengan SVG/CSS serta pustaka `lucide-react`; tidak bergantung pada gambar eksternal.
