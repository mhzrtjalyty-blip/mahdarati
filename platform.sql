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

create table if not exists public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  track text default 'adults',
  riwaya text default 'warsh',
  level text,
  plan text default 'p2',
  created_at timestamptz not null default now()
);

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
  if coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() and (new.role is distinct from old.role or new.gender is distinct from old.gender) then
    raise exception 'لا يمكن تغيير الدور أو القسم إلا من الإدارة';
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

create or replace function public.guard_teacher() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon','authenticated') and not public.is_admin() and new.status is distinct from old.status then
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
  end if;
  return new;
end $$;
drop trigger if exists guard_student on public.students;
create trigger guard_student before update on public.students for each row execute function public.guard_student();

-- الحصة: المعلم يجب أن يكون معلم هذا الطالب ومن نفس القسم
create or replace function public.guard_session() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and not public.is_admin() then
    if not exists (select 1 from students where id = new.student_id and teacher_id = new.teacher_id) then
      raise exception 'الحصة يجب أن تكون مع معلم الطالب';
    end if;
    if new.starts_at < now() - interval '5 minutes' then
      raise exception 'لا يمكن حجز موعد في الماضي';
    end if;
    new.status := 'scheduled';
  end if;
  if tg_op = 'UPDATE' and not public.is_admin() and auth.uid() = old.student_id and auth.uid() <> old.teacher_id then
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
  update sessions set status = 'live', started_at = coalesce(started_at, now())
  where id = p_id and (teacher_id = auth.uid() or student_id = auth.uid()) and status = 'scheduled';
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
