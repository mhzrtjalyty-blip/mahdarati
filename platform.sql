-- =====================================================================
-- منصة محظرتي: قاعدة البيانات الكاملة (المرحلة الثانية)
-- تُنفذ مرة واحدة في: Supabase > SQL Editor > New query > الصق كل الملف > Run
-- آمنة لإعادة التنفيذ، وتحافظ على الجداول الموجودة (student_progress, assignments)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- 1. الملفات الشخصية والأدوار ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student','teacher','parent','admin')),
  gender text not null default 'm' check (gender in ('m','f')),      -- m قسم الرجال، f قسم النساء
  full_name text not null default '',
  phone text,
  country text,
  tz text default 'UTC',
  ui_lang text default 'ar',
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  riwayat text[] not null default '{warsh}',
  langs text[] not null default '{ar}',
  years int,
  ijaza text,
  bio text,
  slots jsonb not null default '[]'::jsonb,   -- [{ "dow":0-6, "hour":0-23 }] بتوقيت غرينتش (نواكشوط)
  created_at timestamptz not null default now()
);

-- إضافات ملف المعلم والطالب (المرحلة 2)
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists birth_year int;
alter table public.profiles add column if not exists is_demo boolean not null default false;  -- حسابات العرض التجريبي (demo.sql)
alter table public.profiles add column if not exists suspended boolean not null default false;  -- إيقاف الحساب (الإدارة فقط)
alter table public.profiles add column if not exists suspend_reason text;
alter table public.teachers add column if not exists away_until date;      -- إجازة المعلم: لا حجز حتى هذا التاريخ
alter table public.teachers add column if not exists away_note text;
alter table public.teachers add column if not exists headline text;
alter table public.teachers add column if not exists sanad text;
alter table public.teachers add column if not exists specialties text[] not null default '{}';
alter table public.teachers add column if not exists accepts text[] not null default '{}';
alter table public.teachers add column if not exists video_url text;
alter table public.teachers add column if not exists sample_path text;
alter table public.teachers add column if not exists max_students int;
alter table public.teachers add column if not exists ijaza_verified boolean not null default false;
alter table public.teachers add column if not exists featured boolean not null default false;

create table if not exists public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  track text default 'adults',
  riwaya text default 'warsh',
  level text,
  plan text default 'p2',
  created_at timestamptz not null default now()
);

alter table public.students add column if not exists goal text;
alter table public.students add column if not exists daily_target text;
alter table public.students add column if not exists notes text;

-- ---------- 2. الجداول الموجودة سابقًا (تبقى كما هي مع إضافات) ----------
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
alter table public.student_progress add column if not exists bookmark jsonb;  -- «وقفت هنا» في المصحف
alter table public.assignments add column if not exists surah_no int;
alter table public.assignments add column if not exists teacher_id uuid references public.profiles(id) on delete set null;
alter table public.assignments add column if not exists done boolean not null default false;

-- ---------- 3. ربط الوالدين ----------
create table if not exists public.parent_links (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);

