-- جداول لوحة الطالب: تقدم الحفظ + ألواح المعلم
-- تُنفذ مرة واحدة في Supabase > SQL Editor > New query > Run

create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hizb jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  surah text not null,
  ayah_from int,
  ayah_to int,
  note text
);

alter table public.student_progress enable row level security;
alter table public.assignments enable row level security;

-- كل طالب يرى ويعدل تقدمه فقط
drop policy if exists "own progress read" on public.student_progress;
create policy "own progress read" on public.student_progress for select to authenticated using (auth.uid() = user_id);
drop policy if exists "own progress insert" on public.student_progress;
create policy "own progress insert" on public.student_progress for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "own progress update" on public.student_progress;
create policy "own progress update" on public.student_progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- كل طالب يقرأ ألواحه فقط
drop policy if exists "own assignments read" on public.assignments;
create policy "own assignments read" on public.assignments for select to authenticated using (auth.uid() = user_id);

-- المدير يتحكم بكل شيء
drop policy if exists "admin all progress" on public.student_progress;
create policy "admin all progress" on public.student_progress for all to authenticated
  using ((auth.jwt() ->> 'email') = 'mhzrtjalyty@gmail.com') with check ((auth.jwt() ->> 'email') = 'mhzrtjalyty@gmail.com');
drop policy if exists "admin all assignments" on public.assignments;
create policy "admin all assignments" on public.assignments for all to authenticated
  using ((auth.jwt() ->> 'email') = 'mhzrtjalyty@gmail.com') with check ((auth.jwt() ->> 'email') = 'mhzrtjalyty@gmail.com');
