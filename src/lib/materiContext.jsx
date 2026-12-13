import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './authContext'
import { migrasiDataLokal } from './migrasiLokal'
import { supabase } from './supabase'

const MateriContext = createContext(null)

const bersihkan = (daftar) =>
  daftar
    .filter((m) => m && m.id && m.judul)
    .map((m, urutan) => ({ ...m, urutan }))

function barisMateri(materi) {
  return {
    id: materi.id,
    judul: materi.judul,
    ringkasan: materi.ringkasan ?? '',
    paragraf: Array.isArray(materi.paragraf) ? materi.paragraf : [],
    konten_html: materi.kontenHtml ?? '',
    poin: Array.isArray(materi.poin) ? materi.poin : [],
    contoh: Array.isArray(materi.contoh) ? materi.contoh : [],
    gambar: Array.isArray(materi.gambar) ? materi.gambar : [],
    is_custom: false,
    urutan: materi.urutan ?? 0,
    ikon: materi.ikon ?? 'sparkles',
    visual: materi.visual ?? 'definisi',
    updated_at: new Date().toISOString(),
  }
}

async function muatDariSupabase() {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('materi')
    .select('*')
    .order('urutan', { ascending: true })
  if (error) throw error
  if (!data?.length) return null

  return bersihkan(
    data.map((b) => ({
      id: b.id,
      judul: b.judul,
      ringkasan: b.ringkasan ?? '',
      paragraf: b.paragraf ?? [],
      kontenHtml: b.konten_html ?? '',
      poin: b.poin ?? [],
      contoh: b.contoh ?? [],
      gambar: b.gambar ?? [],
      ikon: b.ikon ?? 'sparkles',
      visual: b.visual ?? 'definisi',
    })),
  )
}

async function simpanKeSupabase(daftar) {
  if (!supabase) return
  const baris = daftar.map(barisMateri)
  const ids = new Set(baris.map((m) => m.id))
  const { data: lama, error: gagalBaca } = await supabase.from('materi').select('id')
  if (gagalBaca) throw gagalBaca

  if (baris.length) {
    const { error } = await supabase.from('materi').upsert(baris, { onConflict: 'id' })
    if (error) throw error
  }
  const hapus = (lama ?? []).map((m) => m.id).filter((id) => !ids.has(id))
  if (hapus.length) {
    const { error } = await supabase.from('materi').delete().in('id', hapus)
    if (error) throw error
  }
}

export function MateriProvider({ children }) {
  const { session, profil, memuat: authMuat } = useAuth()
  const userId = session?.user?.id
  const admin = profil?.role === 'admin' && profil?.aktif
  const [daftarMateri, setDaftarMateri] = useState([])

  useEffect(() => {
    if (!supabase || authMuat || !userId) return
    let aktif = true

    const jalankan = async () => {
      if (admin) await migrasiDataLokal(userId)
      const dariDb = await muatDariSupabase()
      if (aktif) setDaftarMateri(dariDb ?? [])
    }

    void jalankan().catch((err) => {
      console.warn('Gagal memuat materi dari Supabase:', err)
    })
    return () => { aktif = false }
  }, [userId, admin, authMuat])

  const simpan = useCallback(async (daftarBaru) => {
    const daftar = bersihkan(daftarBaru)
    try {
      await simpanKeSupabase(daftar)
      setDaftarMateri(daftar)
      return { ok: true }
    } catch (err) {
      console.warn('Gagal menyimpan materi ke Supabase:', err)
      const pesan = String(err?.message ?? '').includes('konten_html')
        ? 'Kolom konten_html belum ada di Supabase. Jalankan schema.sql terbaru, lalu coba lagi.'
        : 'Gagal menyimpan materi ke Supabase. Coba lagi.'
      return { ok: false, pesan }
    }
  }, [])

  const tambahMateri = useCallback(
    async (data) => {
      const id = `kustom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const hasil = await simpan([...daftarMateri, { ...data, id }])
      return { ...hasil, id }
    },
    [daftarMateri, simpan],
  )

  const ubahMateri = useCallback(
    async (id, data) =>
      simpan(daftarMateri.map((m) => (m.id === id ? { ...m, ...data, id } : m))),
    [daftarMateri, simpan],
  )

  const hapusMateri = useCallback(
    async (id) => simpan(daftarMateri.filter((m) => m.id !== id)),
    [daftarMateri, simpan],
  )

  const pindahMateri = useCallback(
    async (id, arah) => {
      const i = daftarMateri.findIndex((m) => m.id === id)
      const j = i + arah
      if (i < 0 || j < 0 || j >= daftarMateri.length) return { ok: true }
      const baru = [...daftarMateri]
      ;[baru[i], baru[j]] = [baru[j], baru[i]]
      return simpan(baru)
    },
    [daftarMateri, simpan],
  )

  const nilai = useMemo(
    () => ({
      daftarMateri,
      totalMateri: daftarMateri.length,
      tambahMateri,
      ubahMateri,
      hapusMateri,
      pindahMateri,
    }),
    [daftarMateri, tambahMateri, ubahMateri, hapusMateri, pindahMateri],
  )

  return <MateriContext.Provider value={nilai}>{children}</MateriContext.Provider>
}

export function useMateri() {
  const konteks = useContext(MateriContext)
  if (!konteks) throw new Error('useMateri harus dipakai di dalam MateriProvider')
  return konteks
}
