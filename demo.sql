-- =====================================================================
-- محظرتي: بيانات تجريبية (عرض توضيحي) كأن المنصة تعمل منذ شهر
-- التنفيذ: Supabase > SQL Editor > الصق الملف كله > Run  (بعد تنفيذ platform.sql)
-- كل الحسابات هنا وهمية: بريدها ينتهي بـ @mahdarati.invalid ولا يمكن الدخول بها.
-- تُعلَّم بـ is_demo = true، وتظهر في الموقع لافتة «بيانات تجريبية» ما دامت موجودة.
-- لحذفها كلها: نفّذ demo-remove.sql
-- آمن لإعادة التنفيذ: يحذف البيانات التجريبية القديمة أولًا ثم ينشئها من جديد.
-- =====================================================================

alter table public.profiles add column if not exists is_demo boolean not null default false;

-- حذف أي بيانات تجريبية سابقة (يحذف معها كل ما يتبعها تلقائيًا)
delete from auth.users where email like '%@mahdarati.invalid';

-- حراسة الحصص تمنع الحجز في الماضي؛ نوقفها مؤقتًا أثناء إنشاء السجل التجريبي فقط
alter table public.sessions disable trigger guard_session;

do $$
declare
  t_m text[] := array[
    'الشيخ محمد الأمين ولد أحمد سالم', 'الشيخ سيدي محمد ولد عبد الله', 'الشيخ أحمدو ولد محمد المختار',
    'الشيخ محمد فال ولد الداه', 'الشيخ عبد الرحمن ولد بوبكر', 'الشيخ محمد يحيى ولد الشيخ سيديا',
    'الشيخ إسلمو ولد محمد محمود', 'الشيخ محمد عبد الله ولد ابّاه'];
  t_f text[] := array[
    'الأستاذة مريم بنت محمد الأمين', 'الأستاذة خديجة بنت أحمد سالم', 'الأستاذة فاطمة بنت سيدي محمد',
    'الأستاذة عائشة بنت محمد فال', 'الأستاذة زينب بنت عبد الله', 'الأستاذة أم كلثوم بنت الشيخ'];
  s_m text[] := array['عبد الله بن يوسف','إبراهيم الحسن','يوسف بن علي','آدم كوليبالي','عمر الفاروق','بلال سانغاري',
    'زكريا المنصوري','حمزة بلقاسم','إلياس بن عيسى','أنس الإدريسي','سليمان ديالو','محمد أمين حداد',
    'نوح التميمي','إسماعيل كمارا','طه بن عمر','عثمان سيسي','ياسين العلوي','خالد الشريف',
    'معاذ بن جبر','سفيان بن حمزة','رضوان الكتاني','هارون باري','أيوب الزين','داود فاضل'];
  s_f text[] := array['سارة بن يوسف','أسماء الإدريسي','هاجر ديالو','مريم حداد','آمنة كمارا','نور الهدى سيسي',
    'رقية بلقاسم','صفية العلوي','حفصة بن علي','سمية التميمي','جنى الحسن','ليلى المنصوري',
    'إيمان باري','خولة الكتاني','بشرى فاضل','هند الشريف'];
  p_n text[] := array['يوسف بن عبد الله','علي الحسن','فاطمة الإدريسي','عيسى ديالو','حسن حداد','نادية كمارا','عمر سيسي','سعاد بلقاسم'];
  countries text[] := array['فرنسا','فرنسا','إسبانيا','بلجيكا','كندا','الولايات المتحدة','ألمانيا','المملكة المتحدة',
    'الإمارات','السعودية','إيطاليا','السنغال','هولندا','قطر'];
  tzs text[] := array['Europe/Paris','Europe/Paris','Europe/Madrid','Europe/Brussels','America/Toronto','America/New_York','Europe/Berlin','Europe/London',
    'Asia/Dubai','Asia/Riyadh','Europe/Rome','Africa/Dakar','Europe/Amsterdam','Asia/Qatar'];
  headlines text[] := array['حافظ مجاز بقراءة نافع بروايتي ورش وقالون','مجاز في رواية ورش عن نافع بالسند المتصل','معلم محظري، متخصص في تحفيظ الأطفال',
    'مجاز بالقراءات السبع، يدرّس التجويد والرسم','حافظ متقن، خبرة طويلة مع الطلاب في المهجر','مجاز بحفص وورش، يهتم بالمخارج والأداء',
    'معلم بطريقة اللوح، صبور مع المبتدئين','مجاز بقالون، يدرّس الكبار والمراجعة'];
  bios text[] := array[
    'نشأت في محظرة أهلي، وحفظت القرآن على اللوح، ثم أخذت الإجازة بالسند المتصل. أدرّس منذ سنوات طلابًا من أعمار مختلفة، وأحرص على الإتقان قبل الإكثار.',
    'أحب تعليم القرآن بطريقة المحظرة: كتابة، ثم تكرار، ثم عرض. أتابع كل طالب بخطة واضحة وتقييم بعد كل حصة.',
    'درست في محاظر الحوض والترارزة، وأدرّس الأطفال والكبار بصبر، مع العناية بالتجويد وضبط الرسم العثماني.'];
  sanads text[] := array['قرأت على شيخي برواية ورش ختمة كاملة، وهو قرأ على شيخه بسند متصل إلى الإمام نافع.',
    'أجازني شيخي بقراءة نافع بعد ختمتين كاملتين حفظًا وأداءً، بالسند المتصل.'];
  comments text[] := array[
    'صبور جدًا، وصحح لي مخارج الحروف حتى أتقنتها.',
    'التقييم بعد كل حصة يساعدني أعرف أين أنا بالضبط.',
    'شيخ متمكن، ويشرح أحكام التجويد بأسلوب سهل.',
    'المواعيد مرنة وتناسب توقيتي في أوروبا، جزاه الله خيرًا.',
    'طريقة اللوح غيّرت حفظي، صرت أثبت أكثر.',
    'متابعة ممتازة للواجبات والمراجعة.',
    'أشعر بتحسن كبير في التلاوة خلال أسابيع قليلة.',
    'بارك الله فيه، دقيق في تصحيح الأخطاء دون تنفير.'];
  comments_f text[] := array[
    'صبورة جدًا، وصححت لي مخارج الحروف حتى أتقنتها.',
    'التقييم بعد كل حصة يساعدني أعرف أين أنا بالضبط.',
    'معلمة متمكنة، وتشرح أحكام التجويد بأسلوب سهل.',
    'المواعيد مرنة وتناسب توقيتي، جزاها الله خيرًا.',
    'طريقة اللوح غيّرت حفظي، صرت أثبت أكثر.',
    'تشجعني دائمًا، وصرت أحب وقت الحصة.',
    'أشعر بتحسن كبير في التلاوة خلال أسابيع قليلة.',
    'بارك الله فيها، دقيقة في تصحيح الأخطاء بلطف.'];
  replies text[] := array['وإياكم، بارك الله في جهدكم.','جزاكم الله خيرًا، نسأل الله لكم الثبات.','شكرًا لكم، ونفخر بتقدمكم.'];
  surahs text[] := array['النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الملك','القلم','الحاقة','المعارج','نوح','الجن'];
  sno int[] := array[78,79,80,81,82,83,84,85,86,87,88,89,90,91,67,68,69,70,71,72];
  mistakes text[] := array['المد المتصل','الغنة','القلقلة','مخرج العين','الإظهار والإخفاء','التفخيم والترقيق','الوقف والابتداء'];
  tips text[] := array['كرر المقطع عشر مرات قبل الحصة','استمع للتلاوة قبل الحفظ','راجع المحفوظ القديم يوميًا','انتبه لمخرج الحاء','اقرأ ببطء وتدبر'];

  teach_m uuid[] := '{}'; teach_f uuid[] := '{}'; studs uuid[] := '{}';
  uid uuid; tid uuid; i int; j int; g text; n text; c int; d timestamptz; st text; sid bigint;
  joined timestamptz; maxs int; cnt int; ov numeric; sc int[]; k int; hz jsonb;
