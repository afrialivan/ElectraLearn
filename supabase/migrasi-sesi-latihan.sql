-- Migrasi sesi latihan untuk database ElectraLearn yang sudah berjalan.
-- Jalankan di Supabase Dashboard -> SQL Editor.
--
-- PERINGATAN: hasil latihan lama yang belum memiliki sesi_id akan dihapus.
-- Setelah migrasi, setiap hasil harus terikat ke satu sesi_latihan.

-- 1. Tabel sesi dan snapshot soal.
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

-- 2. Hasil latihan per sesi per siswa.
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

-- 3. Hapus hasil lama tanpa sesi.
delete from public.hasil_latihan where sesi_id is null;

-- 4. Foreign key, NOT NULL, dan primary key gabungan.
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

-- 5. RLS dan hak akses.
alter table public.sesi_latihan enable row level security;
alter table public.hasil_latihan enable row level security;

grant select, insert, update, delete on public.sesi_latihan to authenticated;
grant select, insert, delete on public.hasil_latihan to authenticated;
grant select, insert, update, delete on public.sesi_latihan to service_role;
grant select, insert, update, delete on public.hasil_latihan to service_role;

drop policy if exists "sesi_baca" on public.sesi_latihan;
drop policy if exists "sesi_kelola_admin" on public.sesi_latihan;
drop policy if exists "hasil_baca" on public.hasil_latihan;
drop policy if exists "hasil_kerjakan" on public.hasil_latihan;
drop policy if exists "hasil_reset_admin" on public.hasil_latihan;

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

-- 6. Soal dan kelas sesi tidak boleh berubah setelah sesi dimulai.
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

