import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const DOMAIN = 'electralearn.local'

async function buatSiswa(admin: any, masukan: any) {
  const username = String(masukan.nis ?? '').trim().toLowerCase()
  const nama = String(masukan.nama ?? '').trim() || username
  const kelas = String(masukan.kelas ?? '').trim() || null
  if (!username) throw new Error('NIS wajib diisi.')

  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@${DOMAIN}`,
    password: 'belajar',
    email_confirm: true,
    user_metadata: { username, nama, kelas },
  })
  if (error) throw error

  const { error: profilError } = await admin.from('profiles').insert({
    id: data.user.id,
    username,
    role: 'siswa',
    nama,
    kelas,
  })
  if (profilError) {
    await admin.auth.admin.deleteUser(data.user.id)
    throw profilError
  }
  return { username, nama, kelas }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const kunciPublik = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')
    const kunciRahasia = [
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
      Deno.env.get('ADMIN_SERVICE_ROLE_KEY'),
      Deno.env.get('SUPABASE_SECRET_KEY'),
    ].find((kunci) => kunci && kunci !== kunciPublik && !kunci.startsWith('sb_publishable_'))
    if (!url || !kunciPublik || !kunciRahasia) {
      throw new Error('Konfigurasi Edge Function belum lengkap. Set ADMIN_SERVICE_ROLE_KEY dengan service role key.')
    }

    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Belum login.' }, 401)

    const pembaca = createClient(url, kunciPublik, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: authData, error: authError } = await pembaca.auth.getUser(token)
    if (authError || !authData.user) return json({ error: 'Sesi tidak valid.' }, 401)

    const admin = createClient(url, kunciRahasia, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: profil, error: profilError } = await admin
      .from('profiles')
      .select('role,aktif')
      .eq('id', authData.user.id)
      .maybeSingle()
    if (profilError) throw profilError
    if (profil?.role !== 'admin' || !profil.aktif) return json({ error: 'Hanya admin yang boleh melakukan ini.' }, 403)

    const body = await req.json()
    const aksi = body.aksi

    if (aksi === 'createStudent') {
      return json({ hasil: await buatSiswa(admin, body) })
    }

    if (aksi === 'importStudents') {
      const hasil = []
      for (const baris of body.rows ?? []) {
        const nis = String(baris.nis ?? '').trim()
        if (!nis) continue
        try {
          hasil.push({ ...(await buatSiswa(admin, baris)), status: 'sukses' })
        } catch (err) {
          hasil.push({ username: nis.toLowerCase(), status: 'gagal', error: (err as Error).message })
        }
      }
      return json({ hasil })
    }

    if (aksi === 'setActive') {
      const username = String(body.username ?? '').trim().toLowerCase()
      const aktif = Boolean(body.aktif)
      const { data: target } = await admin
        .from('profiles')
        .select('id')
        .eq('username', username)
        .eq('role', 'siswa')
        .maybeSingle()
      if (!target) return json({ error: 'Siswa tidak ditemukan.' }, 404)

      const { error } = await admin.auth.admin.updateUserById(target.id, {
        ban_duration: aktif ? 'none' : '876000h',
      })
      if (error) throw error
      const { error: profilError2 } = await admin.from('profiles').update({ aktif }).eq('id', target.id)
      if (profilError2) throw profilError2
      return json({ ok: true })
    }

    if (aksi === 'removeStudent') {
      const username = String(body.username ?? '').trim().toLowerCase()
      const { data: target } = await admin
        .from('profiles')
        .select('id')
        .eq('username', username)
        .eq('role', 'siswa')
        .maybeSingle()
      if (!target) return json({ error: 'Siswa tidak ditemukan.' }, 404)
      const { error } = await admin.auth.admin.deleteUser(target.id)
      if (error) throw error
      return json({ ok: true })
    }

    return json({ error: 'Aksi tidak dikenal.' }, 400)
  } catch (err) {
    return json({ error: (err as Error).message ?? 'Gagal memproses permintaan.' }, 500)
  }
})
