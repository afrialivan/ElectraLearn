# ElectraLearn

Media pembelajaran interaktif **Fisika SMA Kelas XII — Gelombang Elektromagnetik**, dilengkapi tutor AI Gemini.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Sebelum menjalankan, buat `.env.local`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_xxx
VITE_CLOUDINARY_CLOUD_NAME=<cloud-name>
VITE_CLOUDINARY_UPLOAD_PRESET=<unsigned-preset>
```

Jalankan `supabase/schema.sql` lalu `supabase/seed.sql` di Supabase Dashboard → SQL Editor. Schema membuat tabel `materi`, `progress`, `profiles`, `kelas`, `soal`, `spektrum`, `ai_chat`, `sesi_latihan`, dan `hasil_latihan`; seed mengisi 8 materi, **8 soal awal (4 PG @5 poin + 4 essay @10 poin = 60 poin)**, dan 7 wilayah spektrum. Keduanya aman dijalankan ulang. Kalau database sudah pernah dibuat **sebelum ada sesi latihan**, ada dua cara:

1. Jalankan ulang `schema.sql` (file sudah mengandung migrasi sesi: tabel `sesi_latihan`, kolom `sesi_id`/`kelas`/`soal_snapshot` pada `hasil_latihan`, composite PK `(sesi_id, user_id)`, RLS, dan trigger pengunci soal sesi).
2. Atau jalankan `supabase/migrasi-sesi-latihan.sql` di SQL Editor — file satu jalan yang berisi migrasi sesi **dan** 8 soal awal. **Peringatan:** hasil latihan lama tanpa `sesi_id` akan dihapus (sesuai kebijakan sesi baru; jawaban lama sudah tidak terikat sesi).

Untuk **daftar kelas resmi** (dropdown kelas saat membuat siswa), database yang sudah ada cukup menjalankan `supabase/migrasi-kelas.sql` sekali di SQL Editor — tabel `kelas` dibuat dan diisi otomatis dari kelas siswa/sesi yang sudah ada, tidak ada data yang dihapus. File ini juga sudah tercakup di `schema.sql`. Sebelum migrasi dijalankan, aplikasi tetap berjalan (daftar kelas diturunkan dari profil siswa), tetapi tombol tambah/ubah/hapus kelas baru aktif setelah migrasi.

```sql
-- Migrasi lama (sudah tercakup di schema.sql / migrasi-sesi-latihan.sql):
alter table public.materi add column if not exists konten_html text;
alter table public.hasil_latihan add column if not exists poin_didapat integer;
alter table public.hasil_latihan add column if not exists poin_maks integer;
alter table public.hasil_latihan add column if not exists rincian_poin jsonb not null default '{}'::jsonb;
```

### Akun & admin

Di Supabase Dashboard → Authentication → Providers → Email:

- Matikan **Allow new users to sign up**.
- Matikan **Confirm Email**.
- Set panjang password minimum `5` agar password awal `admin` diterima.

Buat akun admin sekali di Authentication → Users:

- Email: `admin@electralearn.local`
- Password: `admin`

Lalu jalankan baris SQL yang ada di bagian bawah `supabase/schema.sql` untuk menandai profil sebagai admin. Password admin bisa diganti di `/admin` → tab **Pengaturan**. Siswa tidak punya menu ganti password.

Deploy Edge Function untuk pembuatan akun siswa:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set ADMIN_SERVICE_ROLE_KEY=<service-role-key>
npx supabase functions deploy admin-users --no-verify-jwt
```

Secret key hanya disimpan di Supabase, bukan di `.env.local` atau kode browser. Gunakan **service role key** (`sb_secret_...` atau key `service_role`), bukan anon/publishable key. Nama secret tidak boleh berawalan `SUPABASE_`; karena itu gunakan `ADMIN_SERVICE_ROLE_KEY`. Kalau tersedia, function tetap memakai `SUPABASE_SERVICE_ROLE_KEY` otomatis lebih dulu. Flag `--no-verify-jwt` wajib karena browser mengirim preflight `OPTIONS` tanpa header `Authorization`. Function tetap memverifikasi token dan role admin di dalam kode.

Kalau function mengembalikan `permission denied for table profiles`, secret kemungkinan berisi anon key. Ganti dengan service role key, lalu jalankan grant `service_role` di `schema.sql`.

