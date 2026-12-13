-- Perbaikan izin: admin perlu UPDATE pada public.profiles dari browser
-- (fitur pindah kelas per siswa & ganti nama kelas memperbarui profiles.kelas langsung).
-- Sebelumnya role authenticated hanya punya grant SELECT, sehingga muncul
-- error "permission denied for table profiles".
-- Aman: policy RLS "profil_admin_kelola" tetap membatasi penulisan hanya untuk admin.
-- Jalankan SEKALI di Supabase Dashboard -> SQL Editor untuk database yang sudah ada.
-- (Di schema.sql grant ini sudah termasuk.)

grant select, update on public.profiles to authenticated;
