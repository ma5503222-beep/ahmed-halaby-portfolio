-- ============================================================================
-- «دفتري» — الامتحانات الإلكترونية (v1.12)
-- طريقة التنفيذ (مرة واحدة): لوحة تحكم Supabase ← SQL Editor ← New query
--                           ← الصق هذا الملف كاملًا ← اضغط Run
-- الجداول تبدأ فارغة تمامًا. كل امتحان يحمل teacher_id، وكل معلم يرى
-- امتحاناته هو فقط (فحص teacher_id داخل التطبيق مثل باقي جداول دفتري).
-- ============================================================================

-- 1) الامتحانات الإلكترونية
create table if not exists public.daftari_online_exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  title text not null,
  group_id uuid,
  duration_min int,
  is_open boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) أسئلة الامتحان
-- type: mcq = اختر من متعدد | tf = صح وغلط | fill = أكمل
--       essay = مقالي/اشرح | match = توصيل
-- options: للاختياري مصفوفة نصوص ["أ","ب"...]، وللتوصيل {"pairs":[{"l":"...","r":"..."}]}
-- correct: الإجابة الصحيحة (للتوصيل والمقالي تُترك فارغة — التوصيل يُصحَّح من pairs)
create table if not exists public.daftari_exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null,
  type text not null check (type in ('mcq','tf','fill','essay','match')),
  text text not null,
  options jsonb,
  correct text,
  marks numeric not null default 1,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- 3) محاولات الطلاب (إجاباتهم ودرجاتهم)
-- answers: {"<question_id>": {"value": ..., "awarded": درجة السؤال}}
-- status: graded = مصحّح بالكامل | pending_essay = فيه مقالي مستني تصحيح المعلم
create table if not exists public.daftari_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null,
  student_id uuid,
  student_name text not null,
  answers jsonb not null default '{}'::jsonb,
  score numeric not null default 0,
  total numeric not null default 0,
  status text not null default 'graded',
  created_at timestamptz not null default now()
);

-- صلاحيات الدخول بالمفتاح العام (نفس نمط باقي جداول دفتري)
alter table public.daftari_online_exams enable row level security;
alter table public.daftari_exam_questions enable row level security;
alter table public.daftari_exam_attempts enable row level security;

drop policy if exists app_open_access on public.daftari_online_exams;
create policy app_open_access on public.daftari_online_exams
  for all to anon, authenticated using (true) with check (true);
drop policy if exists app_open_access on public.daftari_exam_questions;
create policy app_open_access on public.daftari_exam_questions
  for all to anon, authenticated using (true) with check (true);
drop policy if exists app_open_access on public.daftari_exam_attempts;
create policy app_open_access on public.daftari_exam_attempts
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.daftari_online_exams to anon, authenticated;
grant select, insert, update, delete on public.daftari_exam_questions to anon, authenticated;
grant select, insert, update, delete on public.daftari_exam_attempts to anon, authenticated;

create index if not exists idx_daftari_online_exams_teacher on public.daftari_online_exams(teacher_id);
create index if not exists idx_daftari_exam_questions_exam on public.daftari_exam_questions(exam_id, sort);
create index if not exists idx_daftari_exam_attempts_exam on public.daftari_exam_attempts(exam_id);

-- منع الحل مرتين لنفس الطالب المسجل في نفس الامتحان (حماية على مستوى قاعدة البيانات)
create unique index if not exists uniq_daftari_exam_attempt_student
  on public.daftari_exam_attempts(exam_id, student_id)
  where student_id is not null;
