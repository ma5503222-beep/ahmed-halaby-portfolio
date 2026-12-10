-- ============================================================================
-- «دفتري» — إضافة جدول الحسابات (v1.3)
-- نفّذ هذا الملف مرة واحدة فقط لو كنت نفّذت supabase-schema.sql القديم
-- قبل v1.3. لو لسه منفّذتش الملف الكامل، تجاهل هذا الملف تمامًا —
-- الملف الكامل الجديد فيه الجدول ده أصلًا.
-- طريقة التنفيذ: Supabase ← SQL Editor ← New query ← الصق هذا الملف ← Run
-- ============================================================================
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
alter table public.daftari_ledger disable row level security;
grant select, insert, update, delete on public.daftari_ledger to anon, authenticated;
create index if not exists idx_daftari_ledger_teacher on public.daftari_ledger(teacher_id);
create index if not exists idx_daftari_ledger_month on public.daftari_ledger(month);
-- أعمدة v1.3 الإضافية (لمن نفّذ المخطط القديم):
alter table public.daftari_teachers add column if not exists subjects text;
alter table public.daftari_groups add column if not exists slots jsonb;
alter table public.daftari_students add column if not exists school text;
alter table public.daftari_students add column if not exists grade text;
alter table public.daftari_students add column if not exists opening_balance numeric not null default 0;