Deploy Edge Function tutor AI (kunci Gemini juga hanya disimpan sebagai secret):

```bash
npx supabase secrets set GEMINI_API_KEY=<kunci-google-ai-studio>
npx supabase functions deploy chat-ai --no-verify-jwt
```

Opsional: set `GEMINI_MODEL` untuk mengganti model tanpa mengubah kode (default `gemini-3.5-flash-lite`). Kalau model itu sibuk (503/429), fungsi otomatis mencoba `GEMINI_MODEL_CADANGAN` (default `gemini-flash-lite-latest`).

Data lama di browser (materi, progress, dan gambar IndexedDB) dipindahkan otomatis sekali saat admin login pertama kali setelah upgrade. Setelah berhasil, `localStorage` dan IndexedDB dikosongkan. Sesi login Supabase tetap disimpan browser agar user tidak perlu login ulang setiap refresh.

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
| `/login` | Masuk (username = NIS untuk siswa) |
| `/dashboard` | Dashboard murid |
| `/materi` | Submateri bertahap, urutan bisa diatur dari dashboard admin |
| `/admin` | Dashboard admin: siswa, materi, bank soal, sesi latihan (termasuk hasil siswa), password admin |
| `/spektrum` | Spektrum elektromagnetik interaktif |
| `/simulasi` | Simulasi slider frekuensi + visualisasi gelombang |
| `/latihan` | Ujian dari sesi aktif (polling 5 detik): menunggu guru mulai, lalu mengerjakan PG & essay sekali per sesi |
| `/tanya-ai` | Chat tutor AI dengan riwayat per akun |

Admin hanya bisa mengakses `/admin`. Siswa tidak bisa mengakses `/admin` dan diarahkan ke `/dashboard`. Sebaliknya, admin yang membuka halaman siswa diarahkan kembali ke `/admin`.

## Fitur utama

