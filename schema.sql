-- قاعدة بيانات منصة محظرتي (Supabase / PostgreSQL)
-- تُنفذ مرة واحدة من: Supabase > SQL Editor > New query > الصق ثم Run

-- طلبات تسجيل الطلاب
create table if not exists public.student_registrations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  gender text not null check (gender in ('m', 'f')),   -- m = قسم الرجال، f = قسم النساء
  name text not null check (char_length(name) between 2 and 120),
  contact text not null check (char_length(contact) between 5 and 40),
  details jsonb not null default '{}'::jsonb,           -- المسار، الرواية، المستوى، البلد، التوقيت، الأوقات، الباقة...
  status text not null default 'new'                    -- new / contacted / trial / active
);

-- طلبات انضمام المعلمين والمعلمات
create table if not exists public.teacher_applications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  gender text not null check (gender in ('m', 'f')),
  name text not null check (char_length(name) between 2 and 120),
  contact text not null check (char_length(contact) between 5 and 40),
  details jsonb not null default '{}'::jsonb,           -- الروايات، الإجازة، سنوات الخبرة، اللغات
  status text not null default 'new'                    -- new / test_scheduled / accepted / rejected
);

-- الحماية: الزوار يستطيعون الإرسال فقط، ولا يستطيع أحد من الموقع قراءة البيانات.
-- أنت تقرأ الطلبات من لوحة Supabase (Table Editor).
alter table public.student_registrations enable row level security;
alter table public.teacher_applications enable row level security;

drop policy if exists "anon can insert registrations" on public.student_registrations;
create policy "anon can insert registrations" on public.student_registrations
  for insert to anon with check (status = 'new');

drop policy if exists "anon can insert teacher applications" on public.teacher_applications;
create policy "anon can insert teacher applications" on public.teacher_applications
  for insert to anon with check (status = 'new');
