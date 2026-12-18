import { useEffect, useRef } from 'react'
import { SLIDER_MAX, SLIDER_MIN } from '../lib/physics'

const LEBAR = 780
const TINGGI = 460

// Sumbu rambat diagonal (kiri bawah → kanan atas).
const AWAL = { x: 88, y: 316 }
const AKHIR = { x: 700, y: 140 }
const VX = AKHIR.x - AWAL.x
const VY = AKHIR.y - AWAL.y
const PANJANG = Math.hypot(VX, VY)
const ARAH = { x: VX / PANJANG, y: VY / PANJANG }
// Normal layar mengarah ke bawah-kanan (bidang horizontal tampak miring).
const NORMAL = { x: -ARAH.y, y: ARAH.x }

const AMP_E = 72
const AMP_B = 94
const ARAH_B = { x: 0.94, y: 0.34 }
const FONT = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif'
const NAVY = '#0B1F3A'

function titikSumbu(u) {
  return { x: AWAL.x + VX * u, y: AWAL.y + VY * u }
}

function warnaRgba(warna, alpha) {
  const bersih = String(warna ?? '').replace('#', '')
  const penuh = bersih.length === 3
    ? bersih.split('').map((c) => c + c).join('')
    : bersih
  const nilai = Number.parseInt(penuh, 16)
  if (!Number.isFinite(nilai)) return `rgba(37, 99, 235, ${alpha})`
  return `rgba(${(nilai >> 16) & 255}, ${(nilai >> 8) & 255}, ${nilai & 255}, ${alpha})`
}

function jalurBulat(ctx, x, y, lebar, tinggi, radius) {
  const r = Math.min(radius, lebar / 2, tinggi / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + lebar, y, x + lebar, y + tinggi, r)
  ctx.arcTo(x + lebar, y + tinggi, x, y + tinggi, r)
  ctx.arcTo(x, y + tinggi, x, y, r)
  ctx.arcTo(x, y, x + lebar, y, r)
  ctx.closePath()
}

function gambarLatar(ctx) {
  const gradien = ctx.createLinearGradient(0, 0, LEBAR, TINGGI)
  gradien.addColorStop(0, '#F8FBFF')
  gradien.addColorStop(1, '#EEF6FF')
  jalurBulat(ctx, 0.5, 0.5, LEBAR - 1, TINGGI - 1, 22)
  ctx.fillStyle = gradien
  ctx.fill()

  ctx.save()
  ctx.clip()
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)'
  ctx.lineWidth = 1
  for (let x = 65; x < LEBAR; x += 65) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, TINGGI)
    ctx.stroke()
  }
  for (let y = 60; y < TINGGI; y += 60) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(LEBAR, y)
    ctx.stroke()
  }
  ctx.restore()
}

function buatTitik(gelombang, fase) {
  const jumlahSampel = 360
  const titikE = []
  const titikB = []

  for (let i = 0; i <= jumlahSampel; i += 1) {
    const u = i / jumlahSampel
    const dasar = titikSumbu(u)
    const tepi = Math.min(1, u / 0.04, (1 - u) / 0.04)
    const amplop = tepi * tepi * (3 - 2 * tepi)
    const simpangan = Math.sin(2 * Math.PI * gelombang * u - fase) * amplop

    titikE.push({
      dasar,
      ujung: { x: dasar.x, y: dasar.y - AMP_E * simpangan },
    })
    titikB.push({
      dasar,
      ujung: {
        x: dasar.x + AMP_B * simpangan * ARAH_B.x,
        y: dasar.y + AMP_B * simpangan * ARAH_B.y,
      },
    })
  }

  return { titikE, titikB }
}