-- 7. Soal awal: 4 pilihan ganda (5 poin) + 4 essay (10 poin).
-- Total poin maksimum jika semua soal dipakai: 60.
insert into public.soal
(id, jenis, data, urutan, aktif, updated_at)
values
('pg1', 'objektif', '{"id":"pg1","tipe":"konsep","pertanyaan":"Sifat yang membedakan gelombang elektromagnetik dari gelombang bunyi adalah ...","pilihan":["Memerlukan medium untuk merambat","Dapat merambat dalam ruang hampa","Hanya berupa gelombang longitudinal","Tidak membawa energi"],"jawaban":1,"poin":5,"pembahasan":"Gelombang elektromagnetik adalah osilasi medan listrik dan medan magnet sehingga tidak memerlukan medium. Gelombang bunyi adalah gelombang mekanik yang memerlukan medium partikel.","jenis":"objektif","urutan":0}'::jsonb, 0, true, now()),
('pg2', 'objektif', '{"id":"pg2","tipe":"hitung","pertanyaan":"Gelombang mikro memiliki frekuensi 2,5 × 10⁹ Hz. Panjang gelombangnya di ruang hampa adalah ...","pilihan":["0,12 m","1,2 m","12 m","0,012 m"],"jawaban":0,"poin":5,"pembahasan":"λ = c / f = (3 × 10⁸) / (2,5 × 10⁹) = 0,12 m.","jenis":"objektif","urutan":1}'::jsonb, 1, true, now()),
('pg3', 'objektif', '{"id":"pg3","tipe":"konsep","pertanyaan":"Alat yang memanfaatkan sinar-X adalah ...","pilihan":["Oven microwave","Mesin rontgen","Remot televisi","Lampu ultraviolet"],"jawaban":1,"poin":5,"pembahasan":"Sinar-X berenergi tinggi dan dapat menembus jaringan lunak, sehingga dipakai pada mesin rontgen untuk pencitraan medis.","jenis":"objektif","urutan":2}'::jsonb, 2, true, now()),
('pg4', 'objektif', '{"id":"pg4","tipe":"konsep","pertanyaan":"Jika energi foton gelombang elektromagnetik meningkat, maka ...","pilihan":["Frekuensi naik dan panjang gelombang turun","Frekuensi turun dan panjang gelombang naik","Frekuensi dan panjang gelombang sama-sama naik","Frekuensi dan panjang gelombang tetap"],"jawaban":0,"poin":5,"pembahasan":"Energi foton E = hf, jadi energi naik saat frekuensi naik. Karena c = f × λ tetap, panjang gelombang justru turun.","jenis":"objektif","urutan":3}'::jsonb, 3, true, now()),
('essay1', 'essay', '{"id":"essay1","tipe":"essay","topik":"Medium rambat","pertanyaan":"Mengapa gelombang elektromagnetik dapat merambat melalui ruang hampa, sedangkan gelombang bunyi tidak? Berikan contoh.","poin":10,"kataKunci":[{"label":"Medan listrik dan medan magnet","kata":["medan listrik","medan magnet","listrik","magnet"],"bobot":2},{"label":"Saling membangkitkan","kata":["saling membangkitkan","membangkitkan","menginduksi","berubah"],"bobot":2},{"label":"Tidak memerlukan medium","kata":["tidak memerlukan medium","tanpa medium","tidak butuh medium","hampa","vakum"],"bobot":3},{"label":"Bunyi adalah gelombang mekanik","kata":["gelombang mekanik","bunyi","partikel","medium"],"bobot":2},{"label":"Contoh cahaya matahari","kata":["cahaya","matahari","sinar"],"bobot":1},{"label":"Arah medan tegak lurus","kata":["tegak lurus","siku"],"bobot":1}],"rubrikOtomatis":true,"konsep":"Gelombang elektromagnetik tersusun dari medan listrik dan medan magnet yang saling membangkitkan. Perubahan medan listrik menimbulkan medan magnet, dan perubahan medan magnet menimbulkan medan listrik kembali. Karena yang bergetar adalah medan, bukan partikel zat, gelombang ini tidak memerlukan medium dan dapat merambat melalui ruang hampa. Contohnya cahaya matahari yang sampai ke Bumi. Sebaliknya, bunyi adalah gelombang mekanik yang memerlukan partikel medium untuk merambat, sehingga bunyi tidak dapat merambat di ruang hampa.","contohJawaban":"Gelombang elektromagnetik tersusun dari medan listrik dan medan magnet yang saling membangkitkan. Perubahan medan listrik menimbulkan medan magnet, dan perubahan medan magnet menimbulkan medan listrik kembali. Karena yang bergetar adalah medan, bukan partikel zat, gelombang ini tidak memerlukan medium dan dapat merambat melalui ruang hampa. Contohnya cahaya matahari yang sampai ke Bumi. Sebaliknya, bunyi adalah gelombang mekanik yang memerlukan partikel medium untuk merambat, sehingga bunyi tidak dapat merambat di ruang hampa.","jenis":"essay","urutan":4}'::jsonb, 4, true, now()),
('essay2', 'essay', '{"id":"essay2","tipe":"essay","topik":"Frekuensi dan energi","pertanyaan":"Jelaskan hubungan antara frekuensi dan energi gelombang elektromagnetik. Mengapa ultraviolet dan sinar-X lebih berbahaya daripada inframerah?","poin":10,"kataKunci":[{"label":"Energi sebanding frekuensi","kata":["energi","frekuensi","sebanding","berbanding lurus","e = hf","e=hf"],"bobot":3},{"label":"UV frekuensi tinggi","kata":["ultraviolet","uv","frekuensi tinggi"],"bobot":2},{"label":"Sinar-X frekuensi tinggi","kata":["sinar-x","sinar x","x-ray","frekuensi tinggi"],"bobot":2},{"label":"Energi tinggi merusak DNA","kata":["merusak","dna","ionisasi","ionizing","sel"],"bobot":3},{"label":"Inframerah energi lebih rendah","kata":["inframerah","energi rendah","panas","termal"],"bobot":2},{"label":"Contoh dampak","kata":["kanker","kulit","luka bakar","vitamin d"],"bobot":1}],"rubrikOtomatis":true,"konsep":"Energi foton gelombang elektromagnetik sebanding dengan frekuensinya, yaitu E = hf. Semakin tinggi frekuensi, semakin besar energi yang dibawa. Ultraviolet dan sinar-X memiliki frekuensi lebih tinggi daripada inframerah, sehingga energinya cukup untuk mengionisasi molekul dan merusak DNA sel. Karena itu paparan berlebihan dapat meningkatkan risiko kanker kulit dan kerusakan jaringan. Inframerah berfrekuensi lebih rendah sehingga umumnya hanya menimbulkan efek panas, bukan kerusakan DNA.","contohJawaban":"Energi foton gelombang elektromagnetik sebanding dengan frekuensinya, yaitu E = hf. Semakin tinggi frekuensi, semakin besar energi yang dibawa. Ultraviolet dan sinar-X memiliki frekuensi lebih tinggi daripada inframerah, sehingga energinya cukup untuk mengionisasi molekul dan merusak DNA sel. Karena itu paparan berlebihan dapat meningkatkan risiko kanker kulit dan kerusakan jaringan. Inframerah berfrekuensi lebih rendah sehingga umumnya hanya menimbulkan efek panas, bukan kerusakan DNA.","jenis":"essay","urutan":5}'::jsonb, 5, true, now()),
('essay3', 'essay', '{"id":"essay3","tipe":"essay","topik":"Radio vs gamma","pertanyaan":"Mengapa gelombang radio lebih cocok untuk komunikasi jarak jauh, sedangkan sinar gamma tidak? Jelaskan berdasarkan panjang gelombang, frekuensi, dan energi.","poin":10,"kataKunci":[{"label":"Radio frekuensi rendah","kata":["radio","frekuensi rendah"],"bobot":2},{"label":"Radio panjang gelombang panjang","kata":["panjang gelombang panjang","gelombang panjang"],"bobot":2},{"label":"Radio energi rendah","kata":["energi rendah","energi kecil"],"bobot":2},{"label":"Radio untuk komunikasi","kata":["komunikasi","jarak jauh","siaran","antena","difraksi"],"bobot":2},{"label":"Gamma frekuensi tinggi","kata":["gamma","frekuensi tinggi"],"bobot":2},{"label":"Gamma panjang gelombang pendek","kata":["panjang gelombang pendek","gelombang pendek"],"bobot":2},{"label":"Gamma energi tinggi","kata":["energi tinggi","ionisasi","ionizing","berbahaya","merusak"],"bobot":2}],"rubrikOtomatis":true,"konsep":"Gelombang radio memiliki frekuensi rendah, panjang gelombang panjang, dan energi rendah. Sifat ini membuat radio mudah dipancarkan melalui antena, dapat mengikuti permukaan bumi, dan tidak merusak jaringan pada daya yang wajar, sehingga cocok untuk komunikasi jarak jauh. Sinar gamma memiliki frekuensi sangat tinggi, panjang gelombang sangat pendek, dan energi sangat besar. Gamma bersifat mengionisasi, mudah diserap, dan berbahaya bagi sel hidup, sehingga tidak cocok untuk komunikasi sehari-hari.","contohJawaban":"Gelombang radio memiliki frekuensi rendah, panjang gelombang panjang, dan energi rendah. Sifat ini membuat radio mudah dipancarkan melalui antena, dapat mengikuti permukaan bumi, dan tidak merusak jaringan pada daya yang wajar, sehingga cocok untuk komunikasi jarak jauh. Sinar gamma memiliki frekuensi sangat tinggi, panjang gelombang sangat pendek, dan energi sangat besar. Gamma bersifat mengionisasi, mudah diserap, dan berbahaya bagi sel hidup, sehingga tidak cocok untuk komunikasi sehari-hari.","jenis":"essay","urutan":6}'::jsonb, 6, true, now()),
('essay4', 'essay', '{"id":"essay4","tipe":"essay","topik":"Perhitungan panjang gelombang","pertanyaan":"Sebuah gelombang elektromagnetik memiliki frekuensi 6 × 10¹⁴ Hz. Hitung panjang gelombangnya, tentukan jenis spektrumnya, dan sebutkan satu pemanfaatan.","poin":10,"kataKunci":[{"label":"Rumus lambda = c / f","kata":["c / f","c/f","c = f","f = c","λ = c","lambda = c"],"bobot":3},{"label":"Nilai c 3 × 10⁸ m/s","kata":["3 x 10","3 × 10","3.10","300000"],"bobot":2},{"label":"Hasil 5 × 10⁻⁷ m atau 500 nm","kata":["5 x 10","5 × 10","500 nm","5e-7","0,5"],"bobot":3},{"label":"Cahaya tampak","kata":["cahaya tampak","cahaya","visible","hijau"],"bobot":2},{"label":"Pemanfaatan","kata":["penglihatan","melihat","lampu","fotosintesis","pencahayaan"],"bobot":2}],"rubrikOtomatis":true,"konsep":"Panjang gelombang dihitung dengan λ = c / f. Dengan c = 3 × 10⁸ m/s dan f = 6 × 10¹⁴ Hz, diperoleh λ = (3 × 10⁸) / (6 × 10¹⁴) = 5 × 10⁻⁷ m = 500 nm. Panjang gelombang 500 nm berada di wilayah cahaya tampak, sekitar warna hijau. Cahaya tampak dimanfaatkan untuk penglihatan, pencahayaan, dan membantu fotosintesis tumbuhan.","contohJawaban":"Panjang gelombang dihitung dengan λ = c / f. Dengan c = 3 × 10⁸ m/s dan f = 6 × 10¹⁴ Hz, diperoleh λ = (3 × 10⁸) / (6 × 10¹⁴) = 5 × 10⁻⁷ m = 500 nm. Panjang gelombang 500 nm berada di wilayah cahaya tampak, sekitar warna hijau. Cahaya tampak dimanfaatkan untuk penglihatan, pencahayaan, dan membantu fotosintesis tumbuhan.","jenis":"essay","urutan":7}'::jsonb, 7, true, now())
on conflict (id) do update set
  jenis = excluded.jenis,
  data = excluded.data,
  urutan = excluded.urutan,
  aktif = true,
  updated_at = now();
