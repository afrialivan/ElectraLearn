const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

/** Upload langsung dari browser. File tidak dikompresi atau diubah formatnya. */
export async function unggahGambar(file) {
  if (!cloud || !preset) {
    throw new Error('Cloudinary belum dikonfigurasi (.env.local).')
  }
  if (!file?.type?.startsWith('image/')) {
    throw new Error('File harus berupa gambar.')
  }
  if (!file.size) {
    throw new Error(`${file.name} kosong dan tidak dapat dibaca.`)
  }

  const bentuk = new FormData()
  bentuk.append('file', file)
  bentuk.append('upload_preset', preset)
  bentuk.append('folder', 'electralearn/materi')

  const respons = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`,
    { method: 'POST', body: bentuk },
  )
  const hasil = await respons.json().catch(() => ({}))
  if (!respons.ok || !hasil.secure_url) {
    throw new Error(hasil.error?.message ?? 'Gagal mengunggah gambar ke Cloudinary.')
  }

  return {
    id: hasil.public_id,
    publicId: hasil.public_id,
    src: hasil.secure_url,
    url: hasil.secure_url,
    nama: hasil.original_filename || file.name || 'gambar',
    tipe: hasil.format ? `image/${hasil.format}` : file.type,
    ukuran: hasil.bytes ?? file.size,
  }
}