function isiPita(ctx, titik, warna, alpha) {
  const gradien = ctx.createLinearGradient(AWAL.x, AWAL.y, AKHIR.x, AKHIR.y)
  gradien.addColorStop(0, warnaRgba(warna, alpha * 0.55))
  gradien.addColorStop(0.5, warnaRgba(warna, alpha))
  gradien.addColorStop(1, warnaRgba(warna, alpha * 0.55))

  ctx.beginPath()
  ctx.moveTo(titik[0].ujung.x, titik[0].ujung.y)
  for (let i = 1; i < titik.length; i += 1) {
    ctx.lineTo(titik[i].ujung.x, titik[i].ujung.y)
  }
  for (let i = titik.length - 1; i >= 0; i -= 1) {
    ctx.lineTo(titik[i].dasar.x, titik[i].dasar.y)
  }
  ctx.closePath()
  ctx.fillStyle = gradien
  ctx.fill()
}

function garisRusuk(ctx, titik, warna) {
  ctx.save()
  ctx.strokeStyle = warnaRgba(warna, 0.3)
  ctx.lineWidth = 1.05
  ctx.lineCap = 'round'

  const langkah = Math.max(1, Math.round(titik.length / 52))
  for (let i = 0; i < titik.length; i += langkah) {
    const { dasar, ujung } = titik[i]
    ctx.beginPath()
    ctx.moveTo(dasar.x, dasar.y)
    ctx.lineTo(ujung.x, ujung.y)
    ctx.stroke()
  }
  ctx.restore()
}

function gambarKurva(ctx, titik, warna, tebal) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(titik[0].ujung.x, titik[0].ujung.y)
  for (let i = 1; i < titik.length; i += 1) {
    ctx.lineTo(titik[i].ujung.x, titik[i].ujung.y)
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  ctx.strokeStyle = warnaRgba(warna, 0.14)
  ctx.lineWidth = tebal * 2.8
  ctx.stroke()

  ctx.strokeStyle = warna
  ctx.lineWidth = tebal
  ctx.stroke()
  ctx.restore()
}

