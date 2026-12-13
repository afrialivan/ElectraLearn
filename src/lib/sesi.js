/** Bantu manajemen sesi latihan dan soal di dalam sesi. */
import { poinSoal } from './penilaian'

/** Objek kosong untuk form pembuatan sesi baru. */
export const formSesiKosong = { nama: '', kelas: null }

/** Buat ID unik untuk soal yang disalin ke dalam sesi (hindari bentrok ID). */
export function buatIdSoal() {
  return `soal-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/** Ubah baris soal dari Bank Soal menjadi baris soal milik sesi. */
export function soalBankKeSesi(baris, urutanBaru) {
  return {
    id: baris.id,
    jenis: baris.jenis,
    data: baris.data ?? {},
    urutan: urutanBaru ?? 0,
  }
}

/** Ubah soal dari sesi lain dengan ID baru agar tidak bentrok saat ditambahkan. */
export function soalSesiKeBaru(baris, urutanBaru) {
  const data = { ...(baris.data ?? {}) }
  const baruId = buatIdSoal()
  if (data.id) data.id = baruId
  return {
    id: baruId,
    jenis: baris.jenis,
    data,
    urutan: urutanBaru ?? 0,
  }
}

/** Urutkan ulang dan tetapkan urutan 0..n-1. */
export function urutkanSoal(soal) {
  return soal.map((s, i) => ({ ...s, urutan: i }))
}

/** Total poin maksimal dari semua soal dalam sesi. */
export function hitungPoinMaks(soalSesi) {
  return soalSesi.reduce((total, s) => total + poinSoal(s.data ?? s), 0)
}

/** Ambil daftar soal dari snapshot sesi, diurutkan. */
export function soalDariSesi(sesi) {
  const soal = Array.isArray(sesi?.soal) ? sesi.soal : []
  return [...soal].sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0))
}

/** Pisahkan soal sesi menjadi objektif dan essay, masing-masing berisi `data`. */
export function pisahSoalSesi(sesi) {
  const soal = soalDariSesi(sesi)
  return {
    objektif: soal.filter((s) => s.jenis === 'objektif').map((s) => s.data),
    essay: soal.filter((s) => s.jenis === 'essay').map((s) => s.data),
  }
}

/** Daftar kelas yang tersedia dari profil siswa aktif. */
export function daftarKelas(profiles) {
  const kelas = new Set()
  profiles.forEach((p) => {
    if (p.role === 'siswa' && p.aktif && p.kelas) kelas.add(p.kelas)
  })
  return [...kelas].sort()
}
