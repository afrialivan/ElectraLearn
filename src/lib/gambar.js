/** Utilitas metadata & validasi gambar. Upload Cloudinary ada di cloudinary.js; gambarDB.js dipakai untuk data lama. */

/** Perkiraan ukuran string dalam byte UTF-8. */
export function ukuranTeks(teks) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(teks).length
  }
  return teks.length * 2
}

export function formatUkuran(byte) {
  if (!Number.isFinite(byte) || byte < 0) return '—'
  if (byte < 1024) return `${byte} B`
  if (byte < 1024 * 1024) return `${(byte / 1024).toFixed(0)} KB`
  return `${(byte / (1024 * 1024)).toFixed(2)} MB`
}

/** Nama file tanpa ekstensi, dipakai sebagai alt default. */
export function namaTanpaEkstensi(nama = '') {
  return nama.replace(/\.[^.]+$/, '')
}

/**
 * Memastikan berkas benar-benar gambar dan ukurannya masih wajar.
 * Resolusi, format, dan transparansi tidak diubah.
 */
export function validasiGambar(file, batasByte = 15 * 1024 * 1024) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, WebP, GIF, AVIF, atau SVG).')
  }
  if (file.size > batasByte) {
    throw new Error(`${file.name} terlalu besar. Maksimal ${formatUkuran(batasByte)} per gambar.`)
  }
  if (file.size === 0) {
    throw new Error(`${file.name} kosong dan tidak dapat dibaca.`)
  }
}