function tulisTeks(ctx, teks, x, y, { warna, ukuran, tebal = 700, align = 'left', baseline = 'alphabetic' }) {
  ctx.save()
  ctx.font = `${tebal} ${ukuran}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(248, 251, 255, 0.94)'
  ctx.lineWidth = Math.max(4, ukuran * 0.3)
  ctx.strokeText(teks, x, y)
  ctx.fillStyle = warna
  ctx.fillText(teks, x, y)
  ctx.restore()
}

function gambarKepalaPanah(ctx, x, y, sudut, ukuran, warna) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(sudut)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-ukuran, ukuran * 0.48)
  ctx.lineTo(-ukuran, -ukuran * 0.48)
  ctx.closePath()
  ctx.fillStyle = warna
  ctx.fill()
  ctx.restore()
}

function gambarPanah(ctx, x1, y1, x2, y2, warna, tebal = 2, ukuran = 9) {
  const sudut = Math.atan2(y2 - y1, x2 - x1)
  ctx.save()
  ctx.strokeStyle = warna
  ctx.lineWidth = tebal
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2 - Math.cos(sudut) * ukuran * 0.65, y2 - Math.sin(sudut) * ukuran * 0.65)
  ctx.stroke()
  gambarKepalaPanah(ctx, x2, y2, sudut, ukuran, warna)
  ctx.restore()
}

function gambarSumbu(ctx) {
  ctx.save()
  ctx.strokeStyle = NAVY
  ctx.lineWidth = 3.3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(AWAL.x, AWAL.y)
  ctx.lineTo(AKHIR.x - ARAH.x * 13, AKHIR.y - ARAH.y * 13)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(AWAL.x, AWAL.y, 4, 0, Math.PI * 2)
  ctx.fillStyle = NAVY
  ctx.fill()
  gambarKepalaPanah(ctx, AKHIR.x, AKHIR.y, Math.atan2(VY, VX), 25, NAVY)
  ctx.restore()
}

function gambarPenandaLambda(ctx, gelombang, ukuranTeks) {
  const u0 = 0.33
  const u1 = u0 + 1 / gelombang
  const offset = AMP_E + 38
  const pangkal = titikSumbu(u0)
  const ujung = titikSumbu(u1)
  const a = { x: pangkal.x + NORMAL.x * offset, y: pangkal.y + NORMAL.y * offset }
  const b = { x: ujung.x + NORMAL.x * offset, y: ujung.y + NORMAL.y * offset }
  const sudut = Math.atan2(ARAH.y, ARAH.x)

  ctx.save()
  ctx.strokeStyle = NAVY
  ctx.fillStyle = NAVY
  ctx.lineWidth = 2
  ctx.lineCap = 'round'

  for (const p of [a, b]) {
    ctx.beginPath()
    ctx.moveTo(p.x - NORMAL.x * 8, p.y - NORMAL.y * 8)
    ctx.lineTo(p.x + NORMAL.x * 8, p.y + NORMAL.y * 8)
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.moveTo(a.x + ARAH.x * 6, a.y + ARAH.y * 6)
  ctx.lineTo(b.x - ARAH.x * 6, b.y - ARAH.y * 6)
  ctx.stroke()
  gambarKepalaPanah(ctx, a.x, a.y, sudut + Math.PI, 9, NAVY)
  gambarKepalaPanah(ctx, b.x, b.y, sudut, 9, NAVY)

  const tengah = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  tulisTeks(ctx, 'Panjang gelombang (λ)', tengah.x + NORMAL.x * 20, tengah.y + NORMAL.y * 20, {
    warna: NAVY,
    ukuran: ukuranTeks,
    tebal: 700,
    align: 'center',
    baseline: 'top',
  })
  ctx.restore()
}

function gambarLabel(ctx, { warnaListrik, warnaMagnet, showLabel, ukuran }) {
  if (showLabel) {
    // Medan listrik (E) — label di atas, panah menunjuk bidang vertikal biru.
    tulisTeks(ctx, 'Medan Listrik (E)', 308, 106, {
      warna: warnaListrik,
      ukuran,
      tebal: 800,
      align: 'center',
    })
    gambarPanah(ctx, 310, 118, 344, 172, warnaListrik, 2.2, 9)

    // Medan magnet (B) — label di kiri, panah menunjuk bidang horizontal merah.
    tulisTeks(ctx, 'Medan Magnet (B)', 22, 196, {
      warna: warnaMagnet,
      ukuran,
      tebal: 800,
    })
    gambarPanah(ctx, 82, 208, 92, 262, warnaMagnet, 2.2, 9)

    // Arah rambat — label dan panah kecil di kanan atas.
    tulisTeks(ctx, 'Arah rambat', 644, 42, {
      warna: NAVY,
      ukuran,
      tebal: 800,
      align: 'center',
    })
    gambarPanah(ctx, 586, 68, 686, 48, NAVY, 3.2, 12)
  }
}

function gambarSemua(ctx, {
  frekuensi,
  warnaListrik,
  warnaMagnet,
  showLabel,
  fase,
  ukuranLabel,
  ukuranLambda,
}) {
  const log = Math.log10(Math.min(10 ** SLIDER_MAX, Math.max(10 ** SLIDER_MIN, frekuensi)))
  const porsi = (log - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)
  const gelombang = 2 + porsi * 8

  gambarLatar(ctx)

  const { titikE, titikB } = buatTitik(gelombang, fase)

  // Bidang magnet (horizontal, merah) digambar lebih dulu.
  isiPita(ctx, titikB, warnaMagnet, 0.16)
  garisRusuk(ctx, titikB, warnaMagnet)
  gambarKurva(ctx, titikB, warnaMagnet, 3)

  // Bidang listrik (vertikal, biru) di depan.
  isiPita(ctx, titikE, warnaListrik, 0.2)
  garisRusuk(ctx, titikE, warnaListrik)
  gambarKurva(ctx, titikE, warnaListrik, 3.4)

  gambarSumbu(ctx)
  gambarPenandaLambda(ctx, gelombang, ukuranLambda)
  gambarLabel(ctx, { warnaListrik, warnaMagnet, showLabel, ukuran: ukuranLabel })
}

/**
 * Visualisasi 3D gelombang elektromagnetik: medan listrik vertikal (biru),
 * medan magnet horizontal (merah), sefase dan merambat sepanjang sumbu diagonal.
 */
export default function WaveViz({
  frekuensi = 5e14,
  warna = '#2563EB',
  warnaMagnet = '#EF4444',
  showLabel = true,
  className = '',
}) {
  const kanvasRef = useRef(null)
  const faseRef = useRef(0)

  useEffect(() => {
    const kanvas = kanvasRef.current
    if (!kanvas) return
    const ctx = kanvas.getContext('2d')
    if (!ctx) return

    const porsi = Math.min(
      1,
      Math.max(
        0,
        (Math.log10(Math.min(10 ** SLIDER_MAX, Math.max(10 ** SLIDER_MIN, frekuensi))) - SLIDER_MIN)
          / (SLIDER_MAX - SLIDER_MIN),
      ),
    )
    const kecepatan = 1.1 + porsi * 2.2
    const kurangiGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const siapkan = () => {
      const lebarCss = kanvas.clientWidth
      if (!lebarCss) return null
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const lebarBuffer = Math.round(lebarCss * dpr)
      const tinggiBuffer = Math.round(lebarBuffer * (TINGGI / LEBAR))
      if (kanvas.width !== lebarBuffer || kanvas.height !== tinggiBuffer) {
        kanvas.width = lebarBuffer
        kanvas.height = tinggiBuffer
      }
      const skala = lebarBuffer / LEBAR
      ctx.setTransform(skala, 0, 0, skala, 0, 0)
      return lebarCss / LEBAR
    }

    const gambar = () => {
      const skalaCss = siapkan()
      if (!skalaCss) return
      gambarSemua(ctx, {
        frekuensi,
        warnaListrik: warna,
        warnaMagnet,
        showLabel,
        fase: faseRef.current,
        // Jaga label tetap terbaca saat kanvas menyusut di layar kecil.
        ukuranLabel: Math.min(30, Math.max(17, 11 / skalaCss)),
        ukuranLambda: Math.min(28, Math.max(15.5, 10.5 / skalaCss)),
      })
    }

    let aktif = true

    if (kurangiGerak) {
      gambar()
      const observer = new ResizeObserver(() => gambar())
      observer.observe(kanvas)
      document.fonts?.ready.then(() => { if (aktif) gambar() })
      return () => {
        aktif = false
        observer.disconnect()
      }
    }

    let idFrame = 0
    let waktuTerakhir = performance.now()

    const langkah = (sekarang) => {
      if (!aktif) return
      const delta = Math.min(0.05, (sekarang - waktuTerakhir) / 1000)
      waktuTerakhir = sekarang
      faseRef.current = (faseRef.current + delta * kecepatan) % (Math.PI * 2)
      gambar()
      idFrame = requestAnimationFrame(langkah)
    }

    idFrame = requestAnimationFrame(langkah)
    return () => {
      aktif = false
      cancelAnimationFrame(idFrame)
    }
  }, [frekuensi, warna, warnaMagnet, showLabel])

  const log = Math.log10(Math.min(10 ** SLIDER_MAX, Math.max(10 ** SLIDER_MIN, frekuensi)))
  const porsi = (log - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)
  const gelombang = 2 + Math.min(1, Math.max(0, porsi)) * 8

  return (
    <canvas
      ref={kanvasRef}
      role="img"
      aria-label={`Visualisasi tiga dimensi gelombang elektromagnetik: medan listrik biru vertikal dan medan magnet merah horizontal, ${gelombang.toFixed(1)} gelombang tampak, merambat ke kanan atas`}
      className={`block h-auto w-full rounded-2xl ${className}`}
      style={{ aspectRatio: `${LEBAR} / ${TINGGI}` }}
    />
  )
}
