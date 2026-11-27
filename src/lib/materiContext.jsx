import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MATERI } from '../data/materi'
import { ukuranTeks } from './gambar'
import { daftarIdGambar, hapusGambar } from './gambarDB'

const KUNCI_KUSTOM = 'electralearn-materi-custom-v1'
const KUNCI_OVERRIDE = 'electralearn-materi-override-v1'
/** Batas aman untuk teks metadata di localStorage (±5 MB quota browser). */
const BATAS = 3.5 * 1024 * 1024

const MateriContext = createContext(null)

function muatDaftar(kunci) {
  try {
    const mentah = localStorage.getItem(kunci)
    if (!mentah) return []
    const hasil = JSON.parse(mentah)
    return Array.isArray(hasil) ? hasil.filter((m) => m && m.id && m.judul) : []
  } catch {
    return []
  }
}

function muatOverride() {
  try {
    const mentah = localStorage.getItem(KUNCI_OVERRIDE)
    if (!mentah) return {}
    const hasil = JSON.parse(mentah)
    return hasil && typeof hasil === 'object' && !Array.isArray(hasil) ? hasil : {}
  } catch {
    return {}
  }
}

function kumpulkanIdGambar(kustom, override) {
  const dipakai = new Set()
  const tambah = (gambar = []) => gambar.forEach((g) => { if (g?.id) dipakai.add(g.id) })
  kustom.forEach((m) => tambah(m.gambar))
  Object.values(override).forEach((m) => tambah(m.gambar))
  return dipakai
}

/** Menghapus blob yang sudah tidak direferensikan materi mana pun. */
async function bersihkanGambar(kustom, override) {
  try {
    const dipakai = kumpulkanIdGambar(kustom, override)
    const semua = await daftarIdGambar()
    await Promise.all(
      semua
        .filter((id) => !dipakai.has(id))
        .map((id) => hapusGambar(id).catch(() => {})),
    )
  } catch {
    // IndexedDB bisa tidak tersedia; aplikasi tetap berjalan dengan gambar lama (data URL).
  }
}

export function MateriProvider({ children }) {
  const [kustom, setKustom] = useState(() => muatDaftar(KUNCI_KUSTOM))
  const [override, setOverride] = useState(muatOverride)

  // Bersihkan sisa upload yang belum tersimpan (misalnya karena halaman di-refresh).
  useEffect(() => {
    void bersihkanGambar(kustom, override)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const simpan = useCallback((kustomBaru, overrideBaru) => {
    const json = JSON.stringify({ kustom: kustomBaru, override: overrideBaru })
    if (ukuranTeks(json) > BATAS) {
      return {
        ok: false,
        pesan:
          'Metadata materi hampir penuh. Kurangi jumlah gambar atau hapus materi lama sebelum menyimpan.',
      }
    }
    try {
      localStorage.setItem(KUNCI_KUSTOM, JSON.stringify(kustomBaru))
      localStorage.setItem(KUNCI_OVERRIDE, JSON.stringify(overrideBaru))
      setKustom(kustomBaru)
      setOverride(overrideBaru)
      void bersihkanGambar(kustomBaru, overrideBaru)
      return { ok: true }
    } catch {
      return {
        ok: false,
        pesan:
          'Gagal menyimpan materi. Kemungkinan kuota browser penuh; coba kurangi jumlah gambar.',
      }
    }
  }, [])

  const tambahMateri = useCallback(
    (data) => {
      const id = `kustom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const hasil = simpan([...kustom, { ...data, id, kustom: true }], override)
      return { ...hasil, id }
    },
    [kustom, override, simpan],
  )

  /** Memperbarui materi kustom, atau menyimpan versi edit materi bawaan sebagai override. */
  const ubahMateri = useCallback(
    (id, data) => {
      if (kustom.some((m) => m.id === id)) {
        return simpan(
          kustom.map((m) => (m.id === id ? { ...m, ...data, id, kustom: true } : m)),
          override,
        )
      }

      if (!MATERI.some((m) => m.id === id)) {
        return { ok: false, pesan: 'Materi tidak ditemukan.' }
      }

      const { judul, ringkasan, paragraf, poin, contoh, gambar } = data
      return simpan(kustom, {
        ...override,
        [id]: { judul, ringkasan, paragraf, poin, contoh, gambar },
      })
    },
    [kustom, override, simpan],
  )

  const hapusMateri = useCallback(
    (id) => {
      const overrideBaru = { ...override }
      delete overrideBaru[id]
      return simpan(kustom.filter((m) => m.id !== id), overrideBaru)
    },
    [kustom, override, simpan],
  )

  /** Menghapus override sehingga materi bawaan kembali ke isi semula. */
  const kembalikanMateri = useCallback(
    (id) => {
      if (!override[id]) return { ok: true }
      const overrideBaru = { ...override }
      delete overrideBaru[id]
      return simpan(kustom, overrideBaru)
    },
    [kustom, override, simpan],
  )

  const bersihkanGambarSekarang = useCallback(
    () => bersihkanGambar(kustom, override),
    [kustom, override],
  )

  const materiBawaan = useMemo(
    () =>
      MATERI.map((m) =>
        override[m.id]
          ? { ...m, ...override[m.id], diubah: true, kustom: false }
          : { ...m, diubah: false, kustom: false },
      ),
    [override],
  )

  const daftarMateri = useMemo(() => [...materiBawaan, ...kustom], [materiBawaan, kustom])
  const penggunaan = useMemo(() => ukuranTeks(JSON.stringify({ kustom, override })), [kustom, override])
  const ukuranGambar = useMemo(() => {
    let total = 0
    const tambah = (gambar = []) => gambar.forEach((g) => { total += g?.ukuran ?? 0 })
    kustom.forEach((m) => tambah(m.gambar))
    Object.values(override).forEach((m) => tambah(m.gambar))
    return total
  }, [kustom, override])

  const nilai = useMemo(
    () => ({
      materiKustom: kustom,
      materiBawaan,
      materiOverride: override,
      daftarMateri,
      totalMateri: daftarMateri.length,
      penggunaan,
      ukuranGambar,
      batasPenyimpanan: BATAS,
      tambahMateri,
      ubahMateri,
      hapusMateri,
      kembalikanMateri,
      bersihkanGambarSekarang,
    }),
    [
      kustom,
      materiBawaan,
      override,
      daftarMateri,
      penggunaan,
      ukuranGambar,
      tambahMateri,
      ubahMateri,
      hapusMateri,
      kembalikanMateri,
      bersihkanGambarSekarang,
    ],
  )

  return <MateriContext.Provider value={nilai}>{children}</MateriContext.Provider>
}

export function useMateri() {
  const konteks = useContext(MateriContext)
  if (!konteks) throw new Error('useMateri harus dipakai di dalam MateriProvider')
  return konteks
}
