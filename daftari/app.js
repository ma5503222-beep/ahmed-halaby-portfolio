/* ============================================================================
   «دفتري» — نظام إدارة المعلم لطلابه ومجموعاته
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - هوية أصلية: أخضر زمردي دافئ + كريمي + كهرماني (ليست نسخة من أي موقع)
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
    return { teachers: [], groups: [], students: [], attendance: [], exams: [], grades: [], payments: [] };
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
    listGroups: async function (tid) {
      var r = await sbRow('daftari_groups').select('*').eq('teacher_id', tid).order('created_at', { ascending: true });
      return sbErr(r);
    },
    createGroup: async function (g) {
      var r = await sbRow('daftari_groups').insert(g).select().single();
      return sbErr(r);
    },
    updateGroup: async function (id, f) {
      var r = await sbRow('daftari_groups').update(f).eq('id', id).select().single();
      return sbErr(r);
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
      var r = await sbRow('daftari_students').insert(s).select().single();
      return sbErr(r);
    },
    updateStudent: async function (id, f) {
      var r = await sbRow('daftari_students').update(f).eq('id', id).select().single();
      return sbErr(r);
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
  var ATT_STATUSES = ['حاضر', 'غائب', 'متأخر'];
  var data = { groups: [], students: [], attendance: [], exams: [], grades: [], payments: [] };
  var ui = {
    groupFilter: '', studentSearch: '', studentGroup: '',
    attGroup: '', attDate: '', attMarks: {},
    examGroup: '', examId: '', gradeMarks: {},
    reportStudent: '', reportMonth: '', payMonth: '', payOnlyUnpaid: false,
    msgStudent: '', msgKind: 'غياب',
    sheetGroup: '', searchQuery: '',
    qrOpen: false, qrScanGroup: '', qrStudentId: ''
  };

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
  }

  /* ---------------- Auth ---------------- */
  var app = document.getElementById('app');
  var authMode = 'login'; /* login | signup */

  function renderAuth() {
    var isLogin = authMode === 'login';
    app.innerHTML =
      '<div class="auth-wrap"><div class="auth-card">' +
      '<div class="brand"><div class="brand-mark">د</div></div>' +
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
      '</div></div>';
    el('au-switch').onclick = function () { authMode = isLogin ? 'signup' : 'login'; renderAuth(); };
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
      var rec = { name: name, phone: phone, salt: salt, password_hash: hashPassword(pass, salt) };
      var emailEl = el('au-email');
      if (emailEl && emailEl.value.trim()) rec.email = emailEl.value.trim();
      var t;
      try {
        t = await call(function () { return DB.createTeacher(rec); });
      } catch (err0) {
        /* لو عمود الإيميل لسه متضفش في الجدول (جداول قديمة)، سجّل من غيره */
        if (/email/i.test(err0.message || '')) {
          delete rec.email;
          t = await call(function () { return DB.createTeacher(rec); });
        } else throw err0;
      }
      setSession(t);
      await loadAll();
      renderMain();
    } catch (err) { authErr('حدث خطأ: ' + err.message); el('au-submit').disabled = false; }
  }
  function setSession(t) {
    teacher = { id: t.id, name: t.name, phone: t.phone };
    storeSet(SESSION_KEY, JSON.stringify(teacher));
  }
  function clearSession() {
    teacher = null;
    storeDel(SESSION_KEY);
  }

  /* ---------------- Setup required ---------------- */
  function renderSetupRequired(errMsg) {
    app.innerHTML =
      '<div class="header"><div class="brand"><div class="brand-mark">د</div>' +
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
    ['tops', 'الأوائل'],
    ['sheets', 'الشيتات'],
    ['alerts', 'التنبيهات'],
    ['search', 'البحث'],
    ['menu', 'القائمة'],
    ['levels', 'المستويات'],
    ['assistant', 'مساعدي']
  ];
  var BNAV = [
    ['home', '🏠', 'الرئيسية'],
    ['alerts', '🔔', 'التنبيهات'],
    ['messages', '💬', 'الرسائل'],
    ['search', '🔍', 'البحث'],
    ['menu', '☰', 'القائمة']
  ];
  function headerHtml() {
    return '<div class="header">' +
      '<div class="brand"><div class="brand-mark">د</div>' +
      '<div><h1>دفتري</h1><p>دفتر المعلم — طلابك ومجموعاتك وحضورك ودرجاتك في مكان واحد</p></div></div>' +
      '<div class="header-user"><div class="who">أهلاً، ' + esc(teacher.name) + '<small>' + esc(teacher.phone) + '</small></div>' +
      '<button class="btn btn-ghost btn-sm" id="btn-logout">تسجيل الخروج</button></div></div>';
  }
  function tabsHtml() {
    var h = '<div class="tabs">';
    TABS.forEach(function (t) {
      h += '<button class="tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    return h + '</div>';
  }
  function bottomNavHtml() {
    var un = unpaidThisMonth();
    var h = '<div class="bottom-nav">';
    BNAV.forEach(function (b) {
      h += '<button class="bnav-item' + (tab === b[0] ? ' active' : '') + '" data-bnav="' + b[0] + '">' +
        '<span class="ic">' + b[1] + '</span><span>' + b[2] + '</span>' +
        (b[0] === 'alerts' && un ? '<span class="bnav-dot">' + un + '</span>' : '') + '</button>';
    });
    return h + '</div>';
  }
  function topbarHtml() {
    var un = unpaidThisMonth();
    return '<div class="topbar">' +
      '<div class="topbar-brand"><span class="topbar-mark">د</span><span class="topbar-name">دفتري</span></div>' +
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
    var h = topbarHtml() + headerHtml() + tabsHtml();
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
    else if (tab === 'tops') content += renderTops();
    else if (tab === 'sheets') content += renderSheets();
    else if (tab === 'alerts') content += renderAlerts();
    else if (tab === 'search') content += renderSearch();
    else if (tab === 'menu') content += renderMenu();
    else if (tab === 'levels') content += renderLevels();
    else if (tab === 'assistant') content += renderAssistant();
    if (ui.qrStudentId) content += studentQrModalHtml();
    if (!useSupabase) content += '<div class="banner warn">وضع تجريبي محلي: البيانات محفوظة على جهازك فقط — نفّذ ملف supabase-schema.sql واملأ مفاتيح config.js لتعمل لكل الأجهزة.</div>';
    h += '<div class="view">' + content + '</div>' + bottomNavHtml();
    app.innerHTML = h;
    bindMain();
  }
  function bindMain() {
    var lo = el('btn-logout');
    if (lo) lo.onclick = function () { clearSession(); renderAuth(); };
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
    var today = WEEKDAYS[new Date().getDay()];
    return data.groups.filter(function (g) { return (g.days || '').indexOf(today) !== -1; });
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
    /* Card 1: today's sessions */
    h += '<div class="card"><div class="card-head"><h3>حصص اليوم</h3><span class="badge group">📅 ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + '</span></div>' +
      '<div class="big-num">' + done + ' <span>من ' + tg.length + '</span></div>' +
      '<div class="s">حصص تم تحضيرها اليوم</div>' +
      '<div class="progress"><i style="width:' + (tg.length ? Math.round(done / tg.length * 100) : 0) + '%"></i></div>' +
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
      '</div></div>';
    /* 8 shortcut tiles */
    var tops = topStudents(data.students, 3);
    var tiles = [
      { tab: 'students', ic: '🎓', t: 'الطلاب', s: data.students.length + ' طالب' },
      { tab: 'schedule', ic: '🗓️', t: 'مواعيدي', s: 'جدول الأسبوع' },
      { tab: 'attendance', ic: '✅', t: 'الحضور والغياب', s: 'سجل الحضور' },
      { tab: 'exams', ic: '📝', t: 'الامتحانات', s: data.exams.length + ' امتحان' },
      { tab: 'payments', ic: '💰', t: 'المدفوعات', s: un.length ? un.length + ' متأخر' : 'الكل مسدد' },
      { tab: 'tops', ic: '🏆', t: 'الأوائل', s: tops.length ? 'أفضل 3 طلاب' : 'لا توجد درجات بعد' },
      { tab: 'reports', ic: '📊', t: 'التقارير', s: 'تقارير' },
      { tab: 'sheets', ic: '📄', t: 'الشيتات', s: 'شيت PDF للطلاب' },
      { tab: 'messages', ic: '💬', t: 'أولياء الأمور', s: 'رسائل واتساب جاهزة' },
      { tab: 'levels', ic: '📚', t: 'المستويات', s: 'طلاب كل مستوى' }
    ];
    h += '<div class="tiles">';
    tiles.forEach(function (tl) {
      h += '<div class="tile" data-goto-tab="' + tl.tab + '"><div class="ic">' + tl.ic + '</div><div class="t">' + tl.t + '</div><div class="s">' + tl.s + '</div></div>';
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
      if (code && code.data && code.data.indexOf('DAFTARI:') === 0 && now - qrLastScan > 2000) {
        qrLastScan = now;
        markPresentQr(code.data.slice('DAFTARI:'.length));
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
  function studentQrModalHtml() {
    var s = studentById(ui.qrStudentId);
    if (!s) return '';
    var g = groupById(s.group_id);
    return '<div class="qr-modal" id="qr-modal"><div class="qr-modal-card">' +
      '<button class="btn btn-ghost btn-sm" id="btn-qr-student-close">✕ إغلاق</button>' +
      '<h3>' + esc(s.name) + '</h3>' +
      '<p class="note">' + (g ? esc(g.name) : 'بدون مجموعة') + '</p>' +
      '<div class="qr-box" id="qr-box"></div>' +
      '<p class="note">امسح هذا الكود من «مسح QR للحضور» في لوحة المتابعة لتسجيل حضور الطالب.</p>' +
      '</div></div>';
  }
  function drawStudentQR() {
    var box = el('qr-box');
    if (!box) return;
    var code = 'DAFTARI:' + ui.qrStudentId;
    try {
      if (typeof qrcode === 'function') {
        var qr = qrcode(0, 'M');
        qr.addData(code);
        qr.make();
        box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 8, scalable: true });
        return;
      }
    } catch (e) { /* fallback below */ }
    box.innerHTML = '<div class="note" style="font-size:18px;font-weight:700;direction:ltr">' + esc(code) + '</div>';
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

  /* ---------------- التنبيهات ---------------- */
  function renderAlerts() {
    var un = unpaidStudents();
    var m = monthStr();
    var h = '<div class="card"><h3>🔔 اشتراكات متأخرة — ' + fmtMonth(m) + '</h3>';
    if (!un.length) h += '<div class="empty">كل الطلاب مسددين هذا الشهر. 👏</div>';
    else un.forEach(function (x) {
      h += '<div class="list-item"><div><div class="t">' + esc(x.s.name) + '</div><div class="s">' + esc(x.g ? x.g.name : '') + ' • ' + fmtMoney(x.fee) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-alert-pay>فتح المدفوعات</button></div>';
    });
    h += '</div>';
    var low = data.students.map(function (s) { return { s: s, pct: attendancePct(s.id) }; })
      .filter(function (x) { return x.pct !== null && x.pct < 70; })
      .sort(function (a, b) { return a.pct - b.pct; });
    h += '<div class="card"><h3>⚠️ حضور منخفض (أقل من 70٪)</h3>';
    if (!low.length) h += '<div class="empty">لا يوجد طلاب بحضور منخفض.</div>';
    else low.forEach(function (x) {
      var g = groupById(x.s.group_id);
      h += '<div class="list-item"><div><div class="t">' + esc(x.s.name) + '</div><div class="s">' + (g ? esc(g.name) : '') + '</div></div><b>' + x.pct + '٪</b></div>';
    });
    h += '</div>';
    var tg = todaysGroups();
    h += '<div class="card"><h3>حصص اليوم</h3>';
    if (!tg.length) h += '<div class="empty">لا توجد حصص اليوم.</div>';
    else tg.forEach(function (g) {
      h += '<div class="list-item"><div><div class="t">' + esc(g.name) + '</div><div class="s">' + esc(g.session_time || '') + '</div></div>' +
        '<button class="btn btn-primary btn-sm" data-goto-att="' + g.id + '">تحضير</button></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- البحث ---------------- */
  function renderSearch() {
    var q = (ui.searchQuery || '').trim();
    var h = '<div class="card"><h3>🔍 بحث عن طالب</h3>' +
      '<div class="form-grid"><div class="field"><label>اسم الطالب</label><input id="q-search" value="' + esc(ui.searchQuery) + '" placeholder="اكتب اسم الطالب…"></div></div>' +
      '<button class="btn btn-primary" id="btn-do-search">بحث</button></div>';
    if (!q) { h += '<div class="card"><div class="empty">اكتب اسم طالب لعرض بياناته بسرعة.</div></div>'; return h; }
    var list = data.students.filter(function (s) { return s.name.indexOf(q) !== -1; });
    h += '<div class="card"><h3>النتائج (' + list.length + ')</h3>';
    if (!list.length) h += '<div class="empty">لا يوجد طالب بهذا الاسم.</div>';
    list.forEach(function (s) {
      var g = groupById(s.group_id);
      var pct = attendancePct(s.id);
      h += '<div class="list-item"><div><div class="t">' + esc(s.name) + '</div><div class="s">' + (g ? esc(g.name) : 'بدون مجموعة') + (pct === null ? '' : ' • الحضور ' + pct + '٪') + '</div></div>' +
        '<div class="row"><button class="btn btn-ghost btn-sm" data-search-report="' + s.id + '">تقرير</button>' +
        '<button class="btn btn-primary btn-sm" data-search-msg="' + s.id + '">رسالة</button></div></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------------- القائمة ---------------- */
  function renderMenu() {
    var items = [
      ['groups', '👥', 'المجموعات', 'إضافة وتعديل مجموعاتك'],
      ['students', '🎓', 'الطلاب', 'بيانات الطلاب والمجموعات'],
      ['attendance', '✅', 'الحضور والغياب', 'تحضير الحصص'],
      ['exams', '📝', 'الامتحانات والدرجات', 'امتحانات وأوائل'],
      ['schedule', '🗓️', 'جدول الحصص', 'مواعيد الأسبوع'],
      ['reports', '📊', 'التقارير', 'تقارير الطلاب والشهر'],
      ['messages', '💬', 'رسائل أولياء الأمور', 'رسائل واتساب جاهزة'],
      ['payments', '💰', 'الاشتراكات', 'تحصيل الشهر'],
      ['tops', '🏆', 'الأوائل', 'أفضل 3 طلاب'],
      ['sheets', '📄', 'الشيتات', 'شيت طلاب للطباعة']
    ];
    var h = '<div class="card"><h3>القائمة</h3>';
    items.forEach(function (it) {
      h += '<div class="list-item menu-item" data-goto-tab="' + it[0] + '"><div><div class="t">' + it[1] + ' ' + it[2] + '</div><div class="s">' + it[3] + '</div></div><div>‹</div></div>';
    });
    h += '</div>';
    h += '<div class="card"><h3>حسابي</h3><p class="note">' + esc(teacher.name) + ' • ' + esc(teacher.phone) + '</p>' +
      '<button class="btn btn-danger" id="btn-logout-menu">تسجيل الخروج</button>' +
      '<p class="note" style="margin-top:10px">دفتري — الإصدار 1.2</p></div>';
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

  /* ---------------- Groups ---------------- */
  var editingGroupId = null;
  function renderGroups() {
    var h = '<div class="card"><h3>' + (editingGroupId ? 'تعديل المجموعة' : 'مجموعة جديدة') + '</h3>' +
      '<div class="form-grid">' +
      '<div class="field"><label>اسم المجموعة *</label><input id="g-name" placeholder="مثال: مجموعة السبت — الصف الثالث"></div>' +
      '<div class="field"><label>المستوى / الصف</label><input id="g-level" placeholder="مثال: الصف الثالث الإعدادي"></div>' +
      '<div class="field"><label>أيام الحصص</label><input id="g-days" placeholder="مثال: السبت، الثلاثاء"></div>' +
      '<div class="field"><label>ميعاد الحصة</label><input id="g-time" placeholder="مثال: 4 عصرًا"></div>' +
      '<div class="field"><label>الاشتراك الشهري (جنيه)</label><input id="g-fee" type="number" min="0" step="1" placeholder="0"></div>' +
      '</div>' +
      '<div class="form-error" id="g-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-save-group">' + (editingGroupId ? 'حفظ التعديل' : 'إضافة المجموعة') + '</button>' +
      (editingGroupId ? '<button class="btn btn-ghost" id="btn-cancel-group">إلغاء</button>' : '') + '</div></div>';
    h += '<div class="card"><h3>مجموعاتي (' + data.groups.length + ')</h3>';
    if (!data.groups.length) h += '<div class="empty">لسه مفيش مجموعات — أضف أول مجموعة من النموذج فوق.</div>';
    data.groups.forEach(function (g) {
      var n = data.students.filter(function (s) { return s.group_id === g.id; }).length;
      h += '<div class="list-item"><div><div class="t">' + esc(g.name) + '</div><div class="s">' +
        esc(g.level || '') + (g.level ? ' • ' : '') + esc(g.days || '') + (g.days && g.session_time ? ' • ' : '') + esc(g.session_time || '') +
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
    el('g-days').value = g.days || '';
    el('g-time').value = g.session_time || '';
    el('g-fee').value = g.monthly_fee || 0;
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
      '</div>' +
      '<div class="form-error" id="s-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-save-student">' + (editingStudentId ? 'حفظ التعديل' : 'إضافة الطالب') + '</button>' +
      (editingStudentId ? '<button class="btn btn-ghost" id="btn-cancel-student">إلغاء</button>' : '') + '</div></div>';
    h += '<div class="card"><h3>طلابي (' + data.students.length + ')</h3>' +
      '<div class="form-grid"><div class="field"><label>بحث بالاسم</label><input id="st-search" value="' + esc(ui.studentSearch) + '" placeholder="اكتب اسم الطالب…"></div>' +
      '<div class="field"><label>المجموعة</label><select id="st-group"><option value="">كل المجموعات</option>' +
      groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.studentGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div></div>';
    var list = data.students.filter(function (s) {
      if (ui.studentGroup && s.group_id !== ui.studentGroup) return false;
      if (ui.studentSearch && s.name.indexOf(ui.studentSearch.trim()) === -1) return false;
      return true;
    });
    if (!list.length) h += '<div class="empty">لا يوجد طلاب مطابقون.</div>';
    list.forEach(function (s) {
      var g = groupById(s.group_id);
      var pct = attendancePct(s.id);
      h += '<div class="list-item"><div><div class="t">' + esc(s.name) + '</div><div class="s">' +
        (g ? esc(g.name) : 'بدون مجموعة') +
        (pct === null ? '' : ' • الحضور ' + pct + '٪') +
        (s.phone ? ' • ' + esc(s.phone) : '') +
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
    var h = '<div class="card" style="background:#f4fbf7"><h4>درجات — ' + esc(e.title) + ' (من ' + e.total_mark + ')</h4>';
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
    var h = '<div class="card"><h3>جدول الحصص الأسبوعي</h3>';
    if (!data.groups.length) { h += '<div class="empty">لسه مفيش مجموعات — أضف مجموعة بأيام الحصص وميعادها من تبويب «المجموعات».</div></div>'; return h; }
    WEEKDAYS.forEach(function (day) {
      var gs = data.groups.filter(function (g) { return (g.days || '').indexOf(day) !== -1; });
      h += '<h4>' + day + '</h4>';
      if (!gs.length) h += '<div class="empty">لا توجد حصص.</div>';
      gs.forEach(function (g) {
        var n = data.students.filter(function (s) { return s.group_id === g.id; }).length;
        h += '<div class="list-item"><div><div class="t">' + esc(g.name) + '</div><div class="s">' + esc(g.level || '') + ' • ' + esc(g.session_time || '') + ' • ' + n + ' طالب</div></div>' +
          '<button class="btn btn-ghost btn-sm" data-goto-att="' + g.id + '">تحضير</button></div>';
      });
    });
    h += '</div>';
    return h;
  }

  /* ---------------- Reports ---------------- */
  function renderReports() {
    var h = '<div class="card"><h3>تقرير طالب</h3>' +
      '<div class="field"><label>الطالب</label><select id="rp-student"><option value="">— اختر الطالب —</option>' +
      data.students.map(function (s) { return '<option value="' + s.id + '"' + (ui.reportStudent === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>';
    var sid = ui.reportStudent;
    if (sid) {
      var s = studentById(sid);
      var g = s ? groupById(s.group_id) : null;
      var pct = attendancePct(sid);
      var rows = data.attendance.filter(function (a) { return a.student_id === sid; });
      var present = rows.filter(function (a) { return a.status === 'حاضر' || a.status === 'متأخر'; }).length;
      var grades = data.grades.filter(function (gr) { return gr.student_id === sid; });
      h += '<div id="student-report"><h4>تقرير الطالب: ' + esc(s.name) + '</h4>' +
        '<p class="note">المجموعة: ' + esc(g ? g.name : '—') + ' • الموبايل: ' + esc(s.phone || '—') + ' • ولي الأمر: ' + esc(s.parent_phone || '—') + '</p>' +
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
    var collected = 0, pending = 0;
    var rows = data.students.map(function (s) {
      var g = groupById(s.group_id);
      var fee = g ? parseFloat(g.monthly_fee || 0) : 0;
      var p = pays[s.id];
      var paid = !!(p && p.paid);
      if (fee > 0) { if (paid) collected += parseFloat(p.amount || fee); else pending += fee; }
      return { s: s, g: g, fee: fee, p: p, paid: paid };
    });
    h += '<div class="stats">' +
      '<div class="stat"><b>' + fmtMoney(collected) + '</b><span>تم تحصيله</span></div>' +
      '<div class="stat amber"><b>' + fmtMoney(pending) + '</b><span>متبقٍّ</span></div>' +
      '</div>';
    var showRows = ui.payOnlyUnpaid ? rows.filter(function (r) { return !r.paid; }) : rows;
    if (ui.payOnlyUnpaid) h += '<div class="banner warn">عرض المتأخرين عن الدفع فقط — <button class="link-btn" id="btn-show-all-pay">عرض الكل</button></div>';
    if (!data.students.length) h += '<div class="empty">لسه مفيش طلاب — أضف طلابًا من تبويب «الطلاب».</div>';
    else if (!showRows.length) h += '<div class="empty">لا يوجد متأخرون — كل الطلاب مسددين. 👏</div>';
    showRows.forEach(function (r) {
      h += '<div class="att-row"><div><div class="att-name">' + esc(r.s.name) + '</div><div class="s" style="font-size:13px;color:var(--muted)">' +
        (r.g ? esc(r.g.name) : 'بدون مجموعة') + ' • ' + fmtMoney(r.fee) +
        (r.paid && r.p && r.p.paid_date ? ' • دُفع ' + fmtDate(r.p.paid_date) : '') + '</div></div>' +
        '<button class="btn ' + (r.paid ? 'btn-primary' : 'btn-ghost') + ' btn-sm" data-pay="' + r.s.id + '">' + (r.paid ? '✓ مدفوع' : 'تسجيل الدفع') + '</button></div>';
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
    else if (tab === 'sheets') bindSheets();
    else if (tab === 'search') bindSearch();
    else if (tab === 'alerts') bindAlerts();
    else if (tab === 'menu') bindMenu();
    /* Student QR modal (can be open from the students tab) */
    if (ui.qrStudentId) {
      drawStudentQR();
      var qc2 = el('btn-qr-student-close');
      if (qc2) qc2.onclick = function () { ui.qrStudentId = ''; renderMain(); };
      var qm = el('qr-modal');
      if (qm) qm.onclick = function (e) { if (e.target === qm) { ui.qrStudentId = ''; renderMain(); } };
    }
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
      inp.oninput = function () { ui.searchQuery = inp.value; };
      inp.onchange = function () { renderMain(); var n = el('q-search'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    }
    var btn = el('btn-do-search');
    if (btn) btn.onclick = function () { ui.searchQuery = el('q-search').value; renderMain(); };
    var rb = document.querySelectorAll('[data-search-report]');
    for (var i = 0; i < rb.length; i++) rb[i].onclick = function () { ui.reportStudent = this.getAttribute('data-search-report'); tab = 'reports'; renderMain(); window.scrollTo(0, 0); };
    var mb = document.querySelectorAll('[data-search-msg]');
    for (var j = 0; j < mb.length; j++) mb[j].onclick = function () { ui.msgStudent = this.getAttribute('data-search-msg'); tab = 'messages'; renderMain(); window.scrollTo(0, 0); };
  }
  function bindAlerts() {
    var btns = document.querySelectorAll('[data-alert-pay]');
    for (var i = 0; i < btns.length; i++) btns[i].onclick = function () { ui.payOnlyUnpaid = true; ui.payMonth = monthStr(); tab = 'payments'; renderMain(); window.scrollTo(0, 0); };
  }
  function bindMenu() {
    var lo = el('btn-logout-menu');
    if (lo) lo.onclick = function () { clearSession(); renderAuth(); };
  }
  function bindGroups() {
    if (editingGroupId) { var g0 = groupById(editingGroupId); if (g0) fillGroupForm(g0); }
    var cg = el('btn-cancel-group');
    if (cg) cg.onclick = function () { editingGroupId = null; renderMain(); };
    var sg = el('btn-save-group');
    if (sg) sg.onclick = async function () {
      var name = el('g-name').value.trim();
      if (!name) { el('g-error').textContent = 'اكتب اسم المجموعة'; return; }
      var f = {
        name: name,
        level: el('g-level').value.trim() || null,
        days: el('g-days').value.trim() || null,
        session_time: el('g-time').value.trim() || null,
        monthly_fee: parseFloat(el('g-fee').value) || 0
      };
      sg.disabled = true;
      try {
        if (editingGroupId) await call(function () { return DB.updateGroup(editingGroupId, f); });
        else { f.teacher_id = teacher.id; await call(function () { return DB.createGroup(f); }); }
        editingGroupId = null;
        await loadAll(); renderMain();
        showToast('تم حفظ المجموعة ✓');
      } catch (err) { el('g-error').textContent = 'حدث خطأ: ' + err.message; sg.disabled = false; }
    };
    var eb = document.querySelectorAll('[data-edit-group]');
    for (var i = 0; i < eb.length; i++) eb[i].onclick = function () { editingGroupId = this.getAttribute('data-edit-group'); renderMain(); };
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
        notes: el('s-notes').value.trim() || null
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
        if (e2) { e2.textContent = ok ? 'تم نسخ الرسالة — الصقها في واتساب' : 'تعذر النسخ التلقائي — حدّد النص يدويًا وانسخه'; e2.style.color = ok ? '#0e6b4f' : '#b3402e'; }
      });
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

  /* ---------------- Boot ---------------- */
  function looksLikeMissingTables(msg) {
    return /relation|does not exist|PGRST|schema cache|Could not find|permission denied/i.test(msg || '');
  }
  async function init() {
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
      renderAuth();
      return;
    }
    try {
      var t = await call(function () { return DB.getTeacher(teacher.id); });
      if (!t) { clearSession(); renderAuth(); return; }
      teacher = { id: t.id, name: t.name, phone: t.phone };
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
