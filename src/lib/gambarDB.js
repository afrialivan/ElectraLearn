/**
 * Penyimpanan gambar asli memakai IndexedDB.
 * File tidak dikompresi, tidak diubah formatnya, dan resolusinya tetap utuh.
 */

const NAMA_DB = 'electralearn-db'
const VERSI_DB = 1
const TOKO_GAMBAR = 'gambar'

let janjiDb = null

function bukaDb() {
  if (janjiDb) return janjiDb
  janjiDb = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      janjiDb = null
      reject(new Error('Browser tidak mendukung penyimpanan gambar lokal (IndexedDB).'))
      return
    }
    const permintaan = indexedDB.open(NAMA_DB, VERSI_DB)
    permintaan.onupgradeneeded = () => {
      const db = permintaan.result
      if (!db.objectStoreNames.contains(TOKO_GAMBAR)) {
        db.createObjectStore(TOKO_GAMBAR, { keyPath: 'id' })
      }
    }
    permintaan.onsuccess = () => {
      const db = permintaan.result
      db.onversionchange = () => {
        db.close()
        janjiDb = null
      }
      resolve(db)
    }
    permintaan.onerror = () => {
      janjiDb = null
      reject(permintaan.error ?? new Error('Gagal membuka penyimpanan gambar.'))
    }
    permintaan.onblocked = () => {
      janjiDb = null
      reject(new Error('Penyimpanan gambar sedang dipakai tab lain. Tutup tab tersebut dan coba lagi.'))
    }
  })
  return janjiDb
}

async function denganToko(mode, jalankan) {
  const db = await bukaDb()
  return new Promise((resolve, reject) => {
    const transaksi = db.transaction(TOKO_GAMBAR, mode)
    const toko = transaksi.objectStore(TOKO_GAMBAR)
    let hasil
    try {
      const permintaan = jalankan(toko)
      if (permintaan) permintaan.onsuccess = () => { hasil = permintaan.result }
    } catch (err) {
      try { transaksi.abort() } catch { /* sudah selesai */ }
      reject(err)
      return
    }
    transaksi.oncomplete = () => resolve(hasil)
    transaksi.onerror = () => reject(transaksi.error ?? new Error('Gagal mengakses penyimpanan gambar.'))
    transaksi.onabort = () => reject(transaksi.error ?? new Error('Transaksi gambar dibatalkan.'))
  })
}

function idBaru() {
  return `gbr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Menyimpan File asli dan mengembalikan metadata ringan untuk disimpan di localStorage. */
export async function simpanGambar(file) {
  const id = idBaru()
  const rekaman = {
    id,
    blob: file,
    nama: file.name || 'gambar',
    tipe: file.type || 'application/octet-stream',
    ukuran: file.size,
    dibuat: Date.now(),
  }
  await denganToko('readwrite', (toko) => toko.put(rekaman))
  return { id, nama: rekaman.nama, tipe: rekaman.tipe, ukuran: rekaman.ukuran }
}

export async function ambilGambar(id) {
  if (!id) return null
  return (await denganToko('readonly', (toko) => toko.get(id))) ?? null
}

export async function hapusGambar(id) {
  if (!id) return
  await denganToko('readwrite', (toko) => toko.delete(id))
}

export async function daftarIdGambar() {
  return (await denganToko('readonly', (toko) => toko.getAllKeys())) ?? []
}

/** Membuat object URL sementara untuk ditampilkan di <img>. Pemanggil wajib me-revoke. */
export async function buatObjectURL(id) {
  const rekaman = await ambilGambar(id)
  if (!rekaman?.blob) return null
  return URL.createObjectURL(rekaman.blob)
}

/** Informasi kuota browser bila tersedia (API modern; bisa null). */
export async function estimasiPenyimpanan() {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate()
    return { usage, quota }
  } catch {
    return null
  }
}
