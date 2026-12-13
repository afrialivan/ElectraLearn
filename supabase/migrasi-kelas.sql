-- Migrasi: tabel master daftar kelas (public.kelas).
-- Jalankan SEKALI di Supabase Dashboard -> SQL Editor untuk database yang sudah ada.
-- Prasyarat: schema.sql sudah pernah dijalankan (untuk fungsi public.is_admin()).
-- Aman: tidak menghapus/mengubah data yang ada. profiles.kelas & sesi_latihan.kelas
-- tetap teks nama kelas; tabel ini hanya menjadi daftar resmi untuk dropdown & grouping.
-- Isi awal diambil otomatis dari kelas yang sudah dipakai siswa/sesi.

create table if not exists public.kelas (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  urutan integer not null default 0,
  created_at timestamptz not null default now()
);

with gabung as (
  select btrim(kelas) as nama from public.profiles
  where kelas is not null and btrim(kelas) <> ''
  union
  select btrim(kelas) as nama from public.sesi_latihan
  where kelas is not null and btrim(kelas) <> ''
),
urut as (
  select nama, (row_number() over (order by nama) - 1)::int as urutan from gabung
)
insert into public.kelas (nama, urutan)
select nama, urutan from urut
on conflict (nama) do nothing;

alter table public.kelas enable row level security;

drop policy if exists "kelas_baca" on public.kelas;
create policy "kelas_baca" on public.kelas
for select to authenticated
using (true);

drop policy if exists "kelas_kelola_admin" on public.kelas;
create policy "kelas_kelola_admin" on public.kelas
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant select, insert, update, delete on public.kelas to authenticated;
