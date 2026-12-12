-- ============================================================================
-- «دفتري» — نظام إدارة المعلم لطلابه ومجموعاته
-- ملف إنشاء الجداول في Supabase
-- طريقة التنفيذ (مرة واحدة): من لوحة تحكم مشروع Supabase ← SQL Editor
--             ← New query ← الصق هذا الملف كاملًا ← اضغط Run
-- ============================================================================
-- الجداول تبدأ فارغة تمامًا (بدون أي بيانات وهمية).
-- كل سجل يحمل teacher_id، وكل معلم يرى بياناته هو فقط.
-- نظام داخلي صغير بحسابات معلمين: نوقف Row Level Security ونعتمد على
-- فحوصات teacher_id داخل التطبيق نفسه، والمفتاح المستخدم هو anon key
-- (مفتاح عام آمن للنشر — لا تستخدم service_role key أبدًا في الموقع).

-- 1) المعلمون (حسابات الدخول والتسجيل)
-- status: pending = الحساب قيد المراجعة ومش هيقدر يدخل، active = مفعّل
-- is_admin: الأدمن الوحيد اللي يقدر يفعّل/يوقف حسابات المعلمين
-- photo: صورة المعلم (data URI لصورة JPEG صغيرة) — اختيارية
create table if not exists public.daftari_teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  email text,
  subjects text,
  photo text,
  status text not null default 'pending',
  is_admin boolean not null default false,
  password_hash text not null,
  salt text not null,
  created_at timestamptz not null default now()
);

-- 2) المجموعات
create table if not exists public.daftari_groups (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  name text not null,
  level text,
  days text,
  session_time text,
  slots jsonb,
  monthly_fee numeric not null default 0,
  created_at timestamptz not null default now()
);

-- 3) الطلاب
create table if not exists public.daftari_students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  group_id uuid,
  name text not null,
  phone text,
  parent_phone text,
  notes text,
  school text,
  grade text,
  opening_balance numeric not null default 0,
  created_at timestamptz not null default now()
);

-- 4) الحضور والغياب
create table if not exists public.daftari_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  group_id uuid not null,
  student_id uuid not null,
  att_date date not null,
  status text not null check (status in ('حاضر', 'غائب', 'متأخر')),
  created_at timestamptz not null default now(),
  unique (group_id, student_id, att_date)
);

-- 5) الامتحانات
create table if not exists public.daftari_exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  group_id uuid not null,
  title text not null,
  exam_date date,
  total_mark numeric not null default 100,
  created_at timestamptz not null default now()
);

-- 6) الدرجات
create table if not exists public.daftari_grades (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  exam_id uuid not null,
  student_id uuid not null,
  mark numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (exam_id, student_id)
);

-- 7) الاشتراكات والمدفوعات الشهرية
create table if not exists public.daftari_payments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  student_id uuid not null,
  month text not null,
  amount numeric not null default 0,
  paid boolean not null default false,
  paid_date date,
  created_at timestamptz not null default now(),
  unique (student_id, month)
);

-- 8) الحسابات (التوريدات والمصاريف الشهرية — دفتر التوريدات والمصاريف)
create table if not exists public.daftari_ledger (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null,
  kind text not null check (kind in ('توريد', 'مصروف')),
  amount numeric not null default 0,
  note text,
  entry_date date,
  month text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- إيقاف Row Level Security + صلاحيات الدخول بالمفتاح العام
-- (بدون سطري الـ GRANT يظهر خطأ permission denied — لا تحذفهما)
-- ============================================================================
alter table public.daftari_teachers disable row level security;
alter table public.daftari_groups disable row level security;
alter table public.daftari_students disable row level security;
alter table public.daftari_attendance disable row level security;
alter table public.daftari_exams disable row level security;
alter table public.daftari_grades disable row level security;
alter table public.daftari_payments disable row level security;
alter table public.daftari_ledger disable row level security;

grant select, insert, update, delete on public.daftari_teachers to anon, authenticated;
grant select, insert, update, delete on public.daftari_groups to anon, authenticated;
grant select, insert, update, delete on public.daftari_students to anon, authenticated;
grant select, insert, update, delete on public.daftari_attendance to anon, authenticated;
grant select, insert, update, delete on public.daftari_exams to anon, authenticated;
grant select, insert, update, delete on public.daftari_grades to anon, authenticated;
grant select, insert, update, delete on public.daftari_payments to anon, authenticated;
grant select, insert, update, delete on public.daftari_ledger to anon, authenticated;

-- فهارس لتسريع البحث
create index if not exists idx_daftari_teachers_phone on public.daftari_teachers(phone);

-- لو الجداول اتعملت قبل إضافة عمود الإيميل، نفّذ السطر ده مرة واحدة:
-- alter table public.daftari_teachers add column if not exists email text;
-- لو الجداول اتعملت قبل v1.3، نفّذ الأسطر دي مرة واحدة (أو نفّذ ملف migrate-ledger.sql للحسابات):
-- alter table public.daftari_teachers add column if not exists subjects text;
-- alter table public.daftari_groups add column if not exists slots jsonb;
-- alter table public.daftari_students add column if not exists school text;
-- alter table public.daftari_students add column if not exists grade text;
-- alter table public.daftari_students add column if not exists opening_balance numeric not null default 0;
-- لو الجداول اتعملت قبل v1.8 (تفعيل الحسابات)، نفّذ ملف migrate-activation.sql مرة واحدة.
-- لو الجداول اتعملت قبل v1.10 (صورة المعلم)، نفّذ ملف migrate-teacher-photo.sql مرة واحدة.
create index if not exists idx_daftari_groups_teacher on public.daftari_groups(teacher_id);
create index if not exists idx_daftari_students_teacher on public.daftari_students(teacher_id);
create index if not exists idx_daftari_students_group on public.daftari_students(group_id);
create index if not exists idx_daftari_attendance_teacher on public.daftari_attendance(teacher_id);
create index if not exists idx_daftari_attendance_date on public.daftari_attendance(att_date);
create index if not exists idx_daftari_exams_teacher on public.daftari_exams(teacher_id);
create index if not exists idx_daftari_grades_exam on public.daftari_grades(exam_id);
create index if not exists idx_daftari_payments_teacher on public.daftari_payments(teacher_id);
create index if not exists idx_daftari_payments_month on public.daftari_payments(month);
create index if not exists idx_daftari_ledger_teacher on public.daftari_ledger(teacher_id);
create index if not exists idx_daftari_ledger_month on public.daftari_ledger(month);