- **Simulasi real-time:** slider frekuensi 10⁴–10²² Hz (skala log), menghitung `λ = c / f`, mengklasifikasikan jenis gelombang, serta menampilkan bentuk gelombang yang dianimasikan dengan SVG.
- **Spektrum interaktif:** tujuh wilayah spektrum dari tabel Supabase `spektrum`, lengkap dengan frekuensi, panjang gelombang, sumber, manfaat, dan dampak.
- **Tutor AI Gemini:** chatbot memanggil Edge Function `chat-ai` yang meneruskan pertanyaan ke Gemini dengan konteks materi, soal, dan spektrum dari Supabase. Konteks disaring dulu ke bagian yang paling relevan dengan pertanyaan (materi teratas, soal hanya jika bertanya tentang latihan, spektrum hanya jika menyebut spektrum/band) agar jawaban fokus. Konteks database jadi acuan; jika pertanyaan masih relevan dengan gelombang elektromagnetik atau fisika SMA, AI boleh menambah penjelasan di luar database (ditandai "Di luar materi database:"), sedangkan pertanyaan di luar topik ditolak. Pertanyaan hitungan `c = f × λ` tetap dihitung lokal agar akurat. Kalau Edge Function belum di-deploy atau jaringan gagal, chatbot menampilkan pesan error; pertanyaan hitungan tetap dijawab lokal. Kunci API tidak pernah masuk ke browser.
- **Penilaian essay hybrid:** admin hanya mengisi pertanyaan dan jawaban ideal. Kata kunci rubrik dibuat otomatis dari jawaban ideal untuk penilaian lokal, lalu Gemini menulis ringkasan dan saran perbaikan. Soal baru memakai skor Gemini sebagai acuan utama; soal lama yang masih punya rubrik manual tetap memakai batas geser 10 poin. Kalau Gemini gagal, hasil essay tetap tampil memakai rubrik lokal. Jawaban ideal ditampilkan ke siswa setelah submit.
- **Tutor bertahap:** saat konteksnya sedang mengerjakan soal, AI memberi petunjuk langkah demi langkah dan tidak langsung memberi kunci jawaban.
- **Kelola materi seperti Word:** tab **Materi** di dashboard admin memakai editor rich text untuk judul, ringkasan, dan isi materi. Poin penting, contoh, dan gambar ditulis langsung di dalam isi materi; toolbar menyediakan bold, italic, underline, heading, ukuran font, daftar, perataan, link, dan gambar inline. Materi lama otomatis dikonversi ke format editor saat dibuka. Semua materi bisa diedit, dihapus, dan diurutkan dengan tombol **Naik** / **Turun**; urutan disimpan di tabel Supabase `materi`. Isi materi tampil di halaman Materi sesuai urutan, ikut dihitung progres, dan dipakai sebagai konteks jawaban AI.
- **Gambar utuh & format asli:** gambar diunggah ke **Cloudinary** tanpa kompresi, tanpa pengecilan resolusi, dan tanpa konversi format (JPG/PNG/WebP/GIF/AVIF/SVG tetap apa adanya, termasuk transparansi & animasi). Batas 15 MB per file. Alamat gambar disimpan di dalam HTML materi di Supabase. Gambar inline tampil responsif di halaman Materi.
- **Progress persisten:** materi yang dibaca, simulasi yang dipakai, jumlah soal, skor, dan riwayat aktivitas disimpan di tabel Supabase `progress` per akun. Penyebut materi mengikuti jumlah materi yang ada. Dashboard murid menampilkan sesi latihan yang sedang aktif, materi berikutnya yang belum dibaca, dan ringkasan progress (persentase, materi, soal sesi aktif, poin mentah pengumpulan terakhir dalam format poin didapat/poin maks). Statistik soal di Dashboard menghitung jawaban pada sesi aktif saat ini dan kembali ke 0 saat sesi berganti; persentase keseluruhan tetap memakai data historis.
- **Riwayat AI per akun:** setiap tanya jawab yang berhasil disimpan ke tabel `ai_chat` dan dimuat lagi saat siswa membuka chat. Mode pratinjau admin tidak menyimpan riwayat.
- **Sesi latihan (guru memulai ujian):** tab **Sesi** tampil sebagai daftar sesi dengan tab status **Draft / Sesi Aktif / Selesai** (tab awal mengikuti kondisi). Klik **Buka** pada sesi untuk masuk halaman detail (`?tab=sesi&sesi=<id>`) berisi soal, status pengumpulan, dan aksi sesuai status. Guru membuat draft lewat modal **Buat Sesi**, menyusun soal sesi (tulis baru, atau impor dari **Bank Soal** / sesi lain dengan mode ganti-semua / tambah-semua / pilih-sebagian), lalu menekan **Mulai Sesi**. Hanya **satu sesi aktif** dalam satu waktu; sesi bisa untuk **semua kelas** atau **kelas tertentu**. Halaman siswa `/latihan` melakukan polling tiap 5 detik: sebelum guru mulai tampil layar tunggu, setelah aktif soal sesi muncul, dan setelah ditutup siswa yang belum mengumpulkan tidak bisa mengirim lagi (RLS menolak insert jika sesi bukan `aktif`). Soal hasil impor dari sesi lain mendapat ID baru agar tidak bentrok; soal dan kelas dikunci setelah draft (trigger DB). Di detail sesi aktif/selesai tampil ringkasan “sudah / belum mengumpulkan” (total mencakup siswa yang sudah pindah kelas agar angkanya tetap konsisten), dan menutup sesi meminta konfirmasi bila masih ada siswa yang belum mengumpulkan. Menghapus sesi juga menghapus semua jawaban siswa pada sesi itu setelah konfirmasi yang menyebut jumlah jawaban. Skor dan jawaban siswa (PG + kunci, essay + jawaban ideal) dilihat guru di **sub-tab Hasil** pada detail sesi, tersedia saat sesi aktif maupun selesai; guru juga bisa mereset jawaban satu siswa untuk sesi itu.
- **Latihan satu kali per sesi dengan poin per soal:** guru menentukan poin untuk setiap soal — PG memakai **poin jika benar**, essay memakai **poin maksimal** dan skor AI dikonversi ke poin tersebut. Skor akhir disimpan sebagai total poin mentah, misalnya `42/50`, beserta rincian poin tiap soal dan `soal_snapshot` (salinan soal saat siswa mengumpulkan agar detail tetap benar walau bank berubah). Jawaban disimpan di `hasil_latihan` per `(sesi_id, user_id)`. Siswa tidak bisa mengirim ulang sesi yang sama; guru bisa melihat hasil per sesi, jawaban siswa, kunci jawaban, rincian poin, dan mereset hasil siswa hanya untuk sesi tersebut dari sub-tab **Hasil** di detail sesi.
- **Akun, kelas & dashboard admin:** daftar kelas resmi disimpan di tabel `kelas` dan dikelola dari card **Kelola Kelas** di tab Siswa (tambah kelas, ganti nama — otomatis memperbarui siswa dan sesi draft, ditolak bila kelas sedang dipakai sesi aktif — dan hapus kelas, ditolak bila masih dipakai siswa/sesi draft-aktif). Siswa dikelompokkan per kelas di daftar (grup “Tanpa Kelas” untuk data lama yang belum berkelas) dan kelas siswa bisa dipindah lewat dropdown per baris. Admin membuat akun siswa satu per satu atau lewat import Excel (kolom `NIS`, `Nama`, `Kelas`); field kelas di form tambah siswa adalah **dropdown wajib** dari tabel kelas (dengan opsi “Tambah kelas baru”), dan pada import Excel baris yang kelasnya kosong/belum terdaftar **digagalkan per baris** dan dilaporkan per NIS beserta alasannya. Dropdown target kelas di tab Sesi juga memakai tabel kelas yang sama. Username siswa = NIS, password awal = `belajar`, dan akun hanya bisa login setelah dibuat admin. Admin juga mengelola materi, bank soal, sesi latihan, hasil siswa di dalam sesi, dan password admin. Di tab **Bank Soal**, admin bisa mengatur urutan soal dengan tombol Naik/Turun, mengaktifkan/menonaktifkan soal, memilih jawaban benar lewat radio, menentukan poin soal, serta mengisi pertanyaan dan jawaban ideal untuk essay. Kata kunci penilaian dibuat otomatis, jadi tidak perlu diisi manual. Tab **Sesi** memakai form soal yang sama untuk soal yang langsung ditulis ke sesi.