create table if not exists public.invite_codes (
  code text primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '48 hours',
  used_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- 4. الحصص والتقييم ----------
create table if not exists public.sessions (
  id bigint generated always as identity primary key,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  duration_min int not null default 30 check (duration_min between 10 and 120),
  status text not null default 'scheduled' check (status in ('scheduled','live','completed','cancelled','missed')),
  started_at timestamptz,
  ended_at timestamptz,
  actual_minutes int,
  room_key uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);
-- شفافية الحصة: من ألغاها ومتى، ومتى دخل كل طرف
alter table public.sessions add column if not exists cancelled_by uuid references public.profiles(id) on delete set null;
alter table public.sessions add column if not exists cancelled_at timestamptz;
alter table public.sessions add column if not exists cancel_reason text;
alter table public.sessions add column if not exists teacher_joined_at timestamptz;
alter table public.sessions add column if not exists student_joined_at timestamptz;
create index if not exists sessions_teacher_idx on public.sessions(teacher_id, starts_at);
create index if not exists sessions_student_idx on public.sessions(student_id, starts_at);

create table if not exists public.evaluations (
  id bigint generated always as identity primary key,
  session_id bigint unique references public.sessions(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  memorization int check (memorization between 1 and 10),
  tajwid int check (tajwid between 1 and 10),
  makharij int check (makharij between 1 and 10),
  fluency int check (fluency between 1 and 10),
  revision int check (revision between 1 and 10),
  discipline int check (discipline between 1 and 5),
  overall numeric(4,1),
  grade text,
  achieved text,            -- ما سمّعه بنجاح
  mistakes text,            -- الأخطاء المتكررة
  tips text[],              -- نصائح التحسين
  homework text,            -- الواجب القادم
  created_at timestamptz not null default now()
);

create table if not exists public.teacher_ratings (
  id bigint generated always as identity primary key,
  session_id bigint references public.sessions(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  rater_id uuid not null references public.profiles(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  issues text[],
  comment text,
  created_at timestamptz not null default now(),
  unique (session_id, rater_id)
);

-- ---------- 5. تلاوات اللوح الرقمي ----------
create table if not exists public.recitations (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  surah_no int not null,
  ayah_from int not null,
  ayah_to int not null,
  audio_path text not null,
  duration_sec int,
  status text not null default 'pending' check (status in ('pending','reviewed')),
  score int check (score between 1 and 10),
  feedback text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- ---------- 6. البلاغات ----------
create table if not exists public.incidents (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  session_id bigint references public.sessions(id) on delete set null,
  kind text not null default 'other',
  details text,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- دوال مساعدة (security definer: تقرأ دون أن تتأثر بقواعد الحماية)
-- =====================================================================
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'mhzrtjalyty@gmail.com', false)
      or exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function public.my_gender() returns text
language sql stable security definer set search_path = public as $$
  select gender from profiles where id = auth.uid();
$$;

create or replace function public.is_teacher_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from students where id = sid and teacher_id = auth.uid());
$$;

create or replace function public.is_parent_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from parent_links where student_id = sid and parent_id = auth.uid());
$$;

-- هل يحق للمستخدم الحالي رؤية بيانات هذا الطالب؟
create or replace function public.can_see_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select sid = auth.uid() or public.is_teacher_of(sid) or public.is_parent_of(sid) or public.is_admin();
$$;

-- هل هذا المعلم معتمد ومن نفس قسم المستخدم الحالي؟
create or replace function public.is_visible_teacher(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from teachers t join profiles p on p.id = t.id
    where t.id = tid and t.status = 'approved'
      and p.gender = (select gender from profiles where id = auth.uid())
  );
$$;

-- هل هذا المعلم هو معلمي أو معلم أحد أبنائي؟
create or replace function public.is_my_teacher(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from students where id = auth.uid() and teacher_id = tid)
      or exists (select 1 from parent_links pl join students s on s.id = pl.student_id
                 where pl.parent_id = auth.uid() and s.teacher_id = tid);
$$;

-- =====================================================================
-- إنشاء الملف الشخصي تلقائيًا عند التسجيل
-- =====================================================================
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  g text := coalesce(new.raw_user_meta_data ->> 'gender', 'm');
begin
  if lower(new.email) = 'mhzrtjalyty@gmail.com' then r := 'admin';
  elsif r not in ('student','teacher','parent') then r := 'student';
  end if;
  if g not in ('m','f') then g := 'm'; end if;

  insert into profiles (id, role, gender, full_name, phone, country, tz, ui_lang)
  values (new.id, r, g,
          coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          new.raw_user_meta_data ->> 'phone',
          new.raw_user_meta_data ->> 'country',
          coalesce(new.raw_user_meta_data ->> 'tz', 'UTC'),
          coalesce(new.raw_user_meta_data ->> 'ui_lang', 'ar'))
  on conflict (id) do nothing;

  if r = 'teacher' then
    insert into teachers (id) values (new.id) on conflict do nothing;
  elsif r = 'student' then
    insert into students (id, track, riwaya)
    values (new.id,
            coalesce(new.raw_user_meta_data ->> 'track', 'adults'),
            coalesce(new.raw_user_meta_data ->> 'riwaya', 'warsh'))
    on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- الطلاب الذين أنشأهم المدير سابقًا: نمنحهم ملفًا شخصيًا إن لم يكن لهم
insert into public.profiles (id, role, full_name)
select u.id, case when lower(u.email) = 'mhzrtjalyty@gmail.com' then 'admin' else 'student' end, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id);
insert into public.students (id)
select p.id from public.profiles p where p.role = 'student' and not exists (select 1 from public.students s where s.id = p.id);

-- =====================================================================
-- حراسة: منع تغيير الحقول الحساسة إلا للمدير
-- =====================================================================
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() and (new.role is distinct from old.role or new.gender is distinct from old.gender
      or new.suspended is distinct from old.suspended or new.suspend_reason is distinct from old.suspend_reason or new.is_demo is distinct from old.is_demo) then
    raise exception 'لا يمكن تغيير الدور أو القسم أو حالة الحساب إلا من الإدارة';
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

create or replace function public.guard_teacher() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() and (new.status is distinct from old.status
      or new.ijaza_verified is distinct from old.ijaza_verified or new.featured is distinct from old.featured) then
    raise exception 'قبول المعلم من صلاحية الإدارة فقط';
  end if;
  return new;
end $$;
drop trigger if exists guard_teacher on public.teachers;
create trigger guard_teacher before update on public.teachers for each row execute function public.guard_teacher();

-- اختيار المعلم: يجب أن يكون معتمدًا ومن نفس القسم
create or replace function public.guard_student() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.teacher_id is not null and new.teacher_id is distinct from old.teacher_id then
    if not exists (
      select 1 from teachers t join profiles tp on tp.id = t.id join profiles sp on sp.id = new.id
      where t.id = new.teacher_id and t.status = 'approved' and tp.gender = sp.gender
    ) then
      raise exception 'المعلم غير معتمد أو من قسم آخر';
    end if;
    if not public.is_admin() and exists (
      select 1 from teachers t where t.id = new.teacher_id and t.max_students is not null
        and (select count(*) from students s where s.teacher_id = t.id) >= t.max_students
    ) then
      raise exception 'اكتمل عدد طلاب هذا المعلم. اختر معلمًا آخر';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_student on public.students;
create trigger guard_student before update on public.students for each row execute function public.guard_student();

-- الحصة: المعلم يجب أن يكون معلم هذا الطالب ومن نفس القسم
create or replace function public.guard_session() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() then
    if not exists (select 1 from students where id = new.student_id and teacher_id = new.teacher_id) then
      raise exception 'الحصة يجب أن تكون مع معلم الطالب';
    end if;
    if new.starts_at < now() - interval '5 minutes' then
      raise exception 'لا يمكن حجز موعد في الماضي';
    end if;
    if exists (select 1 from profiles where id in (new.student_id, new.teacher_id) and suspended) then
      raise exception 'الحساب موقوف مؤقتًا. تواصل مع الإدارة';
    end if;
    if exists (select 1 from teachers where id = new.teacher_id and away_until is not null and new.starts_at::date <= away_until) then
      raise exception 'المعلم في إجازة في هذا التاريخ. اختر موعدًا بعد عودته';
    end if;
    new.status := 'scheduled';
    new.cancelled_by := null; new.cancelled_at := null; new.teacher_joined_at := null; new.student_joined_at := null;
  end if;
  -- تسجيل من ألغى الحصة ومتى (لا يمكن تزويره)
  if tg_op = 'UPDATE' and new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    new.cancelled_at := now();
    new.cancelled_by := coalesce(auth.uid(), new.cancelled_by);
  end if;
  if tg_op = 'UPDATE' and coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin()
     and coalesce(current_setting('mahdarati.sys', true), '') <> 'join' then
    if new.teacher_joined_at is distinct from old.teacher_joined_at or new.student_joined_at is distinct from old.student_joined_at
       or (new.status is not distinct from old.status and new.cancelled_by is distinct from old.cancelled_by) then
      raise exception 'تعديل غير مسموح';
    end if;
  end if;
  if tg_op = 'UPDATE' and not public.is_admin() and auth.uid() = old.student_id and auth.uid() <> old.teacher_id
     and coalesce(current_setting('mahdarati.sys', true), '') <> 'join' then
    -- الطالب يستطيع الإلغاء فقط
    if new.status <> 'cancelled' or new.starts_at <> old.starts_at or new.teacher_id <> old.teacher_id then
      raise exception 'الطالب يستطيع إلغاء الحصة فقط';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_session on public.sessions;
create trigger guard_session before insert or update on public.sessions for each row execute function public.guard_session();

-- =====================================================================
-- دوال ربط الوالدين
-- =====================================================================
create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if public.my_role() <> 'student' then raise exception 'للطلاب فقط'; end if;
  delete from invite_codes where student_id = auth.uid() and used_by is null;
  loop
    c := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from invite_codes where code = c);
  end loop;
  insert into invite_codes (code, student_id) values (c, auth.uid());
  return c;
end $$;

create or replace function public.redeem_invite(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s uuid;
begin
  if public.my_role() <> 'parent' then raise exception 'هذا الحساب ليس حساب ولي أمر'; end if;
  select student_id into s from invite_codes
   where code = trim(p_code) and used_by is null and expires_at > now();
  if s is null then raise exception 'الكود غير صحيح أو منتهي الصلاحية'; end if;
  insert into parent_links (parent_id, student_id) values (auth.uid(), s) on conflict do nothing;
  update invite_codes set used_by = auth.uid() where code = trim(p_code);
  return s;
end $$;

-- إنهاء الحصة وحساب مدتها الفعلية (المعلم)
create or replace function public.finish_session(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update sessions set
    status = 'completed',
    ended_at = now(),
    actual_minutes = greatest(1, round(extract(epoch from (now() - coalesce(started_at, now() - interval '1 minute'))) / 60))
  where id = p_id and (teacher_id = auth.uid() or public.is_admin()) and status in ('scheduled','live');
end $$;

create or replace function public.start_session(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('mahdarati.sys', 'join', true);
  update sessions set status = 'live', started_at = coalesce(started_at, now())
  where id = p_id and (teacher_id = auth.uid() or student_id = auth.uid()) and status = 'scheduled';
  perform set_config('mahdarati.sys', '', true);
end $$;

-- =====================================================================
-- قواعد الحماية (Row Level Security)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.student_progress enable row level security;
alter table public.assignments enable row level security;
alter table public.parent_links enable row level security;
alter table public.invite_codes enable row level security;
alter table public.sessions enable row level security;
alter table public.evaluations enable row level security;
alter table public.teacher_ratings enable row level security;
alter table public.recitations enable row level security;
alter table public.incidents enable row level security;

-- إزالة السياسات القديمة لهذه الجداول ثم إعادة إنشائها
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in
           ('profiles','teachers','students','student_progress','assignments','parent_links','invite_codes',
            'sessions','evaluations','teacher_ratings','recitations','incidents')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- profiles
create policy profiles_read on public.profiles for select to authenticated using (
  id = auth.uid() or public.can_see_student(id) or public.is_my_teacher(id) or public.is_visible_teacher(id)
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- teachers
create policy teachers_read on public.teachers for select to authenticated using (
  id = auth.uid() or public.is_admin() or public.is_visible_teacher(id) or public.is_my_teacher(id)
);
create policy teachers_update on public.teachers for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- students
create policy students_read on public.students for select to authenticated using (public.can_see_student(id));
create policy students_update on public.students for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- student_progress: الطالب ومعلمه يعدّلان، والوالدان يقرآن
create policy progress_read on public.student_progress for select to authenticated using (public.can_see_student(user_id));
create policy progress_insert on public.student_progress for insert to authenticated
  with check (user_id = auth.uid() or public.is_teacher_of(user_id) or public.is_admin());
create policy progress_update on public.student_progress for update to authenticated
  using (user_id = auth.uid() or public.is_teacher_of(user_id) or public.is_admin())
  with check (user_id = auth.uid() or public.is_teacher_of(user_id) or public.is_admin());

-- assignments: المعلم يضع اللوح، والطالب والوالدان يقرآن
create policy assignments_read on public.assignments for select to authenticated using (public.can_see_student(user_id));
create policy assignments_write on public.assignments for all to authenticated
  using (public.is_teacher_of(user_id) or public.is_admin())
  with check (public.is_teacher_of(user_id) or public.is_admin());
create policy assignments_done on public.assignments for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- parent_links
create policy links_read on public.parent_links for select to authenticated
  using (parent_id = auth.uid() or student_id = auth.uid() or public.is_admin());
create policy links_delete on public.parent_links for delete to authenticated
  using (parent_id = auth.uid() or public.is_admin());

-- invite_codes: الطالب يرى أكواده فقط (الإنشاء والاستخدام عبر الدوال)
create policy invites_read on public.invite_codes for select to authenticated using (student_id = auth.uid() or public.is_admin());

-- sessions
create policy sessions_read on public.sessions for select to authenticated
  using (teacher_id = auth.uid() or public.can_see_student(student_id));
create policy sessions_insert on public.sessions for insert to authenticated
  with check (student_id = auth.uid() or teacher_id = auth.uid() or public.is_admin());
create policy sessions_update on public.sessions for update to authenticated
  using (teacher_id = auth.uid() or student_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or student_id = auth.uid() or public.is_admin());

-- evaluations: يكتبها معلم الحصة فقط
create policy evaluations_read on public.evaluations for select to authenticated
  using (teacher_id = auth.uid() or public.can_see_student(student_id));
create policy evaluations_insert on public.evaluations for insert to authenticated
  with check (teacher_id = auth.uid() and public.is_teacher_of(student_id));
create policy evaluations_update on public.evaluations for update to authenticated
  using (teacher_id = auth.uid() or public.is_admin()) with check (teacher_id = auth.uid() or public.is_admin());

-- teacher_ratings: الطالب أو وليه يقيّم معلم الطالب
create policy ratings_read on public.teacher_ratings for select to authenticated
  using (teacher_id = auth.uid() or rater_id = auth.uid() or public.is_admin());
create policy ratings_insert on public.teacher_ratings for insert to authenticated
  with check (
    rater_id = auth.uid()
    and (student_id = auth.uid() or public.is_parent_of(student_id))
    and public.is_my_teacher(teacher_id)
  );

-- recitations
create policy recitations_read on public.recitations for select to authenticated
  using (public.can_see_student(student_id) or teacher_id = auth.uid());
create policy recitations_insert on public.recitations for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');
create policy recitations_review on public.recitations for update to authenticated
  using (public.is_teacher_of(student_id) or public.is_admin())
  with check (public.is_teacher_of(student_id) or public.is_admin());

-- incidents
create policy incidents_read on public.incidents for select to authenticated using (reporter_id = auth.uid() or public.is_admin());
create policy incidents_insert on public.incidents for insert to authenticated with check (reporter_id = auth.uid());
create policy incidents_update on public.incidents for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- تخزين تسجيلات التلاوة (خاص وغير عام)
-- المسار: <student_id>/<اسم الملف>
-- =====================================================================
insert into storage.buckets (id, name, public) values ('recitations', 'recitations', false)
on conflict (id) do nothing;

drop policy if exists "recitations upload own" on storage.objects;
create policy "recitations upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'recitations' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "recitations read allowed" on storage.objects;
create policy "recitations read allowed" on storage.objects for select to authenticated
  using (bucket_id = 'recitations' and public.can_see_student(((storage.foldername(name))[1])::uuid));

-- صلاحية استدعاء الدوال للمستخدمين المسجلين
grant execute on function public.create_invite() to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.finish_session(bigint) to authenticated;
grant execute on function public.start_session(bigint) to authenticated;

-- =====================================================================
-- إضافات: منع الحجز المزدوج، والمواعيد المحجوزة للمعلم، وطلبات الموقع العام
-- =====================================================================
create unique index if not exists sessions_no_double_booking
  on public.sessions(teacher_id, starts_at) where status in ('scheduled','live');

-- المواعيد المحجوزة لمعلمي (بدون كشف أسماء الطلاب الآخرين)
create or replace function public.teacher_busy(p_teacher uuid) returns setof timestamptz
language sql stable security definer set search_path = public as $$
  select starts_at from sessions
  where teacher_id = p_teacher and status in ('scheduled','live') and starts_at > now() - interval '1 hour'
    and (public.is_my_teacher(p_teacher) or p_teacher = auth.uid() or public.is_admin());
$$;
grant execute on function public.teacher_busy(uuid) to authenticated;

-- المدير يقرأ طلبات التسجيل وطلبات المعلمين القادمة من الموقع العام (إن وُجدت جداولها)
do $$
begin
  if to_regclass('public.student_registrations') is not null then
    execute 'drop policy if exists admin_read_registrations on public.student_registrations';
    execute 'create policy admin_read_registrations on public.student_registrations for select to authenticated using (public.is_admin())';
    execute 'drop policy if exists admin_update_registrations on public.student_registrations';
    execute 'create policy admin_update_registrations on public.student_registrations for update to authenticated using (public.is_admin()) with check (public.is_admin())';
  end if;
  if to_regclass('public.teacher_applications') is not null then
    execute 'drop policy if exists admin_read_applications on public.teacher_applications';
    execute 'create policy admin_read_applications on public.teacher_applications for select to authenticated using (public.is_admin())';
    execute 'drop policy if exists admin_update_applications on public.teacher_applications';
    execute 'create policy admin_update_applications on public.teacher_applications for update to authenticated using (public.is_admin()) with check (public.is_admin())';
  end if;
end $$;

-- بريد المنصة يكون دائمًا حساب الإدارة، حتى لو أُنشئ قبل تشغيل هذا الملف
update public.profiles set role = 'admin'
where role <> 'admin' and id in (select id from auth.users where lower(email) = 'mhzrtjalyty@gmail.com');

-- =====================================================================
-- المرحلة 2: وثائق المعلم، الصور، التقييمات العامة، الإعلانات
-- =====================================================================

-- وثائق الإجازة والسند (خاصة: يراها المعلم والإدارة فقط)
create table if not exists public.teacher_docs (
  id bigserial primary key,
  teacher_id uuid not null references public.teachers(id) on delete cascade default auth.uid(),
  path text not null,
  title text,
  kind text not null default 'ijaza' check (kind in ('ijaza','sanad','certificate','other')),
  created_at timestamptz not null default now()
);

-- تقييمات الملف العام للمعلم: تظهر للجميع بعد موافقة المعلم
create table if not exists public.teacher_reviews (
  id bigserial primary key,
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  stars int not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 1500),
  status text not null default 'pending' check (status in ('pending','published','hidden','deleted')),
  reply text check (char_length(reply) <= 1000),
  verified boolean not null default false,     -- الكاتب طالب حقيقي عند هذا المعلم أو ولي أمره
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (teacher_id, author_id)
);

-- إعلانات الإدارة
create table if not exists public.announcements (
  id bigserial primary key,
  title text not null,
  body text,
  audience text not null default 'all' check (audience in ('all','m','f','student','teacher','parent')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- حراسة التقييمات: كل طرف يغيّر ما يخصه فقط
create or replace function public.guard_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare editor boolean := coalesce(auth.role(), '') not in ('anon','authenticated') or public.is_admin();
begin
  if tg_op = 'INSERT' then
    if editor then return new; end if;
    if new.author_id is distinct from auth.uid() then raise exception 'لا يمكن الكتابة باسم غيرك'; end if;
    if new.teacher_id = auth.uid() then raise exception 'لا يمكنك تقييم نفسك'; end if;
    if not exists (select 1 from teachers t join profiles p on p.id = t.id
                   where t.id = new.teacher_id and t.status = 'approved'
                     and p.gender = (select gender from profiles where id = auth.uid())) then
      raise exception 'يمكنك تقييم معلمي قسمك المعتمدين فقط';
    end if;
    new.status := 'pending'; new.reply := null; new.created_at := now(); new.updated_at := now();
    new.verified := exists (select 1 from students where id = auth.uid() and teacher_id = new.teacher_id)
      or exists (select 1 from sessions where student_id = auth.uid() and teacher_id = new.teacher_id and status = 'completed')
      or exists (select 1 from parent_links pl join sessions s on s.student_id = pl.student_id
                 where pl.parent_id = auth.uid() and s.teacher_id = new.teacher_id and s.status = 'completed');
    return new;
  end if;
  -- UPDATE
  new.updated_at := now();
  if editor then return new; end if;
  if new.teacher_id is distinct from old.teacher_id or new.author_id is distinct from old.author_id
     or new.verified is distinct from old.verified or new.created_at is distinct from old.created_at then
    raise exception 'تعديل غير مسموح';
  end if;
  if auth.uid() = old.teacher_id then
    if new.stars is distinct from old.stars or new.comment is distinct from old.comment then
      raise exception 'لا يمكن للمعلم تعديل نص التقييم';
    end if;
    if new.status = 'pending' and old.status <> 'pending' then raise exception 'حالة غير صحيحة'; end if;
  elsif auth.uid() = old.author_id then
    if new.reply is distinct from old.reply then raise exception 'الرد من صلاحية صاحب الملف'; end if;
    if old.status = 'deleted' then raise exception 'هذا التقييم محذوف'; end if;
    new.status := 'pending';   -- أي تعديل يعود للمراجعة
  else
    raise exception 'غير مسموح';
  end if;
  return new;
end $$;
drop trigger if exists guard_review on public.teacher_reviews;
create trigger guard_review before insert or update on public.teacher_reviews for each row execute function public.guard_review();

alter table public.teacher_docs enable row level security;
alter table public.teacher_reviews enable row level security;
alter table public.announcements enable row level security;
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('teacher_docs','teacher_reviews','announcements')
  loop execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename); end loop;
end $$;

create policy docs_read on public.teacher_docs for select to authenticated using (teacher_id = auth.uid() or public.is_admin());
create policy docs_insert on public.teacher_docs for insert to authenticated with check (teacher_id = auth.uid());
create policy docs_delete on public.teacher_docs for delete to authenticated using (teacher_id = auth.uid() or public.is_admin());

create policy reviews_read on public.teacher_reviews for select to authenticated
  using (author_id = auth.uid() or (teacher_id = auth.uid() and status <> 'deleted') or public.is_admin());
create policy reviews_insert on public.teacher_reviews for insert to authenticated with check (author_id = auth.uid());
create policy reviews_update on public.teacher_reviews for update to authenticated
  using (author_id = auth.uid() or teacher_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or teacher_id = auth.uid() or public.is_admin());
create policy reviews_delete on public.teacher_reviews for delete to authenticated using (author_id = auth.uid() or public.is_admin());

create policy ann_read on public.announcements for select to authenticated
  using (public.is_admin() or audience = 'all' or audience = public.my_gender() or audience = public.my_role());
create policy ann_write on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- هل يحق للزائر الحالي رؤية صورة/صوت هذا المستخدم؟
-- صور المعلمين الرجال للجميع، وصور المعلمات للنساء فقط، وصور الطلاب لمن يحق له رؤية الطالب
create or replace function public.media_visible(owner text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(owner = auth.uid()::text, false) or public.is_admin() or exists (
    select 1 from profiles p
    where p.id::text = owner and (
      (p.role = 'teacher' and exists (select 1 from teachers t where t.id = p.id and t.status = 'approved')
        and (p.gender = 'm' or coalesce(public.my_gender() = 'f', false)))
      or (p.role = 'student' and public.can_see_student(p.id))
      or public.is_my_teacher(p.id)
    )
  );
$$;
grant execute on function public.media_visible(text) to anon, authenticated;

-- ملف معلم واحد للعرض العام (بدون بيانات خاصة)
create or replace function public.public_teacher(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', t.id, 'full_name', p.full_name, 'gender', p.gender, 'country', p.country,
    'headline', t.headline, 'bio', t.bio, 'sanad', t.sanad, 'ijaza', t.ijaza, 'years', t.years,
    'riwayat', t.riwayat, 'langs', t.langs, 'specialties', t.specialties, 'accepts', t.accepts,
    'video_url', t.video_url, 'slots', t.slots, 'ijaza_verified', t.ijaza_verified, 'featured', t.featured,
    'max_students', t.max_students,
    'avatar_path', case when public.media_visible(t.id::text) then p.avatar_path end,
    'sample_path', case when public.media_visible(t.id::text) then t.sample_path end,
    'rating', (select round(avg(stars)::numeric, 1) from teacher_reviews r where r.teacher_id = t.id and r.status <> 'deleted'),
    'reviews', (select count(*) from teacher_reviews r where r.teacher_id = t.id and r.status <> 'deleted'),
    'students', (select count(*) from students s where s.teacher_id = t.id),
    'hours', (select round(coalesce(sum(actual_minutes), 0) / 60.0, 1) from sessions s where s.teacher_id = t.id and s.status = 'completed'),
    'since', t.created_at,
    'demo', p.is_demo
  )
  from teachers t join profiles p on p.id = t.id
  where t.id = p_id and (t.status = 'approved' or t.id = auth.uid() or public.is_admin());
$$;

-- دليل المعلمين المعتمدين
drop function if exists public.public_teachers(text);
create or replace function public.public_teachers(p_gender text default null)
returns table (id uuid, full_name text, gender text, country text, headline text, years int, riwayat text[], langs text[],
               specialties text[], accepts text[], ijaza_verified boolean, featured boolean, avatar_path text,
               rating numeric, reviews bigint, students bigint, max_students int)
language sql stable security definer set search_path = public as $$
  select t.id, p.full_name, p.gender, p.country, t.headline, t.years, t.riwayat, t.langs, t.specialties, t.accepts,
         t.ijaza_verified, t.featured,
         case when public.media_visible(t.id::text) then p.avatar_path end,
         (select round(avg(stars)::numeric, 1) from teacher_reviews r where r.teacher_id = t.id and r.status <> 'deleted'),
         (select count(*) from teacher_reviews r where r.teacher_id = t.id and r.status <> 'deleted'),
         (select count(*) from students s where s.teacher_id = t.id),
         t.max_students
  from teachers t join profiles p on p.id = t.id
  where t.status = 'approved' and (p_gender is null or p.gender = p_gender)
  order by t.featured desc, t.ijaza_verified desc, p.full_name;
$$;

-- التقييمات المنشورة لمعلم (الاسم الأول فقط للكاتب)
create or replace function public.public_reviews(p_teacher uuid)
returns table (id bigint, author text, verified boolean, stars int, comment text, reply text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, split_part(coalesce(nullif(p.full_name, ''), 'مستخدم'), ' ', 1), r.verified, r.stars, r.comment, r.reply, r.created_at
  from teacher_reviews r join profiles p on p.id = r.author_id
  where r.teacher_id = p_teacher and r.status = 'published'
  order by r.created_at desc limit 100;
$$;
grant execute on function public.public_teacher(uuid) to anon, authenticated;
grant execute on function public.public_teachers(text) to anon, authenticated;
grant execute on function public.public_reviews(uuid) to anon, authenticated;

-- التخزين: الصور الشخصية وعينات التلاوة (avatars) ووثائق المعلمين (teacher-docs)، كلاهما خاص
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('teacher-docs', 'teacher-docs', false) on conflict (id) do nothing;

drop policy if exists "avatars own write" on storage.objects;
create policy "avatars own write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own update" on storage.objects;
create policy "avatars own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own delete" on storage.objects;
create policy "avatars own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars read" on storage.objects;
create policy "avatars read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars' and public.media_visible((storage.foldername(name))[1]));

drop policy if exists "docs own write" on storage.objects;
create policy "docs own write" on storage.objects for insert to authenticated
  with check (bucket_id = 'teacher-docs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "docs read" on storage.objects;
create policy "docs read" on storage.objects for select to authenticated
  using (bucket_id = 'teacher-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "docs delete" on storage.objects;
create policy "docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'teacher-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

grant select, insert, update, delete on public.teacher_docs, public.teacher_reviews, public.announcements to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- تقييمات ملفي (للمعلم) مع الاسم الأول للكاتب
create or replace function public.my_reviews()
returns table (id bigint, author text, verified boolean, stars int, comment text, reply text, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, split_part(coalesce(nullif(p.full_name, ''), 'مستخدم'), ' ', 1), r.verified, r.stars, r.comment, r.reply, r.status, r.created_at
  from teacher_reviews r join profiles p on p.id = r.author_id
  where r.teacher_id = auth.uid() and r.status <> 'deleted'
  order by (r.status = 'pending') desc, r.created_at desc;
$$;
grant execute on function public.my_reviews() to authenticated;

-- أرقام المنصة للصفحة الرئيسية (أعداد فقط، بلا أي بيانات شخصية)
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'users', (select count(*) from profiles where role <> 'admin'),
    'teachers', (select count(*) from teachers where status = 'approved'),
    'teachers_m', (select count(*) from teachers t join profiles p on p.id = t.id where t.status = 'approved' and p.gender = 'm'),
    'teachers_f', (select count(*) from teachers t join profiles p on p.id = t.id where t.status = 'approved' and p.gender = 'f'),
    'students', (select count(*) from profiles where role = 'student'),
    'parents', (select count(*) from profiles where role = 'parent'),
    'countries', (select count(distinct lower(trim(country))) from profiles where coalesce(trim(country), '') <> ''),
    'sessions', (select count(*) from sessions where status = 'completed'),
    'hours', (select round(coalesce(sum(actual_minutes), 0) / 60.0) from sessions where status = 'completed'),
    'hizb', (select count(*) from student_progress sp, jsonb_array_elements(case when jsonb_typeof(sp.hizb) = 'array' then sp.hizb else '[]'::jsonb end) e where e::text = '2'),
    'reviews', (select count(*) from teacher_reviews where status = 'published'),
    'rating', (select round(avg(stars)::numeric, 1) from teacher_reviews where status <> 'deleted'),
    'demo', exists (select 1 from profiles where is_demo)
  );
$$;

-- آخر التقييمات المنشورة في المنصة كلها
create or replace function public.public_latest_reviews(p_limit int default 6)
returns table (teacher_id uuid, teacher text, gender text, author text, verified boolean, stars int, comment text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.teacher_id, tp.full_name, tp.gender, split_part(coalesce(nullif(ap.full_name, ''), 'مستخدم'), ' ', 1), r.verified, r.stars, r.comment, r.created_at
  from teacher_reviews r join profiles tp on tp.id = r.teacher_id join profiles ap on ap.id = r.author_id
  join teachers t on t.id = r.teacher_id and t.status = 'approved'
  where r.status = 'published' and coalesce(r.comment, '') <> ''
  order by r.stars desc, r.created_at desc limit least(greatest(p_limit, 1), 20);
$$;
grant execute on function public.public_stats() to anon, authenticated;
grant execute on function public.public_latest_reviews(int) to anon, authenticated;


-- =====================================================================
-- المرحلة 3: الرسائل، الحضور، إيقاف الحسابات، إجازة المعلم
-- =====================================================================

-- تسجيل دخول كل طرف إلى غرفة الحصة (للشفافية مع ولي الأمر والإدارة)
create or replace function public.mark_joined(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('mahdarati.sys', 'join', true);
  update sessions set teacher_joined_at = coalesce(teacher_joined_at, now()) where id = p_id and teacher_id = auth.uid();
  update sessions set student_joined_at = coalesce(student_joined_at, now()) where id = p_id and student_id = auth.uid();
  perform set_config('mahdarati.sys', '', true);
end $$;
grant execute on function public.mark_joined(bigint) to authenticated;

-- الرسائل: محفوظة ولا تُحذف، يراها الطرفان وولي أمر الطالب والإدارة
create table if not exists public.messages (
  id bigserial primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  flagged boolean not null default false,     -- فيه رقم هاتف أو رابط أو وسيلة تواصل خارجية
  reported boolean not null default false,    -- أبلغ عنه المستلم
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on public.messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at);
create index if not exists messages_unread_idx on public.messages (recipient_id) where read_at is null;

-- من يحق له مراسلة من؟
create or replace function public.can_message(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and a <> b
    and exists (select 1 from profiles where id = b)
    and (
      exists (select 1 from profiles where id = b and role = 'admin')          -- الإدارة متاحة للجميع، حتى للحساب الموقوف
      or (not exists (select 1 from profiles where id in (a, b) and suspended) and (
        exists (select 1 from profiles where id = a and role = 'admin')
        or exists (select 1 from students s where (s.id = a and s.teacher_id = b) or (s.id = b and s.teacher_id = a))
        or exists (select 1 from parent_links pl join students s on s.id = pl.student_id
                   where (pl.parent_id = a and s.teacher_id = b) or (pl.parent_id = b and s.teacher_id = a))
        or exists (select 1 from parent_links where (parent_id = a and student_id = b) or (parent_id = b and student_id = a))
      ))
    );
$$;

create or replace function public.guard_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare editor boolean := coalesce(auth.role(), '') not in ('anon','authenticated') or public.is_admin();
begin
  if tg_op = 'INSERT' then
    if not editor then
      new.sender_id := auth.uid();
      if not public.can_message(new.sender_id, new.recipient_id) then
        raise exception 'لا يمكنك مراسلة هذا الحساب';
      end if;
      if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '10 minutes') >= 30 then
        raise exception 'أرسلت رسائل كثيرة في وقت قصير. انتظر قليلًا';
      end if;
      new.created_at := now(); new.read_at := null; new.reported := false;
    end if;
    new.body := trim(new.body);
    new.flagged := new.body ~* '(\+?\d[\d\s().-]{7,}\d)|(https?://)|(www\.)|(wa\.me)|(t\.me)|([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})|(whats ?app)|(telegram)|(instagram)|(snapchat)|(facebook)|(واتس)|(تيليجرام|تلغرام|تليجرام)|(انستغرام|انستقرام)|(سناب)|(فيسبوك)|(ماسنجر)';
    return new;
  end if;
  -- UPDATE: المستلم يعلّم الرسالة مقروءة أو يبلغ عنها فقط
  if editor then return new; end if;
  if auth.uid() is distinct from old.recipient_id
     or new.body is distinct from old.body or new.sender_id is distinct from old.sender_id or new.recipient_id is distinct from old.recipient_id
     or new.flagged is distinct from old.flagged or new.created_at is distinct from old.created_at
     or (old.reported and not new.reported) or (old.read_at is not null and new.read_at is distinct from old.read_at) then
    raise exception 'تعديل غير مسموح';
  end if;
  return new;
end $$;
drop trigger if exists guard_message on public.messages;
create trigger guard_message before insert or update on public.messages for each row execute function public.guard_message();

alter table public.messages enable row level security;
drop policy if exists msg_read on public.messages;
drop policy if exists msg_insert on public.messages;
drop policy if exists msg_update on public.messages;
create policy msg_read on public.messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid() or public.is_admin()
         or public.is_parent_of(sender_id) or public.is_parent_of(recipient_id));
create policy msg_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_message(auth.uid(), recipient_id));
create policy msg_update on public.messages for update to authenticated
  using (recipient_id = auth.uid() or public.is_admin()) with check (recipient_id = auth.uid() or public.is_admin());
grant select, insert, update on public.messages to authenticated;
grant usage, select on sequence public.messages_id_seq to authenticated;

-- قائمة من يمكنني مراسلتهم، مع آخر رسالة وعدد غير المقروء
-- relation: teacher / student / parent / child / admin / contact
-- النوع watch: لولي الأمر، محادثة ابنه مع معلمه (قراءة فقط)
create or replace function public.my_contacts()
returns table (id uuid, other_id uuid, full_name text, role text, gender text, avatar_path text, relation text,
               unread bigint, last_body text, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() uid),
  c as (
    select s.teacher_id cid, 'teacher'::text rel, null::uuid oid from students s, me where s.id = me.uid and s.teacher_id is not null
    union select s.id, 'student', null from students s, me where s.teacher_id = me.uid
    union select pl.parent_id, 'parent', null from parent_links pl join students s on s.id = pl.student_id, me where s.teacher_id = me.uid
    union select pl.parent_id, 'parent', null from parent_links pl, me where pl.student_id = me.uid
    union select pl.student_id, 'child', null from parent_links pl, me where pl.parent_id = me.uid
    union select s.teacher_id, 'teacher', null from parent_links pl join students s on s.id = pl.student_id, me where pl.parent_id = me.uid and s.teacher_id is not null
    union select p.id, 'admin', null from profiles p, me where p.role = 'admin' and p.id <> me.uid
    union select case when m.sender_id = me.uid then m.recipient_id else m.sender_id end, 'contact', null
          from messages m, me where m.sender_id = me.uid or m.recipient_id = me.uid
    union select s.id, 'watch', s.teacher_id from parent_links pl join students s on s.id = pl.student_id, me
          where pl.parent_id = me.uid and s.teacher_id is not null
  ),
  c1 as (select distinct on (cid, coalesce(oid, cid)) cid, rel, oid from c
         order by cid, coalesce(oid, cid), case rel when 'watch' then 0 when 'contact' then 9 else 1 end)
  select c1.cid, c1.oid,
         case when c1.rel = 'watch' then p.full_name || ' ↔ ' || coalesce((select full_name from profiles where id = c1.oid), '') else p.full_name end,
         p.role, p.gender, case when public.media_visible(p.id::text) then p.avatar_path end, c1.rel,
         case when c1.rel = 'watch' then 0
              else (select count(*) from messages m, me where m.recipient_id = me.uid and m.sender_id = c1.cid and m.read_at is null) end,
         lm.body, lm.created_at
  from c1 join profiles p on p.id = c1.cid
  left join lateral (
    select m.body, m.created_at from messages m, me
    where (c1.rel <> 'watch' and ((m.sender_id = me.uid and m.recipient_id = c1.cid) or (m.sender_id = c1.cid and m.recipient_id = me.uid)))
       or (c1.rel = 'watch' and ((m.sender_id = c1.cid and m.recipient_id = c1.oid) or (m.sender_id = c1.oid and m.recipient_id = c1.cid)))
    order by m.created_at desc limit 1
  ) lm on true
  order by lm.created_at desc nulls last, p.full_name;
$$;
grant execute on function public.my_contacts() to authenticated;

-- الرسائل المشبوهة أو المبلغ عنها (للإدارة)
create or replace function public.flagged_messages()
returns table (id bigint, sender text, recipient text, body text, flagged boolean, reported boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, ps.full_name, pr.full_name, m.body, m.flagged, m.reported, m.created_at
  from messages m join profiles ps on ps.id = m.sender_id join profiles pr on pr.id = m.recipient_id
  where public.is_admin() and (m.flagged or m.reported)
  order by m.created_at desc limit 200;
$$;
grant execute on function public.flagged_messages() to authenticated;

-- إجازة المعلم تظهر في ملفه العام
create or replace function public.teacher_away(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('away_until', away_until, 'away_note', away_note) from teachers
  where id = p_id and away_until is not null and away_until >= current_date;
$$;
grant execute on function public.teacher_away(uuid) to anon, authenticated;

-- =====================================================================
-- المرحلة 4: رسائل «تواصل معنا» من الزوار
-- =====================================================================
create table if not exists public.contact_messages (
  id bigserial primary key,
  name text not null check (char_length(name) between 1 and 80),
  contact text not null check (char_length(contact) between 3 and 120),
  kind text not null default 'question' check (kind in ('question','signup','teacher','suggestion','complaint','other')),
  body text not null check (char_length(body) between 5 and 2000),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create or replace function public.guard_contact() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() then
    if (select count(*) from contact_messages where created_at > now() - interval '10 minutes') >= 30 then
      raise exception 'رسائل كثيرة الآن، حاول بعد دقائق';
    end if;
    new.status := 'open'; new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists guard_contact on public.contact_messages;
create trigger guard_contact before insert on public.contact_messages for each row execute function public.guard_contact();
alter table public.contact_messages enable row level security;
drop policy if exists contact_insert on public.contact_messages;
drop policy if exists contact_admin on public.contact_messages;
create policy contact_insert on public.contact_messages for insert to anon, authenticated with check (status = 'open');
create policy contact_admin on public.contact_messages for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant usage, select on sequence public.contact_messages_id_seq to anon, authenticated;