begin
  perform setseed(0.42);

  -- ---------- المعلمون والمعلمات ----------
  for i in 1 .. array_length(t_m, 1) + array_length(t_f, 1) loop
    g := case when i <= array_length(t_m, 1) then 'm' else 'f' end;
    n := case when g = 'm' then t_m[i] else t_f[i - array_length(t_m, 1)] end;
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            format('demo.t%s@mahdarati.invalid', i), crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('role', 'teacher', 'gender', g, 'full_name', n, 'country', 'موريتانيا', 'tz', 'Africa/Nouakchott'),
            now(), now(), '', '', '', '');
    joined := now() - make_interval(days => 30 + (random() * 6)::int);
    update public.profiles set is_demo = true, created_at = joined, phone = '+222 ' || (20000000 + (random() * 9999999)::int)
      where id = uid;
    maxs := (array[6, 8, 10, 12])[1 + (random() * 3)::int];
    update public.teachers set
      status = 'approved', created_at = joined,
      headline = headlines[1 + (i - 1) % array_length(headlines, 1)],
      bio = bios[1 + (i - 1) % array_length(bios, 1)],
      sanad = sanads[1 + (i - 1) % array_length(sanads, 1)],
      ijaza = 'إجازة بالسند المتصل',
      riwayat = string_to_array((array['warsh,qalun', 'warsh', 'warsh,qalun,hafs', 'hafs,warsh'])[1 + (i - 1) % 4], ','),
      langs = string_to_array((array['ar,fr', 'ar', 'ar,fr,en', 'ar,en'])[1 + (i - 1) % 4], ','),
      specialties = string_to_array((array['hifz,tajwid,ijaza', 'hifz,noorania', 'tajwid,muraja,qiraat', 'hifz,muraja,mutoon'])[1 + (i - 1) % 4], ','),
      accepts = string_to_array((array['kids,adults', 'kids,beginners', 'adults,new', 'youth,adults'])[1 + (i - 1) % 4], ','),
      years = 4 + (random() * 18)::int,
      max_students = maxs,
      ijaza_verified = random() < 0.75,
      featured = (i in (1, 2, 9)),
      slots = (select jsonb_agg(jsonb_build_object('dow', dw, 'hour', hr))
               from (select distinct (random() * 6)::int dw, (array[8, 9, 10, 14, 16, 17, 18, 19, 20])[1 + (random() * 8)::int] hr
                     from generate_series(1, 8)) s)
      where id = uid;
    if g = 'm' then teach_m := teach_m || uid; else teach_f := teach_f || uid; end if;
  end loop;

  -- ---------- الطلاب والطالبات ----------
  for i in 1 .. array_length(s_m, 1) + array_length(s_f, 1) loop
    g := case when i <= array_length(s_m, 1) then 'm' else 'f' end;
    n := case when g = 'm' then s_m[i] else s_f[i - array_length(s_m, 1)] end;
    c := 1 + (random() * (array_length(countries, 1) - 1))::int;
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            format('demo.s%s@mahdarati.invalid', i), crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}',
            jsonb_build_object('role', 'student', 'gender', g, 'full_name', n, 'country', countries[c], 'tz', tzs[c],
                               'track', case when random() < 0.45 then 'kids' else 'adults' end,
                               'riwaya', case when random() < 0.8 then 'warsh' else 'hafs' end),
            now(), now(), '', '', '', '');
    joined := now() - make_interval(days => 2 + (random() * 27)::int, hours => (random() * 12)::int);
    update public.profiles set is_demo = true, created_at = joined, phone = '+' || (30000000000 + (random() * 999999999)::bigint)
      where id = uid;

    -- معلم من نفس القسم لم يكتمل عدده
    select t.id into tid from public.teachers t
      where t.id = any(case when g = 'm' then teach_m else teach_f end)
        and (select count(*) from public.students s where s.teacher_id = t.id) < t.max_students
      order by random() limit 1;
    update public.students set teacher_id = tid, created_at = joined,
      goal = (array['full','amma','tajwid','revision'])[1 + (random() * 3)::int],
      daily_target = (array['نصف ثُمن','ثُمن','ربع حزب'])[1 + (random() * 2)::int]
      where id = uid;
    studs := studs || uid;

    -- الحصص: كل يومين إلى أربعة أيام منذ التسجيل
    cnt := 0;
    d := date_trunc('hour', joined + interval '1 day') + make_interval(hours => (random() * 4)::int);
    while d < now() - interval '2 hours' loop
      st := case when random() < 0.9 then 'completed' when random() < 0.5 then 'missed' else 'cancelled' end;
      insert into public.sessions (teacher_id, student_id, starts_at, duration_min, status, started_at, ended_at, actual_minutes, created_at)
        values (tid, uid, d, 30, st,
                case when st = 'completed' then d end,
                case when st = 'completed' then d + interval '30 minutes' end,
                case when st = 'completed' then 25 + (random() * 10)::int end,
                d - interval '2 days')
        on conflict do nothing
        returning id into sid;
      if st = 'completed' and sid is not null then
        cnt := cnt + 1;
        k := 1 + (random() * (array_length(surahs, 1) - 1))::int;
        sc := array[6 + (random() * 4)::int, 6 + (random() * 4)::int, 6 + (random() * 4)::int, 6 + (random() * 4)::int, 6 + (random() * 4)::int];
        ov := round((sc[1] + sc[2] + sc[3] + sc[4] + sc[5]) / 5.0, 1);
        insert into public.evaluations (session_id, teacher_id, student_id, memorization, tajwid, makharij, fluency, revision, discipline,
                                        overall, grade, achieved, mistakes, tips, homework, created_at)
          values (sid, tid, uid, sc[1], sc[2], sc[3], sc[4], sc[5], 3 + (random() * 2)::int, ov,
                  case when ov >= 9 then 'ممتاز' when ov >= 8 then 'جيد جدًا' when ov >= 6.5 then 'جيد' else 'مقبول' end,
                  surahs[k] || ' ' || (1 + cnt % 3 * 5) || '–' || (5 + cnt % 3 * 5),
                  mistakes[1 + (random() * (array_length(mistakes, 1) - 1))::int],
                  array[tips[1 + (random() * (array_length(tips, 1) - 1))::int]],
                  surahs[k] || ' ' || (6 + cnt % 3 * 5) || '–' || (10 + cnt % 3 * 5),
                  d + interval '35 minutes');
      end if;
      d := d + make_interval(days => 2 + (random() * 2)::int);
    end loop;
    -- حصتان قادمتان
    for j in 1 .. 2 loop
      insert into public.sessions (teacher_id, student_id, starts_at, duration_min, status)
        values (tid, uid, date_trunc('hour', now()) + make_interval(days => j * 2 - 1, hours => (random() * 8)::int), 30, 'scheduled')
        on conflict do nothing;
    end loop;

    -- تقدم الحفظ: الأحزاب من آخر المصحف (طريقة المحظرة)
    k := least(59, cnt / 3 + (random() * 2)::int);
    hz := (select jsonb_agg(case when h > 60 - k then 2 when h = 60 - k then 1 else 0 end order by h) from generate_series(1, 60) h);
    insert into public.student_progress (user_id, hizb, updated_at) values (uid, hz, now())
      on conflict (user_id) do update set hizb = excluded.hizb;

    -- واجب حالي
    k := 1 + (random() * (array_length(surahs, 1) - 1))::int;
    insert into public.assignments (user_id, teacher_id, surah, surah_no, ayah_from, ayah_to, note, done, created_at)
      values (uid, tid, surahs[k], sno[k], 1, 10, 'كرر كل آية عشر مرات، ثم اعرضها كاملة', false, now() - interval '1 day');

    -- رسائل بين الطالب ومعلمه
    insert into public.messages (sender_id, recipient_id, body, read_at, created_at) values
      (uid, tid, (array['السلام عليكم، هل يمكن أن نراجع سورة الملك في الحصة القادمة؟','السلام عليكم، سأتأخر عشر دقائق اليوم إن شاء الله.','السلام عليكم، أنهيت الواجب والحمد لله.'])[1 + (random() * 2)::int],
       least(now() - interval '2 hours', joined + interval '3 days'), least(now() - interval '3 hours', joined + interval '2 days')),
      (tid, uid, (array['وعليكم السلام، نعم إن شاء الله. كرر المقطع قبل الحصة.','وعليكم السلام، لا بأس، بارك الله فيك.','وعليكم السلام، أحسنت، واصل على هذا.'])[1 + (random() * 2)::int],
       case when random() < 0.7 then now() - interval '1 hour' end, least(now() - interval '2 hours', joined + interval '3 days'));

    -- تقييم المعلم على ملفه العام (أغلب الطلاب)
    if random() < 0.7 and cnt > 0 then
      insert into public.teacher_reviews (teacher_id, author_id, stars, comment, status, reply, verified, created_at, updated_at)
        values (tid, uid, case when random() < 0.8 then 5 else 4 end,
                case when random() < 0.85 then (case when g = 'f' then comments_f else comments end)[1 + (random() * 7)::int] end,
                'published',
                case when random() < 0.35 then replies[1 + (random() * (array_length(replies, 1) - 1))::int] end,
                true, least(now() - interval '3 hours', joined + interval '7 days'), least(now() - interval '3 hours', joined + interval '7 days'));
    end if;
  end loop;

  -- ---------- أولياء الأمور ----------
  for i in 1 .. array_length(p_n, 1) loop
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            format('demo.p%s@mahdarati.invalid', i), crypt(gen_random_uuid()::text, gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}',
            jsonb_build_object('role', 'parent', 'gender', case when i in (3, 6, 8) then 'f' else 'm' end, 'full_name', p_n[i], 'country', countries[1 + (i % 10)]),
            now(), now(), '', '', '', '');
    update public.profiles set is_demo = true, created_at = now() - make_interval(days => (random() * 25)::int) where id = uid;
    insert into public.parent_links (parent_id, student_id) values (uid, studs[i * 3 % array_length(studs, 1) + 1]) on conflict do nothing;
    insert into public.parent_links (parent_id, student_id) values (uid, studs[(i * 5 + 1) % array_length(studs, 1) + 1]) on conflict do nothing;
  end loop;
end $$;

alter table public.sessions enable trigger guard_session;

-- النتيجة
select public.public_stats();
