-- ============================================
-- FORSE waitlist — jalankan di Supabase SQL Editor
-- ============================================

create table if not exists public.forse_waitlist (
  id          bigint generated always as identity primary key,
  email       text not null unique,
  ip          text,
  created_at  timestamptz not null default now()
);

-- index buat query by waktu (lihat signup terbaru)
create index if not exists forse_waitlist_created_idx
  on public.forse_waitlist (created_at desc);

-- ============================================
-- RLS: kunci total. backend pakai SERVICE KEY (bypass RLS),
-- jadi nggak ada akses dari anon/public sama sekali.
-- ============================================
alter table public.forse_waitlist enable row level security;
-- sengaja TANPA policy apa pun -> anon key nggak bisa baca/tulis.
-- hanya service_role (backend) yang bisa insert.

-- ============================================
-- cek isi waitlist (jalankan manual kapan aja):
--   select count(*) from public.forse_waitlist;
--   select email, created_at from public.forse_waitlist order by created_at desc limit 50;
-- ============================================
