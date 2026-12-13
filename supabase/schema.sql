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

grant select, update on public.profiles to authenticated;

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

-- Sesi latihan: setiap sesi punya daftar soal sendiri.
create table if not exists public.sesi_latihan (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kelas text,
  status text not null default 'draft' check (status in ('draft', 'aktif', 'ditutup')),
  soal jsonb not null default '[]'::jsonb,
  poin_maks integer not null default 0,
  dibuat_oleh uuid references auth.users on delete set null,
  dimulai_pada timestamptz,
  ditutup_pada timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sesi_latihan_status_idx on public.sesi_latihan (status, dimulai_pada desc);
-- Hanya satu sesi aktif pada satu waktu.
create unique index if not exists sesi_latihan_satu_aktif_idx on public.sesi_latihan ((status)) where status = 'aktif';

-- Satu baris per siswa per sesi.
create table if not exists public.hasil_latihan (
  user_id uuid not null references auth.users on delete cascade,
  sesi_id uuid not null references public.sesi_latihan(id) on delete restrict,
  kelas text,
  soal_snapshot jsonb not null default '[]'::jsonb,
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
  dikumpulkan_pada timestamptz not null default now(),
  primary key (sesi_id, user_id)
);
alter table public.hasil_latihan add column if not exists sesi_id uuid;
alter table public.hasil_latihan add column if not exists kelas text;
alter table public.hasil_latihan add column if not exists soal_snapshot jsonb not null default '[]'::jsonb;
alter table public.hasil_latihan add column if not exists poin_didapat integer;
alter table public.hasil_latihan add column if not exists poin_maks integer;
alter table public.hasil_latihan add column if not exists rincian_poin jsonb not null default '{}'::jsonb;

-- Hasil lama tanpa sesi dihapus sesuai kebijakan sesi baru.
delete from public.hasil_latihan where sesi_id is null;

-- Pastikan foreign key sesi ada untuk database yang sudah berjalan.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'hasil_latihan_sesi_id_fkey') then
    alter table public.hasil_latihan
      add constraint hasil_latihan_sesi_id_fkey
      foreign key (sesi_id) references public.sesi_latihan(id) on delete restrict;
  end if;
end $$;

alter table public.hasil_latihan alter column sesi_id set not null;
alter table public.hasil_latihan drop constraint if exists hasil_latihan_pkey;
alter table public.hasil_latihan add primary key (sesi_id, user_id);
create index if not exists hasil_latihan_user_idx on public.hasil_latihan (user_id, dikumpulkan_pada desc);

alter table public.ai_chat enable row level security;
alter table public.sesi_latihan enable row level security;
alter table public.hasil_latihan enable row level security;

grant select, insert on public.ai_chat to authenticated;
grant select, insert, update, delete on public.sesi_latihan to authenticated;
grant select, insert, delete on public.hasil_latihan to authenticated;
grant select, insert, update, delete on public.ai_chat to service_role;
grant select, insert, update, delete on public.sesi_latihan to service_role;
grant select, insert, update, delete on public.hasil_latihan to service_role;

drop policy if exists "ai_chat_pemilik" on public.ai_chat;
drop policy if exists "ai_chat_tulis" on public.ai_chat;
drop policy if exists "sesi_baca" on public.sesi_latihan;
drop policy if exists "sesi_kelola_admin" on public.sesi_latihan;
drop policy if exists "hasil_baca" on public.hasil_latihan;
drop policy if exists "hasil_kerjakan" on public.hasil_latihan;
drop policy if exists "hasil_reset_admin" on public.hasil_latihan;

create policy "ai_chat_pemilik" on public.ai_chat
for select to authenticated
using (user_id = auth.uid());

create policy "ai_chat_tulis" on public.ai_chat
for insert to authenticated
with check (user_id = auth.uid());

create policy "sesi_baca" on public.sesi_latihan
for select to authenticated
using (
  public.is_admin()
  or kelas is null
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.kelas = sesi_latihan.kelas
  )
);

create policy "sesi_kelola_admin" on public.sesi_latihan
for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "hasil_baca" on public.hasil_latihan
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

create policy "hasil_kerjakan" on public.hasil_latihan
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.sesi_latihan s
    join public.profiles p on p.id = auth.uid()
    where s.id = sesi_id
      and s.status = 'aktif'
      and (s.kelas is null or s.kelas = p.kelas)
  )
);

create policy "hasil_reset_admin" on public.hasil_latihan
for delete to authenticated
using (public.is_admin());

create or replace function public.jaga_soal_sesi()
returns trigger
language plpgsql
as $$
begin
  if old.status <> 'draft' and (
    new.soal is distinct from old.soal
    or new.kelas is distinct from old.kelas
    or new.poin_maks is distinct from old.poin_maks
  ) then
    raise exception 'Soal dan kelas sesi yang sudah dimulai tidak dapat diubah.';
  end if;
  return new;
end;
$$;

drop trigger if exists jaga_soal_sesi on public.sesi_latihan;
create trigger jaga_soal_sesi
before update on public.sesi_latihan
for each row execute function public.jaga_soal_sesi();

-- Daftar kelas resmi (master). profiles.kelas & sesi_latihan.kelas tetap teks nama kelas.
create table if not exists public.kelas (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  urutan integer not null default 0,
  created_at timestamptz not null default now()
);

-- Isi otomatis dari kelas yang sudah dipakai (aman dijalankan ulang).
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

-- Setelah membuat user admin@electralearn.local di Authentication -> Users,
-- jalankan baris ini sekali:
-- insert into public.profiles (id, username, role, nama)
-- select id, 'admin', 'admin', 'Administrator'
-- from auth.users where email = 'admin@electralearn.local'
-- on conflict (id) do update set role = 'admin', username = 'admin';
