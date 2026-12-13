-- ElectraLearn: schema untuk Supabase
-- Jalankan di Supabase Dashboard -> SQL Editor.

create table if not exists public.materi (
id text primary key,
judul text not null,
ringkasan text,
paragraf text[] not null default '{}',
konten_html text,
poin jsonb not null default '[]'::jsonb,
contoh text[] not null default '{}',
gambar jsonb not null default '[]'::jsonb,
is_custom boolean not null default true,
urutan integer not null default 0,
ikon text not null default 'sparkles',
visual text not null default 'definisi',
updated_at timestamptz not null default now()
);

-- Data lama belum punya urutan; isi dari waktu update terakhir.
alter table public.materi add column if not exists urutan integer not null default 0;
alter table public.materi add column if not exists ikon text not null default 'sparkles';
alter table public.materi add column if not exists visual text not null default 'definisi';
alter table public.materi add column if not exists konten_html text;

with nim as (
  select id, row_number() over (order by updated_at asc) - 1 as n
  from public.materi
)
update public.materi m
set urutan = nim.n
from nim
where m.id = nim.id
  and not exists (select 1 from public.materi where urutan > 0);

create table if not exists public.progress (
user_id text primary key,
materi_dibaca text[] not null default '{}',
simulasi_dipakai integer not null default 0,
soal_dikerjakan integer not null default 0,
skor jsonb not null default '[]'::jsonb,
aktivitas jsonb not null default '[]'::jsonb,
updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
id uuid primary key references auth.users on delete cascade,
username text not null unique,
role text not null check (role in ('admin', 'siswa')),
nama text,
kelas text,
aktif boolean not null default true,
created_at timestamptz not null default now()
);

create table if not exists public.soal (
id text primary key,
jenis text not null check (jenis in ('objektif', 'essay')),
data jsonb not null,
urutan integer not null default 0,
aktif boolean not null default true,
updated_at timestamptz not null default now()
);

create table if not exists public.spektrum (
id text primary key,
nama text not null,
singkatan text,
"fMin" double precision,
"fMax" double precision,
"rentangFrekuensi" text,
"rentangPanjang" text,
warna text,
gradient text,
ikon text,
deskripsi text,
sumber text,
manfaat jsonb not null default '[]'::jsonb,
dampak text,
contoh jsonb not null default '[]'::jsonb,
urutan integer not null default 0
);

alter table public.materi enable row level security;
alter table public.progress enable row level security;
alter table public.profiles enable row level security;
alter table public.soal enable row level security;
alter table public.spektrum enable row level security;

-- RLS hanya menyaring baris; privilege tabel tetap harus diberikan.
grant usage on schema public to authenticated;
grant usage on schema public to service_role;

-- Edge Function admin-users memakai service role untuk membuat user Auth
-- dan menulis profil siswa. Jangan berikan grant ini ke anon.
grant select, insert, update, delete on public.profiles to service_role;

grant select on public.materi to authenticated;
grant insert, update, delete on public.materi to authenticated;

grant select on public.profiles to authenticated;

grant select, insert, update, delete on public.progress to authenticated;

grant select on public.soal to authenticated;
grant insert, update, delete on public.soal to authenticated;

grant select on public.spektrum to authenticated;

-- Dipakai policy supaya tidak terjadi rekursi RLS pada tabel profiles.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
select exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role = 'admin' and p.aktif
);
$$;

drop policy if exists "akses_publik_materi" on public.materi;
drop policy if exists "akses_publik_progress" on public.progress;
drop policy if exists "materi_baca" on public.materi;
drop policy if exists "materi_tulis_admin" on public.materi;
drop policy if exists "progress_pemilik" on public.progress;
drop policy if exists "profil_baca_diri" on public.profiles;
drop policy if exists "profil_admin_kelola" on public.profiles;
drop policy if exists "soal_baca" on public.soal;
drop policy if exists "soal_tulis_admin" on public.soal;
drop policy if exists "spektrum_baca" on public.spektrum;

create policy "materi_baca" on public.materi
for select to authenticated using (true);

create policy "materi_tulis_admin" on public.materi
for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "progress_pemilik" on public.progress
for all to authenticated
using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text);

create policy "profil_baca_diri" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

create policy "profil_admin_kelola" on public.profiles
for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "soal_baca" on public.soal
for select to authenticated using (true);

create policy "soal_tulis_admin" on public.soal
for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "spektrum_baca" on public.spektrum
for select to authenticated using (true);

-- Riwayat tanya jawab AI per akun.
create table if not exists public.ai_chat (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  pertanyaan text not null,
  jawaban text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_chat_user_waktu_idx on public.ai_chat (user_id, created_at desc);

-- Satu baris per siswa. Admin menghapus baris ini untuk mereset jawaban.
create table if not exists public.hasil_latihan (
  user_id uuid primary key references auth.users on delete cascade,
  jawaban_objektif jsonb not null default '{}'::jsonb,
  jawaban_essay jsonb not null default '{}'::jsonb,
  hasil_essay jsonb not null default '{}'::jsonb,
  benar_objektif integer not null default 0,
  total_objektif integer not null default 0,
  nilai_objektif integer not null default 0,
  nilai_essay integer,
  nilai_akhir integer,
  poin_didapat integer,
  poin_maks integer,
  rincian_poin jsonb not null default '{}'::jsonb,
  dikumpulkan_pada timestamptz not null default now()
);
alter table public.hasil_latihan add column if not exists poin_didapat integer;
alter table public.hasil_latihan add column if not exists poin_maks integer;
alter table public.hasil_latihan add column if not exists rincian_poin jsonb not null default '{}'::jsonb;

alter table public.ai_chat enable row level security;
alter table public.hasil_latihan enable row level security;

grant select, insert on public.ai_chat to authenticated;
grant select, insert, delete on public.hasil_latihan to authenticated;
grant select, insert, update, delete on public.ai_chat to service_role;
grant select, insert, update, delete on public.hasil_latihan to service_role;

drop policy if exists "ai_chat_pemilik" on public.ai_chat;
drop policy if exists "ai_chat_tulis" on public.ai_chat;
drop policy if exists "hasil_baca" on public.hasil_latihan;
drop policy if exists "hasil_kerjakan" on public.hasil_latihan;
drop policy if exists "hasil_reset_admin" on public.hasil_latihan;

create policy "ai_chat_pemilik" on public.ai_chat
for select to authenticated
using (user_id = auth.uid());

create policy "ai_chat_tulis" on public.ai_chat
for insert to authenticated
with check (user_id = auth.uid());

create policy "hasil_baca" on public.hasil_latihan
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

create policy "hasil_kerjakan" on public.hasil_latihan
for insert to authenticated
with check (user_id = auth.uid());

create policy "hasil_reset_admin" on public.hasil_latihan
for delete to authenticated
using (public.is_admin());

-- Setelah membuat user admin@electralearn.local di Authentication -> Users,
-- jalankan baris ini sekali:
-- insert into public.profiles (id, username, role, nama)
-- select id, 'admin', 'admin', 'Administrator'
-- from auth.users where email = 'admin@electralearn.local'
-- on conflict (id) do update set role = 'admin', username = 'admin';
