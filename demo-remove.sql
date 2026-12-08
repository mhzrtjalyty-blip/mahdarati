-- محظرتي: حذف كل البيانات التجريبية (الحسابات الوهمية وحصصها وتقييماتها)
-- التنفيذ: Supabase > SQL Editor > الصق > Run
delete from auth.users where email like '%@mahdarati.invalid';
select public.public_stats();
