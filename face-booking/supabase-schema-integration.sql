-- ============================================================================
-- نظام الحجز ببصمة الوجه — الربط مع سيستم الهيئة العامة للرعاية الصحية
-- فرع الأقصر — يُشغَّل في نفس مشروع Supabase بتاع نظام الإجازات والحجز
-- (SQL Editor → New query → الصق الملف كامل → Run)
--
-- التصميم: سيستم الحجوزات مسؤول عن التعرف بالوش + الحجز فقط.
-- الـ vital والكشف والصيدلية والأسنان والمعمل تفضل في سيستم الرعاية نفسه.
-- الربط لسه مش مفعّل — بانتظار موافقة إدارة الـ IT وتوفير نقطة الربط.
-- ============================================================================

-- رقم الزيارة في سيستم الرعاية (يتملي لما الربط يتفعّل ويرجع الرقم من عندهم)
alter table public.bookings add column if not exists external_ref text;

-- حالة الربط لكل حجز:
--   not_configured = الربط لسه متفعلش (الوضع الحالي — بانتظار موافقة الـ IT)
--   pending        = اتبعت لسيستم الرعاية ومستني الرد
--   synced         = اتسجل عندهم ورجع رقم الزيارة (external_ref)
--   failed         = المحاولة فشلت (يتعاد لاحقًا)
alter table public.bookings add column if not exists sync_status text not null default 'not_configured'
  check (sync_status in ('not_configured', 'pending', 'synced', 'failed'));

create index if not exists idx_bookings_external_ref on public.bookings(external_ref);
create index if not exists idx_bookings_sync_status on public.bookings(sync_status);
