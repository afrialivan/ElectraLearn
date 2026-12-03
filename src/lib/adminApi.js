import { supabase } from './supabase'

const url = import.meta.env.VITE_SUPABASE_URL

async function panggil(body) {
  if (!supabase || !url) throw new Error('Supabase belum dikonfigurasi.')
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sesi login habis. Silakan masuk lagi.')

  const respons = await fetch(`${url}/functions/v1/admin-users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session.access_token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  })
  const hasil = await respons.json().catch(() => ({}))
  if (!respons.ok) throw new Error(hasil.error ?? 'Gagal memanggil layanan admin.')
  return hasil
}

export const buatSiswa = (data) => panggil({ aksi: 'createStudent', ...data })
export const importSiswa = (rows) => panggil({ aksi: 'importStudents', rows })
export const aturSiswa = (username, aktif) => panggil({ aksi: 'setActive', username, aktif })
export const hapusSiswa = (username) => panggil({ aksi: 'removeStudent', username })
