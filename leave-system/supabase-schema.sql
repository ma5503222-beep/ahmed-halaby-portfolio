-- ============================================================================
-- نظام إجازات الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
-- ملف إنشاء الجداول في Supabase
-- طريقة التنفيذ: من لوحة تحكم مشروع Supabase ← SQL Editor ← New query
--             الصق هذا الملف كاملًا ← اضغط Run
-- ============================================================================

-- الجداول تبدأ فارغة تمامًا (بدون إدارات أو موظفين) — المدير العام يضيفهم من الموقع.

-- 1) حسابات الدخول (مدير عام / مدير إدارة / موظف)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  salt text not null,
  role text not null check (role in ('admin', 'manager', 'employee')),
  display_name text not null,
  department_id uuid,
  employee_id uuid,
  created_at timestamptz not null default now()
);

-- 2) الإدارات
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  manager_name text,
  manager_user_id uuid,
  created_at timestamptz not null default now()
);

-- 3) الموظفون
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  job_title text,
  department_id uuid not null references public.departments(id) on delete cascade,
  annual_regular int not null default 21,
  annual_casual int not null default 7,
  user_id uuid,
  created_at timestamptz not null default now()
);

-- 4) طلبات الإجازات
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  type text not null check (type in ('اعتيادي', 'عارضة', 'خط سير', 'إذن', 'مرضي')),
  start_date date not null,
  end_date date not null,
  hours int,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by text,
  decision_note text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- الأمان: هذا نظام داخلي صغير، والدخول يتم بحسابات ينشئها المدير العام فقط
-- (لا يوجد تسجيل ذاتي من الموقع). لذلك نوقف Row Level Security ونعتمد على
-- فحوصات الصلاحيات داخل التطبيق نفسه، والمفتاح المستخدم هو anon key
-- (مفتاح عام آمن للنشر — لا تستخدم service_role key أبدًا في الموقع).
-- ============================================================================
alter table public.users disable row level security;
alter table public.departments disable row level security;
alter table public.employees disable row level security;
alter table public.leave_requests disable row level security;

-- فهارس لتسريع البحث
create index if not exists idx_users_username on public.users(username);
create index if not exists idx_employees_department on public.employees(department_id);
create index if not exists idx_requests_employee on public.leave_requests(employee_id);
create index if not exists idx_requests_department on public.leave_requests(department_id);
create index if not exists idx_requests_status on public.leave_requests(status);
