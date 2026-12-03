import { unggahGambar } from './cloudinary'
import { ambilGambar, daftarIdGambar, hapusGambar } from './gambarDB'
import { supabase } from './supabase'

const KUNCI_MATERI_V2 = 'electralearn-materi-v2'
const KUNCI_MATERI_KUSTOM = 'electralearn-materi-custom-v1'
const KUNCI_MATERI_OVERRIDE = 'electralearn-materi-override-v1'
const KUNCI_PROGRESS = 'electralearn-progress-v1'
const KUNCI_SELESAI = 'electralearn-migrasi-selesai-v1'

function bacaJson(kunci, pengganti) {
  try {
    const mentah = localStorage.getItem(kunci)
    if (!mentah) return pengganti
    const hasil = JSON.parse(mentah)
    return hasil ?? pengganti
  } catch {
    return pengganti
  }
}

function barisMateri(materi, urutan) {
  return {
    id: materi.id,
    judul: materi.judul,
    ringkasan: materi.ringkasan ?? '',
    paragraf: Array.isArray(materi.paragraf) ? materi.paragraf : [],
    poin: Array.isArray(materi.poin) ? materi.poin : [],
    contoh: Array.isArray(materi.contoh) ? materi.contoh : [],
    gambar: Array.isArray(materi.gambar) ? materi.gambar : [],
    is_custom: false,
    ikon: materi.ikon ?? 'sparkles',
    visual: materi.visual ?? 'definisi',
    urutan,
    updated_at: new Date().toISOString(),
  }
}

async function pindahGambar(gambar) {
  if (!gambar) return null
  if (gambar.src) return gambar
  if (!gambar.id) return gambar

  const rekaman = await ambilGambar(gambar.id)
  if (!rekaman?.blob) return null

  const meta = await unggahGambar(rekaman.blob)
  return {
    ...gambar,
    ...meta,
    caption: gambar.caption ?? '',
    alt: gambar.alt || meta.nama,
  }
}

async function bangunMateriLokal() {
  const v2 = bacaJson(KUNCI_MATERI_V2, null)
  if (Array.isArray(v2) && v2.length) {
    const dilihat = new Set()
    return v2.filter((m) => m?.id && m.judul && !dilihat.has(m.id) && dilihat.add(m.id))
  }

  const kustom = bacaJson(KUNCI_MATERI_KUSTOM, [])
  const override = bacaJson(KUNCI_MATERI_OVERRIDE, {})
  const daftarKustom = Array.isArray(kustom) ? kustom : []
  const petaOverride = override && typeof override === 'object' && !Array.isArray(override) ? override : {}

  const dariOverride = Object.entries(petaOverride).map(([id, isi]) => ({
    id,
    ...(isi && typeof isi === 'object' ? isi : {}),
    judul: isi?.judul ?? id,
  }))
  const gabung = [...dariOverride, ...daftarKustom]

  const dilihat = new Set()
  return gabung.filter((m) => m?.id && m.judul && !dilihat.has(m.id) && dilihat.add(m.id))
}

/** Migrasi sekali jalan dari localStorage + IndexedDB ke Supabase/Cloudinary. */
export async function migrasiDataLokal(userId) {
  if (!supabase || !userId) return { dilewati: true }
  if (localStorage.getItem(KUNCI_SELESAI)) return { dilewati: true }

  const materiLokal = await bangunMateriLokal()
  for (const materi of materiLokal) {
    const hasil = []
    for (const gambar of materi.gambar ?? []) {
      const dipindah = await pindahGambar(gambar)
      if (dipindah) hasil.push(dipindah)
    }
    materi.gambar = hasil
  }

  const { data: dariDb, error: gagalBaca } = await supabase
    .from('materi')
    .select('id,judul,ringkasan,paragraf,poin,contoh,gambar,urutan,is_custom,ikon,visual')
  if (gagalBaca) throw gagalBaca

  const peta = new Map()
  for (const baris of dariDb ?? []) peta.set(baris.id, baris)
  for (const materi of materiLokal) peta.set(materi.id, materi)

  const idLokal = materiLokal.map((m) => m.id)
  const idDbSaja = [...peta.keys()].filter((id) => !idLokal.includes(id))
  const semua = [...idLokal, ...idDbSaja].map((id, urutan) => barisMateri(peta.get(id), urutan))

  if (semua.length) {
    const { error } = await supabase.from('materi').upsert(semua, { onConflict: 'id' })
    if (error) throw error
  }

  const hapusIds = (dariDb ?? []).map((m) => m.id).filter((id) => !peta.has(id))
  if (hapusIds.length) {
    const { error } = await supabase.from('materi').delete().in('id', hapusIds)
    if (error) throw error
  }

  const progresLokal = bacaJson(KUNCI_PROGRESS, null)
  if (progresLokal && typeof progresLokal === 'object') {
    const { data: sudahAda } = await supabase
      .from('progress')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
    if (!sudahAda) {
      const { error } = await supabase.from('progress').upsert(
        {
          user_id: userId,
          materi_dibaca: Array.isArray(progresLokal.materiDibaca) ? progresLokal.materiDibaca : [],
          simulasi_dipakai: progresLokal.simulasiDipakai ?? 0,
          soal_dikerjakan: progresLokal.soalDikerjakan ?? 0,
          skor: Array.isArray(progresLokal.skor) ? progresLokal.skor : [],
          aktivitas: Array.isArray(progresLokal.aktivitas) ? progresLokal.aktivitas : [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )
      if (error) throw error
    }
  }

  for (const kunci of [KUNCI_MATERI_V2, KUNCI_MATERI_KUSTOM, KUNCI_MATERI_OVERRIDE, KUNCI_PROGRESS]) {
    localStorage.removeItem(kunci)
  }
  try {
    for (const id of await daftarIdGambar()) await hapusGambar(id)
  } catch {
    // IndexedDB tidak tersedia; tidak ada yang perlu dibersihkan.
  }
  localStorage.setItem(KUNCI_SELESAI, '1')

  return { materi: semua.length, gambar: materiLokal.reduce((n, m) => n + (m.gambar?.length ?? 0), 0) }
}
