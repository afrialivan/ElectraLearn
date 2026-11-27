import { useId, useMemo } from 'react'
import { SLIDER_MAX, SLIDER_MIN } from '../lib/physics'

const LEBAR = 800
const TINGGI = 240
const TENGAH = 120
const AMPLITUDO = 46

function jalurSinus(jumlahGelombang, amplitudo, fase = 0) {
  const total = jumlahGelombang * 2
  const langkah = total * 26
  let d = ''
  for (let i = 0; i <= langkah; i += 1) {
    const x = (i / langkah) * LEBAR * 2
    const y = TENGAH + amplitudo * Math.sin(2 * Math.PI * total * (i / langkah) + fase)
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return d
}

/**
 * Visualisasi dua medan (listrik & magnet) yang saling tegak lurus.
 * Jumlah gelombang dan kecepatan animasi mengikuti frekuensi slider.
 */
export default function WaveViz({
  frekuensi = 5e14,
  warna = '#22D3EE',
  warnaMagnet = '#7CCBFC',
  showLabel = true,
  className = '',
}) {
  const id = useId().replace(/:/g, '')

  const { gelombang, durasi, jalurE, jalurB, panjangSatu } = useMemo(() => {
    const log = Math.log10(Math.min(10 ** SLIDER_MAX, Math.max(10 ** SLIDER_MIN, frekuensi)))
    const porsi = (log - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)
    const jumlah = Math.max(2, Math.min(14, Math.round(2 + porsi * 12)))
    return {
      gelombang: jumlah,
      durasi: Math.max(1.2, 18 / jumlah),
      jalurE: jalurSinus(jumlah, AMPLITUDO, 0),
      jalurB: jalurSinus(jumlah, AMPLITUDO * 0.72, Math.PI / 2),
      panjangSatu: LEBAR / jumlah,
    }
  }, [frekuensi])

  return (
    <svg
      viewBox={`0 0 ${LEBAR} ${TINGGI}`}
      className={`w-full ${className}`}
      role="img"
      aria-label={`Visualisasi gelombang elektromagnetik dengan ${gelombang} gelombang tampak`}
    >
      <defs>
        <linearGradient id={`gradE-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={warna} stopOpacity="0.25" />
          <stop offset="50%" stopColor={warna} stopOpacity="1" />
          <stop offset="100%" stopColor={warna} stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`gradB-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={warnaMagnet} stopOpacity="0.1" />
          <stop offset="50%" stopColor={warnaMagnet} stopOpacity="0.8" />
          <stop offset="100%" stopColor={warnaMagnet} stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <rect width={LEBAR} height={TINGGI} rx="18" fill="#F8FBFF" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <line key={i} x1={i * 100} y1="0" x2={i * 100} y2={TINGGI} stroke="#E6F1FA" strokeWidth="1" />
      ))}
      {[40, 80, 120, 160, 200].map((y) => (
        <line key={y} x1="0" y1={y} x2={LEBAR} y2={y} stroke="#E6F1FA" strokeWidth="1" />
      ))}

      <line x1="0" y1={TENGAH} x2={LEBAR} y2={TENGAH} stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="6 7" />

      <g>
        <animateTransform
          attributeName="transform"
          type="translate"
          from="0 0"
          to={`-${LEBAR} 0`}
          dur={`${durasi.toFixed(2)}s`}
          repeatCount="indefinite"
        />
        <path d={jalurB} fill="none" stroke={`url(#gradB-${id})`} strokeWidth="3" strokeDasharray="9 6" />
        <path d={jalurE} fill="none" stroke={`url(#gradE-${id})`} strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Penanda satu panjang gelombang */}
      <g stroke="#0B1F3A" strokeWidth="1.5">
        <line x1="40" y1="222" x2={40 + panjangSatu} y2="222" />
        <line x1="40" y1="216" x2="40" y2="228" />
        <line x1={40 + panjangSatu} y1="216" x2={40 + panjangSatu} y2="228" />
      </g>
      <text x={40 + panjangSatu / 2} y="214" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0B1F3A">
        λ
      </text>

      {showLabel && (
        <>
          <text x="18" y="46" fontSize="16" fontWeight="800" fill={warna}>
            E
          </text>
          <text x="18" y="72" fontSize="13" fontWeight="600" fill="#64748B">
            medan listrik
          </text>
          <text x={LEBAR - 20} y="46" fontSize="16" fontWeight="800" fill={warnaMagnet} textAnchor="end">
            B
          </text>
          <text x={LEBAR - 20} y="72" fontSize="13" fontWeight="600" fill="#64748B" textAnchor="end">
            medan magnet
          </text>
        </>
      )}

      <g>
        <line x1={LEBAR - 120} y1={TENGAH} x2={LEBAR - 30} y2={TENGAH} stroke="#0A69C4" strokeWidth="2" />
        <path d={`M ${LEBAR - 30} ${TENGAH} l -10 -6 v 12 z`} fill="#0A69C4" />
        <text x={LEBAR - 75} y={TENGAH - 12} fontSize="12" fontWeight="700" fill="#0A69C4" textAnchor="middle">
          arah rambat
        </text>
      </g>
    </svg>
  )
}
