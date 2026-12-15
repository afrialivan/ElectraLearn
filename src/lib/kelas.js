import { supabase } from './supabase'

/**
 * Daftar kelas resmi disimpan di tabel `kelas` (lihat migrasi-kelas.sql).
 * `profiles.kelas` dan `sesi_latihan.kelas` tetap berisi NAMA kelas (teks),
 * supaya filter sesi/hasil dan RLS yang sudah ada tidak perlu diubah.
 *
 * Bila tabel `kelas` belum ada (migrasi belum dijalankan), daftar kelas
 * diturunkan dari profiles agar UI tetap berjalan seperti sebelumnya.
 */

export const normalisasiKelas = (teks) => String(teks ?? '').trim()

/** Pembanding abjad natural: XI → XII IPA → XII IPS, Kelas X di atas Kelas XI. */
export function bandingKelas(a, b) {
  return normalisasiKelas(a).localeCompare(normalisasiKelas(b), 'id', {
    numeric: true,
    sensitivity: 'base',
  })
}

/** Ambil daftar kelas terurut abjad natural (bukan urutan penambahan). */
export async function ambilDaftarKelas() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('kelas')
    .select('id,nama,urutan')
  if (!error) {
    return [...(data ?? [])].sort((a, b) => bandingKelas(a.nama, b.nama))
  }

  // Fallback sebelum migrasi: turunkan dari kelas siswa yang sudah ada.
  const { data: prof } = await supabase
    .from('profiles')
    .select('kelas')
    .eq('role', 'siswa')
  const nama = [...new Set((prof ?? []).map((p) => normalisasiKelas(p.kelas)).filter(Boolean))]
  return nama.sort(bandingKelas).map((n, i) => ({ id: null, nama: n, urutan: i }))
}

/** Cari kelas berdasarkan teks (trim + case-insensitive). Mengembalikan baris kelas atau null. */
export function cariKelas(daftar, teks) {
  const kunci = normalisasiKelas(teks).toLowerCase()
  if (!kunci) return null
  return (daftar ?? []).find((k) => normalisasiKelas(k.nama).toLowerCase() === kunci) ?? null
}

/** Tambah kelas baru di akhir daftar. Mengembalikan baris kelas yang dibuat. */
export async function tambahKelas(nama) {
  const bersih = normalisasiKelas(nama)
  if (!bersih) throw new Error('Nama kelas wajib diisi.')
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.')

  const daftar = await ambilDaftarKelas()
  if (cariKelas(daftar, bersih)) throw new Error(`Kelas "${bersih}" sudah ada.`)
  const urutan = daftar.reduce((max, k) => Math.max(max, k.urutan ?? 0), -1) + 1

  const { data, error } = await supabase
    .from('kelas')
    .insert({ nama: bersih, urutan })
    .select('id,nama,urutan')
    .single()
  if (error) {
    if (error.code === '23505') throw new Error(`Kelas "${bersih}" sudah ada.`)
    throw error
  }
  return data
}

/**
 * Ganti nama kelas: update tabel kelas, semua profiles yang memakainya,
 * dan sesi berstatus draft. Ditolak bila kelas sedang dipakai sesi aktif.
 */
export async function renameKelas(baris, namaBaru) {
  const bersih = normalisasiKelas(namaBaru)
  if (!bersih) throw new Error('Nama kelas wajib diisi.')
  if (!baris?.id) throw new Error('Tabel kelas belum ada. Jalankan migrasi-kelas.sql di Supabase dulu.')
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.')
  const lama = baris.nama
  if (bersih.toLowerCase() === normalisasiKelas(lama).toLowerCase()) return baris

  const daftar = await ambilDaftarKelas()
  if (cariKelas(daftar, bersih)) throw new Error(`Kelas "${bersih}" sudah ada.`)

  const { data: sesiAktif } = await supabase
    .from('sesi_latihan')
    .select('id,nama')
    .eq('kelas', lama)
    .eq('status', 'aktif')
    .limit(1)
  if (sesiAktif?.length) {
    throw new Error(`Kelas "${lama}" sedang dipakai sesi aktif "${sesiAktif[0].nama}". Tutup sesi itu dulu untuk mengganti nama kelas.`)
  }

  const langkah = [
    () => supabase.from('kelas').update({ nama: bersih }).eq('id', baris.id),
    () => supabase.from('profiles').update({ kelas: bersih }).eq('kelas', lama).eq('role', 'siswa'),
    () => supabase.from('sesi_latihan').update({ kelas: bersih }).eq('kelas', lama).eq('status', 'draft'),
  ]
  for (const jalankan of langkah) {
    const { error } = await jalankan()
    if (error) throw error
  }
  return { ...baris, nama: bersih }
}

/**
 * Hapus kelas. Ditolak bila masih dipakai siswa atau sesi draft/aktif.
 * Sesi yang sudah ditutup tidak menghalangi (namanya arsip historis).
 */
export async function hapusKelas(baris) {
  if (!baris?.id) throw new Error('Tabel kelas belum ada. Jalankan migrasi-kelas.sql di Supabase dulu.')
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.')

  const [siswaRes, sesiRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'siswa').eq('kelas', baris.nama),
    supabase.from('sesi_latihan').select('id', { count: 'exact', head: true }).eq('kelas', baris.nama).in('status', ['draft', 'aktif']),
  ])
  if (siswaRes.error) throw siswaRes.error
  if (sesiRes.error) throw sesiRes.error

  const jmlSiswa = siswaRes.count ?? 0
  const jmlSesi = sesiRes.count ?? 0
  if (jmlSiswa > 0 || jmlSesi > 0) {
    const bagian = []
    if (jmlSiswa) bagian.push(`dipakai ${jmlSiswa} siswa`)
    if (jmlSesi) bagian.push(`dipakai ${jmlSesi} sesi draft/aktif`)
    throw new Error(`Kelas "${baris.nama}" tidak bisa dihapus karena ${bagian.join(' dan ')}.`)
  }

  const { error } = await supabase.from('kelas').delete().eq('id', baris.id)
  if (error) throw error
}
