-- ============================================================================
-- ترحيل حالات الشكاوى إلى نموذج أحمد الثلاثي
-- نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
-- طريقة التنفيذ (مرة واحدة): من لوحة تحكم مشروع Supabase ← SQL Editor
--             ← New query ← الصق هذا الملف كاملًا ← اضغط Run
-- ملاحظة: شغّل هذا الملف AFTER نشر نسخة الموقع الجديدة (الحالات الثلاث)،
-- وإلا ستفشل الشكاوى القديمة في الحفظ. الشكاوى المحفوظة لا تُمسح —
-- فقط تتغير حالتها إلى النموذج الجديد.
-- ============================================================================

-- 1) تحديث الصفوف الموجودة إلى الحالات الجديدة
--    جديدة → مفتوحة (لم يتم أي إجراء فيها بعد)
update public.complaints set status = 'مفتوحة' where status = 'جديدة';
--    قيد المعالجة → متابعه (لسه لم يتم حلها، قيد المتابعة)
update public.complaints set status = 'متابعه' where status = 'قيد المعالجة';
--    تم الرد → متابعه (تم الرد عليها لكن لسه لم تُقفل)
update public.complaints set status = 'متابعه' where status = 'تم الرد';
--    مغلقة → مقفوله (اتحلت)
update public.complaints set status = 'مقفوله' where status = 'مغلقة';

-- 2) استبدال قيد التحقق القديم بالجديد
--    القيد أُنشئ ضمن CREATE TABLE فسمّاه Postgres تلقائيًا complaints_status_check
alter table public.complaints drop constraint if exists complaints_status_check;
alter table public.complaints add constraint complaints_status_check
  check (status in ('مفتوحة', 'متابعه', 'مقفوله'));

-- 3) الحالة الافتراضية للشكاوى الجديدة
alter table public.complaints alter column status set default 'مفتوحة';