## Struktur singkat

```
src/
  lib/         physics.js, ai.js, penilaian.js, sesi.js, kelas.js, gambar.js, gambarDB.js, materiHtml.js, supabase.js, soal.js, spektrum.js, pengetahuan.js, cloudinary.js, authContext.jsx, materiContext.jsx, progress.jsx, migrasiLokal.js
  components/  Layout, ui, WaveViz, AiChat, GambarMateri, EditorMateri, FormSoal, ImportSoal, HasilSesi
  pages/       halaman aplikasi + admin (KelolaSoal = Bank Soal, SesiLatihan)

scripts/
  uji-ai.mjs   uji deterministik jawaban AI
  uji-nilai.mjs uji perhitungan poin per soal

supabase/
  schema.sql   tabel, RLS, grant (termasuk migrasi sesi untuk DB lama)
  seed.sql     isi awal materi, 8 soal awal, spektrum
  soal-4pg-4essay.sql  8 soal awal saja (4×5 + 4×10 = 60)
  migrasi-sesi-latihan.sql  migrasi sesi + 8 soal untuk DB lama (hapus hasil tanpa sesi!)
  migrasi-kelas.sql  tabel master kelas untuk DB lama (isi otomatis dari data existing)
  migrasi-izin-profiles.sql  grant update profiles untuk admin (pindah/ganti nama kelas)
  functions/   Edge Function admin-users, chat-ai
```

## Catatan

- Tutor AI memakai Gemini lewat Edge Function `chat-ai`; kunci API hanya ada di secret Supabase. Fakta utama diambil dari tabel `materi`, `soal`, dan `spektrum`; penjelasan fisika di luar database tetap diizinkan selama relevan dengan materi, sedangkan pertanyaan di luar topik ditolak.
- `src/lib/ai.js` tetap murni dan sinkron, dipakai untuk hitungan dan `periksaEssay`. Konteks data dikirim lewat `src/lib/pengetahuan.js`. Uji jawaban dan penilaian essay dengan `node scripts/uji-ai.mjs`; uji perhitungan poin per soal dengan `node scripts/uji-nilai.mjs`.
- Soal dan jawaban essay memakai pencegahan salin-tempel di sisi browser. Ini hanya penghalang, bukan proteksi absolut; jangan mengandalkannya untuk ujian berisiko tinggi.
- Seluruh ilustrasi, diagram, dan ikon dibuat dengan SVG/CSS serta pustaka `lucide-react`; tidak bergantung pada gambar eksternal.
