/* ============================================================================
   «دفتري» — نظام إدارة المعلم لطلابه ومجموعاته
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - هوية أصلية (v1.9): أزرق سماوي + كحلي + كهرماني، أيقونة دفتر مفتوح وخلفية ورق مسطّر
   - كل معلم له حسابه الخاص، وكل سجل يحمل teacher_id — كل معلم يرى
     بياناته هو فقط.
   - كلمات السر: SHA-256 مملّح مكتوب بالكود نفسه (بدون crypto.subtle
     حتى يعمل في WebView الآيفون والسياقات غير الآمنة)
   - بدون مفاتيح Supabase يعمل "وضع تجريبي محلي" (localStorage)
     لاختبار الشاشات، مع تنبيه واضح.
   - الجداول تبدأ فارغة تمامًا — لا توجد أي بيانات وهمية.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------------- الهوية البصرية (v1.9) ---------------- */
  /* أيقونة دفتري: دفتر مفتوح مسطّر بعلامة صح كهرمانية */
  var LOGO_SVG = "<svg viewBox='0 0 48 48' fill='none' aria-hidden='true'><path d='M24 13c-4.5-3.2-10.5-4-17-2.6V37c6.5-1.4 12.5-.6 17 2.6 4.5-3.2 10.5-4 17-2.6V10.4C34.5 9 28.5 9.8 24 13Z' fill='#ffffff' stroke='#123a5c' stroke-width='2.6' stroke-linejoin='round'/><path d='M24 13v26.6' stroke='#123a5c' stroke-width='2.2'/><path d='M12 18.5c3-.5 5.8-.3 8.5.7M12 24c3-.5 5.8-.3 8.5.7M12 29.5c3-.5 5.8-.3 8.5.7' stroke='#7cc3ee' stroke-width='2.2' stroke-linecap='round'/><path d='M27.5 19.2c2.7-1 5.5-1.2 8.5-.7M27.5 24.7c2.7-1 5.5-1.2 8.5-.7' stroke='#7cc3ee' stroke-width='2.2' stroke-linecap='round'/><path d='m28.6 31.6 2.6 2.6 4.6-5' stroke='#f59e0b' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/></svg>";
  /* شعار MindSketch Agency (مضمّن base64 — الملفات الثنائية لا تُرفع مباشرة) */
  var MS_LOGO = 'data:image/jpeg;base64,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';
  function msBadgeHtml() {
    return '<span class="ms-badge"><img src="' + MS_LOGO + '" alt="MindSketch Agency"></span>';
  }
  (function () {
    var creditEl = document.querySelector('.credit');
    if (creditEl) creditEl.innerHTML = '<div class="credit-label">من تطوير</div>' + msBadgeHtml();
  })();

  /* ---------------- SHA-256 (Pure JS) ---------------- */
  var K256 = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256Hex(str) {
    var utf8 = unescape(encodeURIComponent(str));
    var bytes = [];
    for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var high = Math.floor(bitLen / 0x100000000), low = bitLen >>> 0;
    bytes.push((high >>> 24) & 255, (high >>> 16) & 255, (high >>> 8) & 255, high & 255,
               (low >>> 24) & 255, (low >>> 16) & 255, (low >>> 8) & 255, low & 255);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (var off = 0; off < bytes.length; off += 64) {
      var w = new Array(64);
      for (var t = 0; t < 16; t++)
        w[t] = (bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3];
      for (t = 16; t < 64; t++) {
        var s0 = rr(w[t - 15], 7) ^ rr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rr(w[t - 2], 17) ^ rr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K256[t] + w[t]) | 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function randomSalt() {
    var s = '';
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var arr = new Uint8Array(16);
        window.crypto.getRandomValues(arr);
        for (var i = 0; i < arr.length; i++) s += ('0' + arr[i].toString(16)).slice(-2);
        return s;
      }
    } catch (e) { /* fallback below */ }
    for (var j = 0; j < 32; j++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }
  function hashPassword(password, salt) { return sha256Hex(salt + ':' + password); }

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
  function storeDel(key) {
    try { localStorage.removeItem(key); } catch (e) {}
    delete memStore[key];
  }

  /* ---------------- Config & mode ---------------- */
  var cfg = (window.DAFTARI_CONFIG || {});
  var SUPABASE_URL = (cfg.SUPABASE_URL || '').trim();
  var SUPABASE_KEY = (cfg.SUPABASE_ANON_KEY || '').trim();
  var useSupabase = !!(SUPABASE_URL && SUPABASE_KEY && window.supabase && window.supabase.createClient);
  var sb = null;
  if (useSupabase) {
    try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); }
    catch (e) { useSupabase = false; }
  }

  /* ---------------- Data layer ---------------- */
  function newId() { return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }
  function nowIso() { return new Date().toISOString(); }

  /* --- Local mock (وضع تجريبي محلي) --- */
  var LOCAL_KEY = 'daftari_local_v1';
  function localLoad() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { teachers: [], groups: [], students: [], attendance: [], exams: [], grades: [], payments: [], ledger: [] };
  }
  function localSave(data) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); } catch (e) { memStore[LOCAL_KEY] = JSON.stringify(data); }
  }
  var LocalDB = {
    mode: 'local',
    getTeacherByPhone: function (phone) {
      var d = localLoad();
      for (var i = 0; i < d.teachers.length; i++) if (d.teachers[i].phone === phone) return d.teachers[i];
      return null;
    },
    getTeacher: function (id) {
      var d = localLoad();
      for (var i = 0; i < d.teachers.length; i++) if (d.teachers[i].id === id) return d.teachers[i];
      return null;
    },
    createTeacher: function (t) { var d = localLoad(); t.id = newId(); t.created_at = nowIso(); d.teachers.push(t); localSave(d); return t; },
    updateTeacher: function (id, f) { return localUpd('teachers', id, f); },
    listTeachers: function () { return localLoad().teachers.slice(); },
    listLedger: function (tid, month) {
      return localLoad().ledger.filter(function (l) {
        return l.teacher_id === tid && (!month || l.month === month);
      });
    },
    createLedger: function (l) { var d = localLoad(); l.id = newId(); l.created_at = nowIso(); d.ledger.push(l); localSave(d); return l; },
    deleteLedger: function (id) { var d = localLoad(); d.ledger = d.ledger.filter(function (x) { return x.id !== id; }); localSave(d); },
    listGroups: function (tid) { return localLoad().groups.filter(function (g) { return g.teacher_id === tid; }); },
    createGroup: function (g) { var d = localLoad(); g.id = newId(); g.created_at = nowIso(); d.groups.push(g); localSave(d); return g; },
    updateGroup: function (id, f) { return localUpd('groups', id, f); },
    deleteGroup: function (id) { var d = localLoad(); d.groups = d.groups.filter(function (x) { return x.id !== id; }); localSave(d); },
    listStudents: function (tid) { return localLoad().students.filter(function (s) { return s.teacher_id === tid; }); },
    createStudent: function (s) { var d = localLoad(); s.id = newId(); s.created_at = nowIso(); d.students.push(s); localSave(d); return s; },
    updateStudent: function (id, f) { return localUpd('students', id, f); },
    deleteStudent: function (id) { var d = localLoad(); d.students = d.students.filter(function (x) { return x.id !== id; }); localSave(d); },
    listAttendance: function (tid, groupId, date) {
      return localLoad().attendance.filter(function (a) {
        return a.teacher_id === tid && (!groupId || a.group_id === groupId) && (!date || a.att_date === date);
      });
    },
    saveAttendance: function (rows) {
      var d = localLoad();
      rows.forEach(function (r) {
        var found = null;
        for (var i = 0; i < d.attendance.length; i++) {
          var a = d.attendance[i];
          if (a.group_id === r.group_id && a.student_id === r.student_id && a.att_date === r.att_date) { found = a; break; }
        }
        if (found) found.status = r.status;
        else { r.id = newId(); r.created_at = nowIso(); d.attendance.push(r); }
      });
      localSave(d);
    },
    listExams: function (tid) { return localLoad().exams.filter(function (e) { return e.teacher_id === tid; }); },
    createExam: function (e) { var d = localLoad(); e.id = newId(); e.created_at = nowIso(); d.exams.push(e); localSave(d); return e; },
    deleteExam: function (id) {
      var d = localLoad();
      d.exams = d.exams.filter(function (x) { return x.id !== id; });
      d.grades = d.grades.filter(function (x) { return x.exam_id !== id; });
      localSave(d);
    },
    listGrades: function (examId) { return localLoad().grades.filter(function (g) { return g.exam_id === examId; }); },
    listGradesByTeacher: function (tid) { return localLoad().grades.filter(function (g) { return g.teacher_id === tid; }); },
    saveGrades: function (rows) {
      var d = localLoad();
      rows.forEach(function (r) {
        var found = null;
        for (var i = 0; i < d.grades.length; i++) {
          var g = d.grades[i];
          if (g.exam_id === r.exam_id && g.student_id === r.student_id) { found = g; break; }
        }
        if (found) found.mark = r.mark;
        else { r.id = newId(); r.created_at = nowIso(); d.grades.push(r); }
      });
      localSave(d);
    },
    listPayments: function (tid, month) {
      return localLoad().payments.filter(function (p) {
        return p.teacher_id === tid && (!month || p.month === month);
      });
    },
    savePayment: function (row) {
      var d = localLoad();
      var found = null;
      for (var i = 0; i < d.payments.length; i++) {
        var p = d.payments[i];
        if (p.student_id === row.student_id && p.month === row.month) { found = p; break; }
      }
      if (found) { found.amount = row.amount; found.paid = row.paid; found.paid_date = row.paid_date; }
      else { row.id = newId(); row.created_at = nowIso(); d.payments.push(row); }
      localSave(d);
    }
  };
  function localUpd(coll, id, f) {
    var d = localLoad();
    for (var i = 0; i < d[coll].length; i++) if (d[coll][i].id === id) {
      for (var k in f) d[coll][i][k] = f[k];
      localSave(d); return d[coll][i];
    }
    return null;
  }

  /* --- Supabase adapter (same interface, async) --- */
  function sbRow(table) { return sb.from(table); }
  function sbErr(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  var SupaDB = {
    mode: 'supabase',
    getTeacherByPhone: async function (phone) {
      var r = await sbRow('daftari_teachers').select('*').eq('phone', phone).limit(1).maybeSingle();
      return sbErr(r);
    },
    getTeacher: async function (id) {
      var r = await sbRow('daftari_teachers').select('*').eq('id', id).limit(1).maybeSingle();
      return sbErr(r);
    },
    createTeacher: async function (t) {
      var r = await sbRow('daftari_teachers').insert(t).select().single();
      return sbErr(r);
    },
    updateTeacher: async function (id, f) {
      var r = await sbRow('daftari_teachers').update(f).eq('id', id).select().single();
      return sbErr(r);
    },
    listTeachers: async function () {
      var r = await sbRow('daftari_teachers').select('*').order('created_at', { ascending: true });
      return sbErr(r);
    },
    listLedger: async function (tid, month) {
      var q = sbRow('daftari_ledger').select('*').eq('teacher_id', tid).order('entry_date', { ascending: false });
      if (month) q = q.eq('month', month);
      var r = await q;
      return sbErr(r);
    },
    createLedger: async function (l) {
      var r = await sbRow('daftari_ledger').insert(l).select().single();
      return sbErr(r);
    },
    deleteLedger: async function (id) {
      var r = await sbRow('daftari_ledger').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listGroups: async function (tid) {
      var r = await sbRow('daftari_groups').select('*').eq('teacher_id', tid).order('created_at', { ascending: true });
      return sbErr(r);
    },
    createGroup: async function (g) {
      try {
        var r = await sbRow('daftari_groups').insert(g).select().single();
        return sbErr(r);
      } catch (err) {
        /* لو عمود المواعيد (slots) لسه متضفش (جداول قديمة)، احفظ من غيره */
        if (g.slots && /column|slots/i.test(err.message || '')) {
          delete g.slots;
          var r2 = await sbRow('daftari_groups').insert(g).select().single();
          return sbErr(r2);
        }
        throw err;
      }
    },
    updateGroup: async function (id, f) {
      try {
        var r = await sbRow('daftari_groups').update(f).eq('id', id).select().single();
        return sbErr(r);
      } catch (err) {
        if (f.slots && /column|slots/i.test(err.message || '')) {
          delete f.slots;
          var r2 = await sbRow('daftari_groups').update(f).eq('id', id).select().single();
          return sbErr(r2);
        }
        throw err;
      }
    },
    deleteGroup: async function (id) {
      var r = await sbRow('daftari_groups').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listStudents: async function (tid) {
      var r = await sbRow('daftari_students').select('*').eq('teacher_id', tid).order('created_at', { ascending: true });
      return sbErr(r);
    },
    createStudent: async function (s) {
      try {
        var r = await sbRow('daftari_students').insert(s).select().single();
        return sbErr(r);
      } catch (err) {
        /* لو أعمدة التفاصيل الإضافية (school/grade/opening_balance) لسه متضافتش، احفظ من غيرها */
        if (/column|school|grade|opening_balance/i.test(err.message || '')) {
          delete s.school; delete s.grade; delete s.opening_balance;
          var r2 = await sbRow('daftari_students').insert(s).select().single();
          return sbErr(r2);
        }
        throw err;
      }
    },
    updateStudent: async function (id, f) {
      try {
        var r = await sbRow('daftari_students').update(f).eq('id', id).select().single();
        return sbErr(r);
      } catch (err) {
        if (/column|school|grade|opening_balance/i.test(err.message || '')) {
          delete f.school; delete f.grade; delete f.opening_balance;
          var r2 = await sbRow('daftari_students').update(f).eq('id', id).select().single();
          return sbErr(r2);
        }
        throw err;
      }
    },
    deleteStudent: async function (id) {
      var r = await sbRow('daftari_students').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listAttendance: async function (tid, groupId, date) {
      var q = sbRow('daftari_attendance').select('*').eq('teacher_id', tid);
      if (groupId) q = q.eq('group_id', groupId);
      if (date) q = q.eq('att_date', date);
      var r = await q;
      return sbErr(r);
    },
    saveAttendance: async function (rows) {
      var r = await sbRow('daftari_attendance').upsert(rows, { onConflict: 'group_id,student_id,att_date' });
      if (r.error) throw new Error(r.error.message);
    },
    listExams: async function (tid) {
      var r = await sbRow('daftari_exams').select('*').eq('teacher_id', tid).order('created_at', { ascending: false });
      return sbErr(r);
    },
    createExam: async function (e) {
      var r = await sbRow('daftari_exams').insert(e).select().single();
      return sbErr(r);
    },
    deleteExam: async function (id) {
      var r = await sbRow('daftari_exams').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
      var g = await sbRow('daftari_grades').delete().eq('exam_id', id);
      if (g.error) throw new Error(g.error.message);
    },
    listGrades: async function (examId) {
      var r = await sbRow('daftari_grades').select('*').eq('exam_id', examId);
      return sbErr(r);
    },
    listGradesByTeacher: async function (tid) {
      var r = await sbRow('daftari_grades').select('*').eq('teacher_id', tid);
      return sbErr(r);
    },
    saveGrades: async function (rows) {
      var r = await sbRow('daftari_grades').upsert(rows, { onConflict: 'exam_id,student_id' });
      if (r.error) throw new Error(r.error.message);
    },
    listPayments: async function (tid, month) {
      var q = sbRow('daftari_payments').select('*').eq('teacher_id', tid);
      if (month) q = q.eq('month', month);
      var r = await q;
      return sbErr(r);
    },
    savePayment: async function (row) {
      var r = await sbRow('daftari_payments').upsert(row, { onConflict: 'student_id,month' });
      if (r.error) throw new Error(r.error.message);
    }
  };

  var DB = useSupabase ? SupaDB : LocalDB;
  function call(fn) { var v = fn(); return (v && typeof v.then === 'function') ? v : Promise.resolve(v); }

  /* ---------------- App state ---------------- */
  var teacher = null; /* { id, name, phone } */
  var tab = 'home';
  var SESSION_KEY = 'daftari_session_v1';
  var WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  /* ترتيب الأسبوع للعرض: السبت ← الجمعة */
  var WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
  var ATT_STATUSES = ['حاضر', 'غائب', 'متأخر'];
  var data = { groups: [], students: [], attendance: [], exams: [], grades: [], payments: [], ledger: [] };
  var ui = {
    groupFilter: '', studentSearch: '', studentGroup: '',
    attGroup: '', attDate: '', attMarks: {},
    examGroup: '', examId: '', gradeMarks: {},
    reportStudent: '', reportMonth: '', payMonth: '', payOnlyUnpaid: false,
    msgStudent: '', msgKind: 'غياب',
    sheetGroup: '', searchQuery: '',
    qrOpen: false, qrScanGroup: '', qrStudentId: '',
    reportGroup: '', reportRecent30: false,
    ledgerMonth: '', ledgerKind: 'توريد',
    slotsOpen: false, formSlots: '',
    groupDraft: null,
    settingsName: '', settingsPhone: '', subjectsDraft: [],
    menuSettingsOpen: false
  };
  var slotsDraft = null; /* مصفوفة 7 أيام أثناء تحرير مواعيد مجموعة */
  var adminTeachers = null; /* كل المعلمين — تتحمّل للأدمن بس (شاشة طلبات التفعيل) */

  /* ---------------- Helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(id) { return document.getElementById(id); }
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
  function fmtMoney(n) {
    var v = parseFloat(n || 0);
    return (Math.round(v * 100) / 100) + ' ج.م';
  }
  function groupById(id) {
    for (var i = 0; i < data.groups.length; i++) if (data.groups[i].id === id) return data.groups[i];
    return null;
  }
  /* ---------- مواعيد المجموعة الأسبوعية (slots) ---------- */
  function blankSlots() {
    return WEEK_ORDER.map(function (di) { return { day: WEEKDAYS[di], on: false, from: '', to: '' }; });
  }
  function parseSlots(g) {
    if (!g) return [];
    try {
      var raw = g.slots;
      if (raw) {
        var s = (typeof raw === 'string') ? JSON.parse(raw) : raw;
        if (Array.isArray(s) && s.length) return s;
      }
    } catch (e) { /* fall through to legacy */ }
    var days = (g.days || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    return days.map(function (d) { return { day: d, on: true, from: g.session_time || '', to: '' }; });
  }
  function slotsText(g) {
    var on = parseSlots(g).filter(function (s) { return s.on; });
    if (!on.length) return (g.days || '') + ((g.days && g.session_time) ? ' • ' : '') + (g.session_time || '');
    return on.map(function (s) { return s.day + (s.from ? ' ' + s.from + (s.to ? '–' + s.to : '') : ''); }).join('، ');
  }
  function groupSessionsOn(dayIdx) {
    /* حصص يوم معيّن (dayIdx = getDay) من كل المجموعات */
    var dayName = WEEKDAYS[dayIdx];
    var out = [];
    data.groups.forEach(function (g) {
      parseSlots(g).forEach(function (s) {
        if (s.on && s.day === dayName) out.push({ g: g, slot: s });
      });
    });
    return out;
  }
  /* ---------- الإشعارات (تُبنى من البيانات — حالة القراءة محلية فقط) ---------- */
  var READ_ALERTS_KEY = 'daftari_read_alerts_v1';
  function readAlertIds() {
    try { var raw = storeGet(READ_ALERTS_KEY); return raw ? JSON.parse(raw) : []; } catch (e) { return []; }
  }
  function buildAlerts() {
    var list = [];
    var m = monthStr();
    unpaidStudents().forEach(function (x) {
      list.push({ id: 'unpaid:' + x.s.id + ':' + m, kind: 'unpaid', title: 'اشتراك متأخر', body: x.s.name + ' — عليه اشتراك ' + fmtMonth(m) + ' (' + fmtMoney(x.fee) + ')', studentId: x.s.id });
    });
    var today = todayStr();
    data.attendance.forEach(function (a) {
      if (a.att_date === today && a.status === 'غائب') {
        var s = studentById(a.student_id);
        if (s) list.push({ id: 'absent:' + s.id + ':' + today, kind: 'absent', title: 'غياب اليوم', body: s.name + ' تغيّب عن حصة اليوم', studentId: s.id });
      }
    });
    data.students.forEach(function (s) {
      var pct = attendancePct(s.id);
      if (pct !== null && pct < 70) list.push({ id: 'lowatt:' + s.id, kind: 'lowatt', title: 'حضور منخفض', body: s.name + ' — نسبة حضوره ' + pct + '٪', studentId: s.id });
    });
    return list;
  }
  function unreadAlertsCount() {
    var read = readAlertIds();
    var n = 0;
    buildAlerts().forEach(function (a) { if (read.indexOf(a.id) === -1) n++; });
    return n;
  }
  function openingBalanceOf(s) { return parseFloat((s && s.opening_balance) || 0) || 0; }
  function studentById(id) {
    for (var i = 0; i < data.students.length; i++) if (data.students[i].id === id) return data.students[i];
    return null;
  }
  function examById(id) {
    for (var i = 0; i < data.exams.length; i++) if (data.exams[i].id === id) return data.exams[i];
    return null;
  }
  function attendancePct(studentId) {
    var rows = data.attendance.filter(function (a) { return a.student_id === studentId; });
    if (!rows.length) return null;
    var present = rows.filter(function (a) { return a.status === 'حاضر' || a.status === 'متأخر'; }).length;
    return Math.round(present / rows.length * 100);
  }
  function waLink(phone, text) {
    var digits = String(phone || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.charAt(0) === '0') digits = '20' + digits.slice(1);
    else if (digits.slice(0, 2) !== '20' && digits.length === 10) digits = '20' + digits;
    return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text);
  }
  function copyText(text, cb) {
    function done(ok) { if (cb) cb(ok); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        return;
      }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(ok);
    } catch (e) { done(false); }
  }
  /* Toast: small confirmation that slides in from the bottom and fades out.
     Lives on <body> (not #app) so it survives innerHTML re-renders. */
  var toastTimer = null;
  function showToast(msg) {
    var t = document.getElementById('daftari-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'daftari-toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  async function loadAll() {
    var tid = teacher.id;
    data.groups = await call(function () { return DB.listGroups(tid); });
    data.students = await call(function () { return DB.listStudents(tid); });
    data.attendance = await call(function () { return DB.listAttendance(tid); });
    data.exams = await call(function () { return DB.listExams(tid); });
    data.grades = await call(function () { return DB.listGradesByTeacher(tid); });
    data.payments = await call(function () { return DB.listPayments(tid); });
    try { data.ledger = await call(function () { return DB.listLedger(tid); }); }
    catch (e) { data.ledger = []; /* جدول الحسابات لسه متعملش — نفّذ migrate-ledger.sql */ }
    /* الأدمن بس: قائمة كل المعلمين لشاشة «طلبات التفعيل» وعدّاد الطلبات */
    if (teacher.is_admin) {
      try { adminTeachers = await call(function () { return DB.listTeachers(); }); }
      catch (e) { adminTeachers = adminTeachers || []; }
    } else adminTeachers = null;
  }
  /* ---------- تفعيل الحسابات (v1.8) ---------- */
  /* status فاضية/غير موجودة (عمود التفعيل لسه متضفش) = حساب شغال زي قبل كده */
  function isPendingTeacher(t) { return !!t && t.status === 'pending'; }
  function isAdminTeacher() { return !!(teacher && teacher.is_admin); }
  function pendingTeachersCount() {
    if (!adminTeachers) return 0;
    return adminTeachers.filter(function (t) { return isPendingTeacher(t); }).length;
  }

  /* ---------------- Auth ---------------- */
  var app = document.getElementById('app');
  var authMode = 'login'; /* login | signup */


  /* ---------------- Landing page (public front door, v1.4) ---------------- */
  function renderLanding() {
    var feats = [
      ['🎓', 'الطلاب والمجموعات', 'سجّل طلابك وقسّمهم على مجموعات ومستويات، وبيانات كل طالب قدامك في أي وقت.'],
      ['✅', 'الحضور والغياب', 'حضّر حصتك في ثواني — يدوي أو بمسح كود QR — وسجل كل طالب محفوظ.'],
      ['📝', 'الامتحانات والدرجات', 'سجّل درجات كل امتحان، واعرف نسبة كل طالب وأوائل كل مجموعة.'],
      ['🗓️', 'مواعيدي', 'جدول حصصك الأسبوعي مرتب، وميعاد كل مجموعة محفوظ.'],
      ['📊', 'التقارير', 'تقرير كامل لكل طالب بالحضور والدرجات، جاهز للطباعة.'],
      ['💬', 'أولياء الأمور', 'رسائل واتساب جاهزة عن الغياب والدرجات والاشتراكات.'],
      ['🧾', 'الحسابات', 'تابع توريداتك ومصاريفك شهر بشهر، واعرف مين دفع ومين لسه.'],
      ['✨', 'مساعدي', 'إجابات سريعة من بياناتك: عدد طلابك، حصص النهارده، ومين متأخر في الدفع.']
    ];
    var benefits = [
      ['⏱️', 'وفّر وقتك', 'بدل الدفاتر والورق المبعثر، كل شغلك متسجل ومرتب في مكان واحد.'],
      ['💰', 'متابعة المدفوعات من غير نسيان', 'اعرف كل شهر مين دفع الاشتراك ومين لسه، والمحصّل كام.'],
      ['📄', 'تقارير جاهزة لأولياء الأمور', 'حضور ودرجات كل طالب في تقرير واحد تقدر تطبعه أو تبعته.'],
      ['📱', 'كل حاجة من موبايلك', 'افتح دفتري من أي موبايل أو كمبيوتر، وبياناتك محفوظة في حسابك.']
    ];
    var h = '<div class="landing">' +
      '<div class="land-nav"><div class="topbar-brand"><span class="topbar-mark">' + LOGO_SVG + '</span><span>دفتري</span></div>' +
      '<button class="btn btn-ghost btn-sm" id="land-login-top">تسجيل الدخول</button></div>' +
      '<div class="land-hero"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<h1>دفتري — شغل التدريس كله في مكان واحد</h1>' +
      '<p>دفتري مساعدك في إدارة طلابك ومجموعاتك: الحضور والغياب، الامتحانات والدرجات، مواعيد الحصص، ' +
      'التقارير، رسائل أولياء الأمور، ومتابعة الاشتراكات والحسابات — كل ده من موبايلك، ومن غير ورق ولا دفاتر.</p>' +
      '<div class="land-cta"><button class="btn btn-primary" id="land-signup">ابدأ دلوقتي</button>' +
      '<button class="btn btn-ghost" id="land-login">تسجيل الدخول</button></div></div>' +
      '<div class="land-section"><h2>كل اللي محتاجه في يومك</h2><div class="land-grid">';
    feats.forEach(function (f) {
      h += '<div class="land-card"><div class="ic">' + f[0] + '</div><div class="t">' + f[1] + '</div><div class="s">' + f[2] + '</div></div>';
    });
    h += '</div></div><div class="land-section"><h2>بيفيدك في إيه؟</h2><div class="land-benefits">';
    benefits.forEach(function (b) {
      h += '<div class="land-benefit"><div class="ic">' + b[0] + '</div><div><div class="t">' + b[1] + '</div><div class="s">' + b[2] + '</div></div></div>';
    });
    h += '</div></div>' +
      '<div class="land-final"><h2>جاهز ترتّب شغلك؟</h2>' +
      '<div class="land-cta"><button class="btn btn-primary" id="land-signup-2">ابدأ دلوقتي</button>' +
      '<button class="btn btn-ghost" id="land-login-2">عندي حساب — تسجيل الدخول</button></div></div>' +
      '<div class="land-brand"><div class="credit-label">من تطوير</div>' + msBadgeHtml() + '</div>' +
      '</div>';
    app.innerHTML = h;
    var go = function (mode) { authMode = mode; renderAuth(); window.scrollTo(0, 0); };
    el('land-signup').onclick = function () { go('signup'); };
    el('land-signup-2').onclick = function () { go('signup'); };
    el('land-login').onclick = function () { go('login'); };
    el('land-login-2').onclick = function () { go('login'); };
    el('land-login-top').onclick = function () { go('login'); };
  }

  /* ---------------- Desktop sidebar (v1.4, wide screens only) ---------------- */
  var SIDE_GROUPS = [
    ['الشغل اليومي', [['home', '🏠', 'الرئيسية'], ['attendance', '✅', 'الحضور والغياب'], ['exams', '📝', 'الامتحانات'], ['payments', '💰', 'المدفوعات']]],
    ['الطلاب والبيانات', [['students', '🎓', 'الطلاب'], ['levels', '📚', 'المستويات والمجموعات'], ['schedule', '🗓️', 'مواعيدي'], ['sheets', '📄', 'الشيتات']]],
    ['المتابعة', [['tops', '🏆', 'الأوائل'], ['reports', '📊', 'التقارير'], ['messages', '💬', 'أولياء الأمور'], ['ledger', '🧾', 'الحسابات']]]
  ];
  function sidebarHtml() {
    var initial = (teacher.name || '؟').trim().charAt(0);
    var h = '<aside class="sidebar">' +
      '<div class="side-profile"><div class="side-avatar">' + esc(initial) + '</div>' +
      '<div><div class="side-name">' + esc(teacher.name) + '</div><div class="side-role">معلم</div></div></div>';
    SIDE_GROUPS.forEach(function (g) {
      h += '<div class="side-group">' + g[0] + '</div>';
      g[1].forEach(function (it) {
        h += '<button class="side-item' + (tab === it[0] ? ' active' : '') + '" data-goto-tab="' + it[0] + '">' +
          '<span class="ic">' + it[1] + '</span><span>' + it[2] + '</span></button>';
      });
    });
    if (isAdminTeacher()) {
      h += '<div class="side-group">الإدارة</div>' +
        '<button class="side-item' + (tab === 'admin' ? ' active' : '') + '" data-goto-tab="admin">' +
        '<span class="ic">🛡️</span><span>طلبات التفعيل' +
        (pendingTeachersCount() ? ' (' + pendingTeachersCount() + ')' : '') + '</span></button>';
    }
    h += '<div class="side-logout"><button class="side-item" id="btn-logout-side"><span class="ic">↩️</span><span>تسجيل الخروج</span></button></div></aside>';
    return h;
  }

  function renderAuth() {
    var isLogin = authMode === 'login';
    app.innerHTML =
      '<div class="auth-wrap"><div class="auth-card">' +
      '<div class="brand"><div class="brand-mark">' + LOGO_SVG + '</div></div>' +
      '<h2>دفتري</h2>' +
      '<p class="sub">دفتر المعلم — طلابك ومجموعاتك وحضورك ودرجاتك في مكان واحد</p>' +
      (useSupabase ? '' : '<div class="banner warn">وضع تجريبي محلي: البيانات على جهازك فقط حتى تُنفَّذ جداول Supabase.</div>') +
      '<div class="field"><label>الاسم' + (isLogin ? '' : ' الكامل') + '</label>' +
      (isLogin ? '' : '<input id="au-name" type="text" placeholder="مثال: أحمد محمد">') +
      '</div>' +
      '<div class="field"><label>رقم الموبايل</label><input id="au-phone" type="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></div>' +
      (isLogin ? '' : '<div class="field"><label>الإيميل (اختياري — لاستعادة كلمة السر لاحقًا)</label><input id="au-email" type="email" dir="ltr" style="text-align:right" placeholder="example@mail.com"></div>') +
      '<div class="field"><label>كلمة السر</label><input id="au-pass" type="password" placeholder="6 أحرف على الأقل"></div>' +
      (isLogin ? '' : '<div class="field"><label>تأكيد كلمة السر</label><input id="au-pass2" type="password" placeholder="أعد كتابة كلمة السر"></div>') +
      '<div class="form-error" id="au-error"></div>' +
      '<button class="btn btn-primary btn-block" id="au-submit">' + (isLogin ? 'دخول' : 'إنشاء حسابي') + '</button>' +
      '<p style="text-align:center;margin:14px 0 0;font-size:14px;color:var(--muted)">' +
      (isLogin ? 'معندكش حساب؟ ' : 'عندك حساب؟ ') +
      '<button class="link-btn" id="au-switch">' + (isLogin ? 'سجّل حساب جديد' : 'سجّل دخولك') + '</button></p>' +
      '<p style="text-align:center;margin:10px 0 0"><button class="link-btn" id="au-back">← الصفحة الرئيسية</button></p>' +
      '</div></div>';
    el('au-switch').onclick = function () { authMode = isLogin ? 'signup' : 'login'; renderAuth(); };
    el('au-back').onclick = function () { renderLanding(); };
    el('au-submit').onclick = function () { authMode === 'login' ? doLogin() : doSignup(); };
    el('au-pass').onkeydown = function (e) { if (e.key === 'Enter') el('au-submit').click(); };
  }
  function authErr(msg) { var e = el('au-error'); if (e) e.textContent = msg; }

  async function doLogin() {
    var phone = el('au-phone').value.trim();
    var pass = el('au-pass').value;
    if (!phone || !pass) { authErr('اكتب رقم الموبايل وكلمة السر'); return; }
    el('au-submit').disabled = true;
    try {
      var t = await call(function () { return DB.getTeacherByPhone(phone); });
      if (!t) { authErr('لا يوجد حساب بهذا الرقم — سجّل حساب جديد'); el('au-submit').disabled = false; return; }
      if (hashPassword(pass, t.salt) !== t.password_hash) { authErr('كلمة السر غير صحيحة'); el('au-submit').disabled = false; return; }
      setSession(t);
      if (isPendingTeacher(t)) { renderPending(); return; }
      await loadAll();
      renderMain();
    } catch (err) { authErr('حدث خطأ: ' + err.message); el('au-submit').disabled = false; }
  }
  async function doSignup() {
    var name = el('au-name').value.trim();
    var phone = el('au-phone').value.trim();
    var pass = el('au-pass').value;
    var pass2 = el('au-pass2').value;
    if (!name || !phone || !pass) { authErr('املأ كل الحقول'); return; }
    if (pass.length < 6) { authErr('كلمة السر 6 أحرف على الأقل'); return; }
    if (pass !== pass2) { authErr('تأكيد كلمة السر غير مطابق'); return; }
    el('au-submit').disabled = true;
    try {
      var existing = await call(function () { return DB.getTeacherByPhone(phone); });
      if (existing) { authErr('هذا الرقم مسجل بالفعل — سجّل دخولك'); el('au-submit').disabled = false; return; }
      var salt = randomSalt();
      /* حساب جديد = قيد المراجعة لحد ما الأدمن يفعّله (v1.8) */
      var rec = { name: name, phone: phone, salt: salt, password_hash: hashPassword(pass, salt), status: 'pending' };
      var emailEl = el('au-email');
      if (emailEl && emailEl.value.trim()) rec.email = emailEl.value.trim();
      var t = null;
      var attempts = 0;
      while (!t) {
        try {
          t = await call(function () { return DB.createTeacher(rec); });
        } catch (err0) {
          /* أعمدة لسه متضافتش في جداول قديمة (email / status) — سجّل من غيرها */
          var m0 = err0.message || '';
          if (/email/i.test(m0) && rec.email) delete rec.email;
          else if (/status/i.test(m0) && rec.status) delete rec.status;
          else throw err0;
          if (++attempts > 3) throw err0;
        }
      }
      setSession(t);
      if (isPendingTeacher(t)) { renderPending(); return; }
      await loadAll();
      renderMain();
    } catch (err) { authErr('حدث خطأ: ' + err.message); el('au-submit').disabled = false; }
  }
  function setSession(t) {
    teacher = {
      id: t.id, name: t.name, phone: t.phone, email: t.email || '', subjects: t.subjects || '',
      status: t.status || '', is_admin: !!t.is_admin
    };
    storeSet(SESSION_KEY, JSON.stringify(teacher));
  }
  function clearSession() {
    teacher = null;
    adminTeachers = null;
    storeDel(SESSION_KEY);
  }
  /* شاشة «قيد المراجعة» — حساب جديد لسه الأدمن مفعّلوش (v1.8) */
  function renderPending() {
    app.innerHTML =
      '<div class="auth-wrap"><div class="auth-card" style="text-align:center">' +
      '<div class="brand"><div class="brand-mark">' + LOGO_SVG + '</div></div>' +
      '<h2>تم استلام طلبك ✓</h2>' +
      '<p class="sub">أهلاً ' + esc(teacher ? teacher.name : '') + ' — حسابك قيد المراجعة وهيتم تفعيله قريبًا.<br>' +
      'أول ما يتفعّل هتقدر تدخل على طول بنفس رقم الموبايل وكلمة السر.</p>' +
      '<button class="btn btn-ghost btn-block" id="btn-pending-logout">تسجيل الخروج</button>' +
      '</div></div>';
    el('btn-pending-logout').onclick = function () { clearSession(); renderLanding(); };
    window.scrollTo(0, 0);
  }

  /* ---------------- Setup required ---------------- */
  function renderSetupRequired(errMsg) {
    app.innerHTML =
      '<div class="header"><div class="brand"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<div><h1>دفتري</h1><p>دفتر المعلم — طلابك ومجموعاتك وحضورك ودرجاتك في مكان واحد</p></div></div></div>' +
      '<div class="view"><div class="card"><h3>⚙️ خطوة إعداد واحدة متبقية</h3>' +
      '<p>الجداول لسه متعملتش في قاعدة البيانات. نفّذ ملف <b>supabase-schema.sql</b> مرة واحدة:</p>' +
      '<p class="note">1. افتح لوحة تحكم مشروع Supabase<br>2. من الشمال <b>SQL Editor</b> ← <b>New query</b><br>' +
      '3. افتح ملف <b>supabase-schema.sql</b> من مجلد النظام، انسخ كل محتواه والصقه في المحرر<br>4. اضغط <b>Run</b> — ثم أعد تحميل هذه الصفحة</p>' +
      (errMsg ? '<p class="note">تفاصيل الخطأ: ' + esc(errMsg) + '</p>' : '') +
      '<button class="btn btn-primary" id="btn-retry-setup">إعادة المحاولة بعد تنفيذ الملف</button></div></div>';
    el('btn-retry-setup').onclick = function () { window.location.reload(); };
  }

  /* ---------------- Rendering: shell ---------------- */
  var TABS = [
    ['home', 'لوحة المتابعة'],
    ['groups', 'المجموعات'],
    ['students', 'الطلاب'],
    ['attendance', 'الحضور'],
    ['exams', 'الامتحانات'],
    ['schedule', 'الجدول'],
    ['reports', 'التقارير'],
    ['messages', 'رسائل أولياء الأمور'],
    ['payments', 'الاشتراكات'],
    ['ledger', 'الحسابات'],
    ['tops', 'الأوائل'],
    ['sheets', 'الشيتات'],
    ['alerts', 'الإشعارات'],
    ['search', 'البحث'],
    ['menu', 'القائمة'],
    ['levels', 'المستويات'],
    ['assistant', 'مساعدي'],
    ['admin', 'طلبات التفعيل']
  ];
  var BNAV = [
    ['home', '🏠', 'الرئيسية'],
    ['alerts', '🔔', 'الإشعارات'],
    ['messages', '💬', 'الرسائل'],
    ['search', '🔍', 'البحث'],
    ['menu', '☰', 'القائمة']
  ];
  function headerHtml() {
    return '<div class="header">' +
      '<div class="brand"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<div><h1>دفتري</h1><p>دفتر المعلم — طلابك ومجموعاتك وحضورك ودرجاتك في مكان واحد</p></div></div>' +
      '<div class="header-user"><div class="who">أهلاً، ' + esc(teacher.name) + '<small>' + esc(teacher.phone) + '</small></div>' +
      '<button class="btn btn-ghost btn-sm" id="btn-logout">تسجيل الخروج</button></div></div>';
  }
  function tabsHtml() {
    var h = '<div class="tabs">';
    TABS.forEach(function (t) {
      if (t[0] === 'admin' && !isAdminTeacher()) return; /* طلبات التفعيل للأدمن بس */
      h += '<button class="tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] +
        (t[0] === 'admin' && pendingTeachersCount() ? ' (' + pendingTeachersCount() + ')' : '') + '</button>';
    });
    return h + '</div>';
  }
  function bottomNavHtml() {
    var un = unreadAlertsCount();
    var h = '<div class="bottom-nav">';
    BNAV.forEach(function (b) {
      h += '<button class="bnav-item' + (tab === b[0] ? ' active' : '') + '" data-bnav="' + b[0] + '">' +
        '<span class="ic">' + b[1] + '</span><span>' + b[2] + '</span>' +
        (b[0] === 'alerts' && un ? '<span class="bnav-dot">' + un + '</span>' : '') + '</button>';
    });
    return h + '</div>';
  }
  function topbarHtml() {
    var un = unreadAlertsCount();
    return '<div class="topbar">' +
      '<div class="topbar-brand"><span class="topbar-mark">' + LOGO_SVG + '</span><span class="topbar-name">دفتري</span></div>' +
      '<div class="topbar-icons">' +
      '<button class="icon-btn" data-goto-tab="menu" title="القائمة">☰</button>' +
      '<button class="icon-btn" data-goto-tab="alerts" title="التنبيهات">🔔' + (un ? '<span class="icon-dot">' + un + '</span>' : '') + '</button>' +
      '<button class="icon-btn" data-goto-tab="assistant" title="مساعدي">✨</button>' +
      '<button class="icon-btn" data-goto-tab="messages" title="الرسائل">💬</button>' +
      '</div></div>';
  }
  function renderMain() {
    stopQrScan();
    if (tab !== 'home') ui.qrOpen = false;
    if (tab === 'admin' && !isAdminTeacher()) tab = 'home';
    var h = '<div class="shell">' + sidebarHtml() + '<div class="shell-main">' + topbarHtml() + headerHtml() + tabsHtml();
    var content = '';
    if (tab === 'home') content += renderDashboard();
    else if (tab === 'groups') content += renderGroups();
    else if (tab === 'students') content += renderStudents();
    else if (tab === 'attendance') content += renderAttendance();
    else if (tab === 'exams') content += renderExams();
    else if (tab === 'schedule') content += renderSchedule();
    else if (tab === 'reports') content += renderReports();
    else if (tab === 'messages') content += renderMessages();
    else if (tab === 'payments') content += renderPayments();
    else if (tab === 'ledger') content += renderLedger();
    else if (tab === 'tops') content += renderTops();
    else if (tab === 'sheets') content += renderSheets();
    else if (tab === 'alerts') content += renderAlerts();
    else if (tab === 'search') content += renderSearch();
    else if (tab === 'menu') content += renderMenu();
    else if (tab === 'levels') content += renderLevels();
    else if (tab === 'assistant') content += renderAssistant();
    else if (tab === 'admin') content += renderAdmin();
    if (ui.qrStudentId) content += studentQrModalHtml();
    if (ui.slotsOpen) content += slotsModalHtml();
    if (!useSupabase) content += '<div class="banner warn">وضع تجريبي محلي: البيانات محفوظة على جهازك فقط — نفّذ ملف supabase-schema.sql واملأ مفاتيح config.js لتعمل لكل الأجهزة.</div>';
    h += '<div class="view">' + content + '</div></div></div>' + bottomNavHtml();
    app.innerHTML = h;
    bindMain();
  }
  function bindMain() {
    var lo = el('btn-logout');
    if (lo) lo.onclick = function () { clearSession(); renderLanding(); };
    var los = el('btn-logout-side');
    if (los) los.onclick = function () { clearSession(); renderLanding(); };
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].onclick = function () { tab = this.getAttribute('data-tab'); renderMain(); window.scrollTo(0, 0); };
    }
    var bn = document.querySelectorAll('[data-bnav]');
    for (var j = 0; j < bn.length; j++) {
      bn[j].onclick = function () { tab = this.getAttribute('data-bnav'); renderMain(); window.scrollTo(0, 0); };
    }
    var gt = document.querySelectorAll('[data-goto-tab]');
    for (var k = 0; k < gt.length; k++) {
      gt[k].onclick = function () { tab = this.getAttribute('data-goto-tab'); renderMain(); window.scrollTo(0, 0); };
    }
    bindTab();
  }

  /* ---------------- Dashboard (home) ---------------- */
  function todaysGroups() {
    var today = new Date().getDay();
    var seen = {};
    var out = [];
    groupSessionsOn(today).forEach(function (ss) {
      if (!seen[ss.g.id]) { seen[ss.g.id] = true; out.push(ss.g); }
    });
    return out;
  }
  function unpaidThisMonth() {
    return unpaidStudents().length;
  }
  function unpaidStudents() {
    var m = monthStr();
    var list = [];
    data.students.forEach(function (s) {
      var g = groupById(s.group_id);
      var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
      if (fee <= 0) return;
      var paid = data.payments.some(function (p) { return p.student_id === s.id && p.month === m && p.paid; });
      if (!paid) list.push({ s: s, g: g, fee: fee });
    });
    return list;
  }
  function sessionsDoneToday() {
    var today = todayStr();
    var done = 0;
    todaysGroups().forEach(function (g) {
      var has = data.attendance.some(function (a) { return a.group_id === g.id && a.att_date === today; });
      if (has) done++;
    });
    return done;
  }
  function avgPct(studentId) {
    var gs = data.grades.filter(function (gr) { return gr.student_id === studentId; });
    if (!gs.length) return null;
    var sum = 0, n = 0;
    gs.forEach(function (gr) {
      var e = examById(gr.exam_id);
      if (!e || !parseFloat(e.total_mark)) return;
      sum += (parseFloat(gr.mark) / parseFloat(e.total_mark)) * 100; n++;
    });
    if (!n) return null;
    return Math.round(sum / n);
  }
  function topStudents(list, limit) {
    return list.map(function (s) { return { s: s, avg: avgPct(s.id) }; })
      .filter(function (x) { return x.avg !== null; })
      .sort(function (a, b) { return b.avg - a.avg; })
      .slice(0, limit || 3);
  }
  function presentTodayCount() {
    var today = todayStr();
    var seen = {};
    data.attendance.forEach(function (a) {
      if (a.att_date === today && a.status !== 'غائب') seen[a.student_id] = true;
    });
    var n = 0; for (var k in seen) n++;
    return n;
  }
  function weekStripHtml() {
    var days = [];
    var max = 0;
    for (var i = 6; i >= 0; i--) {
      var dt = new Date();
      dt.setDate(dt.getDate() - i);
      var ds = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
      var seen = {};
      data.attendance.forEach(function (a) {
        if (a.att_date === ds && a.status !== 'غائب') seen[a.student_id] = true;
      });
      var n = 0; for (var k in seen) n++;
      if (n > max) max = n;
      days.push({ label: WEEKDAYS[dt.getDay()].charAt(0), n: n, today: i === 0 });
    }
    var h = '<div class="week-strip-label">حضور آخر 7 أيام</div><div class="week-strip">';
    days.forEach(function (dd) {
      var pct = max ? Math.round(dd.n / max * 100) : 0;
      h += '<div class="week-day' + (dd.today ? ' today' : '') + '"><div class="week-bar"><i style="height:' + Math.max(pct, dd.n ? 14 : 5) + '%"></i></div><b>' + dd.n + '</b><span>' + dd.label + '</span></div>';
    });
    return h + '</div>';
  }
  function renderDashboard() {
    var d = new Date();
    var firstName = (teacher.name || '').split(' ')[0];
    var tg = todaysGroups();
    var done = sessionsDoneToday();
    var un = unpaidStudents();
    var withFee = data.students.filter(function (s) { var g = groupById(s.group_id); return g && parseFloat(g.monthly_fee || 0) > 0; }).length;
    var paidCount = withFee - un.length;
    var present = presentTodayCount();
    var h = '<div class="dash-top"><div class="dash-hi">النهارده 👋</div>' +
      '<div class="dash-date">📅 ' + WEEKDAYS[d.getDay()] + '، ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear() + '</div>' +
      '<div class="dash-sub">يوم سعيد يا ' + esc(firstName) + '</div></div>';
    /* Today's status card */
    var statusLine = '', statusSub = '';
    if (!tg.length) { statusLine = 'مفيش حصص النهارده 🎉'; statusSub = 'يوم راحة — جهّز دروسك أو راجع درجات طلابك.'; }
    else if (done >= tg.length) { statusLine = 'خلصت كل حصص النهارده 👏'; statusSub = 'تم تحضير ' + done + ' من ' + tg.length + ' حصة.'; }
    else { statusLine = 'لسه فاضل ' + (tg.length - done) + ' حصة النهارده'; statusSub = 'تم تحضير ' + done + ' من ' + tg.length + ' حصة.'; }
    h += '<div class="card today-card"><div class="big-num" style="font-size:22px">' + statusLine + '</div><div class="s">' + statusSub + '</div></div>';
    /* 3 stat tiles: students / late on payment / present today */
    h += '<div class="stats stats-3">' +
      '<div class="stat"><b>' + data.students.length + '</b><span>طالب</span></div>' +
      '<div class="stat' + (un.length ? ' alert' : '') + '"><b>' + un.length + '</b><span>متأخر عن الدفع</span></div>' +
      '<div class="stat"><b>' + present + '</b><span>حاضر النهارده</span></div>' +
      '</div>';
    if (ui.qrOpen) h += renderQrScanner();
    /* Cards 1+2: side by side on desktop (.dash-cards), stacked on phones */
    h += '<div class="dash-cards">' + '<div class="card"><div class="card-head"><h3>حصص اليوم</h3><span class="badge group">📅 ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + '</span></div>' +
      '<div class="big-num">' + done + ' <span>من ' + tg.length + '</span></div>' +
      '<div class="s">حصص تم تحضيرها اليوم</div>' +
      '<div class="progress"><i style="width:' + (tg.length ? Math.round(done / tg.length * 100) : 0) + '%"></i></div>' +
      weekStripHtml() +
      '<div class="row" style="margin-top:12px">' +
      '<button class="btn btn-ghost btn-sm" data-goto-tab="schedule">تفاصيل الحصة</button>' +
      (tg.length ? '<button class="btn btn-primary btn-sm" data-goto-att="' + tg[0].id + '">تحضير</button>' : '') +
      (tg.length ? '<button class="btn btn-amber btn-sm" id="btn-qr-open">مسح QR للحضور</button>' : '') +
      '</div></div>';
    /* Card 2: alerts */
    h += '<div class="card"><div class="card-head"><h3>أهم التنبيهات</h3><span class="badge unpaid">🔔 ' + un.length + ' متأخر</span></div>' +
      '<div class="big-num">' + un.length + ' <span>طالب</span></div>' +
      '<div class="s">عليهم اشتراك هذا الشهر</div>' +
      '<div class="progress"><i class="amber" style="width:' + (withFee ? Math.round(paidCount / withFee * 100) : 0) + '%"></i></div>' +
      '<div class="s" style="margin-top:6px">' + paidCount + ' من ' + withFee + ' طالب دافعين</div>' +
      '<div class="row" style="margin-top:12px">' +
      '<button class="btn btn-ghost btn-sm" id="btn-show-unpaid">عرض المتأخرين</button>' +
      '<button class="btn btn-primary btn-sm" id="btn-open-payments">فتح المدفوعات</button>' +
      '</div></div></div>';
    /* 8 shortcut tiles */
    var tops = topStudents(data.students, 3);
    var tiles = [
      { tab: 'students', ic: '🎓', t: 'الطلاب', s: data.students.length + ' طالب' },
      { tab: 'schedule', ic: '🗓️', t: 'مواعيدي', s: 'جدول الأسبوع' },
      { tab: 'attendance', ic: '✅', t: 'الحضور والغياب', s: 'سجل الحضور' },
      { tab: 'exams', ic: '📝', t: 'الامتحانات', s: data.exams.length + ' امتحان' },
      { tab: 'payments', ic: '💰', t: 'المدفوعات', s: un.length ? un.length + ' متأخر' : 'الكل مسدد' },
      { tab: 'ledger', ic: '🧾', t: 'الحسابات', s: 'التوريدات والمصاريف' },
      { tab: 'tops', ic: '🏆', t: 'الأوائل', s: tops.length ? 'أفضل 3 طلاب' : 'لا توجد درجات بعد' },
      { tab: 'reports', ic: '📊', t: 'التقارير', s: 'تقارير' },
      { tab: 'sheets', ic: '📄', t: 'الشيتات', s: 'شيت PDF للطلاب' },
      { tab: 'messages', ic: '💬', t: 'أولياء الأمور', s: 'رسائل واتساب جاهزة' },
      { tab: 'levels', ic: '📚', t: 'المستويات', s: 'طلاب كل مستوى' }
    ];
    if (isAdminTeacher()) {
      var pc = pendingTeachersCount();
      tiles.push({ tab: 'admin', ic: '🛡️', t: 'طلبات التفعيل', s: pc ? pc + ' طلب في الانتظار' : 'مفيش طلبات جديدة', badge: pc });
    }
    h += '<div class="tiles">';
    tiles.forEach(function (tl) {
      h += '<div class="tile" data-goto-tab="' + tl.tab + '"><div class="ic">' + tl.ic + '</div><div class="t">' + tl.t +
        (tl.badge ? ' <span class="badge unpaid">' + tl.badge + '</span>' : '') + '</div><div class="s">' + tl.s + '</div></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- QR attendance (camera scan + student codes) ---------------- */
  var qrStream = null, qrRaf = null, qrLastScan = 0, qrRunning = false;
  function stopQrScan() {
    qrRunning = false;
    if (qrRaf) { cancelAnimationFrame(qrRaf); qrRaf = null; }
    if (qrStream) { qrStream.getTracks().forEach(function (tr) { tr.stop(); }); qrStream = null; }
  }
  function renderQrScanner() {
    var tg = todaysGroups();
    if (!tg.length) return '<div class="card qr-scanner"><h3>📷 مسح QR للحضور</h3><div class="empty">لا توجد حصص اليوم.</div><button class="btn btn-ghost btn-sm" id="btn-qr-close">إغلاق</button></div>';
    if (!ui.qrScanGroup) ui.qrScanGroup = tg[0].id;
    return '<div class="card qr-scanner"><div class="card-head"><h3>📷 مسح QR للحضور</h3><button class="btn btn-ghost btn-sm" id="btn-qr-close">إغلاق</button></div>' +
      '<div class="field"><label>مجموعة الحصة</label><select id="qr-group">' +
      tg.map(function (gg) { return '<option value="' + gg.id + '"' + (ui.qrScanGroup === gg.id ? ' selected' : '') + '>' + esc(gg.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="qr-video-wrap"><video id="qr-video" playsinline muted></video><canvas id="qr-canvas" style="display:none"></canvas></div>' +
      '<div class="note" id="qr-status">وجّه الكاميرا نحو كود الطالب…</div>' +
      '<div class="note" style="margin-top:8px">أو سجّل الحضور من القائمة:</div><div id="qr-list"></div></div>';
  }
  function qrListHtml() {
    var gid = ui.qrScanGroup;
    var students = data.students.filter(function (s) { return s.group_id === gid; });
    var today = todayStr();
    if (!students.length) return '<div class="empty">لا يوجد طلاب في هذه المجموعة.</div>';
    var h = '';
    students.forEach(function (s) {
      var done = data.attendance.some(function (a) { return a.student_id === s.id && a.group_id === gid && a.att_date === today && a.status === 'حاضر'; });
      h += '<div class="att-row"><div class="att-name">' + esc(s.name) + (done ? ' <span class="badge present">✓ حاضر</span>' : '') + '</div>' +
        (done ? '' : '<button class="btn btn-primary btn-sm" data-qr-mark="' + s.id + '">تسجيل حضور</button>') + '</div>';
    });
    return h;
  }
  function bindQrList() {
    var btns = document.querySelectorAll('[data-qr-mark]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].onclick = function () { markPresentQr(this.getAttribute('data-qr-mark')); };
    }
  }
  function startQrScan() {
    var video = el('qr-video');
    var status = el('qr-status');
    var list = el('qr-list');
    if (list) list.innerHTML = qrListHtml();
    if (!video) return;
    if (typeof jsQR === 'undefined') {
      if (status) status.textContent = 'تعذّر تحميل مكتبة المسح — سجّل الحضور من القائمة بالأسفل.';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (status) status.textContent = 'الكاميرا غير متاحة على هذا المتصفح — سجّل الحضور من القائمة بالأسفل.';
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (stream) {
      qrStream = stream;
      video.srcObject = stream;
      video.play();
      qrRunning = true;
      if (status) status.textContent = 'الكاميرا شغالة — وجّهها نحو كود الطالب.';
      qrTick();
    }).catch(function () {
      if (status) status.textContent = 'تعذّر فتح الكاميرا — تأكد من السماح بالكاميرا، أو سجّل الحضور من القائمة بالأسفل.';
    });
  }
  function qrTick() {
    if (!qrRunning) return;
    var video = el('qr-video');
    var canvas = el('qr-canvas');
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) { qrRaf = requestAnimationFrame(qrTick); return; }
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    try {
      var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var code = jsQR(img.data, img.width, img.height);
      var now = Date.now();
      var sid = code && code.data ? parseStudentCode(code.data) : '';
      if (sid && now - qrLastScan > 2000) {
        qrLastScan = now;
        markPresentQr(sid);
      }
    } catch (e) { /* keep scanning */ }
    qrRaf = requestAnimationFrame(qrTick);
  }
  async function markPresentQr(sid) {
    var s = studentById(sid);
    var status = el('qr-status');
    if (!s) { if (status) status.textContent = 'الكود غير معروف — جرّب كود طالب آخر.'; return; }
    var gid = ui.qrScanGroup;
    if (s.group_id !== gid) { if (status) status.textContent = 'الطالب ' + s.name + ' ليس في مجموعة هذه الحصة.'; return; }
    try {
      await call(function () {
        return DB.saveAttendance([{ teacher_id: teacher.id, group_id: gid, student_id: sid, att_date: todayStr(), status: 'حاضر' }]);
      });
      var found = false;
      data.attendance.forEach(function (a) {
        if (a.group_id === gid && a.student_id === sid && a.att_date === todayStr()) { a.status = 'حاضر'; found = true; }
      });
      if (!found) data.attendance.push({ group_id: gid, student_id: sid, att_date: todayStr(), status: 'حاضر', teacher_id: teacher.id });
      if (status) status.textContent = '✓ تم تسجيل حضور ' + s.name;
      var list = el('qr-list');
      if (list) { list.innerHTML = qrListHtml(); bindQrList(); }
      showToast('تم تسجيل حضور ' + s.name + ' ✓');
    } catch (err) {
      if (status) status.textContent = 'حدث خطأ: ' + err.message;
    }
  }
  /* كود الطالب رابط لصفحته العامة (نتيجته وحضوره) — والماسح يقبله للحضور كمان */
  function studentQrUrl(id) {
    return location.origin + location.pathname + '?student=' + encodeURIComponent(id);
  }
  /* استخراج رقم الطالب من الكود: الرابط الجديد أو الصيغة القديمة DAFTARI:<id> (كروت مطبوعة قبل كده) */
  function parseStudentCode(text) {
    if (!text) return '';
    if (text.indexOf('DAFTARI:') === 0) return text.slice('DAFTARI:'.length).trim();
    var m = /[?&]student=([^&#\s]+)/.exec(text);
    if (m) { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
    return '';
  }
  function studentQrModalHtml() {
    var s = studentById(ui.qrStudentId);
    if (!s) return '';
    var g = groupById(s.group_id);
    return '<div class="qr-modal" id="qr-modal"><div class="qr-modal-card">' +
      '<button class="btn btn-ghost btn-sm" id="btn-qr-student-close">✕ إغلاق</button>' +
      '<h3>' + esc(s.name) + '</h3>' +
      '<p class="note">' + (g ? esc(g.name) : 'بدون مجموعة') + '</p>' +
      '<div class="qr-box" id="qr-box"></div>' +
      '<p class="note">الطالب يمسح الكود ده بتليفونه عشان يشوف نتيجته وحضوره، وانت تمسحه من «مسح QR للحضور» في لوحة المتابعة لتسجيل حضوره.</p>' +
      '<button class="btn btn-primary btn-sm" id="btn-qr-student-print">🖨️ طباعة كارت هذا الطالب</button>' +
      '</div></div>';
  }
  function qrSvg(code, cellSize) {
    try {
      if (typeof qrcode === 'function') {
        var qr = qrcode(0, 'M');
        qr.addData(code);
        qr.make();
        return qr.createSvgTag({ cellSize: cellSize || 6, margin: 8, scalable: true });
      }
    } catch (e) { /* fallback below */ }
    return '<div class="note" style="font-size:14px;font-weight:700;direction:ltr">' + esc(code) + '</div>';
  }
  function drawStudentQR() {
    var box = el('qr-box');
    if (!box) return;
    box.innerHTML = qrSvg(studentQrUrl(ui.qrStudentId), 6);
  }
  /* Printable QR cards: one card per student (name + group + code), cut along the dashed lines. */
  function printQrCards(students) {
    if (!students || !students.length) { showToast('لا يوجد طلاب لطباعة كروتهم'); return; }
    var oldArea = el('qr-print-area');
    if (oldArea) oldArea.remove();
    var area = document.createElement('div');
    area.id = 'qr-print-area';
    area.innerHTML = '<div class="qr-cards">' + students.map(function (st) {
      var g = groupById(st.group_id);
      return '<div class="qr-card"><div class="qr-card-brand">📒 دفتري</div>' +
        '<div class="qr-card-code">' + qrSvg(studentQrUrl(st.id), 5) + '</div>' +
        '<div class="qr-card-name">' + esc(st.name) + '</div>' +
        '<div class="qr-card-group">' + esc(g ? g.name : 'بدون مجموعة') + '</div></div>';
    }).join('') + '</div>';
    document.body.appendChild(area);
    document.body.classList.add('print-qr');
    var cleanup = function () {
      document.body.classList.remove('print-qr');
      var a = el('qr-print-area'); if (a) a.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 60000);
  }
  function filteredStudents() {
    return data.students.filter(function (s) {
      if (ui.studentGroup && s.group_id !== ui.studentGroup) return false;
      if (ui.studentSearch && s.name.indexOf(ui.studentSearch.trim()) === -1) return false;
      return true;
    });
  }

  /* ---------------- الأوائل ---------------- */
  function renderTops() {
    var medals = ['🥇', '🥈', '🥉'];
    var h = '<div class="card"><h3>🏆 الأوائل</h3><p class="note">ترتيب الطلاب حسب متوسط نسب درجاتهم في الامتحانات.</p>';
    var overall = topStudents(data.students, 3);
    if (!overall.length) { h += '<div class="empty">لا توجد درجات مسجلة بعد — أضف امتحانًا ودرجات من تبويب «الامتحانات».</div></div>'; return h; }
    h += '<h4>أوائل كل الطلاب</h4>';
    overall.forEach(function (x, i) {
      var g = groupById(x.s.group_id);
      h += '<div class="list-item"><div><div class="t">' + medals[i] + ' ' + esc(x.s.name) + '</div><div class="s">' + (g ? esc(g.name) : 'بدون مجموعة') + '</div></div><b>' + x.avg + '٪</b></div>';
    });
    h += '</div>';
    data.groups.forEach(function (g) {
      var tops = topStudents(data.students.filter(function (s) { return s.group_id === g.id; }), 3);
      if (!tops.length) return;
      h += '<div class="card"><h3>أوائل ' + esc(g.name) + '</h3>';
      tops.forEach(function (x, i) {
        h += '<div class="list-item"><div><div class="t">' + medals[i] + ' ' + esc(x.s.name) + '</div></div><b>' + x.avg + '٪</b></div>';
      });
      h += '</div>';
    });
    return h;
  }

  /* ---------------- الشيتات ---------------- */
  function renderSheets() {
    var h = '<div class="card"><h3>📄 الشيتات — شيت طلاب للطباعة</h3>' +
      '<div class="field"><label>المجموعة</label><select id="sh-group">' +
      data.groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.sheetGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div></div>';
    if (!ui.sheetGroup && data.groups.length) ui.sheetGroup = data.groups[0].id;
    var g = groupById(ui.sheetGroup);
    if (!g) { h += '<div class="card"><div class="empty">أضف مجموعة أولًا من تبويب «المجموعات».</div></div>'; return h; }
    var students = data.students.filter(function (s) { return s.group_id === g.id; });
    var m = monthStr();
    h += '<div class="card sheet-card"><div class="sheet-head"><h3>شيت طلاب — ' + esc(g.name) + '</h3>' +
      '<p class="note">' + esc(g.level || '') + ' • ' + fmtDate(todayStr()) + ' • المعلم: ' + esc(teacher.name) + '</p></div>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>الطالب</th><th>الحضور</th><th>متوسط الدرجات</th><th>اشتراك ' + fmtMonth(m) + '</th></tr></thead><tbody>';
    if (!students.length) h += '<tr><td colspan="5">لا يوجد طلاب في هذه المجموعة بعد.</td></tr>';
    students.forEach(function (s, i) {
      var pct = attendancePct(s.id);
      var avg = avgPct(s.id);
      var pay = null;
      for (var k = 0; k < data.payments.length; k++) {
        if (data.payments[k].student_id === s.id && data.payments[k].month === m) { pay = data.payments[k]; break; }
      }
      h += '<tr><td>' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td>' + (pct === null ? '—' : pct + '٪') + '</td><td>' + (avg === null ? '—' : avg + '٪') + '</td><td>' + (pay && pay.paid ? '✓ مدفوع' : 'غير مدفوع') + '</td></tr>';
    });
    h += '</tbody></table></div><div class="row no-print" style="margin-top:12px"><button class="btn btn-primary" id="btn-print-sheet">🖨️ طباعة الشيت</button></div></div>';
    return h;
  }

  /* ---------------- الإشعارات ---------------- */
  function renderAlerts() {
    var alerts = buildAlerts();
    var read = readAlertIds();
    var unread = 0;
    alerts.forEach(function (a) { if (read.indexOf(a.id) === -1) unread++; });
    var h = '<div class="card"><div class="card-head"><h3>🔔 الإشعارات</h3>' +
      (alerts.length ? '<button class="btn btn-ghost btn-sm" id="btn-mark-read">تحديد الكل كمقروء</button>' : '') + '</div>' +
      '<p class="note">' + (unread ? unread + ' إشعار غير مقروء' : 'لا توجد إشعارات غير مقروءة 🎉') + '</p>';
    if (!alerts.length) h += '<div class="empty">مفيش تنبيهات دلوقتي — كل حاجة تمام.</div>';
    alerts.forEach(function (a) {
      var isRead = read.indexOf(a.id) !== -1;
      var ic = a.kind === 'unpaid' ? '💰' : a.kind === 'absent' ? '🚫' : '⚠️';
      h += '<div class="list-item notif-item' + (isRead ? '' : ' unread') + '"><div><div class="t">' + ic + ' ' + a.title + (isRead ? '' : ' <span class="notif-dot"></span>') + '</div><div class="s">' + esc(a.body) + '</div></div>' +
        (a.kind === 'unpaid' ? '<button class="btn btn-ghost btn-sm" data-alert-pay>فتح المدفوعات</button>' : '') + '</div>';
    });
    h += '</div>';
    var tg = todaysGroups();
    h += '<div class="card"><h3>حصص اليوم</h3>';
    if (!tg.length) h += '<div class="empty">لا توجد حصص اليوم.</div>';
    else tg.forEach(function (g) {
      h += '<div class="list-item"><div><div class="t">' + esc(g.name) + '</div><div class="s">' + esc(slotsText(g)) + '</div></div>' +
        '<button class="btn btn-primary btn-sm" data-goto-att="' + g.id + '">تحضير</button></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- البحث السريع (شيت كامل الشاشة) ---------------- */
  function searchResultsHtml(q) {
    q = (q || '').trim();
    if (!q) return '<div class="empty">اكتب اسم طالب أو رقم موبايله لعرض بياناته بسرعة.</div>';
    var digits = q.replace(/[^0-9]/g, '');
    var list = data.students.filter(function (s) {
      if (s.name.indexOf(q) !== -1) return true;
      if (digits) {
        var ph = (s.phone || '').replace(/[^0-9]/g, '');
        var pp = (s.parent_phone || '').replace(/[^0-9]/g, '');
        if (ph.indexOf(digits) !== -1 || pp.indexOf(digits) !== -1) return true;
      }
      return false;
    });
    var h = '<h4>النتائج (' + list.length + ')</h4>';
    if (!list.length) return h + '<div class="empty">لا يوجد طالب بهذا الاسم أو الرقم.</div>';
    list.forEach(function (s) {
      var g = groupById(s.group_id);
      var pct = attendancePct(s.id);
      h += '<div class="list-item"><div><div class="t">' + esc(s.name) + '</div><div class="s">' + (g ? esc(g.name) : 'بدون مجموعة') + (pct === null ? '' : ' • الحضور ' + pct + '٪') + (s.phone ? ' • ' + esc(s.phone) : '') + '</div></div>' +
        '<div class="row"><button class="btn btn-ghost btn-sm" data-search-report="' + s.id + '">تقرير</button>' +
        '<button class="btn btn-primary btn-sm" data-search-msg="' + s.id + '">رسالة</button></div></div>';
    });
    return h;
  }
  function renderSearch() {
    var h = '<div class="card search-sheet"><h3>🔍 بحث سريع</h3>' +
      '<input id="q-search" class="search-big" value="' + esc(ui.searchQuery) + '" placeholder="ابحث باسم الطالب أو رقم موبايله…">' +
      '<div id="q-results">' + searchResultsHtml(ui.searchQuery) + '</div></div>';
    var shortcuts = [
      ['students', '🎓', 'الطلاب'], ['groups', '👥', 'المجموعات'], ['attendance', '✅', 'الحضور والغياب'],
      ['exams', '📝', 'الامتحانات'], ['schedule', '🗓️', 'مواعيدي'], ['payments', '💰', 'الاشتراكات'],
      ['ledger', '🧾', 'الحسابات'], ['tops', '🏆', 'الأوائل'], ['reports', '📊', 'التقارير'],
      ['sheets', '📄', 'الشيتات'], ['messages', '💬', 'رسائل أولياء الأمور'], ['levels', '📚', 'المستويات']
    ];
    h += '<div class="card"><h3>اختصارات الأقسام</h3><div class="tiles search-tiles">';
    shortcuts.forEach(function (sc) {
      h += '<div class="tile" data-goto-tab="' + sc[0] + '"><div class="ic">' + sc[1] + '</div><div class="t">' + sc[2] + '</div></div>';
    });
    return h + '</div></div>';
  }

  /* ---------------- القائمة (درج: الملف + أرقام ذكية + إعدادات) ---------------- */
  var subjectsInitTeacher = '';
  function parseSubjects(str) {
    if (!str) return [];
    try { var a = JSON.parse(str); if (Array.isArray(a)) return a.filter(Boolean); } catch (e) {}
    return String(str).split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function renderMenu() {
    if (subjectsInitTeacher !== teacher.id) {
      ui.subjectsDraft = parseSubjects(teacher.subjects || '');
      subjectsInitTeacher = teacher.id;
    }
    var m = monthStr();
    var collected = 0;
    data.students.forEach(function (s) {
      var g = groupById(s.group_id);
      var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
      var paid = data.payments.some(function (p) { return p.student_id === s.id && p.month === m && p.paid; });
      if (fee > 0 && paid) collected += fee;
    });
    var h = '<div class="card menu-profile"><div class="brand"><div class="brand-mark">' + esc((teacher.name || 'د').charAt(0)) + '</div>' +
      '<div><h1 style="font-size:22px">' + esc(teacher.name) + '</h1><p>' + esc(teacher.phone) + ' • معلم</p></div></div></div>';
    h += '<div class="card"><h3>📊 أرقام ذكية</h3><div class="stats stats-4">' +
      '<div class="stat"><b>' + data.students.length + '</b><span>طالب</span></div>' +
      '<div class="stat"><b>' + data.groups.length + '</b><span>مجموعة</span></div>' +
      '<div class="stat"><b>' + data.exams.length + '</b><span>امتحان</span></div>' +
      '<div class="stat"><b>' + fmtMoney(collected) + '</b><span>محصّل هذا الشهر</span></div>' +
      '</div></div>';
    var groups1 = [
      ['إدارة', [['groups', '👥', 'المجموعات'], ['students', '🎓', 'الطلاب'], ['attendance', '✅', 'الحضور والغياب'], ['exams', '📝', 'الامتحانات والدرجات'], ['schedule', '🗓️', 'جدول الحصص']]],
      ['المال والتقارير', [['reports', '📊', 'التقارير'], ['messages', '💬', 'رسائل أولياء الأمور'], ['payments', '💰', 'الاشتراكات'], ['ledger', '🧾', 'الحسابات'], ['tops', '🏆', 'الأوائل'], ['sheets', '📄', 'الشيتات']]],
      ['أدوات', [['levels', '📚', 'المستويات'], ['assistant', '✨', 'مساعدي'], ['alerts', '🔔', 'الإشعارات'], ['search', '🔍', 'البحث السريع']]]
    ];
    groups1.forEach(function (grp) {
      h += '<div class="card"><h3>' + grp[0] + '</h3>';
      grp[1].forEach(function (it) {
        h += '<div class="list-item menu-item" data-goto-tab="' + it[0] + '"><div><div class="t">' + it[1] + ' ' + it[2] + '</div></div><div>‹</div></div>';
      });
      h += '</div>';
    });
    if (isAdminTeacher()) {
      var pc = pendingTeachersCount();
      h += '<div class="card"><h3>🛡️ الإدارة</h3>' +
        '<div class="list-item menu-item" data-goto-tab="admin"><div><div class="t">طلبات التفعيل' +
        (pc ? ' <span class="badge unpaid">' + pc + '</span>' : '') +
        '</div><div class="s">' + (pc ? pc + ' حساب في انتظار التفعيل' : 'مفيش طلبات جديدة') + '</div></div><div>‹</div></div></div>';
    }
    h += '<div class="card"><h3>⚙️ الإعدادات</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>الاسم</label><input id="mg-name" value="' + esc(teacher.name) + '"></div>' +
      '<div class="field"><label>رقم الموبايل</label><input id="mg-phone" type="tel" dir="ltr" style="text-align:right" value="' + esc(teacher.phone) + '"></div>' +
      '</div>' +
      '<div class="field"><label>المواد الدراسية</label>' +
      '<div class="chips">' + ui.subjectsDraft.map(function (sub, i) {
        return '<span class="chip">' + esc(sub) + ' <button type="button" class="chip-x" data-chip-del="' + i + '">✕</button></span>';
      }).join('') + '</div>' +
      '<div class="row" style="margin-top:8px"><input id="mg-subject-new" placeholder="مثال: رياضيات" style="flex:1;padding:10px 12px;border:1px solid var(--line);border-radius:14px;font-family:inherit;font-size:15px"><button class="btn btn-ghost" id="btn-add-subject">إضافة مادة</button></div></div>' +
      '<div class="form-error" id="mg-settings-error"></div>' +
      '<button class="btn btn-primary" id="btn-save-settings">حفظ الإعدادات</button></div>';
    h += '<div class="card"><h3>حسابي</h3><p class="note">' + esc(teacher.name) + ' • ' + esc(teacher.phone) + (teacher.email ? ' • ' + esc(teacher.email) : '') + '</p>' +
      '<button class="btn btn-danger" id="btn-logout-menu">تسجيل الخروج</button>' +
      '<p class="note" style="margin-top:10px">دفتري — الإصدار 1.9</p></div>';
    return h;
  }

  /* ---------------- المستويات ---------------- */
  function renderLevels() {
    var map = {};
    data.groups.forEach(function (g) {
      var lvl = (g.level || '').trim() || 'بدون مستوى';
      if (!map[lvl]) map[lvl] = { groups: 0, students: [] };
      map[lvl].groups++;
    });
    data.students.forEach(function (s) {
      var g = groupById(s.group_id);
      var lvl = (g && (g.level || '').trim()) ? g.level.trim() : 'بدون مستوى';
      if (!map[lvl]) map[lvl] = { groups: 0, students: [] };
      map[lvl].students.push(s);
    });
    var h = '<div class="card"><h3>📚 المستويات</h3><p class="note">طلابك متقسمين حسب مستوى كل مجموعة.</p></div>';
    var keys = Object.keys(map);
    if (!keys.length) { h += '<div class="card"><div class="empty">لسه مفيش مجموعات — أضف مجموعة بمستواها من تبويب «المجموعات».</div></div>'; return h; }
    keys.sort().forEach(function (lvl) {
      var L = map[lvl];
      h += '<div class="card"><h3>' + esc(lvl) + '</h3><p class="note">' + L.groups + ' مجموعة • ' + L.students.length + ' طالب</p>';
      if (!L.students.length) h += '<div class="empty">لا يوجد طلاب في هذا المستوى بعد.</div>';
      L.students.forEach(function (s) {
        var g = groupById(s.group_id);
        h += '<div class="list-item"><div><div class="t">' + esc(s.name) + '</div><div class="s">' + (g ? esc(g.name) : 'بدون مجموعة') + '</div></div></div>';
      });
      h += '</div>';
    });
    return h;
  }

  /* ---------------- مساعدي (إجابات سريعة من بياناتك — مش محادثة ذكية) ---------------- */
  function renderAssistant() {
    var un = unpaidStudents();
    var tg = todaysGroups();
    var done = sessionsDoneToday();
    var present = presentTodayCount();
    var tops = topStudents(data.students, 1);
    var m = monthStr();
    var collected = 0, pending = 0;
    data.students.forEach(function (s) {
      var g = groupById(s.group_id);
      var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
      var paid = data.payments.some(function (p) { return p.student_id === s.id && p.month === m && p.paid; });
      if (fee > 0) { if (paid) collected += fee; else pending += fee; }
    });
    var qa = [];
    qa.push(['عندي كام طالب؟', data.students.length + ' طالب في ' + data.groups.length + ' مجموعة.']);
    qa.push(['حصص النهارده إيه؟', tg.length ? ('عندك ' + tg.length + ' حصة النهارده — ' + tg.map(function (g) { return g.name; }).join('، ') + ' — وتم تحضير ' + done + ' منهم.') : 'مفيش حصص النهارده.']);
    qa.push(['حضر كام طالب النهارده؟', present + ' طالب حضروا النهارده.']);
    qa.push(['مين اللي لسه مدفعش؟', un.length ? (un.map(function (x) { return x.s.name; }).join('، ') + ' — ' + un.length + ' طالب.') : 'الكل مسدد الشهر ده. 👏']);
    qa.push(['مين أوائل الطلاب؟', tops.length ? (tops[0].s.name + ' — متوسطه ' + tops[0].avg + '٪.') : 'لسه مفيش درجات مسجلة.']);
    qa.push(['حصّلت كام الشهر ده؟', 'تم تحصيل ' + fmtMoney(collected) + ' — والمتبقي ' + fmtMoney(pending) + '.']);
    var h = '<div class="card"><h3>✨ مساعدي</h3><p class="note">إجابات سريعة محسوبة من بياناتك — مش محادثة ذكية.</p>';
    qa.forEach(function (q) {
      h += '<div class="list-item"><div><div class="t">' + q[0] + '</div><div class="s">' + esc(q[1]) + '</div></div></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- طلبات التفعيل (الأدمن بس — v1.8) ---------------- */
  function renderAdmin() {
    var list = (adminTeachers || []).slice().sort(function (a, b) {
      var pa = isPendingTeacher(a) ? 0 : 1, pb = isPendingTeacher(b) ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
    var pc = pendingTeachersCount();
    var h = '<div class="card"><h3>🛡️ طلبات التفعيل</h3>' +
      '<p class="note">أي معلم جديد يسجل حسابه بيبقى «قيد المراجعة» ومش هيقدر يدخل غير لما تفعّله من هنا.' +
      (pc ? ' عندك <b>' + pc + '</b> طلب في الانتظار.' : ' مفيش طلبات جديدة دلوقتي.') + '</p></div>';
    h += '<div class="card"><h3>المعلمون (' + list.length + ')</h3>';
    if (!list.length) h += '<div class="empty">لسه مفيش معلمين مسجلين.</div>';
    list.forEach(function (t) {
      var pending = isPendingTeacher(t);
      var self = teacher && t.id === teacher.id;
      h += '<div class="list-item"><div><div class="t">' + esc(t.name) +
        (t.is_admin ? ' <span class="badge group">أدمن</span>' : '') +
        (pending ? ' <span class="badge late">قيد المراجعة</span>' : ' <span class="badge paid">مفعّل ✓</span>') + '</div>' +
        '<div class="s">' + esc(t.phone) + (t.created_at ? ' • سجّل ' + fmtDate(String(t.created_at).slice(0, 10)) : '') + '</div></div>' +
        (self ? '<span class="note">ده حسابك</span>'
          : pending ? '<button class="btn btn-primary btn-sm" data-activate="' + t.id + '">تفعيل</button>'
          : '<button class="btn btn-danger btn-sm" data-deactivate="' + t.id + '">إيقاف</button>') +
        '</div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- Groups ---------------- */
  var editingGroupId = null;
  function renderGroups() {
    var slotsPreview = '';
    if (ui.formSlots) {
      try { slotsPreview = slotsText({ slots: JSON.parse(ui.formSlots), days: '', session_time: '' }); } catch (e) { slotsPreview = ''; }
    } else if (editingGroupId) {
      var eg = groupById(editingGroupId);
      slotsPreview = eg ? slotsText(eg) : '';
    }
    if (!slotsPreview) slotsPreview = 'لم تُحدد مواعيد بعد — دوس «تعديل المواعيد الأسبوعية».';
    var h = '<div class="card"><h3>' + (editingGroupId ? 'تعديل المجموعة' : 'مجموعة جديدة') + '</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>اسم المجموعة *</label><input id="g-name" placeholder="مثال: مجموعة السبت — الصف الثالث" value="' + esc(ui.groupDraft ? ui.groupDraft.name : '') + '"></div>' +
      '<div class="field"><label>المستوى / الصف</label><input id="g-level" placeholder="مثال: الصف الثالث الإعدادي" value="' + esc(ui.groupDraft ? ui.groupDraft.level : '') + '"></div>' +
      '<div class="field" style="grid-column:1/-1"><label>مواعيد الحصص الأسبوعية</label>' +
      '<div class="note" id="g-slots-summary">' + esc(slotsPreview) + '</div>' +
      '<button class="btn btn-ghost btn-sm" id="btn-edit-slots" type="button" style="margin-top:6px">🗓️ تعديل المواعيد الأسبوعية</button></div>' +
      '<div class="field"><label>الاشتراك الشهري (جنيه)</label><input id="g-fee" type="number" min="0" step="1" placeholder="0" value="' + esc(ui.groupDraft ? ui.groupDraft.fee : '') + '"></div>' +
      '</div>' +
      '<div class="form-error" id="g-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-save-group">' + (editingGroupId ? 'حفظ التعديل' : 'إضافة المجموعة') + '</button>' +
      (editingGroupId ? '<button class="btn btn-ghost" id="btn-cancel-group">إلغاء</button>' : '') + '</div></div>';
    h += '<div class="card"><h3>مجموعاتي (' + data.groups.length + ')</h3>';
    if (!data.groups.length) h += '<div class="empty">لسه مفيش مجموعات — أضف أول مجموعة من النموذج فوق.</div>';
    data.groups.forEach(function (g) {
      var n = data.students.filter(function (s) { return s.group_id === g.id; }).length;
      h += '<div class="list-item"><div><div class="t">' + esc(g.name) + '</div><div class="s">' +
        esc(g.level || '') + (g.level ? ' • ' : '') + esc(slotsText(g)) +
        ' • ' + n + ' طالب • ' + fmtMoney(g.monthly_fee) + ' / شهر</div></div>' +
        '<div class="row"><button class="btn btn-ghost btn-sm" data-edit-group="' + g.id + '">تعديل</button>' +
        '<button class="btn btn-danger btn-sm" data-del-group="' + g.id + '">حذف</button></div></div>';
    });
    h += '</div>';
    return h;
  }
  function fillGroupForm(g) {
    el('g-name').value = g.name || '';
    el('g-level').value = g.level || '';
    el('g-fee').value = g.monthly_fee || 0;
  }
  /* نافذة تحرير مواعيد المجموعة الأسبوعية: 7 صفوف (السبت ← الجمعة) */
  function slotsModalHtml() {
    if (!slotsDraft) slotsDraft = blankSlots();
    var h = '<div class="modal" id="slots-modal"><div class="modal-card">' +
      '<div class="card-head"><h3>🗓️ مواعيد الحصص الأسبوعية</h3><button class="btn btn-ghost btn-sm" id="btn-slots-close">✕</button></div>' +
      '<p class="note">فعّل أيام الحصص وحدّد وقت بداية ونهاية كل حصة.</p>';
    slotsDraft.forEach(function (s, i) {
      h += '<div class="day-row"><label class="day-check"><input type="checkbox" data-slot-on="' + i + '"' + (s.on ? ' checked' : '') + '> ' + s.day + '</label>' +
        '<input type="time" data-slot-from="' + i + '" value="' + esc(s.from || '') + '"' + (s.on ? '' : ' disabled') + '>' +
        '<span class="day-to">إلى</span>' +
        '<input type="time" data-slot-to="' + i + '" value="' + esc(s.to || '') + '"' + (s.on ? '' : ' disabled') + '></div>';
    });
    h += '<div class="row" style="margin-top:12px"><button class="btn btn-primary" id="btn-slots-save">حفظ المواعيد</button>' +
      '<button class="btn btn-ghost" id="btn-slots-cancel">إلغاء</button></div></div></div>';
    return h;
  }

  /* ---------------- Students ---------------- */
  var editingStudentId = null;
  function renderStudents() {
    var groups = data.groups;
    var h = '<div class="card"><h3>' + (editingStudentId ? 'تعديل الطالب' : 'طالب جديد') + '</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>اسم الطالب *</label><input id="s-name" placeholder="اسم الطالب"></div>' +
      '<div class="field"><label>المجموعة</label><select id="s-group"><option value="">— بدون مجموعة —</option>' +
      groups.map(function (g) { return '<option value="' + g.id + '">' + esc(g.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>موبايل الطالب</label><input id="s-phone" type="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></div>' +
      '<div class="field"><label>موبايل ولي الأمر</label><input id="s-parent" type="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></div>' +
      '<div class="field" style="grid-column:1/-1"><label>ملاحظات</label><input id="s-notes" placeholder="مثال: ضعيف في النحو — يحتاج متابعة"></div>' +
      '<details class="extra-details" style="grid-column:1/-1"><summary>تفاصيل أخرى (اختياري)</summary>' +
      '<div class="form-grid" style="margin-top:10px">' +
      '<div class="field"><label>المدرسة</label><input id="s-school" placeholder="اسم المدرسة"></div>' +
      '<div class="field"><label>الصف الدراسي</label><input id="s-grade" placeholder="مثال: الصف الثالث الإعدادي"></div>' +
      '<div class="field"><label>رصيد أولي (جنيه) — مبلغ مستحق من قبل</label><input id="s-balance" type="number" min="0" step="1" placeholder="0"></div>' +
      '</div></details>' +
      '</div>' +
      '<div class="form-error" id="s-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-save-student">' + (editingStudentId ? 'حفظ التعديل' : 'إضافة الطالب') + '</button>' +
      (editingStudentId ? '<button class="btn btn-ghost" id="btn-cancel-student">إلغاء</button>' : '') + '</div></div>';
    h += '<div class="card"><h3>طلابي (' + data.students.length + ')</h3>' +
      '<div class="form-grid"><div class="field"><label>بحث بالاسم</label><input id="st-search" value="' + esc(ui.studentSearch) + '" placeholder="اكتب اسم الطالب…"></div>' +
      '<div class="field"><label>المجموعة</label><select id="st-group"><option value="">كل المجموعات</option>' +
      groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.studentGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div></div>';
    var list = filteredStudents();
    h += '<div class="row" style="margin:4px 0 10px"><button class="btn btn-amber btn-sm" id="btn-print-qr-cards"' +
      (list.length ? '' : ' disabled') + '>🖨️ طباعة كروت QR (' + list.length + ')</button>' +
      '<span class="note">الكروت للطلاب الظاهرين في القائمة — اختر مجموعة لطباعة كروتها بس، وقصّ على الخطوط المتقطعة.</span></div>';
    if (!list.length) h += '<div class="empty">لا يوجد طلاب مطابقون.</div>';
    list.forEach(function (s) {
      var g = groupById(s.group_id);
      var pct = attendancePct(s.id);
      h += '<div class="list-item"><div><div class="t">' + esc(s.name) + '</div><div class="s">' +
        (g ? esc(g.name) : 'بدون مجموعة') +
        (pct === null ? '' : ' • الحضور ' + pct + '٪') +
        (s.phone ? ' • ' + esc(s.phone) : '') +
        (s.school ? '<br>' + esc(s.school) + (s.grade ? ' • ' + esc(s.grade) : '') : '') +
        (openingBalanceOf(s) > 0 ? ' • رصيد أولي ' + fmtMoney(openingBalanceOf(s)) : '') +
        (s.notes ? '<br>' + esc(s.notes) : '') + '</div></div>' +
        '<div class="row"><button class="btn btn-ghost btn-sm" data-student-qr="' + s.id + '">📷 QR</button>' +
        '<button class="btn btn-ghost btn-sm" data-edit-student="' + s.id + '">تعديل</button>' +
        '<button class="btn btn-danger btn-sm" data-del-student="' + s.id + '">حذف</button></div></div>';
    });
    h += '</div>';
    return h;
  }
  function fillStudentForm(s) {
    el('s-name').value = s.name || '';
    el('s-group').value = s.group_id || '';
    el('s-phone').value = s.phone || '';
    el('s-parent').value = s.parent_phone || '';
    el('s-notes').value = s.notes || '';
    var sc = el('s-school'); if (sc) sc.value = s.school || '';
    var gr = el('s-grade'); if (gr) gr.value = s.grade || '';
    var bal = el('s-balance'); if (bal) bal.value = s.opening_balance || 0;
  }

  /* ---------------- Attendance ---------------- */
  function renderAttendance() {
    var h = '<div class="card"><h3>تحضير الحضور والغياب</h3>' +
      '<div class="form-grid"><div class="field"><label>المجموعة</label><select id="at-group"><option value="">— اختر المجموعة —</option>' +
      data.groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.attGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>التاريخ</label><input id="at-date" type="date" value="' + (ui.attDate || todayStr()) + '"></div></div></div>';
    var gid = ui.attGroup;
    var date = ui.attDate || todayStr();
    if (!gid) { h += '<div class="card"><div class="empty">اختر مجموعة لعرض طلابها وتحضيرهم.</div></div>'; return h; }
    var students = data.students.filter(function (s) { return s.group_id === gid; });
    var saved = {};
    data.attendance.forEach(function (a) {
      if (a.group_id === gid && a.att_date === date) saved[a.student_id] = a.status;
    });
    if (!Object.keys(ui.attMarks).length) {
      students.forEach(function (s) { ui.attMarks[s.id] = saved[s.id] || 'حاضر'; });
    }
    h += '<div class="card"><h3>طلاب المجموعة — ' + esc((groupById(gid) || {}).name || '') + ' • ' + fmtDate(date) + '</h3>';
    if (!students.length) h += '<div class="empty">لا يوجد طلاب في هذه المجموعة بعد.</div>';
    students.forEach(function (s) {
      var cur = ui.attMarks[s.id] || 'حاضر';
      h += '<div class="att-row"><div class="att-name">' + esc(s.name) + '</div><div class="att-btns">' +
        ATT_STATUSES.map(function (st) {
          return '<button class="att-btn' + (cur === st ? ' on-' + (st === 'حاضر' ? 'present' : st === 'غائب' ? 'absent' : 'late') : '') + '" data-att="' + s.id + '|' + st + '">' + st + '</button>';
        }).join('') + '</div></div>';
    });
    h += '<div class="form-error" id="at-error"></div>' +
      '<button class="btn btn-primary btn-block" id="btn-save-att">حفظ التحضير</button></div>';
    /* ملخص الحضور هذا الشهر + أحدث الأنشطة */
    var mm = todayStr().slice(0, 7);
    var mRows = data.attendance.filter(function (a) { return (a.att_date || '').slice(0, 7) === mm; });
    var mPresent = mRows.filter(function (a) { return a.status === 'حاضر'; }).length;
    var mAbsent = mRows.filter(function (a) { return a.status === 'غائب'; }).length;
    var mLate = mRows.filter(function (a) { return a.status === 'متأخر'; }).length;
    var mDays = {};
    mRows.forEach(function (a) { mDays[a.att_date] = true; });
    var mPct = mRows.length ? Math.round((mPresent + mLate) / mRows.length * 100) : null;
    h += '<div class="card"><h3>ملخص الحضور — ' + fmtMonth(mm) + '</h3><div class="stats stats-4">' +
      '<div class="stat"><b>' + mPresent + '</b><span>حضور</span></div>' +
      '<div class="stat"><b>' + mAbsent + '</b><span>غياب</span></div>' +
      '<div class="stat"><b>' + (mPct === null ? '—' : mPct + '٪') + '</b><span>نسبة الحضور</span></div>' +
      '<div class="stat"><b>' + Object.keys(mDays).length + '</b><span>يوم حضور</span></div>' +
      '</div></div>';
    var recent = data.attendance.slice().sort(function (a, b) {
      return (b.att_date || '') < (a.att_date || '') ? -1 : (b.att_date || '') > (a.att_date || '') ? 1 : 0;
    }).slice(0, 8);
    h += '<div class="card"><h3>أحدث الأنشطة</h3>';
    if (!recent.length) h += '<div class="empty">لا توجد أنشطة حضور بعد.</div>';
    recent.forEach(function (a) {
      var s = studentById(a.student_id);
      var g = groupById(a.group_id);
      var badge = a.status === 'حاضر' ? 'present' : a.status === 'غائب' ? 'absent' : 'late';
      h += '<div class="list-item"><div><div class="t">' + esc(s ? s.name : 'طالب') + '</div><div class="s">' + (g ? esc(g.name) : '') + ' • ' + fmtDate(a.att_date) + '</div></div><span class="badge ' + badge + '">' + a.status + '</span></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- Exams & grades ---------------- */
  function renderExams() {
    var h = '<div class="card"><h3>امتحان جديد</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>المجموعة</label><select id="e-group">' +
      data.groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.examGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>عنوان الامتحان *</label><input id="e-title" placeholder="مثال: امتحان الوحدة الأولى"></div>' +
      '<div class="field"><label>التاريخ</label><input id="e-date" type="date" value="' + todayStr() + '"></div>' +
      '<div class="field"><label>الدرجة الكلية</label><input id="e-total" type="number" min="1" step="1" value="100"></div>' +
      '</div><div class="form-error" id="e-error"></div>' +
      '<button class="btn btn-primary" id="btn-save-exam">إضافة الامتحان</button></div>';
    h += '<div class="card"><h3>الامتحانات</h3>';
    if (!data.exams.length) h += '<div class="empty">لسه مفيش امتحانات — أضف أول امتحان من النموذج فوق.</div>';
    data.exams.forEach(function (e) {
      var g = groupById(e.group_id);
      var n = data.grades.filter(function (gr) { return gr.exam_id === e.id; }).length;
      h += '<div class="list-item"><div><div class="t">' + esc(e.title) + '</div><div class="s">' +
        (g ? esc(g.name) : '') + ' • ' + fmtDate(e.exam_date) + ' • من ' + e.total_mark + ' • ' + n + ' درجة مسجلة</div></div>' +
        '<div class="row"><button class="btn btn-primary btn-sm" data-open-exam="' + e.id + '">' + (ui.examId === e.id ? 'إغلاق' : 'إدخال الدرجات') + '</button>' +
        '<button class="btn btn-danger btn-sm" data-del-exam="' + e.id + '">حذف</button></div></div>';
      if (ui.examId === e.id) h += renderGradeEntry(e);
    });
    h += '</div>';
    return h;
  }
  function renderGradeEntry(e) {
    var students = data.students.filter(function (s) { return s.group_id === e.group_id; });
    var saved = {};
    data.grades.forEach(function (g) { if (g.exam_id === e.id) saved[g.student_id] = g.mark; });
    if (!Object.keys(ui.gradeMarks).length) {
      students.forEach(function (s) { ui.gradeMarks[s.id] = (saved[s.id] == null ? '' : saved[s.id]); });
    }
    var h = '<div class="card" style="background:#eef7fd"><h4>درجات — ' + esc(e.title) + ' (من ' + e.total_mark + ')</h4>';
    if (!students.length) h += '<div class="empty">لا يوجد طلاب في هذه المجموعة بعد.</div>';
    students.forEach(function (s) {
      h += '<div class="att-row"><div class="att-name">' + esc(s.name) + '</div>' +
        '<input type="number" min="0" max="' + e.total_mark + '" step="0.5" style="width:90px;padding:8px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:15px" data-grade="' + s.id + '" value="' + esc(ui.gradeMarks[s.id] == null ? '' : ui.gradeMarks[s.id]) + '" placeholder="الدرجة"></div>';
    });
    var scored = students.map(function (s) {
      var m = parseFloat(ui.gradeMarks[s.id]);
      return isNaN(m) ? null : { name: s.name, mark: m };
    }).filter(function (x) { return x; }).sort(function (a, b) { return b.mark - a.mark; });
    if (scored.length) {
      h += '<h4>أوائل المجموعة</h4>';
      scored.slice(0, 3).forEach(function (x, i) {
        h += '<div class="list-item"><div><div class="t">' + (i + 1) + ' — ' + esc(x.name) + '</div><div class="s">' + x.mark + ' / ' + e.total_mark + ' (' + Math.round(x.mark / e.total_mark * 100) + '٪)</div></div></div>';
      });
    }
    h += '<div class="form-error" id="gr-error"></div>' +
      '<button class="btn btn-primary" id="btn-save-grades">حفظ الدرجات</button></div>';
    return h;
  }

  /* ---------------- Schedule ---------------- */
  function renderSchedule() {
    var h = '<div class="card"><h3>جدول الحصص الأسبوعي</h3><p class="note">مواعيد كل مجموعة — تُضبط من «تعديل المواعيد الأسبوعية» في تبويب المجموعات.</p>';
    if (!data.groups.length) { h += '<div class="empty">لسه مفيش مجموعات — أضف مجموعة من تبويب «المجموعات».</div></div>'; return h; }
    var todayIdx = new Date().getDay();
    WEEK_ORDER.forEach(function (di) {
      var sessions = groupSessionsOn(di);
      var isToday = di === todayIdx;
      h += '<h4>' + WEEKDAYS[di] + (isToday ? ' <span class="badge today-badge">اليوم</span>' : '') + '</h4>';
      if (!sessions.length) h += '<div class="empty">لا توجد حصص.</div>';
      sessions.forEach(function (ss) {
        var n = data.students.filter(function (s) { return s.group_id === ss.g.id; }).length;
        var timeTxt = ss.slot.from ? ss.slot.from + (ss.slot.to ? ' – ' + ss.slot.to : '') : '';
        h += '<div class="list-item"><div><div class="t">' + esc(ss.g.name) + '</div><div class="s">' + esc(ss.g.level || '') + (timeTxt ? ' • ' + esc(timeTxt) : '') + ' • ' + n + ' طالب</div></div>' +
          '<button class="btn btn-ghost btn-sm" data-goto-att="' + ss.g.id + '">تحضير</button></div>';
      });
    });
    h += '</div>';
    return h;
  }

  /* ---------------- Reports ---------------- */
  function renderReports() {
    var cutoff = '';
    if (ui.reportRecent30) {
      var cd = new Date();
      cd.setDate(cd.getDate() - 30);
      cutoff = cd.getFullYear() + '-' + ('0' + (cd.getMonth() + 1)).slice(-2) + '-' + ('0' + cd.getDate()).slice(-2);
    }
    var scopeStudents = ui.reportGroup ? data.students.filter(function (s) { return s.group_id === ui.reportGroup; }) : data.students;
    var attScope = data.attendance.filter(function (a) {
      return (!ui.reportGroup || a.group_id === ui.reportGroup) && (!cutoff || (a.att_date || '') >= cutoff);
    });
    var attPct = attScope.length ? Math.round(attScope.filter(function (a) { return a.status !== 'غائب'; }).length / attScope.length * 100) : null;
    var avgSum = 0, avgN = 0;
    data.grades.forEach(function (gr) {
      var inScope = scopeStudents.some(function (s) { return s.id === gr.student_id; });
      if (!inScope) return;
      var e = examById(gr.exam_id);
      if (!e || !parseFloat(e.total_mark)) return;
      if (cutoff && (e.exam_date || '') < cutoff) return;
      avgSum += (parseFloat(gr.mark) / parseFloat(e.total_mark)) * 100; avgN++;
    });
    var avgAll = avgN ? Math.round(avgSum / avgN) : null;
    var topsCount = scopeStudents.filter(function (s) { var a = avgPct(s.id); return a !== null && a >= 85; }).length;
    var h = '<div class="card"><h3>نظرة عامة</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>المجموعة</label><select id="rp-group"><option value="">كل المجموعات</option>' +
      data.groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.reportGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>الفترة</label><select id="rp-range"><option value="">كل الوقت</option><option value="30"' + (ui.reportRecent30 ? ' selected' : '') + '>آخر 30 يوم</option></select></div>' +
      '</div>' +
      '<div class="stats stats-4">' +
      '<div class="stat"><b>' + scopeStudents.length + '</b><span>إجمالي الطلاب</span></div>' +
      '<div class="stat"><b>' + (attPct === null ? '—' : attPct + '٪') + '</b><span>نسبة الحضور</span></div>' +
      '<div class="stat"><b>' + (avgAll === null ? '—' : avgAll + '٪') + '</b><span>متوسط الدرجات</span></div>' +
      '<div class="stat"><b>' + topsCount + '</b><span>الأوائل (85٪+)</span></div>' +
      '</div></div>';
    h += '<div class="card"><h3>تقرير طالب</h3>' +
      '<div class="field"><label>الطالب</label><select id="rp-student"><option value="">— اختر الطالب —</option>' +
      scopeStudents.map(function (s) { return '<option value="' + s.id + '"' + (ui.reportStudent === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>';
    var sid = ui.reportStudent;
    if (sid) {
      var s = studentById(sid);
      var g = s ? groupById(s.group_id) : null;
      var pct = attendancePct(sid);
      var rows = data.attendance.filter(function (a) { return a.student_id === sid && (!cutoff || (a.att_date || '') >= cutoff); });
      var present = rows.filter(function (a) { return a.status === 'حاضر' || a.status === 'متأخر'; }).length;
      var grades = data.grades.filter(function (gr) {
        if (gr.student_id !== sid) return false;
        if (!cutoff) return true;
        var e = examById(gr.exam_id);
        return e && (e.exam_date || '') >= cutoff;
      });
      h += '<div id="student-report"><h4>تقرير الطالب: ' + esc(s.name) + '</h4>' +
        '<p class="note">المجموعة: ' + esc(g ? g.name : '—') + ' • الموبايل: ' + esc(s.phone || '—') + ' • ولي الأمر: ' + esc(s.parent_phone || '—') +
        (s.school ? ' • المدرسة: ' + esc(s.school) : '') + (s.grade ? ' • الصف: ' + esc(s.grade) : '') +
        (openingBalanceOf(s) > 0 ? ' • رصيد أولي: ' + fmtMoney(openingBalanceOf(s)) : '') + '</p>' +
        '<p><b>نسبة الحضور: ' + (pct === null ? 'لا توجد بيانات حضور بعد' : pct + '٪ (' + present + ' من ' + rows.length + ' حصة)') + '</b></p>' +
        '<h4>الدرجات</h4>';
      if (!grades.length) h += '<div class="empty">لا توجد درجات مسجلة بعد.</div>';
      else grades.forEach(function (gr) {
        var e = examById(gr.exam_id);
        if (!e) return;
        h += '<div class="list-item"><div><div class="t">' + esc(e.title) + '</div><div class="s">' + fmtDate(e.exam_date) + '</div></div><b>' + gr.mark + ' / ' + e.total_mark + ' (' + Math.round(gr.mark / e.total_mark * 100) + '٪)</b></div>';
      });
      h += '</div><button class="btn btn-primary" id="btn-print-report">طباعة التقرير PDF</button>';
    }
    h += '</div>';
    var m = ui.reportMonth || monthStr();
    var attRows = data.attendance.filter(function (a) { return (a.att_date || '').slice(0, 7) === m; });
    var attPresent = attRows.filter(function (a) { return a.status === 'حاضر' || a.status === 'متأخر'; }).length;
    var pays = data.payments.filter(function (p) { return p.month === m; });
    var collected = pays.filter(function (p) { return p.paid; }).reduce(function (sum, p) { return sum + parseFloat(p.amount || 0); }, 0);
    var pending = 0;
    data.students.forEach(function (s) {
      var g2 = groupById(s.group_id);
      var fee = g2 ? parseFloat(g2.monthly_fee || 0) : 0;
      var paid = pays.some(function (p) { return p.student_id === s.id && p.paid; });
      if (fee > 0 && !paid) pending += fee;
    });
    h += '<div class="card"><h3>ملخص الشهر</h3>' +
      '<div class="field"><label>الشهر</label><input id="rp-month" type="month" value="' + m + '"></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + data.students.length + '</b><span>طالب</span></div>' +
      '<div class="stat"><b>' + (attRows.length ? Math.round(attPresent / attRows.length * 100) + '٪' : '—') + '</b><span>نسبة الحضور</span></div>' +
      '<div class="stat"><b>' + fmtMoney(collected) + '</b><span>تم تحصيله</span></div>' +
      '<div class="stat amber"><b>' + fmtMoney(pending) + '</b><span>متبقٍّ</span></div>' +
      '</div><p class="note">شهر ' + fmtMonth(m) + ' — ' + attRows.length + ' سجل حضور.</p></div>';
    return h;
  }

  /* ---------------- Parent messages ---------------- */
  function buildMsg(kind, s) {
    var g = groupById(s.group_id);
    var gname = g ? g.name : 'المجموعة';
    var pct = attendancePct(s.id);
    var lastGrade = null, lastExam = null;
    data.grades.filter(function (gr) { return gr.student_id === s.id; }).forEach(function (gr) {
      var e = examById(gr.exam_id);
      if (e && (!lastExam || (e.exam_date || '') > (lastExam.exam_date || ''))) { lastExam = e; lastGrade = gr; }
    });
    if (kind === 'غياب') {
      return 'السلام عليكم،\nنحيطكم علمًا بأن الطالب ' + s.name + ' (' + gname + ') تغيّب عن حصة اليوم. نرجو المتابعة معه.\nمع تحيات ' + teacher.name;
    }
    if (kind === 'درجة') {
      var gradeTxt = lastGrade ? ('حصل على ' + lastGrade.mark + ' من ' + lastExam.total_mark + ' في ' + lastExam.title) : 'لم تُسجَّل له درجات بعد';
      return 'السلام عليكم،\nنتيجة الطالب ' + s.name + ' (' + gname + '): ' + gradeTxt + '.\nمع تحيات ' + teacher.name;
    }
    var m = monthStr();
    var pay = data.payments.find(function (p) { return p.student_id === s.id && p.month === m; });
    var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
    var amountTxt = (pay && pay.paid) ? 'تم دفع اشتراك شهر ' + fmtMonth(m) + '، شكرًا لكم' : 'اشتراك شهر ' + fmtMonth(m) + ' (' + fmtMoney(fee) + ') لم يُدفع بعد، نرجو السداد';
    return 'السلام عليكم،\nبخصوص الطالب ' + s.name + ' (' + gname + '): ' + amountTxt + '.\nمع تحيات ' + teacher.name;
  }
  function renderMessages() {
    var h = '<div class="card"><h3>رسائل جاهزة لأولياء الأمور</h3>' +
      '<p class="note">نصوص جاهزة تتبعت على واتساب — انسخها أو ابعتها مباشرة من زرار واتساب. النظام لا يرسل تلقائيًا.</p>' +
      '<div class="form-grid">' +
      '<div class="field"><label>الطالب</label><select id="mg-student"><option value="">— اختر الطالب —</option>' +
      data.students.map(function (s) { return '<option value="' + s.id + '"' + (ui.msgStudent === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>نوع الرسالة</label><select id="mg-kind">' +
      ['غياب', 'درجة', 'اشتراك'].map(function (k) { return '<option value="' + k + '"' + (ui.msgKind === k ? ' selected' : '') + '>' + (k === 'غياب' ? 'إخطار غياب' : k === 'درجة' ? 'إخطار درجة امتحان' : 'تذكير بالاشتراك') + '</option>'; }).join('') + '</select></div>' +
      '</div>';
    var sid = ui.msgStudent;
    if (!sid) { h += '<div class="empty">اختر طالبًا لعرض الرسالة الجاهزة.</div></div>'; return h; }
    var s = studentById(sid);
    var text = buildMsg(ui.msgKind, s);
    var phone = s.parent_phone || s.phone || '';
    var link = phone ? waLink(phone, text) : '';
    h += '<div class="field"><label>نص الرسالة (قابل للتعديل)</label><textarea id="mg-text" style="min-height:130px">' + esc(text) + '</textarea></div>' +
      '<div class="form-error" id="mg-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-copy-msg">نسخ الرسالة</button>' +
      (link ? '<a class="btn btn-amber" href="' + link + '" target="_blank" rel="noopener">فتح في واتساب</a>' : '<span class="note">لا يوجد رقم موبايل مسجل لهذا الطالب.</span>') + '</div></div>';
    return h;
  }

  /* ---------------- Payments ---------------- */
  function renderPayments() {
    var m = ui.payMonth || monthStr();
    var h = '<div class="card"><h3>اشتراكات الشهر</h3>' +
      '<div class="field"><label>الشهر</label><input id="pay-month" type="month" value="' + m + '"></div>';
    var pays = {};
    data.payments.forEach(function (p) { if (p.month === m) pays[p.student_id] = p; });
    var collected = 0, pending = 0, remainingCount = 0;
    var isCurrentMonth = (m === monthStr());
    var rows = data.students.map(function (s) {
      var g = groupById(s.group_id);
      var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
      var p = pays[s.id];
      var paid = !!(p && p.paid);
      var bal = openingBalanceOf(s);
      if (fee > 0) { if (paid) collected += parseFloat(p.amount || fee); else { pending += fee; remainingCount++; } }
      if (isCurrentMonth && !paid && bal > 0) pending += bal;
      return { s: s, g: g, fee: fee, p: p, paid: paid, bal: bal };
    });
    var avgPctCol = (collected + pending) > 0 ? Math.round(collected / (collected + pending) * 100) : null;
    h += '<div class="stats stats-4">' +
      '<div class="stat"><b>' + fmtMoney(collected) + '</b><span>إجمالي المحصّل</span></div>' +
      '<div class="stat amber"><b>' + fmtMoney(pending) + '</b><span>متبقٍّ</span></div>' +
      '<div class="stat"><b>' + remainingCount + '</b><span>طلاب متبقون</span></div>' +
      '<div class="stat"><b>' + (avgPctCol === null ? '—' : avgPctCol + '٪') + '</b><span>متوسط التحصيل</span></div>' +
      '</div>';
    var showRows = ui.payOnlyUnpaid ? rows.filter(function (r) { return !r.paid; }) : rows;
    if (ui.payOnlyUnpaid) h += '<div class="banner warn">عرض المتأخرين عن الدفع فقط — <button class="link-btn" id="btn-show-all-pay">عرض الكل</button></div>';
    if (!data.students.length) h += '<div class="empty">لسه مفيش طلاب — أضف طلابًا من تبويب «الطلاب».</div>';
    else if (!showRows.length) h += '<div class="empty">لا يوجد متأخرون — كل الطلاب مسددين. 👏</div>';
    showRows.forEach(function (r) {
      h += '<div class="att-row"><div><div class="att-name">' + esc(r.s.name) + '</div><div class="s" style="font-size:13px;color:var(--muted)">' +
        (r.g ? esc(r.g.name) : 'بدون مجموعة') + ' • ' + fmtMoney(r.fee) +
        (r.bal > 0 ? ' • رصيد أولي ' + fmtMoney(r.bal) : '') +
        (r.paid && r.p && r.p.paid_date ? ' • دُفع ' + fmtDate(r.p.paid_date) : '') + '</div></div>' +
        '<button class="btn ' + (r.paid ? 'btn-primary' : 'btn-ghost') + ' btn-sm" data-pay="' + r.s.id + '">' + (r.paid ? '✓ مدفوع' : 'تسجيل الدفع') + '</button></div>';
    });
    h += '</div>';
    h += '<div class="card"><h3>التحصيل حسب المجموعة — ' + fmtMonth(m) + '</h3>';
    if (!data.groups.length) h += '<div class="empty">لا توجد مجموعات بعد.</div>';
    data.groups.forEach(function (g) {
      var gs = rows.filter(function (r) { return r.g && r.g.id === g.id && r.fee > 0; });
      var total = 0, col = 0;
      gs.forEach(function (r) { total += r.fee; if (r.paid) col += parseFloat((r.p && r.p.amount) || r.fee); });
      var pct = total ? Math.round(col / total * 100) : 0;
      h += '<div style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>' + esc(g.name) + '</b><span class="note">' + fmtMoney(col) + ' / ' + fmtMoney(total) + ' (' + pct + '٪)</span></div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- الحسابات (التوريدات والمصاريف) ---------------- */
  function renderLedger() {
    var m = ui.ledgerMonth || monthStr();
    var entries = data.ledger.filter(function (l) { return l.month === m; });
    var income = 0, expense = 0;
    entries.forEach(function (l) { if (l.kind === 'توريد') income += parseFloat(l.amount || 0); else expense += parseFloat(l.amount || 0); });
    var h = '<div class="card"><h3>🧾 الحسابات — التوريدات والمصاريف</h3>' +
      '<div class="field"><label>الشهر</label><input id="ld-month" type="month" value="' + m + '"></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + fmtMoney(income) + '</b><span>التوريدات</span></div>' +
      '<div class="stat"><b>' + fmtMoney(expense) + '</b><span>المصاريف</span></div>' +
      '<div class="stat"><b>' + fmtMoney(income - expense) + '</b><span>الإجمالي</span></div>' +
      '</div></div>';
    h += '<div class="card"><h3>إضافة قيد</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>النوع</label><select id="ld-kind"><option value="توريد"' + (ui.ledgerKind === 'توريد' ? ' selected' : '') + '>توريد (دخل)</option><option value="مصروف"' + (ui.ledgerKind === 'مصروف' ? ' selected' : '') + '>مصروف</option></select></div>' +
      '<div class="field"><label>المبلغ (جنيه) *</label><input id="ld-amount" type="number" min="0" step="0.5" placeholder="0"></div>' +
      '<div class="field"><label>التاريخ</label><input id="ld-date" type="date" value="' + todayStr() + '"></div>' +
      '<div class="field"><label>البيان</label><input id="ld-note" placeholder="مثال: اشتراكات مجموعة السبت"></div>' +
      '</div><div class="form-error" id="ld-error"></div>' +
      '<button class="btn btn-primary" id="btn-save-ledger">إضافة القيد</button></div>';
    h += '<div class="card"><h3>قيود ' + fmtMonth(m) + ' (' + entries.length + ')</h3>';
    if (!entries.length) h += '<div class="empty">لا توجد قيود في هذا الشهر — أضف أول قيد من النموذج فوق.</div>';
    entries.forEach(function (l) {
      h += '<div class="list-item"><div><div class="t">' + (l.kind === 'توريد' ? '⬆️ توريد' : '⬇️ مصروف') + ' — ' + fmtMoney(l.amount) + '</div><div class="s">' + esc(l.note || '') + ' • ' + fmtDate(l.entry_date) + '</div></div>' +
        '<button class="btn btn-danger btn-sm" data-del-ledger="' + l.id + '">حذف</button></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- Bindings per tab ---------------- */
  function bindTab() {
    /* dashboard + schedule: go to attendance */
    var gotoBtns = document.querySelectorAll('[data-goto-att]');
    for (var i = 0; i < gotoBtns.length; i++) {
      gotoBtns[i].onclick = function () {
        ui.attGroup = this.getAttribute('data-goto-att');
        ui.attDate = todayStr();
        ui.attMarks = {};
        tab = 'attendance';
        renderMain();
        window.scrollTo(0, 0);
      };
    }
    if (tab === 'home') bindHome();
    else if (tab === 'groups') bindGroups();
    else if (tab === 'students') bindStudents();
    else if (tab === 'attendance') bindAttendance();
    else if (tab === 'exams') bindExams();
    else if (tab === 'reports') bindReports();
    else if (tab === 'messages') bindMessages();
    else if (tab === 'payments') bindPayments();
    else if (tab === 'ledger') bindLedger();
    else if (tab === 'sheets') bindSheets();
    else if (tab === 'search') bindSearch();
    else if (tab === 'alerts') bindAlerts();
    else if (tab === 'menu') bindMenu();
    else if (tab === 'admin') bindAdmin();
    /* Student QR modal (can be open from the students tab) */
    if (ui.qrStudentId) {
      drawStudentQR();
      var qc2 = el('btn-qr-student-close');
      if (qc2) qc2.onclick = function () { ui.qrStudentId = ''; renderMain(); };
      var qp2 = el('btn-qr-student-print');
      if (qp2) qp2.onclick = function () { var st = studentById(ui.qrStudentId); if (st) printQrCards([st]); };
      var qm = el('qr-modal');
      if (qm) qm.onclick = function (e) { if (e.target === qm) { ui.qrStudentId = ''; renderMain(); } };
    }
    /* Slots editor modal (from the groups tab) */
    if (ui.slotsOpen) bindSlotsModal();
  }
  function bindSlotsModal() {
    var close = function () { ui.slotsOpen = false; slotsDraft = null; renderMain(); };
    var c1 = el('btn-slots-close'); if (c1) c1.onclick = close;
    var c2 = el('btn-slots-cancel'); if (c2) c2.onclick = close;
    var sv = el('btn-slots-save');
    if (sv) sv.onclick = function () {
      ui.formSlots = JSON.stringify(slotsDraft || blankSlots());
      ui.slotsOpen = false; slotsDraft = null;
      renderMain();
    };
    var onChecks = document.querySelectorAll('[data-slot-on]');
    for (var i = 0; i < onChecks.length; i++) onChecks[i].onchange = function () {
      var idx = parseInt(this.getAttribute('data-slot-on'), 10);
      slotsDraft[idx].on = this.checked;
      renderMain();
    };
    var froms = document.querySelectorAll('[data-slot-from]');
    for (var j = 0; j < froms.length; j++) froms[j].onchange = function () {
      slotsDraft[parseInt(this.getAttribute('data-slot-from'), 10)].from = this.value;
    };
    var tos = document.querySelectorAll('[data-slot-to]');
    for (var k = 0; k < tos.length; k++) tos[k].onchange = function () {
      slotsDraft[parseInt(this.getAttribute('data-slot-to'), 10)].to = this.value;
    };
    var modal = el('slots-modal');
    if (modal) modal.onclick = function (e) { if (e.target === modal) close(); };
  }
  function bindHome() {
    var qo = el('btn-qr-open');
    if (qo) qo.onclick = function () { ui.qrOpen = true; ui.qrScanGroup = ''; renderMain(); window.scrollTo(0, 0); };
    var qc = el('btn-qr-close');
    if (qc) qc.onclick = function () { ui.qrOpen = false; renderMain(); };
    var su = el('btn-show-unpaid');
    if (su) su.onclick = function () { ui.payOnlyUnpaid = true; ui.payMonth = monthStr(); tab = 'payments'; renderMain(); window.scrollTo(0, 0); };
    var op = el('btn-open-payments');
    if (op) op.onclick = function () { ui.payOnlyUnpaid = false; tab = 'payments'; renderMain(); window.scrollTo(0, 0); };
    var qg = el('qr-group');
    if (qg) qg.onchange = function () {
      ui.qrScanGroup = qg.value;
      var list = el('qr-list');
      if (list) { list.innerHTML = qrListHtml(); bindQrList(); }
    };
    if (ui.qrOpen) startQrScan();
    bindQrList();
  }
  function bindSheets() {
    var sel = el('sh-group');
    if (sel) sel.onchange = function () { ui.sheetGroup = sel.value; renderMain(); };
    var pr = el('btn-print-sheet');
    if (pr) pr.onclick = function () {
      document.body.classList.add('print-sheet');
      var done = function () { document.body.classList.remove('print-sheet'); };
      window.addEventListener('afterprint', done, { once: true });
      setTimeout(done, 2000);
      window.print();
    };
  }
  function bindSearch() {
    var inp = el('q-search');
    if (inp) {
      inp.oninput = function () {
        ui.searchQuery = inp.value;
        var res = el('q-results');
        if (res) { res.innerHTML = searchResultsHtml(ui.searchQuery); bindSearchResults(); }
      };
    }
    bindSearchResults();
  }
  function bindSearchResults() {
    var rb = document.querySelectorAll('[data-search-report]');
    for (var i = 0; i < rb.length; i++) rb[i].onclick = function () { ui.reportStudent = this.getAttribute('data-search-report'); tab = 'reports'; renderMain(); window.scrollTo(0, 0); };
    var mb = document.querySelectorAll('[data-search-msg]');
    for (var j = 0; j < mb.length; j++) mb[j].onclick = function () { ui.msgStudent = this.getAttribute('data-search-msg'); tab = 'messages'; renderMain(); window.scrollTo(0, 0); };
  }
  function bindAlerts() {
    var mr = el('btn-mark-read');
    if (mr) mr.onclick = function () {
      var ids = buildAlerts().map(function (a) { return a.id; });
      var read = readAlertIds();
      ids.forEach(function (id) { if (read.indexOf(id) === -1) read.push(id); });
      storeSet(READ_ALERTS_KEY, JSON.stringify(read));
      renderMain();
    };
    var btns = document.querySelectorAll('[data-alert-pay]');
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () { ui.payOnlyUnpaid = true; ui.payMonth = monthStr(); tab = 'payments'; renderMain(); window.scrollTo(0, 0); };
  }
  function bindMenu() {
    var lo = el('btn-logout-menu');
    if (lo) lo.onclick = function () { clearSession(); renderLanding(); };
    var addSub = el('btn-add-subject');
    if (addSub) addSub.onclick = function () {
      var inp = el('mg-subject-new');
      var v = inp.value.trim();
      if (!v) return;
      if (ui.subjectsDraft.indexOf(v) === -1) ui.subjectsDraft.push(v);
      renderMain();
    };
    var delChips = document.querySelectorAll('[data-chip-del]');
    for (var i = 0; i < delChips.length; i++) delChips[i].onclick = function () {
      ui.subjectsDraft.splice(parseInt(this.getAttribute('data-chip-del'), 10), 1);
      renderMain();
    };
    var sv = el('btn-save-settings');
    if (sv) sv.onclick = async function () {
      var name = el('mg-name').value.trim();
      var phone = el('mg-phone').value.trim();
      if (!name || !phone) { el('mg-settings-error').textContent = 'اكتب الاسم ورقم الموبايل'; return; }
      sv.disabled = true;
      try {
        var f = { name: name, phone: phone, subjects: JSON.stringify(ui.subjectsDraft) };
        try { await call(function () { return DB.updateTeacher(teacher.id, f); }); }
        catch (err0) {
          if (/column|subjects/i.test(err0.message || '')) {
            delete f.subjects;
            await call(function () { return DB.updateTeacher(teacher.id, f); });
          } else throw err0;
        }
        teacher.name = name; teacher.phone = phone; teacher.subjects = f.subjects || teacher.subjects || '';
        storeSet(SESSION_KEY, JSON.stringify(teacher));
        renderMain();
        showToast('تم حفظ الإعدادات ✓');
      } catch (err) { el('mg-settings-error').textContent = 'حدث خطأ: ' + err.message; sv.disabled = false; }
    };
  }
  function bindAdmin() {
    var wire = function (attr, status, doneMsg) {
      var btns = document.querySelectorAll('[' + attr + ']');
      for (var i = 0; i < btns.length; i++) {
        btns[i].onclick = async function () {
          var btn = this;
          var id = btn.getAttribute(attr);
          var t = null;
          (adminTeachers || []).forEach(function (x) { if (x.id === id) t = x; });
          btn.disabled = true;
          try {
            await call(function () { return DB.updateTeacher(id, { status: status }); });
            if (t) t.status = status;
            renderMain();
            showToast(doneMsg + (t ? ' ' + t.name : '') + ' ✓');
          } catch (err) {
            btn.disabled = false;
            showToast('حدث خطأ: ' + err.message);
          }
        };
      }
    };
    wire('data-activate', 'active', 'تم تفعيل حساب');
    wire('data-deactivate', 'pending', 'تم إيقاف حساب');
  }
  function bindGroups() {
    if (editingGroupId && !ui.groupDraft) { var g0 = groupById(editingGroupId); if (g0) fillGroupForm(g0); }
    var cg = el('btn-cancel-group');
    if (cg) cg.onclick = function () { editingGroupId = null; ui.formSlots = ''; ui.groupDraft = null; renderMain(); };
    var es = el('btn-edit-slots');
    if (es) es.onclick = function () {
      ui.groupDraft = { name: el('g-name').value, level: el('g-level').value, fee: el('g-fee').value };
      var base = null;
      if (ui.formSlots) { try { base = JSON.parse(ui.formSlots); } catch (e) { base = null; } }
      if (!base && editingGroupId) { var g0b = groupById(editingGroupId); base = g0b ? parseSlots(g0b) : null; }
      slotsDraft = (base && base.length) ? base.map(function (s) { return { day: s.day, on: !!s.on, from: s.from || '', to: s.to || '' }; }) : blankSlots();
      ui.slotsOpen = true;
      renderMain();
    };
    var sg = el('btn-save-group');
    if (sg) sg.onclick = async function () {
      var name = el('g-name').value.trim();
      if (!name) { el('g-error').textContent = 'اكتب اسم المجموعة'; return; }
      var f = {
        name: name,
        level: el('g-level').value.trim() || null,
        slots: ui.formSlots || null,
        monthly_fee: parseFloat(el('g-fee').value) || 0
      };
      sg.disabled = true;
      try {
        if (editingGroupId) await call(function () { return DB.updateGroup(editingGroupId, f); });
        else { f.teacher_id = teacher.id; await call(function () { return DB.createGroup(f); }); }
        editingGroupId = null;
        ui.formSlots = '';
        ui.groupDraft = null;
        await loadAll(); renderMain();
        showToast('تم حفظ المجموعة ✓');
      } catch (err) { el('g-error').textContent = 'حدث خطأ: ' + err.message; sg.disabled = false; }
    };
    var eb = document.querySelectorAll('[data-edit-group]');
    for (var i = 0; i < eb.length; i++) eb[i].onclick = function () {
      editingGroupId = this.getAttribute('data-edit-group');
      ui.groupDraft = null;
      var g0c = groupById(editingGroupId);
      ui.formSlots = g0c ? JSON.stringify(parseSlots(g0c)) : '';
      renderMain();
    };
    var db = document.querySelectorAll('[data-del-group]');
    for (var j = 0; j < db.length; j++) db[j].onclick = async function () {
      var id = this.getAttribute('data-del-group');
      if (!window.confirm('حذف هذه المجموعة؟ طلابها يبقون بدون مجموعة.')) return;
      try {
        var studs = data.students.filter(function (s) { return s.group_id === id; });
        for (var k = 0; k < studs.length; k++) {
          await call(function () { return DB.updateStudent(studs[k].id, { group_id: null }); });
        }
        await call(function () { return DB.deleteGroup(id); });
        await loadAll(); renderMain();
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    };
  }
  function bindStudents() {
    if (editingStudentId) { var s0 = studentById(editingStudentId); if (s0) fillStudentForm(s0); }
    var cs = el('btn-cancel-student');
    if (cs) cs.onclick = function () { editingStudentId = null; renderMain(); };
    var ss = el('btn-save-student');
    if (ss) ss.onclick = async function () {
      var name = el('s-name').value.trim();
      if (!name) { el('s-error').textContent = 'اكتب اسم الطالب'; return; }
      var f = {
        name: name,
        group_id: el('s-group').value || null,
        phone: el('s-phone').value.trim() || null,
        parent_phone: el('s-parent').value.trim() || null,
        notes: el('s-notes').value.trim() || null,
        school: (el('s-school') && el('s-school').value.trim()) || null,
        grade: (el('s-grade') && el('s-grade').value.trim()) || null,
        opening_balance: (el('s-balance') && parseFloat(el('s-balance').value)) || 0
      };
      ss.disabled = true;
      try {
        if (editingStudentId) await call(function () { return DB.updateStudent(editingStudentId, f); });
        else { f.teacher_id = teacher.id; await call(function () { return DB.createStudent(f); }); }
        editingStudentId = null;
        await loadAll(); renderMain();
        showToast('تم حفظ الطالب ✓');
      } catch (err) { el('s-error').textContent = 'حدث خطأ: ' + err.message; ss.disabled = false; }
    };
    var sch = el('st-search');
    if (sch) sch.oninput = function () { ui.studentSearch = sch.value; };
    sch.onchange = function () { renderMain(); var n = el('st-search'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    var sg2 = el('st-group');
    if (sg2) sg2.onchange = function () { ui.studentGroup = sg2.value; renderMain(); };
    var eb = document.querySelectorAll('[data-edit-student]');
    for (var i = 0; i < eb.length; i++) eb[i].onclick = function () { editingStudentId = this.getAttribute('data-edit-student'); renderMain(); };
    var pb = el('btn-print-qr-cards');
    if (pb) pb.onclick = function () { printQrCards(filteredStudents()); };
    var qb = document.querySelectorAll('[data-student-qr]');
    for (var q = 0; q < qb.length; q++) qb[q].onclick = function () { ui.qrStudentId = this.getAttribute('data-student-qr'); renderMain(); };
    var db = document.querySelectorAll('[data-del-student]');
    for (var j = 0; j < db.length; j++) db[j].onclick = async function () {
      var id = this.getAttribute('data-del-student');
      if (!window.confirm('حذف هذا الطالب نهائيًا؟')) return;
      try { await call(function () { return DB.deleteStudent(id); }); await loadAll(); renderMain(); }
      catch (err) { alert('حدث خطأ: ' + err.message); }
    };
  }
  function bindAttendance() {
    var gsel = el('at-group');
    if (gsel) gsel.onchange = function () { ui.attGroup = gsel.value; ui.attMarks = {}; renderMain(); };
    var dsel = el('at-date');
    if (dsel) dsel.onchange = function () { ui.attDate = dsel.value; ui.attMarks = {}; renderMain(); };
    var btns = document.querySelectorAll('[data-att]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].onclick = function () {
        var parts = this.getAttribute('data-att').split('|');
        ui.attMarks[parts[0]] = parts[1];
        var row = this.parentElement;
        var all = row.querySelectorAll('.att-btn');
        for (var k = 0; k < all.length; k++) all[k].className = 'att-btn';
        var cls = parts[1] === 'حاضر' ? 'on-present' : parts[1] === 'غائب' ? 'on-absent' : 'on-late';
        this.className = 'att-btn ' + cls;
      };
    }
    var sv = el('btn-save-att');
    if (sv) sv.onclick = async function () {
      var gid = ui.attGroup;
      var date = ui.attDate || todayStr();
      var students = data.students.filter(function (s) { return s.group_id === gid; });
      if (!students.length) return;
      var rows = students.map(function (s) {
        return { teacher_id: teacher.id, group_id: gid, student_id: s.id, att_date: date, status: ui.attMarks[s.id] || 'حاضر' };
      });
      sv.disabled = true;
      try {
        await call(function () { return DB.saveAttendance(rows); });
        await loadAll(); renderMain();
        showToast('تم حفظ التحضير ✓');
      } catch (err) { var e = el('at-error'); if (e) e.textContent = 'حدث خطأ: ' + err.message; sv.disabled = false; }
    };
  }
  function bindExams() {
    var gsel = el('e-group');
    if (gsel) gsel.onchange = function () { ui.examGroup = gsel.value; };
    var se = el('btn-save-exam');
    if (se) se.onclick = async function () {
      var title = el('e-title').value.trim();
      if (!title) { el('e-error').textContent = 'اكتب عنوان الامتحان'; return; }
      if (!data.groups.length) { el('e-error').textContent = 'أضف مجموعة أولًا من تبويب «المجموعات»'; return; }
      var f = {
        teacher_id: teacher.id,
        group_id: el('e-group').value || data.groups[0].id,
        title: title,
        exam_date: el('e-date').value || todayStr(),
        total_mark: parseFloat(el('e-total').value) || 100
      };
      se.disabled = true;
      try { await call(function () { return DB.createExam(f); }); await loadAll(); renderMain(); showToast('تمت إضافة الامتحان ✓'); }
      catch (err) { el('e-error').textContent = 'حدث خطأ: ' + err.message; se.disabled = false; }
    };
    var ob = document.querySelectorAll('[data-open-exam]');
    for (var i = 0; i < ob.length; i++) ob[i].onclick = function () {
      var id = this.getAttribute('data-open-exam');
      ui.examId = (ui.examId === id) ? '' : id;
      ui.gradeMarks = {};
      renderMain();
    };
    var db = document.querySelectorAll('[data-del-exam]');
    for (var j = 0; j < db.length; j++) db[j].onclick = async function () {
      var id = this.getAttribute('data-del-exam');
      if (!window.confirm('حذف هذا الامتحان ودرجاته؟')) return;
      try { await call(function () { return DB.deleteExam(id); }); if (ui.examId === id) ui.examId = ''; await loadAll(); renderMain(); }
      catch (err) { alert('حدث خطأ: ' + err.message); }
    };
    var inputs = document.querySelectorAll('[data-grade]');
    for (var k = 0; k < inputs.length; k++) {
      inputs[k].oninput = function () { ui.gradeMarks[this.getAttribute('data-grade')] = this.value; };
    }
    var sg = el('btn-save-grades');
    if (sg) sg.onclick = async function () {
      var e = examById(ui.examId);
      if (!e) return;
      var students = data.students.filter(function (s) { return s.group_id === e.group_id; });
      var rows = [];
      for (var n = 0; n < students.length; n++) {
        var v = ui.gradeMarks[students[n].id];
        if (v === '' || v == null) continue;
        var m = parseFloat(v);
        if (isNaN(m) || m < 0 || m > parseFloat(e.total_mark)) {
          var er = el('gr-error'); if (er) er.textContent = 'الدرجة يجب أن تكون بين 0 و ' + e.total_mark;
          return;
        }
        rows.push({ teacher_id: teacher.id, exam_id: e.id, student_id: students[n].id, mark: m });
      }
      sg.disabled = true;
      try {
        if (rows.length) await call(function () { return DB.saveGrades(rows); });
        await loadAll(); renderMain();
        showToast('تم حفظ الدرجات ✓');
      } catch (err) { var e2 = el('gr-error'); if (e2) e2.textContent = 'حدث خطأ: ' + err.message; sg.disabled = false; }
    };
  }
  function bindReports() {
    var rs = el('rp-student');
    if (rs) rs.onchange = function () { ui.reportStudent = rs.value; renderMain(); };
    var rg = el('rp-group');
    if (rg) rg.onchange = function () { ui.reportGroup = rg.value; ui.reportStudent = ''; renderMain(); };
    var rr = el('rp-range');
    if (rr) rr.onchange = function () { ui.reportRecent30 = (rr.value === '30'); renderMain(); };
    var pr = el('btn-print-report');
    if (pr) pr.onclick = function () { window.print(); };
    var rm = el('rp-month');
    if (rm) rm.onchange = function () { ui.reportMonth = rm.value; renderMain(); };
  }
  function bindMessages() {
    var ms = el('mg-student');
    if (ms) ms.onchange = function () { ui.msgStudent = ms.value; renderMain(); };
    var mk = el('mg-kind');
    if (mk) mk.onchange = function () { ui.msgKind = mk.value; renderMain(); };
    var cp = el('btn-copy-msg');
    if (cp) cp.onclick = function () {
      var text = el('mg-text').value;
      if (!text.trim()) { var e = el('mg-error'); if (e) e.textContent = 'لا توجد رسالة لنسخها'; return; }
      copyText(text, function (ok) {
        var e2 = el('mg-error');
        if (e2) { e2.textContent = ok ? 'تم نسخ الرسالة — الصقها في واتساب' : 'تعذر النسخ التلقائي — حدّد النص يدويًا وانسخه'; e2.style.color = ok ? '#1e8a5a' : '#b3402e'; }
      });
    };
  }
  function bindLedger() {
    var lm = el('ld-month');
    if (lm) lm.onchange = function () { ui.ledgerMonth = lm.value; renderMain(); };
    var lk = el('ld-kind');
    if (lk) lk.onchange = function () { ui.ledgerKind = lk.value; };
    var sv = el('btn-save-ledger');
    if (sv) sv.onclick = async function () {
      var amount = parseFloat(el('ld-amount').value);
      if (isNaN(amount) || amount <= 0) { el('ld-error').textContent = 'اكتب مبلغًا أكبر من صفر'; return; }
      var date = el('ld-date').value || todayStr();
      var f = {
        teacher_id: teacher.id,
        kind: el('ld-kind').value,
        amount: amount,
        note: el('ld-note').value.trim() || null,
        entry_date: date,
        month: (ui.ledgerMonth || monthStr())
      };
      sv.disabled = true;
      try {
        await call(function () { return DB.createLedger(f); });
        await loadAll(); renderMain();
        showToast('تمت إضافة القيد ✓');
      } catch (err) { el('ld-error').textContent = 'حدث خطأ: ' + err.message + ' — إذا كانت الجداول قديمة نفّذ ملف migrate-ledger.sql'; sv.disabled = false; }
    };
    var db = document.querySelectorAll('[data-del-ledger]');
    for (var i = 0; i < db.length; i++) db[i].onclick = async function () {
      var id = this.getAttribute('data-del-ledger');
      if (!window.confirm('حذف هذا القيد؟')) return;
      try { await call(function () { return DB.deleteLedger(id); }); await loadAll(); renderMain(); }
      catch (err) { alert('حدث خطأ: ' + err.message); }
    };
  }
  function bindPayments() {
    var pm = el('pay-month');
    if (pm) pm.onchange = function () { ui.payMonth = pm.value; renderMain(); };
    var sa = el('btn-show-all-pay');
    if (sa) sa.onclick = function () { ui.payOnlyUnpaid = false; renderMain(); };
    var btns = document.querySelectorAll('[data-pay]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].onclick = async function () {
        var sid = this.getAttribute('data-pay');
        var m = ui.payMonth || monthStr();
        var s = studentById(sid);
        var g = s ? groupById(s.group_id) : null;
        var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
        var existing = null;
        for (var k = 0; k < data.payments.length; k++) {
          if (data.payments[k].student_id === sid && data.payments[k].month === m) { existing = data.payments[k]; break; }
        }
        var paid = !(existing && existing.paid);
        this.disabled = true;
        try {
          await call(function () {
            return DB.savePayment({ teacher_id: teacher.id, student_id: sid, month: m, amount: fee, paid: paid, paid_date: paid ? todayStr() : null });
          });
          await loadAll(); renderMain();
          showToast('تم تحديث الاشتراك ✓');
        } catch (err) { alert('حدث خطأ: ' + err.message); this.disabled = false; }
      };
    }
  }

  /* ---------------- صفحة الطالب العامة (v1.7 — الطالب يفتحها بكود QR بتاعه) ---------------- */
  function studentPageShell(inner) {
    return '<div class="stu-wrap">' +
      '<div class="stu-brand"><span class="topbar-mark">' + LOGO_SVG + '</span><span>دفتري</span></div>' +
      inner + '</div>';
  }
  function renderStudentInvalid() {
    app.innerHTML = studentPageShell(
      '<div class="card stu-card"><div class="stu-ic">🔍</div>' +
      '<h3 class="stu-title">الكود غير صحيح</h3>' +
      '<p class="note">مش لاقيين طالب بالكود ده. اتأكد إنك ماسح الكارت بتاعك، أو اسأل مدرسك يطبع لك كارت جديد.</p></div>');
    window.scrollTo(0, 0);
  }
  function countAtt(att, status) {
    if (status === 'حاضر') att.present++;
    else if (status === 'غائب') att.absent++;
    else if (status === 'متأخر') att.late++;
  }
  async function fetchStudentPage(sid) {
    var m = monthStr();
    var parts = m.split('-');
    var y = parseInt(parts[0], 10), mo = parseInt(parts[1], 10);
    var monthStart = m + '-01';
    var nextStart = mo === 12 ? (y + 1) + '-01-01' : y + '-' + ('0' + (mo + 1)).slice(-2) + '-01';
    var out = { student: null, group: null, teacherName: '', results: [], att: { present: 0, absent: 0, late: 0 }, paid: null };
    if (useSupabase) {
      var rs = await sb.from('daftari_students').select('id,name,group_id,teacher_id').eq('id', sid).maybeSingle();
      if (rs.error || !rs.data) return null;
      out.student = rs.data;
      var grades = [];
      var jobs = [];
      if (rs.data.group_id) jobs.push(sb.from('daftari_groups').select('name,level').eq('id', rs.data.group_id).maybeSingle()
        .then(function (r) { out.group = r.data || null; }));
      jobs.push(sb.from('daftari_teachers').select('name').eq('id', rs.data.teacher_id).maybeSingle()
        .then(function (r) { out.teacherName = r.data ? r.data.name : ''; }));
      jobs.push(sb.from('daftari_grades').select('exam_id,mark').eq('student_id', sid)
        .then(function (r) { grades = r.data || []; }));
      jobs.push(sb.from('daftari_attendance').select('status').eq('student_id', sid)
        .gte('att_date', monthStart).lt('att_date', nextStart)
        .then(function (r) { (r.data || []).forEach(function (a) { countAtt(out.att, a.status); }); }));
      jobs.push(sb.from('daftari_payments').select('paid').eq('student_id', sid).eq('month', m).maybeSingle()
        .then(function (r) { out.paid = r.data ? !!r.data.paid : null; }));
      await Promise.all(jobs);
      if (grades.length) {
        var ids = grades.map(function (g) { return g.exam_id; });
        var re = await sb.from('daftari_exams').select('id,title,exam_date,total_mark').in('id', ids);
        var byId = {};
        (re.data || []).forEach(function (e) { byId[e.id] = e; });
        out.results = grades.filter(function (g) { return byId[g.exam_id]; }).map(function (g) {
          var e = byId[g.exam_id];
          return { title: e.title, date: e.exam_date, mark: g.mark, total: e.total_mark };
        });
      }
    } else {
      var d = localLoad();
      var st = null;
      d.students.forEach(function (s) { if (s.id === sid) st = s; });
      if (!st) return null;
      out.student = st;
      d.groups.forEach(function (g) { if (g.id === st.group_id) out.group = g; });
      d.teachers.forEach(function (t) { if (t.id === st.teacher_id) out.teacherName = t.name; });
      var exById = {};
      d.exams.forEach(function (e) { exById[e.id] = e; });
      out.results = d.grades.filter(function (g) { return g.student_id === sid && exById[g.exam_id]; }).map(function (g) {
        var e = exById[g.exam_id];
        return { title: e.title, date: e.exam_date, mark: g.mark, total: e.total_mark };
      });
      d.attendance.forEach(function (a) {
        if (a.student_id === sid && a.att_date >= monthStart && a.att_date < nextStart) countAtt(out.att, a.status);
      });
      d.payments.forEach(function (p) { if (p.student_id === sid && p.month === m) out.paid = !!p.paid; });
    }
    out.results.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    return out;
  }
  async function renderStudentPage(sid) {
    app.innerHTML = studentPageShell('<div class="loading">جاري تحميل نتيجتك…</div>');
    var d = null;
    try { d = await fetchStudentPage(sid); } catch (e) { d = null; }
    if (!d) { renderStudentInvalid(); return; }
    var s = d.student, g = d.group;
    var sub = [];
    if (g) sub.push(esc(g.name) + (g.level ? ' • ' + esc(g.level) : ''));
    if (d.teacherName) sub.push('مع ' + esc(d.teacherName));
    var h = '<div class="stu-hero"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<h1>' + esc(s.name) + '</h1>' +
      (sub.length ? '<p>' + sub.join(' — ') + '</p>' : '') + '</div>';
    h += '<div class="card"><h3>📝 نتائج الامتحانات</h3>';
    if (!d.results.length) h += '<div class="empty">لسه مفيش نتائج مسجلة — أول ما مدرسك يسجل نتيجة امتحان هتظهر هنا.</div>';
    d.results.forEach(function (r) {
      var total = parseFloat(r.total) || 0;
      var mark = parseFloat(r.mark) || 0;
      var pct = total > 0 ? Math.round(mark / total * 100) : 0;
      h += '<div class="list-item"><div><div class="t">' + esc(r.title) + '</div>' +
        '<div class="s">' + (r.date ? fmtDate(r.date) : '') + '</div></div>' +
        '<div class="stu-mark"><b>' + mark + ' / ' + total + '</b>' +
        '<span class="badge ' + (pct >= 50 ? 'paid' : 'unpaid') + '">' + pct + '٪</span></div></div>';
    });
    h += '</div>';
    h += '<div class="card"><h3>✅ حضور ' + fmtMonth(monthStr()) + '</h3>' +
      '<div class="stats stu-stats">' +
      '<div class="stat"><b>' + d.att.present + '</b><span>حاضر</span></div>' +
      '<div class="stat alert"><b>' + d.att.absent + '</b><span>غائب</span></div>' +
      '<div class="stat"><b>' + d.att.late + '</b><span>متأخر</span></div>' +
      '</div></div>';
    h += '<div class="card"><h3>🧾 اشتراك ' + fmtMonth(monthStr()) + '</h3>' +
      (d.paid === true ? '<span class="badge paid">مدفوع ✓</span>'
        : d.paid === false ? '<span class="badge unpaid">لسه ما اتدفعش</span>'
        : '<div class="empty">مفيش اشتراك مسجل للشهر ده.</div>') +
      '</div>';
    h += '<p class="note stu-foot">الصفحة دي خاصة بيك انت بس — نتيجتك وحضورك من دفتر مدرسك.</p>';
    app.innerHTML = studentPageShell(h);
    window.scrollTo(0, 0);
  }

  /* ---------------- Boot ---------------- */
  function looksLikeMissingTables(msg) {
    return /relation|does not exist|PGRST|schema cache|Could not find|permission denied/i.test(msg || '');
  }
  async function init() {
    var studentParam = '';
    try { studentParam = new URLSearchParams(location.search).get('student') || ''; } catch (e) { studentParam = ''; }
    if (studentParam) { renderStudentPage(studentParam); return; }
    var raw = storeGet(SESSION_KEY);
    if (raw) {
      try { teacher = JSON.parse(raw); } catch (e) { teacher = null; }
    }
    if (!teacher) {
      if (useSupabase) {
        try {
          var r = await sb.from('daftari_teachers').select('id').limit(1);
          if (r.error) throw new Error(r.error.message);
        } catch (err) {
          var msg = err && err.message ? err.message : String(err);
          if (looksLikeMissingTables(msg)) { renderSetupRequired(msg); return; }
        }
      }
      renderLanding();
      return;
    }
    try {
      var t = await call(function () { return DB.getTeacher(teacher.id); });
      if (!t) { clearSession(); renderLanding(); return; }
      /* حالة التفعيل والأدمن دايمًا من قاعدة البيانات — مش من الجلسة المحفوظة */
      setSession(t);
      if (isPendingTeacher(t)) { renderPending(); return; }
      await loadAll();
      renderMain();
    } catch (err) {
      var m2 = err && err.message ? err.message : String(err);
      if (useSupabase && looksLikeMissingTables(m2)) renderSetupRequired(m2);
      else {
        app.innerHTML = '<div class="banner error">تعذر تشغيل النظام: ' + esc(m2) +
          '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
      }
    }
  }
  init();
})();
