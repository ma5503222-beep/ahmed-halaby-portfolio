/* ============================================================================
   نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - بلا تسجيل دخول: اللينك يفتح النظام مباشرة (مستخدم واحد: مدير الإدارة)
   - تسجيل الشكوى خطوة بخطوة (معالج من 3 خطوات) بدل النموذج الطويل
   - بدون مفاتيح Supabase يعمل "وضع تجريبي محلي" (localStorage)
     لاختبار الشاشات، مع تنبيه واضح.
   - الجداول تبدأ فارغة تمامًا — لا توجد أي شكاوى وهمية.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------------- Safe storage (WebView-proof) ---------------- */
  var memStore = {};
  function storeSet(key, value) {
    try { localStorage.setItem(key, value); return; } catch (e) {}
    memStore[key] = value;
  }
  function storeGet(key) {
    try { var w = localStorage.getItem(key); if (w !== null) return w; } catch (e) {}
    return memStore[key] || null;
  }

  /* ---------------- Config & mode ---------------- */
  var cfg = (window.COMPLAINTS_CONFIG || {});
  var SUPABASE_URL = (cfg.SUPABASE_URL || '').trim();
  var SUPABASE_KEY = (cfg.SUPABASE_ANON_KEY || '').trim();
  var useSupabase = !!(SUPABASE_URL && SUPABASE_KEY && window.supabase && window.supabase.createClient);
  var sb = null;
  if (useSupabase) {
    try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); }
    catch (e) { useSupabase = false; }
  }

  /* ---------------- Data layer (complaints only) ---------------- */
  function newId() { return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }

  /* --- Local mock (وضع تجريبي محلي) --- */
  var LOCAL_KEY = 'complaints_system_local_v2';
  function localLoad() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { complaints: [] };
  }
  function localSave(data) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); } catch (e) { memStore[LOCAL_KEY] = JSON.stringify(data); }
  }
  var LocalDB = {
    mode: 'local',
    listComplaints: function () { return localLoad().complaints.slice().sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); }); },
    getComplaint: function (id) {
      var d = localLoad();
      for (var i = 0; i < d.complaints.length; i++) if (d.complaints[i].id === id) return d.complaints[i];
      return null;
    },
    createComplaint: function (c) { var d = localLoad(); c.id = newId(); c.created_at = new Date().toISOString(); c.updated_at = c.created_at; d.complaints.push(c); localSave(d); return c; },
    updateComplaint: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.complaints.length; i++) if (d.complaints[i].id === id) {
        for (var k in f) d.complaints[i][k] = f[k];
        d.complaints[i].updated_at = new Date().toISOString();
        localSave(d); return d.complaints[i];
      }
      return null;
    },
    deleteComplaint: function (id) {
      var d = localLoad();
      d.complaints = d.complaints.filter(function (x) { return x.id !== id; });
      localSave(d);
    }
  };

  /* --- Supabase adapter (same interface, async) --- */
  function sbRow(table) { return sb.from(table); }
  var SupaDB = {
    mode: 'supabase',
    listComplaints: async function () {
      var r = await sbRow('complaints').select('*').order('created_at', { ascending: false });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    getComplaint: async function (id) {
      var r = await sbRow('complaints').select('*').eq('id', id).limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createComplaint: async function (c) {
      var r = await sbRow('complaints').insert(c).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateComplaint: async function (id, f) {
      f.updated_at = new Date().toISOString();
      var r = await sbRow('complaints').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    deleteComplaint: async function (id) {
      var r = await sbRow('complaints').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    }
  };

  var DB = useSupabase ? SupaDB : LocalDB;
  function call(fn) { var v = fn(); return (v && typeof v.then === 'function') ? v : Promise.resolve(v); }

  /* ---------------- App state ---------------- */
  var tab = 'home';
  var filters = { status: '', source: '', search: '' };
  var selectedId = null;
  var reportMonth = '';
  var SOURCES = ['مجلس الوزراء', 'الفرع مباشرة', 'سيستم التسجيل'];
  var STATUSES = ['جديدة', 'قيد المعالجة', 'تم الرد', 'مغلقة'];
  var STATUS_CLASS = { 'جديدة': 'new', 'قيد المعالجة': 'progress', 'تم الرد': 'replied', 'مغلقة': 'closed' };
  var OUTCOMES = ['تم حل الشكوى لصالح الشاكي', 'تم الفحص والتوضيح للشاكي', 'تم تحويل الشكوى لجهة أخرى'];
  var WIZARD_STEPS = ['بيانات الشاكي', 'تفاصيل الشكوى', 'المتابعة'];
  var wiz = null; /* { step, editingId, data } */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function monthStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fmtDate(ds) {
    if (!ds) return '—';
    var p = String(ds).split('-');
    if (p.length !== 3) return esc(ds);
    return parseInt(p[2], 10) + ' ' + AR_MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function fmtMonth(ms) {
    if (!ms) return '';
    var p = String(ms).split('-');
    if (p.length !== 2) return esc(ms);
    return AR_MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function isOverdue(c) {
    if (!c.deadline) return false;
    if (c.status === 'تم الرد' || c.status === 'مغلقة') return false;
    return c.deadline < todayStr();
  }
  function el(id) { return document.getElementById(id); }

  /* ---------------- Rendering ---------------- */
  var app = document.getElementById('app');

  function headerHtml() {
    return '<div class="header">' +
      '<div class="header-brand">' +
      '<img class="logo" src="HCA.svg" alt="شعار الهيئة">' +
      '<div class="header-title"><h1>نظام متابعة الشكاوى</h1><p>الهيئة العامة للتأمين الصحي الشامل — إدارة الشكاوى، فرع الأقصر</p><div class="gold-line"></div></div>' +
      '</div>' +
      '</div>';
  }
  function modeBanner() {
    if (useSupabase) return '';
    return '<div class="banner warn">⚠️ <b>وضع تجريبي محلي:</b> مفاتيح Supabase غير مضبوطة في ملف config.js، فالبيانات محفوظة على هذا الجهاز فقط. اضبط المفاتيح قبل النشر حتى يرى الجميع نفس البيانات. (راجع README.md)</div>';
  }

  function showError(msg) {
    var e = el('form-error');
    if (e) e.textContent = msg;
  }

  /* ----- Setup required: tables not created yet ----- */
  function renderSetupRequired(errMsg) {
    app.innerHTML = headerHtml() +
      '<div class="card" style="max-width:560px;margin:0 auto;text-align:right">' +
      '<h3 style="text-align:center">⚙️ خطوة إعداد واحدة متبقية</h3>' +
      '<p class="sub" style="text-align:center">جدول الشكاوى غير موجود بعد في قاعدة البيانات — الموقع يعمل، لكنه لا يستطيع حفظ أي شكوى قبل هذه الخطوة.</p>' +
      '<div class="banner warn"><b>نفّذ ملف إنشاء الجدول مرة واحدة:</b>' +
      '<ol>' +
      '<li>افتح لوحة تحكم مشروع Supabase (نفس مشروع نظام الإجازات ونظام الحجز).</li>' +
      '<li>من القائمة اليسرى اضغط <b>SQL Editor</b> ثم <b>New query</b>.</li>' +
      '<li>افتح ملف <b>supabase-schema.sql</b> الموجود مع ملفات الموقع، انسخ كل محتواه والصقه في المحرر.</li>' +
      '<li>اضغط <b>Run</b> حتى تظهر رسالة النجاح.</li>' +
      '<li>أعد تحميل هذه الصفحة — ستظهر لوحة المتابعة مباشرة.</li>' +
      '</ol></div>' +
      '<p class="note">تفاصيل الخطأ الفني: ' + esc(errMsg || '') + '</p>' +
      '<button class="btn btn-primary" id="btn-retry-setup">إعادة المحاولة بعد تنفيذ الملف</button>' +
      '</div>';
    el('btn-retry-setup').onclick = function () { window.location.reload(); };
  }

  /* ---------------- Main app ---------------- */
  async function loadAll() {
    var list = await call(function () { return DB.listComplaints(); });
    return { complaints: list };
  }

  function filteredComplaints(data) {
    var list = data.complaints.slice();
    if (filters.status) list = list.filter(function (c) { return c.status === filters.status; });
    if (filters.source) list = list.filter(function (c) { return c.source === filters.source; });
    if (filters.search) {
      var q = filters.search.trim();
      list = list.filter(function (c) {
        return String(c.complaint_number || '').indexOf(q) !== -1 ||
               String(c.citizen_name || '').indexOf(q) !== -1;
      });
    }
    return list;
  }

  function homeHtml(data) {
    var all = data.complaints;
    var count = function (s) { return all.filter(function (c) { return c.status === s; }).length; };
    var overdue = all.filter(isOverdue);
    var h = '<div class="card"><h3>لوحة المتابعة</h3><div class="stat-grid">' +
      '<div class="stat"><b>' + all.length + '</b><span>إجمالي الشكاوى</span></div>' +
      '<div class="stat"><b>' + count('جديدة') + '</b><span>جديدة</span></div>' +
      '<div class="stat"><b>' + count('قيد المعالجة') + '</b><span>قيد المعالجة</span></div>' +
      '<div class="stat"><b>' + count('تم الرد') + '</b><span>تم الرد</span></div>' +
      '<div class="stat ok-stat"><b>' + count('مغلقة') + '</b><span>مغلقة</span></div>' +
      '<div class="stat' + (overdue.length ? ' alert' : '') + '"><b>' + overdue.length + '</b><span>متأخرة عن ميعاد الرد</span></div>' +
      '</div></div>';
    h += '<div class="card"><h3>متأخرة عن ميعاد الرد (' + overdue.length + ')</h3>';
    if (!overdue.length) h += '<div class="empty">لا توجد شكاوى متأخرة — كل الشكاوى ضمن ميعاد الرد</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>رقم الشكوى</th><th>الشاكي</th><th>الموضوع</th><th>ميعاد الرد</th><th>الحالة</th><th></th></tr></thead><tbody>';
      overdue.forEach(function (c) {
        h += '<tr class="overdue-row"><td dir="ltr" style="text-align:right">' + esc(c.complaint_number) + '</td>' +
          '<td>' + esc(c.citizen_name) + '</td><td>' + esc(c.subject) + '</td>' +
          '<td><span class="badge overdue">' + fmtDate(c.deadline) + '</span></td>' +
          '<td><span class="badge ' + STATUS_CLASS[c.status] + '">' + esc(c.status) + '</span></td>' +
          '<td><button class="btn btn-ghost btn-sm" data-act="open" data-id="' + c.id + '">فتح</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function complaintsTableHtml(list) {
    if (!list.length) return '<div class="empty">لا توجد شكاوى مطابقة</div>';
    var h = '<div class="table-wrap"><table><thead><tr><th>رقم الشكوى</th><th>الشاكي</th><th>الموضوع</th><th>المصدر</th><th>تاريخ الورود</th><th>ميعاد الرد</th><th>الحالة</th><th></th></tr></thead><tbody>';
    list.forEach(function (c) {
      h += '<tr' + (isOverdue(c) ? ' class="overdue-row"' : '') + '>' +
        '<td dir="ltr" style="text-align:right">' + esc(c.complaint_number) + '</td>' +
        '<td>' + esc(c.citizen_name) + (c.citizen_phone ? '<br><span class="note" dir="ltr">' + esc(c.citizen_phone) + '</span>' : '') + '</td>' +
        '<td>' + esc(c.subject) + '</td>' +
        '<td><span class="badge src">' + esc(c.source) + '</span></td>' +
        '<td>' + fmtDate(c.received_date) + '</td>' +
        '<td>' + (c.deadline ? (isOverdue(c) ? '<span class="badge overdue">' + fmtDate(c.deadline) + '</span>' : fmtDate(c.deadline)) : '—') + '</td>' +
        '<td><span class="badge ' + STATUS_CLASS[c.status] + '">' + esc(c.status) + '</span></td>' +
        '<td><button class="btn btn-ghost btn-sm" data-act="open" data-id="' + c.id + '">فتح</button></td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function complaintsHtml(data) {
    if (selectedId) return complaintDetailHtml(data);
    var list = filteredComplaints(data);
    var h = '<div class="card"><h3>الشكاوى (' + list.length + ' من ' + data.complaints.length + ')</h3>' +
      '<div class="filters">' +
      '<input type="search" id="f-search" placeholder="ابحث برقم الشكوى أو اسم الشاكي…" value="' + esc(filters.search) + '">' +
      '<select id="f-source"><option value="">كل المصادر</option>' +
      SOURCES.map(function (s) { return '<option value="' + s + '"' + (filters.source === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
      '</select>' +
      '<select id="f-status"><option value="">كل الحالات</option>' +
      STATUSES.map(function (s) { return '<option value="' + s + '"' + (filters.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
      '</select></div>' +
      complaintsTableHtml(list) + '</div>';
    return h;
  }

  function findComplaint(data, id) {
    for (var i = 0; i < data.complaints.length; i++) if (data.complaints[i].id === id) return data.complaints[i];
    return null;
  }

  function complaintDetailHtml(data) {
    var c = findComplaint(data, selectedId);
    if (!c) { selectedId = null; return complaintsHtml(data); }
    var h = '<div class="card"><div class="flex-row" style="justify-content:space-between;align-items:center">' +
      '<h3 style="margin-bottom:0">شكوى رقم <span dir="ltr">' + esc(c.complaint_number) + '</span></h3>' +
      '<button class="btn btn-ghost btn-sm" id="btn-back-list">← رجوع للقائمة</button></div>' +
      '<hr class="sep">' +
      '<div class="detail-grid">' +
      '<div class="field"><b>الشاكي</b>' + esc(c.citizen_name) + '</div>' +
      '<div class="field"><b>رقم التليفون</b><span dir="ltr">' + esc(c.citizen_phone || '—') + '</span></div>' +
      '<div class="field"><b>المصدر</b>' + esc(c.source) + '</div>' +
      '<div class="field"><b>تاريخ ورود الشكوى</b>' + fmtDate(c.received_date) + '</div>' +
      '<div class="field"><b>القسم / الجهة المعنية داخل الفرع</b>' + esc(c.department || '—') + '</div>' +
      '<div class="field"><b>ميعاد الرد</b>' + (c.deadline ? fmtDate(c.deadline) + (isOverdue(c) ? ' <span class="badge overdue">متأخرة</span>' : '') : '—') + '</div>' +
      '<div class="field"><b>الموضوع</b>' + esc(c.subject) + '</div>' +
      '<div class="field"><b>الحالة</b><span class="badge ' + STATUS_CLASS[c.status] + '">' + esc(c.status) + '</span></div>' +
      '</div>' +
      '<h4>تفاصيل الشكوى</h4><p style="font-size:15px;white-space:pre-wrap">' + esc(c.details || '—') + '</p>' +
      '<h4>الإجراء المتخذ</h4><p style="font-size:15px;white-space:pre-wrap">' + esc(c.action_taken || '—') + '</p>' +
      (c.reply_text ? '<h4>الرد الرسمي المحفوظ</h4><p class="saved-reply">' + esc(c.reply_text) + '</p>' : '') +
      (c.notes ? '<h4>ملاحظات</h4><p style="font-size:15px;white-space:pre-wrap">' + esc(c.notes) + '</p>' : '') +
      '<div class="flex-row" style="margin-top:14px">' +
      '<button class="btn btn-primary" id="btn-edit-complaint" style="width:auto">✏️ تعديل بيانات الشكوى</button>' +
      '<button class="btn btn-danger" id="btn-del-complaint" style="width:auto">حذف الشكوى</button>' +
      '</div></div>';

    /* --- Reply builder --- */
    h += '<div class="card"><h3>توليد الرد الرسمي على الشاكي</h3>' +
      '<p class="note" style="margin-bottom:12px">اختر نتيجة الفحص، وسيولّد النظام الرد الرسمي جاهزًا للإرسال — راجعه وعدّله قبل الحفظ.</p>' +
      '<div class="form-error" id="reply-error"></div>' +
      '<div class="reply-box">' +
      '<div class="form-group"><label>نتيجة الفحص / الإغلاق</label><select id="rp-outcome">' +
      OUTCOMES.map(function (o) { return '<option value="' + o + '">' + o + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="form-group" id="rp-entity-wrap" style="display:none"><label>الجهة المحول إليها</label><input id="rp-entity" type="text" placeholder="مثال: إدارة المستفيدين — الإدارة المركزية بالقاهرة"></div>' +
      '<div class="form-group"><label>الإجراء المتخذ / نتيجة الفحص (يظهر داخل الرد)</label><textarea id="rp-action" rows="2" placeholder="اكتب باختصار ما تم في الشكوى…">' + esc(c.action_taken || '') + '</textarea></div>' +
      '<button class="btn btn-primary" id="btn-gen-reply" style="width:auto">توليد الرد الرسمي</button>' +
      '<div class="form-group" style="margin-top:12px"><label>نص الرد الرسمي</label><textarea id="rp-text" class="reply-text" placeholder="اضغط «توليد الرد الرسمي» وسيظهر النص هنا…">' + esc(c.reply_text || '') + '</textarea></div>' +
      '<div class="flex-row">' +
      '<button class="btn btn-gold-outline" id="btn-copy-reply" style="width:auto">📋 نسخ الرد</button>' +
      '<button class="btn btn-green" id="btn-save-reply" style="width:auto">حفظ الرد في الشكوى</button>' +
      '</div>' +
      '<div class="form-group" style="margin-top:10px;margin-bottom:0"><label style="font-weight:400"><input type="checkbox" id="rp-mark-replied" checked style="width:auto"> تغيير الحالة إلى «تم الرد» عند الحفظ</label></div>' +
      '</div></div>';
    return h;
  }

  /* ---------------- Wizard: step-by-step complaint registration ---------------- */
  function newWizardData() {
    return {
      complaint_number: '', source: SOURCES[0], received_date: todayStr(),
      citizen_name: '', citizen_phone: '',
      subject: '', details: '', department: '',
      status: 'جديدة', deadline: '', action_taken: '', notes: ''
    };
  }
  function openWizard(editingId, data) {
    if (editingId) {
      var c = findComplaint(data, editingId);
      wiz = {
        step: 1, editingId: editingId,
        data: {
          complaint_number: c.complaint_number || '', source: c.source || SOURCES[0],
          received_date: c.received_date || todayStr(), citizen_name: c.citizen_name || '',
          citizen_phone: c.citizen_phone || '', subject: c.subject || '',
          details: c.details || '', department: c.department || '',
          status: c.status || 'جديدة', deadline: c.deadline || '',
          action_taken: c.action_taken || '', notes: c.notes || ''
        }
      };
    } else {
      wiz = { step: 1, editingId: null, data: newWizardData() };
    }
    tab = 'new';
  }

  function wizardStepsHtml() {
    var h = '<div class="wizard-steps">';
    WIZARD_STEPS.forEach(function (label, i) {
      var n = i + 1;
      var cls = n < wiz.step ? ' done' : (n === wiz.step ? ' current' : '');
      var mark = n < wiz.step ? '✓' : String(n);
      h += '<div class="wizard-step' + cls + '"><span class="step-num">' + mark + '</span><span>الخطوة ' + n + '<br>' + label + '</span></div>';
    });
    return h + '</div>';
  }

  function wizardStepHtml() {
    var d = wiz.data;
    var h = '';
    if (wiz.step === 1) {
      h += '<div class="flex-row">' +
        '<div class="form-group"><label>رقم الشكوى *</label><input id="wz-number" type="text" placeholder="رقمها من موقع مجلس الوزراء أو رقم داخلي" value="' + esc(d.complaint_number) + '"></div>' +
        '<div class="form-group"><label>المصدر *</label><select id="wz-source">' +
        SOURCES.map(function (s) { return '<option value="' + s + '"' + (d.source === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></div></div>' +
        '<div class="flex-row">' +
        '<div class="form-group"><label>تاريخ ورود الشكوى *</label><input id="wz-received" type="date" value="' + esc(d.received_date) + '"></div>' +
        '<div class="form-group"><label>اسم الشاكي *</label><input id="wz-name" type="text" placeholder="اسم المواطن الشاكي" value="' + esc(d.citizen_name) + '"></div></div>' +
        '<div class="form-group"><label>رقم تليفون الشاكي (اختياري)</label><input id="wz-phone" type="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx" value="' + esc(d.citizen_phone) + '"></div>';
    } else if (wiz.step === 2) {
      h += '<div class="form-group"><label>موضوع الشكوى *</label><input id="wz-subject" type="text" placeholder="موضوع الشكوى باختصار" value="' + esc(d.subject) + '"></div>' +
        '<div class="form-group"><label>تفاصيل الشكوى</label><textarea id="wz-details" rows="4" placeholder="تفاصيل ما ذكره الشاكي…">' + esc(d.details) + '</textarea></div>' +
        '<div class="form-group"><label>القسم / الجهة المعنية داخل الفرع</label><input id="wz-dept" type="text" placeholder="مثال: وحدة طب أسرة الدولي" value="' + esc(d.department) + '"></div>';
    } else {
      h += '<div class="flex-row">' +
        '<div class="form-group"><label>الحالة</label><select id="wz-status">' +
        STATUSES.map(function (s) { return '<option value="' + s + '"' + (d.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>ميعاد الرد</label><input id="wz-deadline" type="date" value="' + esc(d.deadline) + '"></div></div>' +
        '<div class="form-group"><label>الإجراء المتخذ (إن وُجد)</label><textarea id="wz-action" rows="2">' + esc(d.action_taken) + '</textarea></div>' +
        '<div class="form-group"><label>ملاحظات</label><textarea id="wz-notes" rows="2">' + esc(d.notes) + '</textarea></div>' +
        '<div class="banner info" style="margin-bottom:0">📌 <b>مراجعة سريعة قبل الحفظ:</b> الشكوى رقم <b dir="ltr">' + esc(d.complaint_number || '—') + '</b> — ' + esc(d.citizen_name || '—') + ' — ' + esc(d.subject || '—') + ' (' + esc(d.source || '') + ')</div>';
    }
    return h;
  }

  function wizardHtml() {
    if (!wiz) wiz = { step: 1, editingId: null, data: newWizardData() };
    var title = wiz.editingId ? 'تعديل شكوى' : 'تسجيل شكوى جديدة';
    var h = '<div class="card"><h3>' + title + ' — خطوة ' + wiz.step + ' من 3</h3>' +
      wizardStepsHtml() +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="wizard-body">' + wizardStepHtml() + '</div>' +
      '<div class="wizard-nav">';
    if (wiz.step > 1) h += '<button class="btn btn-ghost btn-back" id="btn-wiz-back">← رجوع</button>';
    if (wiz.step < 3) h += '<button class="btn btn-primary" id="btn-wiz-next">التالي ←</button>';
    else h += '<button class="btn btn-primary" id="btn-wiz-save">' + (wiz.editingId ? 'حفظ التعديلات' : 'حفظ الشكوى') + '</button>';
    h += '</div></div>';
    return h;
  }

  function readWizardStep() {
    var d = wiz.data;
    if (wiz.step === 1) {
      d.complaint_number = el('wz-number').value.trim();
      d.source = el('wz-source').value;
      d.received_date = el('wz-received').value;
      d.citizen_name = el('wz-name').value.trim();
      d.citizen_phone = el('wz-phone').value.trim() || '';
    } else if (wiz.step === 2) {
      d.subject = el('wz-subject').value.trim();
      d.details = el('wz-details').value.trim();
      d.department = el('wz-dept').value.trim();
    } else {
      d.status = el('wz-status').value;
      d.deadline = el('wz-deadline').value || '';
      d.action_taken = el('wz-action').value.trim();
      d.notes = el('wz-notes').value.trim();
    }
  }
  function validateWizardStep() {
    var d = wiz.data;
    if (wiz.step === 1) {
      if (!d.complaint_number) { showError('اكتب رقم الشكوى'); return false; }
      if (!d.received_date) { showError('اختر تاريخ ورود الشكوى'); return false; }
      if (!d.citizen_name) { showError('اكتب اسم الشاكي'); return false; }
    } else if (wiz.step === 2) {
      if (!d.subject) { showError('اكتب موضوع الشكوى'); return false; }
    }
    return true;
  }
  function wizardPayload() {
    var d = wiz.data;
    return {
      complaint_number: d.complaint_number, source: d.source, received_date: d.received_date,
      citizen_name: d.citizen_name, citizen_phone: d.citizen_phone || null,
      subject: d.subject, details: d.details || null, department: d.department || null,
      status: d.status, deadline: d.deadline || null,
      action_taken: d.action_taken || null, reply_text: undefined, notes: d.notes || null
    };
  }

  /* ---------------- Reply templates (formal Arabic) ---------------- */
  function buildReply(outcome, c, action, entity) {
    var salutation = 'السيد/ة ' + (c.citizen_name || 'المحترم/ة') + '،';
    var intro = 'تحية طيبة وبعد،';
    var ref = 'بالإشارة إلى الشكوى رقم ' + (c.complaint_number || '') +
      ' الواردة إلينا بتاريخ ' + fmtDate(c.received_date) +
      ' بشأن ' + (c.subject || '') + '،';
    var closing = 'ونؤكد لسيادتكم حرص الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر على تقديم أفضل خدمة للسادة المواطنين، وفي حال وجود أي استفسار آخر يسعدنا تواصلكم معنا.' +
      '\nوتفضلوا بقبول فائق الاحترام والتقدير،' +
      '\nإدارة الشكاوى' +
      '\nالهيئة العامة للتأمين الصحي الشامل — فرع الأقصر';
    var body = '';
    if (outcome === 'تم حل الشكوى لصالح الشاكي') {
      body = 'نتشرف بإفادة سيادتكم بأنه تم فحص الشكوى واتخاذ الإجراءات اللازمة، حيث ' + (action || 'تم بحث الموضوع والتواصل مع الجهات المعنية') + '، وتم حل الشكوى لصالحكم.';
    } else if (outcome === 'تم الفحص والتوضيح للشاكي') {
      body = 'نفيد سيادتكم بأنه تم فحص الشكوى بعناية، وتبين ما يلي: ' + (action || 'تم بحث الموضوع والتواصل مع الجهات المعنية، وسيتم موافاتكم بالتفاصيل عند الطلب') + '.';
    } else if (outcome === 'تم تحويل الشكوى لجهة أخرى') {
      body = 'نفيد سيادتكم بأنه تم تحويل الشكوى إلى ' + (entity || 'الجهة المختصة') + '، وهي الجهة المختصة ببحث هذا الموضوع، وسيتم موافاتكم بنتيجة الفحص فور ورودها إلينا.' +
        (action ? '\nوقد تم اتخاذ الإجراء التالي: ' + action + '.' : '');
    }
    return salutation + '\n' + intro + '\n' + ref + '\n' + body + '\n' + closing;
  }

  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }

  /* ---------------- Monthly report (Central Administration, Cairo) ---------------- */
  function reportHtml(data) {
    if (!reportMonth) reportMonth = monthStr();
    var m = reportMonth;
    var monthList = data.complaints.filter(function (c) {
      return (c.received_date || '').slice(0, 7) === m;
    });
    var bySource = {};
    SOURCES.forEach(function (s) { bySource[s] = 0; });
    var byStatus = {};
    STATUSES.forEach(function (s) { byStatus[s] = 0; });
    monthList.forEach(function (c) {
      if (bySource[c.source] != null) bySource[c.source]++;
      if (byStatus[c.status] != null) byStatus[c.status]++;
    });
    var resolved = (byStatus['تم الرد'] || 0) + (byStatus['مغلقة'] || 0);
    var pending = (byStatus['جديدة'] || 0) + (byStatus['قيد المعالجة'] || 0);
    var overdue = monthList.filter(isOverdue).length;

    var h = '<div class="card" id="report-card">' +
      '<div class="report-head">' +
      '<h3>تقرير الشكاوى الشهري — الإدارة المركزية بالقاهرة</h3>' +
      '<p>الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر — إدارة الشكاوى</p>' +
      '<p>شهر ' + fmtMonth(m) + '</p></div>' +
      '<div class="stat-grid">' +
      '<div class="stat"><b>' + monthList.length + '</b><span>إجمالي شكاوى الشهر</span></div>' +
      '<div class="stat ok-stat"><b>' + resolved + '</b><span>تم الرد عليها / مغلقة</span></div>' +
      '<div class="stat"><b>' + pending + '</b><span>قيد المعالجة / جديدة</span></div>' +
      '<div class="stat' + (overdue ? ' alert' : '') + '"><b>' + overdue + '</b><span>متأخرة عن ميعاد الرد</span></div>' +
      '</div>' +
      '<h4>حسب المصدر</h4>' +
      '<div class="stat-grid">' +
      SOURCES.map(function (s) { return '<div class="stat"><b>' + bySource[s] + '</b><span>' + s + '</span></div>'; }).join('') +
      '</div>' +
      '<h4>حسب الحالة</h4>' +
      '<div class="stat-grid">' +
      STATUSES.map(function (s) { return '<div class="stat"><b>' + byStatus[s] + '</b><span>' + s + '</span></div>'; }).join('') +
      '</div>' +
      '<h4>بيان الشكاوى (' + monthList.length + ')</h4>';
    if (!monthList.length) h += '<div class="empty">لا توجد شكاوى واردة في هذا الشهر</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>رقم الشكوى</th><th>الشاكي</th><th>الموضوع</th><th>المصدر</th><th>تاريخ الورود</th><th>الحالة</th></tr></thead><tbody>';
      monthList.forEach(function (c) {
        h += '<tr><td dir="ltr" style="text-align:right">' + esc(c.complaint_number) + '</td>' +
          '<td>' + esc(c.citizen_name) + '</td><td>' + esc(c.subject) + '</td>' +
          '<td>' + esc(c.source) + '</td><td>' + fmtDate(c.received_date) + '</td>' +
          '<td>' + esc(c.status) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '<p class="note" style="margin-top:14px">أُعد هذا التقرير من نظام متابعة الشكاوى — فرع الأقصر، بتاريخ ' + fmtDate(todayStr()) + '.</p>' +
      '</div>' +
      '<div class="card no-print"><h3>خيارات التقرير</h3>' +
      '<div class="flex-row"><div class="form-group"><label>الشهر</label><input id="rep-month" type="month" value="' + m + '"></div>' +
      '<div class="form-group" style="flex:0 0 auto;align-self:flex-end"><button class="btn btn-primary" id="btn-print-report" style="width:auto">🖨️ طباعة التقرير</button></div></div>' +
      '<p class="note">الطباعة تشمل التقرير فقط (الملخص وبيان الشكاوى)، دون أزرار أو قوائم الموقع.</p></div>';
    return h;
  }

  /* ---------------- Main render ---------------- */
  async function renderMain() {
    app.innerHTML = headerHtml() + modeBanner() + '<div class="loading">جاري تحميل البيانات…</div>';
    var data;
    try { data = await loadAll(); }
    catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تحميل البيانات: ' + esc(err.message) +
        '<br>تأكد من تنفيذ ملف supabase-schema.sql في Supabase، وأن مفاتيح config.js صحيحة.</div>';
      return;
    }
    var tabs = [['home', 'لوحة المتابعة'], ['complaints', 'الشكاوى'], ['new', 'تسجيل شكوى'], ['report', 'تقرير القاهرة']];
    var html = headerHtml() + modeBanner() + '<div class="tabs">';
    tabs.forEach(function (t) {
      html += '<button class="tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div><div id="tab-content"></div>';
    app.innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-tab');
        if (t === 'new' && !(wiz && wiz.editingId)) wiz = { step: 1, editingId: null, data: newWizardData() };
        tab = t; selectedId = null; renderMain();
      };
    });
    var content = el('tab-content');
    if (tab === 'home') content.innerHTML = homeHtml(data);
    else if (tab === 'complaints') content.innerHTML = complaintsHtml(data);
    else if (tab === 'new') content.innerHTML = wizardHtml();
    else if (tab === 'report') content.innerHTML = reportHtml(data);
    bindTabEvents(data, content);
  }

  /* ----- Tab events ----- */
  function bindTabEvents(data, content) {
    var f;
    if ((f = el('f-status'))) f.onchange = function () { filters.status = f.value; renderMain(); };
    if ((f = el('f-source'))) f.onchange = function () { filters.source = f.value; renderMain(); };
    if ((f = el('f-search'))) {
      var t = null;
      f.oninput = function () {
        if (t) clearTimeout(t);
        t = setTimeout(function () { filters.search = f.value; renderMain(); var nf = el('f-search'); if (nf) { nf.focus(); nf.setSelectionRange(nf.value.length, nf.value.length); } }, 400);
      };
    }
    if ((f = el('rep-month'))) f.onchange = function () { reportMonth = f.value; renderMain(); };
    var bp = el('btn-print-report');
    if (bp) bp.onclick = function () { window.print(); };

    var backBtn = el('btn-back-list');
    if (backBtn) backBtn.onclick = function () { selectedId = null; renderMain(); };

    Array.prototype.forEach.call(content.querySelectorAll('[data-act="open"]'), function (btn) {
      btn.onclick = function () { selectedId = btn.getAttribute('data-id'); renderMain(); };
    });

    /* --- Wizard nav --- */
    var bNext = el('btn-wiz-next');
    if (bNext) bNext.onclick = function () {
      readWizardStep();
      if (!validateWizardStep()) return;
      wiz.step++;
      renderMain();
    };
    var bBack = el('btn-wiz-back');
    if (bBack) bBack.onclick = function () {
      readWizardStep();
      wiz.step--;
      renderMain();
    };
    var bSaveWiz = el('btn-wiz-save');
    if (bSaveWiz) bSaveWiz.onclick = async function () {
      readWizardStep();
      if (!validateWizardStep()) return;
      bSaveWiz.disabled = true;
      try {
        var payload = wizardPayload();
        delete payload.reply_text;
        if (wiz.editingId) {
          await call(function () { return DB.updateComplaint(wiz.editingId, payload); });
          selectedId = wiz.editingId;
        } else {
          var created = await call(function () { return DB.createComplaint(payload); });
          selectedId = created.id;
        }
        wiz = null;
        tab = 'complaints';
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bSaveWiz.disabled = false; }
    };

    /* --- Detail: edit & delete --- */
    var bEdit = el('btn-edit-complaint');
    if (bEdit) bEdit.onclick = function () { openWizard(selectedId, data); renderMain(); };
    var bDel = el('btn-del-complaint');
    if (bDel) bDel.onclick = async function () {
      if (!window.confirm('حذف هذه الشكوى نهائيًا؟ لا يمكن التراجع.')) return;
      try {
        await call(function () { return DB.deleteComplaint(selectedId); });
        selectedId = null;
        renderMain();
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    };

    /* --- Reply builder --- */
    var outcomeSel = el('rp-outcome');
    if (outcomeSel) outcomeSel.onchange = function () {
      el('rp-entity-wrap').style.display = outcomeSel.value === 'تم تحويل الشكوى لجهة أخرى' ? '' : 'none';
    };
    var bGen = el('btn-gen-reply');
    if (bGen) bGen.onclick = function () {
      var c = findComplaint(data, selectedId);
      if (!c) return;
      var outcome = el('rp-outcome').value;
      var action = el('rp-action').value.trim();
      var entity = el('rp-entity').value.trim();
      el('rp-text').value = buildReply(outcome, c, action, entity);
    };
    var bCopy = el('btn-copy-reply');
    if (bCopy) bCopy.onclick = function () {
      var text = el('rp-text').value;
      if (!text.trim()) { var e = el('reply-error'); if (e) e.textContent = 'ولّد الرد أولًا ثم انسخه'; return; }
      copyText(text, function (ok) {
        var errEl = el('reply-error');
        if (errEl) { errEl.textContent = ok ? 'تم نسخ الرد — يمكنك لصقه في موقع مجلس الوزراء أو في رسالتك للشاكي' : 'تعذر النسخ التلقائي — حدّد النص يدويًا وانسخه'; errEl.style.color = ok ? '#7cc98a' : '#e57373'; }
      });
    };
    var bSaveReply = el('btn-save-reply');
    if (bSaveReply) bSaveReply.onclick = async function () {
      var text = el('rp-text').value.trim();
      if (!text) { var e2 = el('reply-error'); if (e2) e2.textContent = 'ولّد الرد أولًا ثم احفظه'; return; }
      var fields = {
        reply_text: text,
        action_taken: el('rp-action').value.trim() || null
      };
      if (el('rp-mark-replied').checked) {
        var c = findComplaint(data, selectedId);
        if (c && (c.status === 'جديدة' || c.status === 'قيد المعالجة')) fields.status = 'تم الرد';
      }
      bSaveReply.disabled = true;
      try {
        await call(function () { return DB.updateComplaint(selectedId, fields); });
        renderMain();
      } catch (err) { var e3 = el('reply-error'); if (e3) e3.textContent = 'حدث خطأ: ' + err.message; bSaveReply.disabled = false; }
    };
  }

  /* ---------------- Boot: no login — dashboard first ---------------- */
  async function init() {
    try {
      await loadAll();
      renderMain();
    } catch (err) {
      var msg = err && err.message ? err.message : String(err);
      var looksLikeMissingTables = /relation|does not exist|PGRST|schema cache|Could not find|permission denied/i.test(msg);
      if (useSupabase && looksLikeMissingTables) renderSetupRequired(msg);
      else {
        app.innerHTML = headerHtml() + '<div class="banner error">تعذر تشغيل النظام: ' + esc(msg) +
          '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
      }
    }
  }
  init();
})();
