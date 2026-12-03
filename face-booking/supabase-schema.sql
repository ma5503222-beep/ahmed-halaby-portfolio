-- ============================================================================
-- نظام الحجز ببصمة الوجه
-- الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
-- ملف إنشاء الجداول في Supabase
-- طريقة التنفيذ: من لوحة تحكم مشروع Supabase ← SQL Editor ← New query
--             الصق هذا الملف كاملًا ← اضغط Run
-- ============================================================================
-- ⚠️ مهم: هذا الملف ينشئ جداول جديدة فقط، ولا يمس جداول نظام
-- الإجازات الموجودة في نفس المشروع (users, departments, employees,
-- leave_requests). جدول حسابات موظفي هذا النظام اسمه booking_users
-- عمدًا حتى لا يتعارض مع جدول users الخاص بنظام الإجازات.
--
-- الجداول تبدأ فارغة تمامًا (بدون أسر أو منشآت أو حجوزات) —
-- المدير العام يضيف المنشآت والعيادات وحسابات الموظفين، وموظفو
-- الاستقبال يسجلون الأسر وبصمات وجوههم من الموقع.
-- ============================================================================

-- 1) الأسر (الملف الأسري — مفتاحه الرقم القومي لرب الأسرة)
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  head_national_id text not null unique,
  head_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

-- 2) أفراد الأسرة (كل فرد له بصمة وجه مخزنة كـ 128 رقمًا)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  national_id text not null unique,
  full_name text not null,
  relation text not null,
  birthdate date,
  face_descriptor jsonb,
  created_at timestamptz not null default now()
);

-- 3) المنشآت (وحدة صحية / مركز طب أسرة / مستشفى)
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('وحدة صحية', 'مركز طب أسرة', 'مستشفى')),
  address text,
  phone text,
  created_at timestamptz not null default now()
);

-- 4) العيادات داخل كل منشأة
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- 5) الحجوزات
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  booked_by_member_id uuid not null references public.members(id) on delete cascade,
  facility_id uuid not null references public.facilities(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  date date not null,
  time_slot text not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed')),
  booking_number text not null unique,
  created_at timestamptz not null default now()
);

-- 6) حسابات موظفي نظام الحجز (مدير عام / موظف استقبال)
create table if not exists public.booking_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  salt text not null,
  role text not null check (role in ('admin', 'reception')),
  display_name text not null,
  facility_id uuid references public.facilities(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- الأمان: هذا نظام داخلي، والدخول يتم بحسابات ينشئها المدير العام فقط
-- (لا يوجد تسجيل ذاتي للموظفين من الموقع). لذلك نوقف Row Level Security
-- ونعتمد على فحوصات الصلاحيات داخل التطبيق نفسه، والمفتاح المستخدم
-- هو anon key (مفتاح عام آمن للنشر — لا تستخدم service_role key أبدًا
-- في الموقع). بصمات الوجه تُحفظ كأرقام (descriptors) لا كصور، ولا تُرسل
-- لأي طرف ثالث؛ المطابقة تتم داخل المتصفح فقط.
-- ============================================================================
alter table public.families disable row level security;
alter table public.members disable row level security;
alter table public.facilities disable row level security;
alter table public.clinics disable row level security;
alter table public.bookings disable row level security;
alter table public.booking_users disable row level security;

-- فهارس لتسريع البحث والمطابقة
create index if not exists idx_members_family on public.members(family_id);
create index if not exists idx_members_national on public.members(national_id);
create index if not exists idx_clinics_facility on public.clinics(facility_id);
create index if not exists idx_bookings_date on public.bookings(date);
create index if not exists idx_bookings_slot on public.bookings(facility_id, clinic_id, date, time_slot);
create index if not exists idx_bookings_member on public.bookings(member_id);
create index if not exists idx_bookings_number on public.bookings(booking_number);
create index if not exists idx_booking_users_username on public.booking_users(username);
