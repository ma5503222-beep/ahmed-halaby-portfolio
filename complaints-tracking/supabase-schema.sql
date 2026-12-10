-- ============================================================================
-- نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
-- ملف إنشاء الجداول في Supabase
-- طريقة التنفيذ (مرة واحدة): من لوحة تحكم مشروع Supabase ← SQL Editor
--             ← New query ← الصق هذا الملف كاملًا ← اضغط Run
-- ============================================================================
-- الجداول تبدأ فارغة تمامًا (بدون أي شكاوى وهمية) — المدير يضيفها من الموقع.
-- النظام بلا تسجيل دخول: اللينك يفتح النظام مباشرة، فلا يوجد جدول حسابات.
-- ملاحظة: جدول complaints_users القديم (من النسخة الأولى) يبقى في قاعدة
-- البيانات كما هو دون استخدام — لا حاجة لحذفه.

-- الشكاوى
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_number text not null,
  source text not null check (source in ('مجلس الوزراء', 'الفرع مباشرة', 'سيستم التسجيل')),
  received_date date not null,
  citizen_name text not null,
  citizen_phone text,
  subject text not null,
  details text,
  department text,
  status text not null default 'جديدة' check (status in ('جديدة', 'قيد المعالجة', 'تم الرد', 'مغلقة')),
  deadline date,
  action_taken text,
  reply_text text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- الأمان: هذا نظام داخلي صغير بلا حسابات دخول. لذلك نوقف Row Level Security
-- ونعتمد على المفتاح العام (anon key) الآمن للنشر — لا تستخدم
-- service_role key أبدًا في الموقع.
-- ============================================================================
alter table public.complaints disable row level security;

-- صلاحيات الدخول للموقع بالمفتاح العام (بدونها يظهر خطأ permission denied)
grant select, insert, update, delete on public.complaints to anon, authenticated;

-- فهارس لتسريع البحث
create index if not exists idx_complaints_number on public.complaints(complaint_number);
create index if not exists idx_complaints_citizen on public.complaints(citizen_name);
create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_source on public.complaints(source);
create index if not exists idx_complaints_received on public.complaints(received_date);
create index if not exists idx_complaints_deadline on public.complaints(deadline);
