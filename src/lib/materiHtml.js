import DOMPurify from 'dompurify'

/** Escape teks biasa sebelum dimasukkan ke HTML. */
export function escapeHtml(teks = '') {
  return String(teks)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Bersihkan HTML sebelum disimpan atau ditampilkan. */
export function bersihkanHtml(html = '') {
  if (!html) return ''
  return DOMPurify.sanitize(String(html), {
    ADD_ATTR: ['style', 'target'],
    ADD_TAGS: ['figure', 'figcaption'],
  })
}

/**
 * Ubah materi lama (paragraf/poin/contoh/gambar) menjadi satu HTML.
 * Dipakai saat membuka materi lama di editor dan sebagai fallback tampilan siswa.
 */
export function materiKeHtml(materi = {}) {
  if (typeof materi.kontenHtml === 'string' && materi.kontenHtml.trim()) {
    return materi.kontenHtml
  }

  const bagian = []
  const paragraf = Array.isArray(materi.paragraf) ? materi.paragraf.filter(Boolean) : []
  paragraf.forEach((teks) => bagian.push(`<p>${escapeHtml(teks)}</p>`))

  const poin = Array.isArray(materi.poin)
    ? materi.poin.filter((p) => p && (p.judul || p.isi))
    : []
  if (poin.length) {
    bagian.push('<h2>Poin penting</h2>', '<ul>')
    poin.forEach((p) => {
      const judul = escapeHtml(p.judul || 'Poin penting')
      const isi = escapeHtml(p.isi || '')
      bagian.push(`<li><p><strong>${judul}</strong>${isi ? ` — ${isi}` : ''}</p></li>`)
    })
    bagian.push('</ul>')
  }

  const contoh = Array.isArray(materi.contoh) ? materi.contoh.filter(Boolean) : []
  if (contoh.length) {
    bagian.push('<h2>Contoh di sekitar kita</h2>', '<ul>')
    contoh.forEach((c) => bagian.push(`<li><p>${escapeHtml(c)}</p></li>`))
    bagian.push('</ul>')
  }

  const gambar = Array.isArray(materi.gambar) ? materi.gambar.filter((g) => g?.src) : []
  gambar.forEach((g) => {
    const alt = escapeHtml(g.alt || g.nama || 'Ilustrasi materi')
    const caption = escapeHtml(g.caption || g.nama || '')
    bagian.push(`<img src="${escapeHtml(g.src)}" alt="${alt}" loading="lazy">`)
    if (caption) bagian.push(`<p><em>${caption}</em></p>`)
  })

  return bagian.join('')
}

/** Ambil paragraf pertama yang berisi teks, untuk ringkasan otomatis. */
export function ringkasanDariHtml(html = '') {
  if (!html) return ''
  if (typeof DOMParser !== 'undefined') {
    const dokumen = new DOMParser().parseFromString(String(html), 'text/html')
    const paragraf = [...dokumen.body.querySelectorAll('p')]
      .map((el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '')
      .find(Boolean)
    if (paragraf) return paragraf
  }
  return htmlKeParagraf(html)[0] ?? ''
}

/** Ambil teks polos dari HTML untuk konteks AI dan ringkasan. */
export function htmlKeParagraf(html = '') {
  if (!html) return []

  if (typeof DOMParser === 'undefined') {
    const teks = String(html)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return teks ? [teks] : []
  }

  const dokumen = new DOMParser().parseFromString(String(html), 'text/html')
  const blok = [...dokumen.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, pre, figcaption')]
    .map((el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean)

  if (blok.length) return blok

  const teks = dokumen.body.textContent?.replace(/\s+/g, ' ').trim()
  return teks ? [teks] : []
}
