-- ============================================================================
-- ترحيل مصدر الشكوى «سيستم التسجيل» إلى الاسم الصحيح CRM
-- نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
-- طريقة التنفيذ (مرة واحدة): من لوحة تحكم مشروع Supabase ← SQL Editor
--             ← New query ← الصق هذا الملف كاملًا ← اضغط Run
-- ملاحظة: شغّل هذا الملف بعد نشر نسخة الموقع الجديدة (v2.4)، وقبل تسجيل
-- أي شكوى جديدة بمصدر CRM — وإلا سيرفض الحفظ. الشكاوى المحفوظة لا تُمسح —
-- فقط يتغير اسم مصدرها إلى CRM.
-- ============================================================================

-- 1) تحديث الصفوف الموجودة: سيستم التسجيل → CRM
update public.complaints set source = 'CRM' where source = 'سيستم التسجيل';

-- 2) استبدال قيد التحقق القديم بالجديد
--    القيد أُنشئ ضمن CREATE TABLE فسمّاه Postgres تلقائيًا complaints_source_check
alter table public.complaints drop constraint if exists complaints_source_check;
alter table public.complaints add constraint complaints_source_check
  check (source in ('مجلس الوزراء', 'الفرع مباشرة', 'CRM'));
