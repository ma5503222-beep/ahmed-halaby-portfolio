/* ============================================================================
   «دفتري» — نظام إدارة المعلم لطلابه ومجموعاته
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - هوية أصلية (v1.9.1): أزرق سماوي + كحلي + كهرماني، أيقونة دفتر مفتوح وإضاءة خلفية ناعمة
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

  /* ---------------- الهوية البصرية (v1.9.1) ---------------- */
  /* أيقونة دفتري: دفتر مفتوح مسطّر بعلامة صح كهرمانية */
  var LOGO_SVG = "<svg aria-hidden='true' viewBox='0 0 120 120'><defs><linearGradient id='daftariTile' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#0d2f4d'/><stop offset='.55' stop-color='#14689f'/><stop offset='1' stop-color='#2ea6e8'/></linearGradient><clipPath id='daftariClip'><rect x='4' y='4' width='112' height='112' rx='30'/></clipPath></defs><rect x='4' y='4' width='112' height='112' rx='30' fill='url(#daftariTile)'/><g clip-path='url(#daftariClip)'><ellipse cx='60' cy='-6' rx='72' ry='42' fill='#ffffff' opacity='.16'/></g><path d='M60,40 C48,32 34,30 25,32 L25,82 C34,80 48,82 60,90 Z' fill='#ffffff'/><path d='M60,40 C72,32 86,30 95,32 L95,82 C86,80 72,82 60,90 Z' fill='#dceffb'/><path d='M60,40 L60,90' stroke='#14689f' stroke-width='2.4'/><path d='M33,45 C41,43 49,44 54,47 M33,56 C41,54 49,55 54,58 M33,67 C41,65 49,66 54,69' stroke='#7cc3ee' stroke-width='3' stroke-linecap='round' fill='none'/><polygon points='76,31 86,30 86,54 81,48 76,54' fill='#f59e0b'/></svg>";
  /* شعار MindSketch Agency بخلفية سوداء (مضمّن base64 — الملفات الثنائية لا تُرفع مباشرة) */
  var MS_LOGO = 'data:image/jpeg;base64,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Xz34NUJ+3R4jG3GGuz+grU/aU8aNp3hm38I2cxW41A+bc4PIhU8L/wACYfpXqZVjI4LAV676Sl9/Q5c8yqebZzgsLHZ0oX8lq2/uPn3x54tu/Gvjm91y6JCSNsgi7RxDhVH4c/U1zNLk+tJX5/VqyqzdSbu3qz9ww9CGHpxo0laMVZLyQUUUVmbBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQBs+E/EV34R8caV4nsLWzurrTblLqKG9hEsLspyA6nqK+tNa+Mn7I3xslj1z4seA/EHhTxQyAXV9oJ3R3DY5YlfvfVkz7mvjLoeKMn1oA+z9H+OX7LHwMgudW+CXgbXfEPi14Wit9U144SDcME5JyB6hVBPTIr5K8W+Kdb8a+NtT8V+JL1rzVNSna4uJmGMsewHYAYAHYACsbJ9aSgAooooAKKKKACiiigAooooAKKKKACiiigAooooAUda+rfhN8Uv2WfhR4X0bxnF4M8S638SLG0G6O4YfZFusYMiFmwo98EjsM18o5x0pcmgDo/H3jfW/iP8SNX8a+IpRJqOp3BnkC52xjoqKOyqoCj2Fc3RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAC5r1T4AeNR4R+LVtBcy7NP1UfYp8nCgk/Ix+jY/AmvKqfHI0UiyRsVZSGDDqCO9b4avKhVjVjunc4sxwNPH4WphavwzTX9eh9I+GJUg/bh8TzTOscaLdM7McBVCgk/lXjHxJ8Vv4y+Jeqa3uYwPJ5VuD2iXhf8fxqObxxqsvijVtf3Bb3U7VraWQdg6qrke5Cn865ckGuvE4/2lH2MduZy+/Y83LslWHxKxU9ZKnCC+V7/fp9wlFFFeae+FFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAf/Z';
  function msLogoHtml() {
    return '<img class="ms-logo" src="' + MS_LOGO + '" alt="MindSketch Agency">';
  }
  (function () {
    var creditEl = document.querySelector('.credit');
    if (creditEl) creditEl.innerHTML = '<div class="credit-label">من تطوير</div>' + msLogoHtml();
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
    var blank = { teachers: [], groups: [], students: [], attendance: [], exams: [], grades: [], payments: [], ledger: [],
      onlineExams: [], examQuestions: [], examAttempts: [] };
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) { var parsed = JSON.parse(raw); for (var k in blank) if (!parsed[k]) parsed[k] = blank[k]; return parsed; }
    } catch (e) {}
    return blank;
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
    deleteTeacher: function (id) {
      var d = localLoad();
      var oeIds = (d.onlineExams || []).filter(function (x) { return x.teacher_id === id; }).map(function (x) { return x.id; });
      d.examQuestions = (d.examQuestions || []).filter(function (x) { return oeIds.indexOf(x.exam_id) === -1; });
      d.examAttempts = (d.examAttempts || []).filter(function (x) { return oeIds.indexOf(x.exam_id) === -1; });
      ['groups', 'students', 'attendance', 'exams', 'grades', 'payments', 'ledger', 'onlineExams'].forEach(function (coll) {
        d[coll] = (d[coll] || []).filter(function (x) { return x.teacher_id !== id; });
      });
      d.teachers = d.teachers.filter(function (x) { return x.id !== id; });
      localSave(d);
    },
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
    },
    /* الامتحانات الإلكترونية (v1.12) */
    listOnlineExams: function (tid) { return localLoad().onlineExams.filter(function (e) { return e.teacher_id === tid; }); },
    getOnlineExam: function (id) {
      var found = null;
      localLoad().onlineExams.forEach(function (e) { if (e.id === id) found = e; });
      return found;
    },
    createOnlineExam: function (e) { var d = localLoad(); e.id = newId(); e.created_at = nowIso(); d.onlineExams.push(e); localSave(d); return e; },
    updateOnlineExam: function (id, f) { return localUpd('onlineExams', id, f); },
    deleteOnlineExam: function (id) {
      var d = localLoad();
      d.onlineExams = d.onlineExams.filter(function (x) { return x.id !== id; });
      d.examQuestions = d.examQuestions.filter(function (x) { return x.exam_id !== id; });
      d.examAttempts = d.examAttempts.filter(function (x) { return x.exam_id !== id; });
      localSave(d);
    },
    listExamQuestions: function (examId) {
      return localLoad().examQuestions.filter(function (q) { return q.exam_id === examId; })
        .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    },
    replaceExamQuestions: function (examId, rows) {
      var d = localLoad();
      d.examQuestions = d.examQuestions.filter(function (x) { return x.exam_id !== examId; });
      rows.forEach(function (r) { r.id = newId(); r.created_at = nowIso(); d.examQuestions.push(r); });
      localSave(d);
    },
    listExamAttempts: function (examId) { return localLoad().examAttempts.filter(function (a) { return a.exam_id === examId; }); },
    createExamAttempt: function (a) { var d = localLoad(); a.id = newId(); a.created_at = nowIso(); d.examAttempts.push(a); localSave(d); return a; },
    updateExamAttempt: function (id, f) { return localUpd('examAttempts', id, f); }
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
    deleteTeacher: async function (id) {
      /* لا يوجد حذف متسلسل في الجداول: نوقف الحساب أولًا، ثم نحذف بياناته
         المرتبطة، وأخيرًا نحذف حساب المعلم نفسه. */
      var stop = await sbRow('daftari_teachers').update({ status: 'pending' }).eq('id', id);
      if (stop.error) throw new Error(stop.error.message);
      try {
        var oe = await sbRow('daftari_online_exams').select('id').eq('teacher_id', id);
        if (!oe.error && oe.data && oe.data.length) {
          var oeIds = oe.data.map(function (x) { return x.id; });
          await sbRow('daftari_exam_attempts').delete().in('exam_id', oeIds);
          await sbRow('daftari_exam_questions').delete().in('exam_id', oeIds);
        }
        await sbRow('daftari_online_exams').delete().eq('teacher_id', id);
      } catch (e) { /* جداول الامتحانات الإلكترونية لسه متعملتش — ما توقفش حذف الحساب */ }
      var childTables = [
        'daftari_grades', 'daftari_attendance', 'daftari_payments',
        'daftari_ledger', 'daftari_exams', 'daftari_students', 'daftari_groups'
      ];
      for (var i = 0; i < childTables.length; i++) {
        var child = await sbRow(childTables[i]).delete().eq('teacher_id', id);
        if (child.error) throw new Error(child.error.message);
      }
      var r = await sbRow('daftari_teachers').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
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
    },
    /* الامتحانات الإلكترونية (v1.12) — جداولها في online-exams.sql */
    listOnlineExams: async function (tid) {
      var r = await sbRow('daftari_online_exams').select('*').eq('teacher_id', tid).order('created_at', { ascending: false });
      return sbErr(r);
    },
    getOnlineExam: async function (id) {
      var r = await sbRow('daftari_online_exams').select('*').eq('id', id).maybeSingle();
      return sbErr(r);
    },
    createOnlineExam: async function (e) {
      var r = await sbRow('daftari_online_exams').insert(e).select().single();
      return sbErr(r);
    },
    updateOnlineExam: async function (id, f) {
      var r = await sbRow('daftari_online_exams').update(f).eq('id', id).select().single();
      return sbErr(r);
    },
    deleteOnlineExam: async function (id) {
      var a = await sbRow('daftari_exam_attempts').delete().eq('exam_id', id);
      if (a.error) throw new Error(a.error.message);
      var q = await sbRow('daftari_exam_questions').delete().eq('exam_id', id);
      if (q.error) throw new Error(q.error.message);
      var r = await sbRow('daftari_online_exams').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listExamQuestions: async function (examId) {
      var r = await sbRow('daftari_exam_questions').select('*').eq('exam_id', examId).order('sort', { ascending: true });
      return sbErr(r);
    },
    replaceExamQuestions: async function (examId, rows) {
      var del = await sbRow('daftari_exam_questions').delete().eq('exam_id', examId);
      if (del.error) throw new Error(del.error.message);
      if (rows.length) {
        var r = await sbRow('daftari_exam_questions').insert(rows);
        if (r.error) throw new Error(r.error.message);
      }
    },
    listExamAttempts: async function (examId) {
      var r = await sbRow('daftari_exam_attempts').select('*').eq('exam_id', examId).order('created_at', { ascending: false });
      return sbErr(r);
    },
    createExamAttempt: async function (a) {
      var r = await sbRow('daftari_exam_attempts').insert(a).select().single();
      return sbErr(r);
    },
    updateExamAttempt: async function (id, f) {
      var r = await sbRow('daftari_exam_attempts').update(f).eq('id', id).select().single();
      return sbErr(r);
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
  var data = { groups: [], students: [], attendance: [], exams: [], grades: [], payments: [], ledger: [], onlineExams: [], examQuestions: [], examAttempts: [] };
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
    photoCrop: null, /* حالة قصّ الصورة قبل الحفظ (v1.10.1): {src,w,h,zoom,fx,fy,img} */
    menuSettingsOpen: false,
    oeDraft: null, oePreview: false, oeAttemptsFor: '', oeAttemptId: '', oeMissing: false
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
  /* صورة المعلم (v1.10): نقبل بس data URI لصورة — أي حاجة تانية تتجاهل */
  function validPhoto(p) {
    return (typeof p === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p)) ? p : '';
  }
  /* محتوى الأفاتار: الصورة لو موجودة، وإلا أول حرف من الاسم */
  function avatarInner(name, photo) {
    var p = validPhoto(photo);
    if (p) return '<img class="avatar-img" src="' + esc(p) + '" alt="">';
    return esc(((name || '؟').trim().charAt(0)) || '؟');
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
    try {
      data.onlineExams = await call(function () { return DB.listOnlineExams(tid); });
      data.examQuestions = []; data.examAttempts = [];
      for (var oi = 0; oi < data.onlineExams.length; oi++) {
        var oq = await call(function () { return DB.listExamQuestions(data.onlineExams[oi].id); });
        var oa = await call(function () { return DB.listExamAttempts(data.onlineExams[oi].id); });
        data.examQuestions = data.examQuestions.concat(oq);
        data.examAttempts = data.examAttempts.concat(oa);
      }
      ui.oeMissing = false;
    } catch (e) {
      /* جداول الامتحانات الإلكترونية لسه متعملتش — نفّذ online-exams.sql */
      data.onlineExams = []; data.examQuestions = []; data.examAttempts = [];
      ui.oeMissing = true;
    }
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
      ['📝', 'درجات الامتحان الورقي', 'سجّل درجات كل امتحان، واعرف نسبة كل طالب وأوائل كل مجموعة.'],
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
      '<div class="land-brand"><div class="credit-label">من تطوير</div>' + msLogoHtml() + '</div>' +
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
    ['الشغل اليومي', [['home', '🏠', 'الرئيسية'], ['attendance', '✅', 'الحضور والغياب'], ['exams', '📝', 'درجات الامتحان الورقي'], ['online', '🧪', 'امتحانات إلكترونية'], ['payments', '💰', 'المدفوعات']]],
    ['الطلاب والبيانات', [['students', '🎓', 'الطلاب'], ['levels', '📚', 'المستويات والمجموعات'], ['schedule', '🗓️', 'مواعيدي'], ['sheets', '📄', 'الشيتات']]],
    ['المتابعة', [['tops', '🏆', 'الأوائل'], ['reports', '📊', 'التقارير'], ['messages', '💬', 'أولياء الأمور'], ['ledger', '🧾', 'الحسابات']]]
  ];
  function sidebarHtml() {
    var h = '<aside class="sidebar">' +
      '<div class="side-profile"><div class="side-avatar">' + avatarInner(teacher.name, teacher.photo) + '</div>' +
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
      photo: validPhoto(t.photo),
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
    ['exams', 'درجات الامتحان الورقي'],
    ['online', 'امتحانات إلكترونية'],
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
      '<div class="header-user"><div class="header-who"><div class="header-avatar">' + avatarInner(teacher.name, teacher.photo) + '</div>' +
      '<div class="who">أهلاً، ' + esc(teacher.name) + '<small>' + esc(teacher.phone) + '</small></div></div>' +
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
      '<button class="topbar-avatar" data-goto-tab="menu" title="حسابي">' + avatarInner(teacher.name, teacher.photo) + '</button>' +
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
    else if (tab === 'online') content += renderOnlineExams();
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
      { tab: 'exams', ic: '📝', t: 'درجات الامتحان الورقي', s: data.exams.length + ' امتحان' },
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
    if (!overall.length) { h += '<div class="empty">لا توجد درجات مسجلة بعد — أضف امتحانًا ودرجات من تبويب «درجات الامتحان الورقي».</div></div>'; return h; }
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
      ['exams', '📝', 'درجات الامتحان الورقي'], ['schedule', '🗓️', 'مواعيدي'], ['payments', '💰', 'الاشتراكات'],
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
    var h = '<div class="card menu-profile"><div class="brand"><div class="brand-mark">' + avatarInner(teacher.name, teacher.photo) + '</div>' +
      '<div><h1 style="font-size:22px">' + esc(teacher.name) + '</h1><p>' + esc(teacher.phone) + ' • معلم</p></div></div></div>';
    h += '<div class="card"><h3>📊 أرقام ذكية</h3><div class="stats stats-4">' +
      '<div class="stat"><b>' + data.students.length + '</b><span>طالب</span></div>' +
      '<div class="stat"><b>' + data.groups.length + '</b><span>مجموعة</span></div>' +
      '<div class="stat"><b>' + data.exams.length + '</b><span>امتحان</span></div>' +
      '<div class="stat"><b>' + fmtMoney(collected) + '</b><span>محصّل هذا الشهر</span></div>' +
      '</div></div>';
    var groups1 = [
      ['إدارة', [['groups', '👥', 'المجموعات'], ['students', '🎓', 'الطلاب'], ['attendance', '✅', 'الحضور والغياب'], ['exams', '📝', 'درجات الامتحان الورقي'], ['schedule', '🗓️', 'جدول الحصص']]],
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
      '<div class="photo-row">' +
      '<div class="photo-preview">' + avatarInner(teacher.name, teacher.photo) + '</div>' +
      '<div class="photo-actions"><div class="photo-title">📷 صورتي</div>' +
      '<p class="note">صورتك هتظهر في حسابك وعلى صفحة نتيجة الطالب.</p>' +
      (ui.photoCrop ? '' :
        '<div class="row">' +
        '<button class="btn btn-ghost btn-sm" id="btn-photo-pick">' + (teacher.photo ? 'تغيير الصورة' : 'إضافة صورة') + '</button>' +
        (teacher.photo ? '<button class="btn btn-danger btn-sm" id="btn-photo-remove">إزالة الصورة</button>' : '') +
        '</div>') +
      '<div class="form-error" id="mg-photo-error"></div>' +
      '</div>' +
      '<input type="file" id="mg-photo-file" accept="image/*" style="display:none">' +
      '</div>' +
      (ui.photoCrop ?
        '<div class="photo-crop-panel">' +
        '<p class="note">حرّك الصورة بإصبعك أو الماوس عشان تظبط مكانها، وكبّر أو صغّر بالشريط أو بقرصة إصبعين — اللي جوه الدائرة هو اللي هيظهر كصورتك.</p>' +
        '<div class="photo-crop-box" id="photo-crop-box">' +
        '<img id="photo-crop-img" src="' + esc(ui.photoCrop.src) + '" alt="" draggable="false">' +
        '<div class="photo-crop-mask"></div>' +
        '</div>' +
        '<div class="photo-zoom-row"><span>تصغير</span>' +
        '<input type="range" id="photo-crop-zoom" dir="ltr" min="100" max="300" step="1" value="' + Math.round(ui.photoCrop.zoom * 100) + '" aria-label="تكبير / تصغير الصورة">' +
        '<span>تكبير</span></div>' +
        '<div class="row photo-crop-btns">' +
        '<button class="btn btn-primary btn-sm" id="btn-photo-crop-save">حفظ الصورة</button>' +
        '<button class="btn btn-ghost btn-sm" id="btn-photo-crop-cancel">إلغاء</button>' +
        '</div>' +
        '</div>' : '') +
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
      '<p class="note" style="margin-top:10px">دفتري — الإصدار 1.11.0</p></div>';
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
          : '<div class="row">' +
            (pending ? '<button class="btn btn-primary btn-sm" data-activate="' + t.id + '">تفعيل</button>'
              : '<button class="btn btn-ghost btn-sm" data-deactivate="' + t.id + '">إيقاف</button>') +
            (t.is_admin ? '' : '<button class="btn btn-danger btn-sm" data-delete-teacher="' + t.id + '">حذف نهائي</button>') +
            '</div>') +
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
    var h = '<div class="card"><h3>درجات الامتحان الورقي — امتحان جديد</h3>' +
      '<p class="note">دي الامتحانات الورقية: بتسجل هنا عنوان الامتحان ودرجات الطلاب بعد ما يمتحنوا. ' +
      'لو عايز الطالب يحل أونلاين من موبايله ويتصحح تلقائيًا، روح تبويب «امتحانات إلكترونية» ودوس «➕ إضافة سؤال».</p>' +
      '<div class="form-grid">' +
      '<div class="field"><label>المجموعة</label><select id="e-group">' +
      data.groups.map(function (g) { return '<option value="' + g.id + '"' + (ui.examGroup === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>عنوان الامتحان *</label><input id="e-title" placeholder="مثال: امتحان الوحدة الأولى"></div>' +
      '<div class="field"><label>التاريخ</label><input id="e-date" type="date" value="' + todayStr() + '"></div>' +
      '<div class="field"><label>الدرجة الكلية</label><input id="e-total" type="number" min="1" step="1" value="100"></div>' +
      '</div><div class="form-error" id="e-error"></div>' +
      '<button class="btn btn-primary" id="btn-save-exam">إضافة الامتحان</button></div>';
    h += '<div class="card"><h3>درجات الامتحان الورقي</h3>';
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
    else if (tab === 'online') bindOnlineExams();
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
  /* صورة المعلم (v1.10.1): اختيار الصورة يفتح أداة قصّ — المعلم يحرّك ويكبّر بنفسه،
     والحفظ يرسم المنطقة المؤطرة 256×256 JPEG. الصورة الأصلية بتتصغر لنسخة عمل
     أقصى بعد فيها 1200 عشان القص يبقى خفيف من غير ما الجودة تتأثر. */
  function startPhotoCrop(file) {
    var reader = new FileReader();
    reader.onerror = function () { photoError('مش قادرين نقرا الصورة دي — جرّب صورة تانية.'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { photoError('مش قادرين نقرا الصورة دي — جرّب صورة تانية.'); };
      img.onload = function () {
        try {
          var nw = img.naturalWidth, nh = img.naturalHeight;
          if (!nw || !nh) { photoError('مش قادرين نقرا الصورة دي — جرّب صورة تانية.'); return; }
          var k = Math.min(1, 1200 / Math.max(nw, nh));
          var w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var src = canvas.toDataURL('image/jpeg', 0.92);
          var work = new Image();
          work.onload = function () {
            var m = Math.min(w, h);
            ui.photoCrop = {
              src: src, w: w, h: h, img: work, zoom: 1,
              fx: (1 - w / m) / 2, fy: (1 - h / m) / 2 /* توسيط مبدئي (cover) */
            };
            renderMain();
            var box = el('photo-crop-box');
            if (box && box.scrollIntoView) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
          };
          work.onerror = function () { photoError('مش قادرين نقرا الصورة دي — جرّب صورة تانية.'); };
          work.src = src;
        } catch (e) { photoError('مش قادرين نقرا الصورة دي — جرّب صورة تانية.'); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function photoError(msg) {
    var e = el('mg-photo-error');
    if (e) e.textContent = msg; else showToast(msg);
  }
  /* رسم المنطقة المؤطرة حاليًا في مربع القص إلى صورة 256×256 */
  function renderCroppedPhoto() {
    var st = ui.photoCrop;
    if (!st || !st.img) return null;
    try {
      var m = Math.min(st.w, st.h);
      var size = m / st.zoom;
      var sx = -st.fx * m / st.zoom, sy = -st.fy * m / st.zoom;
      sx = Math.min(Math.max(sx, 0), st.w - size);
      sy = Math.min(Math.max(sy, 0), st.h - size);
      var canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
      ctx.drawImage(st.img, sx, sy, size, size, 0, 0, 256, 256);
      return canvas.toDataURL('image/jpeg', 0.8);
    } catch (e) { return null; }
  }
  /* ربط أداة القص: سحب بإصبع/ماوس + قرصة إصبعين + شريط تكبير،
     والصورة دايمًا مغطية مربع القص بالكامل (من غير فراغات) */
  function initPhotoCropper() {
    var box = el('photo-crop-box'), img = el('photo-crop-img'), slider = el('photo-crop-zoom');
    var st = ui.photoCrop;
    if (!box || !img || !st) return;
    function B() { return box.clientWidth || 260; }
    function clamp() {
      var b = B(), s0 = b / Math.min(st.w, st.h);
      st.fx = Math.min(0, Math.max((b - st.w * s0 * st.zoom) / b, st.fx));
      st.fy = Math.min(0, Math.max((b - st.h * s0 * st.zoom) / b, st.fy));
    }
    function apply() {
      var b = B(), s0 = b / Math.min(st.w, st.h);
      clamp();
      img.style.width = (st.w * s0 * st.zoom) + 'px';
      img.style.height = (st.h * s0 * st.zoom) + 'px';
      img.style.left = (st.fx * b) + 'px';
      img.style.top = (st.fy * b) + 'px';
      if (slider) slider.value = Math.round(st.zoom * 100);
    }
    /* تكبير حوالين نقطة ثابتة في مربع القص (إحداثيات بالبكسل جوه المربع) */
    function zoomAt(px, py, newZoom) {
      newZoom = Math.min(3, Math.max(1, newZoom));
      if (newZoom === st.zoom) return;
      var b = B(), ratio = newZoom / st.zoom;
      st.fx = (px - (px - st.fx * b) * ratio) / b;
      st.fy = (py - (py - st.fy * b) * ratio) / b;
      st.zoom = newZoom;
      apply();
    }
    apply();
    if (slider) slider.oninput = function () {
      var b = B();
      zoomAt(b / 2, b / 2, parseInt(slider.value, 10) / 100);
    };
    var pointers = {};
    function pointerList() {
      return Object.keys(pointers).map(function (id) { return pointers[id]; });
    }
    box.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* تجاهل */ }
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    });
    box.addEventListener('pointermove', function (e) {
      var prev = pointers[e.pointerId];
      if (!prev) return;
      e.preventDefault();
      var before = pointerList();
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var after = pointerList(), b = B();
      if (after.length === 1) {
        st.fx += (e.clientX - prev.x) / b;
        st.fy += (e.clientY - prev.y) / b;
        apply();
      } else if (after.length === 2 && before.length === 2) {
        var rect = box.getBoundingClientRect();
        var d0 = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y);
        var d1 = Math.hypot(after[0].x - after[1].x, after[0].y - after[1].y);
        var mid0 = { x: (before[0].x + before[1].x) / 2 - rect.left, y: (before[0].y + before[1].y) / 2 - rect.top };
        var mid1 = { x: (after[0].x + after[1].x) / 2 - rect.left, y: (after[0].y + after[1].y) / 2 - rect.top };
        if (d0 > 0) zoomAt(mid1.x, mid1.y, st.zoom * d1 / d0);
        st.fx += (mid1.x - mid0.x) / b;
        st.fy += (mid1.y - mid0.y) / b;
        apply();
      }
    });
    function endPointer(e) { delete pointers[e.pointerId]; }
    box.addEventListener('pointerup', endPointer);
    box.addEventListener('pointercancel', endPointer);
    box.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = box.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, st.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
    }, { passive: false });
    var saveB = el('btn-photo-crop-save'), cancelB = el('btn-photo-crop-cancel');
    if (saveB) saveB.onclick = function () {
      var dataUri = renderCroppedPhoto();
      if (!dataUri) { photoError('مش قادرين نجهز الصورة — جرّب تاني.'); return; }
      saveTeacherPhoto(dataUri, saveB);
    };
    if (cancelB) cancelB.onclick = function () { ui.photoCrop = null; renderMain(); };
  }
  async function saveTeacherPhoto(value, btn) {
    if (btn) btn.disabled = true;
    try {
      await call(function () { return DB.updateTeacher(teacher.id, { photo: value }); });
      teacher.photo = value || '';
      ui.photoCrop = null;
      storeSet(SESSION_KEY, JSON.stringify(teacher));
      renderMain();
      showToast(value ? 'تم حفظ صورتك ✓' : 'تمت إزالة الصورة ✓');
    } catch (err) {
      if (btn) btn.disabled = false;
      /* عمود الصورة لسه متضفش في جداول قديمة — رسالة واضحة من غير ما الجلسة تضيع */
      var msg = /column|photo|schema cache|PGRST/i.test(err.message || '')
        ? 'ميزة الصورة محتاجة خطوة إعداد واحدة الأول: نفّذ ملف migrate-teacher-photo.sql في Supabase مرة واحدة، وبعدين جرّب تاني.'
        : 'حدث خطأ: ' + err.message;
      photoError(msg); /* أداة القص بتفضل مفتوحة عشان يقدر يجرّب تاني بعد الإعداد */
    }
  }
  function bindMenu() {
    var pick = el('btn-photo-pick'), fileInp = el('mg-photo-file');
    if (pick && fileInp) {
      pick.onclick = function () { fileInp.click(); };
      fileInp.onchange = function () {
        var f = fileInp.files && fileInp.files[0];
        fileInp.value = ''; /* عشان اختيار نفس الصورة تاني يشتغل */
        if (f) startPhotoCrop(f);
      };
    }
    if (ui.photoCrop) initPhotoCropper();
    var remP = el('btn-photo-remove');
    if (remP) remP.onclick = function () {
      if (!window.confirm('إزالة صورتك؟')) return;
      saveTeacherPhoto(null, remP);
    };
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
    var deleteBtns = document.querySelectorAll('[data-delete-teacher]');
    for (var i = 0; i < deleteBtns.length; i++) {
      deleteBtns[i].onclick = async function () {
        var btn = this;
        var id = btn.getAttribute('data-delete-teacher');
        var t = null;
        (adminTeachers || []).forEach(function (x) { if (x.id === id) t = x; });
        if (!t || t.is_admin || (teacher && t.id === teacher.id)) return;
        var typed = window.prompt(
          'تحذير: حذف حساب «' + t.name + '» نهائي ولا يمكن التراجع عنه.\n' +
          'سيتم حذف الحساب وكل بياناته: المجموعات والطلاب والحضور والامتحانات والدرجات والاشتراكات والحسابات.\n\n' +
          'للتأكيد اكتب كلمة: حذف'
        );
        if (typed === null) return;
        if (typed.trim() !== 'حذف') {
          showToast('اتلغى الحذف — كلمة التأكيد مش مظبوطة');
          return;
        }
        btn.disabled = true;
        btn.textContent = 'جاري الحذف…';
        try {
          await call(function () { return DB.deleteTeacher(id); });
          adminTeachers = (adminTeachers || []).filter(function (x) { return x.id !== id; });
          renderMain();
          showToast('تم حذف حساب ' + t.name + ' وكل بياناته نهائيًا ✓');
        } catch (err) {
          btn.disabled = false;
          btn.textContent = 'حذف نهائي';
          showToast('حدث خطأ أثناء الحذف: ' + err.message);
        }
      };
    }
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
      if (!title) { el('e-error').textContent = '⚠️ اكتب عنوان الامتحان أولًا (مثال: امتحان الوحدة الأولى) — من غير عنوان مش هيتضاف'; el('e-title').focus(); showToast('اكتب عنوان الامتحان أولًا ⚠️'); return; }
      if (!data.groups.length) { el('e-error').textContent = 'أضف مجموعة أولًا من تبويب «المجموعات»'; return; }
      var f = {
        teacher_id: teacher.id,
        group_id: el('e-group').value || data.groups[0].id,
        title: title,
        exam_date: el('e-date').value || todayStr(),
        total_mark: parseFloat(el('e-total').value) || 100
      };
      se.disabled = true;
      try {
        var created = await call(function () { return DB.createExam(f); });
        if (!created || !created.id) throw new Error('لم يتم حفظ الامتحان، حاول مرة أخرى');
        await loadAll();
        if (!data.exams.some(function (x) { return x.id === created.id; })) data.exams.unshift(created);
        renderMain(); showToast('تمت إضافة الامتحان «' + title + '» ✓');
      }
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


  /* ---------------- الامتحانات الإلكترونية (v1.12) ---------------- */
  var OE_TYPES = [
    ['mcq', 'اختر من متعدد'], ['tf', 'صح وغلط'], ['fill', 'أكمل'],
    ['essay', 'مقالي / اشرح'], ['match', 'توصيل']
  ];
  function oeTypeLabel(t) {
    for (var i = 0; i < OE_TYPES.length; i++) if (OE_TYPES[i][0] === t) return OE_TYPES[i][1];
    return t;
  }
  function oeBlankQuestion(type) {
    return { type: type || 'mcq', text: '', options: ['', '', '', ''], correct: '', marks: 1,
      pairs: [{ l: '', r: '' }, { l: '', r: '' }, { l: '', r: '' }] };
  }
  function oeBlankDraft() {
    return { id: '', title: '', group_id: '', duration_min: '', is_open: false, questions: [oeBlankQuestion('mcq')] };
  }
  function oeExamById(id) {
    for (var i = 0; i < data.onlineExams.length; i++) if (data.onlineExams[i].id === id) return data.onlineExams[i];
    return null;
  }
  function oeQuestionsOf(examId) {
    return data.examQuestions.filter(function (q) { return q.exam_id === examId; })
      .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
  }
  function oeAttemptsOf(examId) {
    return data.examAttempts.filter(function (a) { return a.exam_id === examId; })
      .sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  }
  function oeTotalMarks(questions) {
    var total = questions.reduce(function (s, q) { return s + (parseFloat(q.marks) || 0); }, 0);
    return Math.round(total * 100) / 100;
  }
  function oeLink(id) { return location.origin + location.pathname + '?exam=' + encodeURIComponent(id); }
  /* تطبيع عربي لتصحيح «أكمل»: همزات، ة/ه، ى/ي، تشكيل، أرقام عربية وفارسية،
     علامات ترقيم، وفواصل عشرية/آلاف — عشان اختلاف الكتابة ما يظلمش الطالب */
  function oeNormalize(s) {
    var out = String(s == null ? '' : s)
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/٫/g, '.').replace(/٬/g, '').replace(/٪/g, '%')
      .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
      .replace(/(\d)\.(\d)/g, '$1\u0001$2')
      .replace(/[.,،؛;:!?؟"'«»()\[\]{}]/g, ' ')
      .replace(/\u0001/g, '.')
      .replace(/\s+/g, ' ').trim().toLowerCase();
    /* إجابة رقمية صِرفة: 1.50 = 1.5 و ٠٥٠ = 50 و +5 = 5 */
    var num = out.match(/^\+?(-?\d+(?:\.\d+)?)(%)?$/);
    if (num) out = String(parseFloat(num[1])) + (num[2] || '');
    return out;
  }
  function oeGradeQuestion(q, value) {
    var marks = parseFloat(q.marks) || 0;
    if (q.type === 'essay') return null; /* المقالي يصحّحه المعلم يدويًا */
    if (q.type === 'mcq' || q.type === 'tf') {
      return (value != null && String(value).trim() !== '' &&
        String(value).trim() === String(q.correct == null ? '' : q.correct).trim()) ? marks : 0;
    }
    if (q.type === 'fill') {
      var alts = String(q.correct || '').split('|').map(oeNormalize).filter(Boolean);
      var ans = oeNormalize(value);
      return (ans && alts.indexOf(ans) !== -1) ? marks : 0;
    }
    if (q.type === 'match') {
      var pairs = (q.options && q.options.pairs) || [];
      if (!pairs.length) return 0;
      var right = 0;
      pairs.forEach(function (p) {
        var want = oeNormalize(p.r);
        if (value && want && oeNormalize(value[p.l]) === want) right++;
      });
      return Math.round(marks * right / pairs.length * 100) / 100;
    }
    return 0;
  }
  function oeAnswerText(q, value) {
    if (value == null || value === '') return '— لم يُجب —';
    if (q.type === 'match') {
      return Object.keys(value).map(function (l) { return l + ' ← ' + (value[l] || '—'); }).join('، ');
    }
    return String(value);
  }
  function oeCorrectText(q) {
    if (q.type === 'match') {
      return (((q.options && q.options.pairs) || []).map(function (p) { return p.l + ' ← ' + p.r; }).join('، '));
    }
    return q.correct || '—';
  }

  function oeAddQuestionHtml() {
    return '<div class="row" style="flex-wrap:wrap;gap:6px;margin:10px 0">' +
      OE_TYPES.map(function (t) {
        return '<button class="btn btn-ghost btn-sm" data-oe-add="' + t[0] + '">+ سؤال ' + t[1] + '</button>';
      }).join('') + '</div>';
  }
  function renderOnlineExams() {
    if (ui.oeMissing) {
      return '<div class="card"><h3>🧪 الامتحانات الإلكترونية</h3>' +
        '<div class="banner warn">خاصية الامتحانات الإلكترونية محتاجة تفعيل مرة واحدة: جداولها لسه ما اتعملتش في قاعدة البيانات. ' +
        'ابعت لصاحب النظام (أحمد) ينفّذ ملف <b>online-exams.sql</b> في Supabase SQL Editor، وبعدها ارجع هنا هتلاقيها شغالة.</div>' +
        '<div class="field"><label>كود التفعيل (انسخه وابعهته)</label>' +
        '<textarea id="oe-sql" readonly rows="6">-- نفّذ ملف online-exams.sql كاملًا من مجلد دفتري في Supabase SQL Editor</textarea></div>' +
        '<button class="btn btn-ghost" id="btn-oe-copy-sql">نسخ التنبيه</button></div>';
    }
    if (!ui.oeDraft) ui.oeDraft = oeBlankDraft();
    var d = ui.oeDraft;
    var h = '<div class="card"><h3>' + (d.id ? '✏️ تعديل امتحان إلكتروني' : '🧪 امتحان إلكتروني جديد') + '</h3>' +
      '<p class="note">اعمل الامتحان هنا، واختار نوع كل سؤال براحتك: اختر من متعدد، صح وغلط، أكمل، مقالي، أو توصيل. ' +
      'الطالب بيحل من لينك تبعتهوله، والتصحيح تلقائي ما عدا المقالي بتصحّحه انت. الطالب مش بيشوف نتيجته وقت التسليم، النتيجة بتظهرله في كارته لما يمسح كود الـQR.</p>' +
      '<div class="form-grid">' +
      '<div class="field"><label>عنوان الامتحان *</label><input id="oe-title" value="' + esc(d.title) + '" placeholder="مثال: امتحان الوحدة الأولى"></div>' +
      '<div class="field"><label>المجموعة</label><select id="oe-group"><option value="">— بدون مجموعة (أي طالب باللينك) —</option>' +
      data.groups.map(function (g) {
        return '<option value="' + g.id + '"' + (d.group_id === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>مدة الامتحان بالدقائق (اختياري)</label><input id="oe-duration" type="number" min="1" step="1" value="' + esc(d.duration_min) + '" placeholder="مثال: 30"></div>' +
      '<div class="field"><label>حالة الامتحان</label><select id="oe-open">' +
      '<option value="0"' + (!d.is_open ? ' selected' : '') + '>مقفل (الطلاب ما يقدروش يحلوا)</option>' +
      '<option value="1"' + (d.is_open ? ' selected' : '') + '>مفتوح (الطلاب يقدروا يحلوا)</option></select></div>' +
      '</div>';
    h += '<h4 style="margin:16px 0 4px">📝 أسئلة الامتحان (' + d.questions.length + ')</h4>';
    if (!d.questions.length) h += '<div class="empty">لسه مفيش أسئلة — ضيف سؤال من الأزرار تحت واختار نوعه.</div>';
    d.questions.forEach(function (q, i) { h += oeQuestionEditorHtml(q, i, d.questions.length); });
    h += oeAddQuestionHtml() +
      '<p class="note">الدرجة الكلية: <b>' + oeTotalMarks(d.questions) + '</b> • عدد الأسئلة: <b>' + d.questions.length + '</b></p>' +
      '<div class="form-error" id="oe-error"></div>' +
      '<div class="row"><button class="btn btn-primary" id="btn-oe-save">' + (d.id ? 'حفظ التعديلات' : 'حفظ الامتحان') + '</button>' +
      '<button class="btn btn-ghost" id="btn-oe-preview">' + (ui.oePreview ? 'إخفاء المعاينة' : 'معاينة كطالب') + '</button>' +
      (d.id ? '<button class="btn btn-ghost" id="btn-oe-new">امتحان جديد</button>' : '') + '</div></div>';
    if (ui.oePreview) h += '<div class="card" style="background:#eef7fd"><h3>👁️ معاينة — كده الطالب هيشوف الامتحان</h3>' +
      oeStudentQuestionsHtml(d.questions.map(function (q, i) {
        return { id: 'preview-' + i, type: q.type, text: q.text, options: q.type === 'match' ? { pairs: q.pairs } : q.options, marks: q.marks };
      }), true) + '</div>';
    h += '<div class="card"><h3>امتحاناتي الإلكترونية</h3>';
    if (!data.onlineExams.length) h += '<div class="empty">لسه مفيش امتحانات إلكترونية — اعمل أول امتحان من فوق.</div>';
    data.onlineExams.forEach(function (e) {
      var g = groupById(e.group_id);
      var qs = oeQuestionsOf(e.id);
      var atts = oeAttemptsOf(e.id);
      var pending = atts.filter(function (a) { return a.status === 'pending_essay'; }).length;
      h += '<div class="list-item"><div><div class="t">' + esc(e.title) + ' ' +
        '<span class="badge ' + (e.is_open ? 'paid' : 'unpaid') + '">' + (e.is_open ? 'مفتوح' : 'مقفل') + '</span></div>' +
        '<div class="s">' + (g ? esc(g.name) + ' • ' : '') + qs.length + ' سؤال • من ' + oeTotalMarks(qs) +
        (e.duration_min ? ' • ' + e.duration_min + ' دقيقة' : '') + ' • ' + atts.length + ' محاولة' +
        (pending ? ' • <b>' + pending + ' مستنية تصحيح مقالي</b>' : '') + '</div></div>' +
        '<div class="row">' +
        '<button class="btn btn-primary btn-sm" data-oe-attempts="' + e.id + '">' + (ui.oeAttemptsFor === e.id ? 'إخفاء النتائج' : 'النتائج (' + atts.length + ')') + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-oe-copy="' + e.id + '">نسخ لينك الطالب</button>' +
        '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('امتحان إلكتروني: ' + e.title + '\nحل من اللينك ده:\n' + oeLink(e.id)) + '">واتساب</a>' +
        '<button class="btn btn-ghost btn-sm" data-oe-toggle="' + e.id + '">' + (e.is_open ? 'اقفل' : 'افتح') + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-oe-edit="' + e.id + '">تعديل</button>' +
        '<button class="btn btn-danger btn-sm" data-oe-del="' + e.id + '">حذف</button></div></div>';
      if (ui.oeAttemptsFor === e.id) h += oeAttemptsHtml(e);
    });
    h += '</div>';
    return h;
  }

  function oeQuestionEditorHtml(q, i, total) {
    var h = '<div class="oe-q" data-oe-q="' + i + '">' +
      '<div class="oe-q-head"><b>سؤال ' + (i + 1) + '</b>' +
      '<select class="oe-q-type">' + OE_TYPES.map(function (t) {
        return '<option value="' + t[0] + '"' + (q.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
      }).join('') + '</select>' +
      '<label class="oe-marks">الدرجة <input class="oe-q-marks" type="number" min="0.5" step="0.5" value="' + esc(q.marks) + '"></label>' +
      '<span class="row">' +
      '<button class="btn btn-ghost btn-sm" data-oe-up="' + i + '"' + (i === 0 ? ' disabled' : '') + '>⬆️</button>' +
      '<button class="btn btn-ghost btn-sm" data-oe-down="' + i + '"' + (i === total - 1 ? ' disabled' : '') + '>⬇️</button>' +
      '<button class="btn btn-danger btn-sm" data-oe-remove="' + i + '">حذف السؤال</button></span></div>' +
      '<div class="field"><label>نص السؤال *</label><textarea class="oe-q-text" rows="2" placeholder="اكتب السؤال هنا">' + esc(q.text) + '</textarea></div>';
    if (q.type === 'mcq') {
      h += '<div class="field"><label>الاختيارات — وعلّم على الإجابة الصحيحة</label>';
      q.options.forEach(function (opt, oi) {
        h += '<div class="oe-opt-row"><input type="radio" name="oe-correct-' + i + '" class="oe-opt-correct" value="' + oi + '"' +
          (q.correct && q.correct === opt ? ' checked' : '') + '>' +
          '<input class="oe-opt" value="' + esc(opt) + '" placeholder="اختيار ' + (oi + 1) + '">' +
          '<button class="btn btn-ghost btn-sm" data-oe-del-opt="' + i + ':' + oi + '">✕</button></div>';
      });
      h += '<button class="btn btn-ghost btn-sm" data-oe-add-opt="' + i + '">+ اختيار</button></div>';
    } else if (q.type === 'tf') {
      h += '<div class="field"><label>الإجابة الصحيحة</label><select class="oe-q-correct">' +
        '<option value="صح"' + (q.correct === 'صح' ? ' selected' : '') + '>صح ✓</option>' +
        '<option value="غلط"' + (q.correct === 'غلط' ? ' selected' : '') + '>غلط ✗</option></select></div>';
    } else if (q.type === 'fill') {
      h += '<div class="field"><label>الإجابة الصحيحة * (لو فيه أكتر من إجابة مقبولة افصل بينهم بـ | )</label>' +
        '<input class="oe-q-correct" value="' + esc(q.correct) + '" placeholder="مثال: القاهرة | مدينة القاهرة"></div>';
    } else if (q.type === 'essay') {
      h += '<div class="field"><label>إجابة نموذجية (اختياري — تظهر لك وقت التصحيح بس)</label>' +
        '<textarea class="oe-q-correct" rows="2">' + esc(q.correct) + '</textarea></div>';
    } else if (q.type === 'match') {
      h += '<div class="field"><label>أزواج التوصيل — كل عنصر والتوصيلة الصحيحة بتاعته</label>';
      q.pairs.forEach(function (p, pi) {
        h += '<div class="oe-opt-row"><input class="oe-pair-l" value="' + esc(p.l) + '" placeholder="العنصر">' +
          '<span>←</span><input class="oe-pair-r" value="' + esc(p.r) + '" placeholder="التوصيلة الصحيحة">' +
          '<button class="btn btn-ghost btn-sm" data-oe-del-pair="' + i + ':' + pi + '">✕</button></div>';
      });
      h += '<button class="btn btn-ghost btn-sm" data-oe-add-pair="' + i + '">+ زوج توصيل</button></div>';
    }
    return h + '</div>';
  }

  /* قراءة مسودة الامتحان من الشاشة قبل أي إعادة رسم */
  function oeCollectDraft() {
    var d = ui.oeDraft || oeBlankDraft();
    if (el('oe-title')) {
      d.title = el('oe-title').value;
      d.group_id = el('oe-group').value;
      d.duration_min = el('oe-duration').value;
      d.is_open = el('oe-open').value === '1';
    }
    var boxes = document.querySelectorAll('[data-oe-q]');
    if (boxes.length) {
      d.questions = Array.prototype.map.call(boxes, function (box) {
        var type = box.querySelector('.oe-q-type').value;
        var q = oeBlankQuestion(type);
        q.text = box.querySelector('.oe-q-text').value;
        var marksVal = box.querySelector('.oe-q-marks').value;
        q.marks = marksVal === '' ? '' : parseFloat(marksVal);
        if (type === 'mcq') {
          q.options = Array.prototype.map.call(box.querySelectorAll('.oe-opt'), function (x) { return x.value; });
          var sel = box.querySelector('.oe-opt-correct:checked');
          q.correct = sel ? (q.options[parseInt(sel.value, 10)] || '') : '';
        } else if (type === 'match') {
          var ls = box.querySelectorAll('.oe-pair-l'), rs = box.querySelectorAll('.oe-pair-r');
          q.pairs = Array.prototype.map.call(ls, function (x, pi) { return { l: x.value, r: rs[pi].value }; });
        } else {
          var c = box.querySelector('.oe-q-correct');
          q.correct = c ? c.value : '';
        }
        return q;
      });
    }
    ui.oeDraft = d;
    return d;
  }

  function oeValidateDraft(d) {
    if (!d.title.trim()) return 'اكتب عنوان الامتحان';
    if (!d.questions.length) return 'ضيف سؤال واحد على الأقل';
    for (var i = 0; i < d.questions.length; i++) {
      var q = d.questions[i], n = i + 1;
      if (!q.text.trim()) return 'سؤال ' + n + ': اكتب نص السؤال';
      if (!(parseFloat(q.marks) > 0)) return 'سؤال ' + n + ': الدرجة لازم تكون أكبر من صفر';
      if (q.type === 'mcq') {
        var opts = q.options.map(function (o) { return o.trim(); }).filter(Boolean);
        if (opts.length < 2) return 'سؤال ' + n + ': محتاج اختيارين على الأقل';
        var normOpts = opts.map(oeNormalize);
        if (normOpts.some(function (o, oi) { return normOpts.indexOf(o) !== oi; })) {
          return 'سؤال ' + n + ': فيه اختيار مكرر — كل اختيار لازم يكون مختلف عشان التصحيح يبقى دقيق';
        }
        if (!q.correct || opts.indexOf(q.correct.trim()) === -1) return 'سؤال ' + n + ': علّم على الإجابة الصحيحة';
      }
      if (q.type === 'tf' && ['صح', 'غلط'].indexOf(q.correct) === -1) {
        return 'سؤال ' + n + ': اختر الإجابة الصحيحة (صح أو غلط)';
      }
      if (q.type === 'fill' &&
          !String(q.correct || '').split('|').map(oeNormalize).filter(Boolean).length) {
        return 'سؤال ' + n + ': اكتب الإجابة الصحيحة';
      }
      if (q.type === 'match') {
        var pairs = q.pairs.filter(function (p) { return p.l.trim() && p.r.trim(); });
        if (pairs.length < 2) return 'سؤال ' + n + ': محتاج زوجين توصيل كاملين على الأقل';
        var lefts = pairs.map(function (p) { return oeNormalize(p.l); });
        var rights = pairs.map(function (p) { return oeNormalize(p.r); });
        if (lefts.some(function (x, xi) { return lefts.indexOf(x) !== xi; }) ||
            rights.some(function (x, xi) { return rights.indexOf(x) !== xi; })) {
          return 'سؤال ' + n + ': فيه عنصر أو توصيلة مكررة — التكرار بيبوّظ دقة تصحيح التوصيل';
        }
      }
    }
    return '';
  }

  function oeAttemptsHtml(e) {
    var atts = oeAttemptsOf(e.id);
    var qs = oeQuestionsOf(e.id);
    var h = '<div class="card" style="background:#eef7fd"><h4>نتائج — ' + esc(e.title) + '</h4>';
    if (!atts.length) h += '<div class="empty">لسه مفيش طالب حل الامتحان — ابعت لينك الطالب لمجموعتك.</div>';
    atts.forEach(function (a) {
      var pct = a.total > 0 ? Math.round(a.score / a.total * 100) : 0;
      h += '<div class="list-item"><div><div class="t">' + esc(a.student_name) + '</div>' +
        '<div class="s">' + fmtDate(String(a.created_at || '').slice(0, 10)) + ' • ' +
        (a.status === 'pending_essay' ? '<b>مستني تصحيح المقالي</b>' : 'مصحّح') + '</div></div>' +
        '<div class="row"><b>' + a.score + ' / ' + a.total + ' (' + pct + '٪)</b>' +
        '<button class="btn btn-ghost btn-sm" data-oe-attempt="' + a.id + '">' + (ui.oeAttemptId === a.id ? 'إخفاء' : 'مراجعة الإجابات') + '</button></div></div>';
      if (ui.oeAttemptId === a.id) {
        qs.forEach(function (q, qi) {
          var ans = (a.answers || {})[q.id] || {};
          h += '<div class="oe-q"><b>سؤال ' + (qi + 1) + ' (' + oeTypeLabel(q.type) + ' — ' + q.marks + ' درجة):</b> ' + esc(q.text) +
            '<div class="s">إجابة الطالب: <b>' + esc(oeAnswerText(q, ans.value)) + '</b></div>' +
            '<div class="s">الإجابة الصحيحة: ' + esc(oeCorrectText(q)) + '</div>';
          if (q.type === 'essay') {
            h += '<div class="row"><label>درجة السؤال <input type="number" min="0" max="' + q.marks + '" step="0.5" ' +
              'style="width:80px;padding:6px;border:1px solid var(--line);border-radius:8px;font-family:inherit" ' +
              'data-oe-essay-mark="' + q.id + '" value="' + esc(ans.awarded == null ? '' : ans.awarded) + '"></label>' +
              '<span class="note">من ' + q.marks + '</span></div>';
          } else {
            h += '<div class="s">الدرجة: <b>' + (ans.awarded == null ? 0 : ans.awarded) + ' / ' + q.marks + '</b></div>';
          }
          h += '</div>';
        });
        h += '<div class="row"><button class="btn btn-primary btn-sm" data-oe-save-essay="' + a.id + '">حفظ تصحيح المقالي</button>' +
          '<button class="btn btn-ghost btn-sm" data-oe-save-grade="' + a.id + '">تسجيل الدرجة في درجات الامتحان الورقي</button></div>';
      }
    });
    if (atts.length) {
      h += '<div style="margin-top:10px"><button class="btn btn-primary btn-sm" data-oe-save-all-grades="' + e.id + '">' +
        'تسجيل درجات الكل في «درجات الامتحان الورقي»</button></div>';
    }
    return h + '</div>';
  }

  async function oeSaveAttemptToGrades(e, a) {
    var sid = a.student_id;
    if (!sid) {
      var match = data.students.filter(function (s) {
        return oeNormalize(s.name) === oeNormalize(a.student_name) && (!e.group_id || s.group_id === e.group_id);
      });
      if (match.length === 1) sid = match[0].id;
    }
    if (!sid) return false;
    var total = oeTotalMarks(oeQuestionsOf(e.id)) || a.total;
    var linked = null;
    data.exams.forEach(function (x) {
      if (x.title === e.title && x.group_id === (e.group_id || x.group_id)) linked = x;
    });
    if (!linked) {
      var gid = e.group_id || (data.groups[0] && data.groups[0].id);
      if (!gid) return false;
      linked = await call(function () {
        return DB.createExam({ teacher_id: teacher.id, group_id: gid, title: e.title, exam_date: todayStr(), total_mark: total });
      });
      data.exams.unshift(linked);
    }
    await call(function () {
      return DB.saveGrades([{ teacher_id: teacher.id, exam_id: linked.id, student_id: sid, mark: a.score }]);
    });
    return true;
  }

  function bindOnlineExams() {
    if (ui.oeMissing) {
      var cs = el('btn-oe-copy-sql');
      if (cs) cs.onclick = function () {
        copyText('من فضلك نفّذ ملف online-exams.sql في Supabase SQL Editor لتفعيل الامتحانات الإلكترونية في دفتري.', function () {
          showToast('تم نسخ التنبيه ✓');
        });
      };
      return;
    }
    function rerender() { oeCollectDraft(); renderMain(); }
    var addBtns = document.querySelectorAll('[data-oe-add]');
    for (var i = 0; i < addBtns.length; i++) addBtns[i].onclick = function () {
      var d = oeCollectDraft();
      d.questions.push(oeBlankQuestion(this.getAttribute('data-oe-add')));
      renderMain(); window.scrollTo(0, document.body.scrollHeight);
    };
    var typeSels = document.querySelectorAll('.oe-q-type');
    for (var j = 0; j < typeSels.length; j++) typeSels[j].onchange = function () {
      var box = this.closest('[data-oe-q]');
      var idx = parseInt(box.getAttribute('data-oe-q'), 10);
      var d = oeCollectDraft();
      var old = d.questions[idx];
      var fresh = oeBlankQuestion(this.value);
      fresh.text = old.text; fresh.marks = old.marks;
      d.questions[idx] = fresh;
      renderMain();
    };
    function bindIdx(attr, fn) {
      var btns = document.querySelectorAll('[' + attr + ']');
      for (var k = 0; k < btns.length; k++) btns[k].onclick = function () { fn(this.getAttribute(attr)); };
    }
    bindIdx('data-oe-remove', function (v) {
      var d = oeCollectDraft();
      d.questions.splice(parseInt(v, 10), 1);
      if (!d.questions.length) d.questions.push(oeBlankQuestion('mcq'));
      renderMain();
    });
    bindIdx('data-oe-up', function (v) {
      var d = oeCollectDraft(), idx = parseInt(v, 10);
      var tmp = d.questions[idx - 1]; d.questions[idx - 1] = d.questions[idx]; d.questions[idx] = tmp;
      renderMain();
    });
    bindIdx('data-oe-down', function (v) {
      var d = oeCollectDraft(), idx = parseInt(v, 10);
      var tmp = d.questions[idx + 1]; d.questions[idx + 1] = d.questions[idx]; d.questions[idx] = tmp;
      renderMain();
    });
    bindIdx('data-oe-add-opt', function (v) {
      var d = oeCollectDraft();
      d.questions[parseInt(v, 10)].options.push('');
      renderMain();
    });
    bindIdx('data-oe-del-opt', function (v) {
      var parts = v.split(':'), d = oeCollectDraft();
      var q = d.questions[parseInt(parts[0], 10)];
      q.options.splice(parseInt(parts[1], 10), 1);
      renderMain();
    });
    bindIdx('data-oe-add-pair', function (v) {
      var d = oeCollectDraft();
      d.questions[parseInt(v, 10)].pairs.push({ l: '', r: '' });
      renderMain();
    });
    bindIdx('data-oe-del-pair', function (v) {
      var parts = v.split(':'), d = oeCollectDraft();
      d.questions[parseInt(parts[0], 10)].pairs.splice(parseInt(parts[1], 10), 1);
      renderMain();
    });
    var pv = el('btn-oe-preview');
    if (pv) pv.onclick = function () { oeCollectDraft(); ui.oePreview = !ui.oePreview; renderMain(); };
    var nw = el('btn-oe-new');
    if (nw) nw.onclick = function () { ui.oeDraft = oeBlankDraft(); ui.oePreview = false; renderMain(); window.scrollTo(0, 0); };
    var sv = el('btn-oe-save');
    if (sv) sv.onclick = async function () {
      var d = oeCollectDraft();
      var err = oeValidateDraft(d);
      if (err) { el('oe-error').textContent = err; return; }
      var rows = d.questions.map(function (q, qi) {
        return {
          exam_id: d.id, type: q.type, text: q.text.trim(), marks: parseFloat(q.marks), sort: qi,
          options: q.type === 'mcq' ? q.options.map(function (o) { return o.trim(); }).filter(Boolean)
            : q.type === 'match' ? { pairs: q.pairs.filter(function (p) { return p.l.trim() && p.r.trim(); })
                .map(function (p) { return { l: p.l.trim(), r: p.r.trim() }; }) }
            : null,
          correct: q.type === 'match' ? null : String(q.correct || '').trim()
        };
      });
      /* حماية الدرجات: تعديل الأسئلة بعد ما طلاب حلّوا بيغيّر معرّفات الأسئلة
         وبيبوّظ إجاباتهم ودرجاتهم — نمنعه، ونسمح بتعديل العنوان/الحالة بس */
      var questionsUnchanged = false;
      if (d.id) {
        function qSig(q) {
          var opts = '';
          if (Array.isArray(q.options)) opts = q.options.join('\u0001');
          else if (q.options && q.options.pairs) {
            opts = q.options.pairs.map(function (p) { return p.l + '\u0002' + p.r; }).join('\u0001');
          }
          return [q.type, q.text, parseFloat(q.marks), opts, q.correct || ''].join('\u0003');
        }
        questionsUnchanged =
          oeQuestionsOf(d.id).map(qSig).join('\u0004') === rows.map(qSig).join('\u0004');
        if (!questionsUnchanged && oeAttemptsOf(d.id).length) {
          el('oe-error').textContent = 'فيه طلاب حلّوا الامتحان ده خلاص، وتعديل الأسئلة أو الدرجات دلوقتي هيبوّظ نتائجهم. ' +
            'تقدر تعدّل العنوان أو تفتح/تقفل الامتحان، ولو عايز أسئلة مختلفة اعمل امتحان جديد.';
          return;
        }
      }
      sv.disabled = true;
      try {
        var rec = {
          teacher_id: teacher.id, title: d.title.trim(), group_id: d.group_id || null,
          duration_min: d.duration_min ? parseInt(d.duration_min, 10) : null, is_open: !!d.is_open
        };
        var exam = d.id
          ? await call(function () { return DB.updateOnlineExam(d.id, rec); })
          : await call(function () { return DB.createOnlineExam(rec); });
        rows.forEach(function (r) { r.exam_id = exam.id; });
        /* لو الأسئلة زي ما هي ما نستبدلهاش — عشان معرّفاتها وإجابات الطلاب تفضل سليمة */
        if (!questionsUnchanged) {
          await call(function () { return DB.replaceExamQuestions(exam.id, rows); });
        }
        ui.oeDraft = oeBlankDraft(); ui.oePreview = false;
        await loadAll(); renderMain();
        showToast('تم حفظ الامتحان ✓ انسخ لينك الطالب وابعهته لمجموعتك');
      } catch (e2) {
        el('oe-error').textContent = 'حدث خطأ: ' + e2.message;
        sv.disabled = false;
      }
    };
    bindIdx('data-oe-copy', function (id) {
      copyText(oeLink(id), function (ok) { showToast(ok ? 'تم نسخ لينك الطالب ✓' : oeLink(id)); });
    });
    bindIdx('data-oe-toggle', async function (id) {
      var e = oeExamById(id);
      try {
        await call(function () { return DB.updateOnlineExam(id, { is_open: !e.is_open }); });
        await loadAll(); renderMain();
        showToast(e.is_open ? 'اتقفل الامتحان' : 'اتفتح الامتحان — الطلاب يقدروا يحلوا دلوقتي ✓');
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    });
    bindIdx('data-oe-edit', function (id) {
      var e = oeExamById(id);
      ui.oeDraft = {
        id: e.id, title: e.title, group_id: e.group_id || '',
        duration_min: e.duration_min || '', is_open: !!e.is_open,
        questions: oeQuestionsOf(id).map(function (q) {
          var d = oeBlankQuestion(q.type);
          d.text = q.text; d.marks = q.marks; d.correct = q.correct || '';
          if (q.type === 'mcq') d.options = (q.options || []).slice();
          if (q.type === 'match') d.pairs = ((q.options && q.options.pairs) || []).map(function (p) { return { l: p.l, r: p.r }; });
          return d;
        })
      };
      if (!ui.oeDraft.questions.length) ui.oeDraft.questions.push(oeBlankQuestion('mcq'));
      ui.oePreview = false;
      renderMain(); window.scrollTo(0, 0);
    });
    bindIdx('data-oe-del', async function (id) {
      if (!window.confirm('حذف هذا الامتحان الإلكتروني وكل محاولات الطلاب فيه؟')) return;
      try {
        await call(function () { return DB.deleteOnlineExam(id); });
        if (ui.oeDraft && ui.oeDraft.id === id) ui.oeDraft = oeBlankDraft();
        await loadAll(); renderMain();
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    });
    bindIdx('data-oe-attempts', function (id) {
      ui.oeAttemptsFor = ui.oeAttemptsFor === id ? '' : id;
      ui.oeAttemptId = '';
      renderMain();
    });
    bindIdx('data-oe-attempt', function (id) {
      ui.oeAttemptId = ui.oeAttemptId === id ? '' : id;
      renderMain();
    });
    bindIdx('data-oe-save-essay', async function (attemptId) {
      var a = null;
      data.examAttempts.forEach(function (x) { if (x.id === attemptId) a = x; });
      if (!a) return;
      var qs = oeQuestionsOf(a.exam_id);
      var answers = JSON.parse(JSON.stringify(a.answers || {}));
      var inputs = document.querySelectorAll('[data-oe-essay-mark]');
      for (var k = 0; k < inputs.length; k++) {
        var qid = inputs[k].getAttribute('data-oe-essay-mark');
        var q = null;
        qs.forEach(function (x) { if (x.id === qid) q = x; });
        var v = inputs[k].value === '' ? null : parseFloat(inputs[k].value);
        if (v !== null && (isNaN(v) || v < 0 || v > parseFloat(q.marks))) {
          alert('درجة السؤال المقالي لازم تكون بين 0 و ' + q.marks); return;
        }
        answers[qid] = answers[qid] || { value: '' };
        answers[qid].awarded = v === null ? null : Math.round(v * 100) / 100;
      }
      var score = 0, pending = false;
      qs.forEach(function (q) {
        answers[q.id] = answers[q.id] || { value: '' };
        /* الأسئلة التلقائية تتصحّح من جديد من إجابة الطالب نفسها —
           عشان أي درجة قديمة/ناقصة ما تفضلش محسوبة غلط */
        if (q.type !== 'essay') answers[q.id].awarded = oeGradeQuestion(q, answers[q.id].value);
        var aw = answers[q.id].awarded;
        if (aw == null) pending = true;
        else score += parseFloat(aw) || 0;
      });
      try {
        await call(function () {
          return DB.updateExamAttempt(attemptId, {
            answers: answers, score: Math.round(score * 100) / 100,
            status: pending ? 'pending_essay' : 'graded'
          });
        });
        await loadAll(); renderMain();
        showToast(pending ? 'اتحفظ — لسه فيه مقالي من غير درجة' : 'تم تصحيح المقالي ✓');
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    });
    bindIdx('data-oe-save-grade', async function (attemptId) {
      var a = null;
      data.examAttempts.forEach(function (x) { if (x.id === attemptId) a = x; });
      if (!a) return;
      try {
        var ok = await oeSaveAttemptToGrades(oeExamById(a.exam_id), a);
        await loadAll(); renderMain();
        showToast(ok ? 'اتسجلت الدرجة في «درجات الامتحان الورقي» ✓'
          : 'مش لاقي الطالب في طلابك بنفس الاسم — سجّل درجته يدويًا من تبويب درجات الامتحان الورقي');
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    });
    bindIdx('data-oe-save-all-grades', async function (examId) {
      var e = oeExamById(examId), atts = oeAttemptsOf(examId), done = 0;
      try {
        for (var k = 0; k < atts.length; k++) {
          if (await oeSaveAttemptToGrades(e, atts[k])) done++;
        }
        await loadAll(); renderMain();
        showToast('اتسجلت درجات ' + done + ' من ' + atts.length + ' طالب في «درجات الامتحان الورقي» ✓');
      } catch (err) { alert('حدث خطأ: ' + err.message); }
    });
  }

  /* ---------- صفحة حل الامتحان للطالب (?exam=<id>) ---------- */
  function oeStudentQuestionsHtml(questions, preview) {
    var h = '';
    questions.forEach(function (q, i) {
      h += '<div class="oe-q"><b>سؤال ' + (i + 1) + '</b> <span class="badge group">' + oeTypeLabel(q.type) + '</span> ' +
        '<span class="note">(' + q.marks + ' درجة)</span>' +
        '<p style="margin:8px 0;font-weight:600">' + esc(q.text) + '</p>';
      if (q.type === 'mcq') {
        (q.options || []).forEach(function (opt) {
          h += '<label class="oe-choice"><input type="radio" name="oe-ans-' + q.id + '" value="' + esc(opt) + '"' +
            (preview ? ' disabled' : '') + '> ' + esc(opt) + '</label>';
        });
      } else if (q.type === 'tf') {
        ['صح', 'غلط'].forEach(function (opt) {
          h += '<label class="oe-choice"><input type="radio" name="oe-ans-' + q.id + '" value="' + opt + '"' +
            (preview ? ' disabled' : '') + '> ' + opt + '</label>';
        });
      } else if (q.type === 'fill') {
        h += '<div class="field"><input data-oe-fill="' + q.id + '" placeholder="اكتب إجابتك هنا"' + (preview ? ' disabled' : '') + '></div>';
      } else if (q.type === 'essay') {
        h += '<div class="field"><textarea data-oe-essay="' + q.id + '" rows="4" placeholder="اكتب إجابتك بالتفصيل"' +
          (preview ? ' disabled' : '') + '></textarea></div>';
      } else if (q.type === 'match') {
        var pairs = (q.options && q.options.pairs) || [];
        var rights = pairs.map(function (p) { return p.r; });
        /* خلط ثابت حسب ترتيب الأسئلة حتى ما يبقاش التوصيل جاهز */
        rights = rights.slice().reverse();
        if (rights.length > 2) rights.push(rights.shift());
        pairs.forEach(function (p) {
          h += '<div class="oe-opt-row"><span style="flex:1;font-weight:600">' + esc(p.l) + '</span><span>←</span>' +
            '<select data-oe-match="' + q.id + '" data-oe-match-left="' + esc(p.l) + '"' + (preview ? ' disabled' : '') + '>' +
            '<option value="">— اختر التوصيلة —</option>' +
            rights.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('') +
            '</select></div>';
        });
      }
      h += '</div>';
    });
    return h;
  }

  var oeTake = null; /* حالة حل الطالب: {exam, questions, studentId, studentName, timer} */
  async function oeFetchExamPage(examId) {
    if (useSupabase) {
      var re = await sb.from('daftari_online_exams').select('*').eq('id', examId).maybeSingle();
      if (re.error) throw new Error(re.error.message);
      if (!re.data) return null;
      var out = { exam: re.data, questions: [], students: [], teacherName: '', groupName: '', myAttempt: null };
      var rq = await sb.from('daftari_exam_questions').select('*').eq('exam_id', examId).order('sort', { ascending: true });
      if (rq.error) throw new Error(rq.error.message);
      out.questions = rq.data || [];
      var jobs = [];
      jobs.push(sb.from('daftari_teachers').select('name').eq('id', re.data.teacher_id).maybeSingle()
        .then(function (r) { if (r.data) out.teacherName = r.data.name; }));
      if (re.data.group_id) {
        jobs.push(sb.from('daftari_groups').select('name').eq('id', re.data.group_id).maybeSingle()
          .then(function (r) { if (r.data) out.groupName = r.data.name; }));
        jobs.push(sb.from('daftari_students').select('id,name').eq('group_id', re.data.group_id).order('name')
          .then(function (r) { out.students = r.data || []; }));
      }
      await Promise.all(jobs);
      return out;
    }
    var exam = await call(function () { return DB.getOnlineExam(examId); });
    if (!exam) return null;
    var d = localLoad();
    var out2 = { exam: exam, students: [], teacherName: '', groupName: '' };
    out2.questions = await call(function () { return DB.listExamQuestions(examId); });
    d.teachers.forEach(function (t) { if (t.id === exam.teacher_id) out2.teacherName = t.name; });
    d.groups.forEach(function (g) { if (g.id === exam.group_id) out2.groupName = g.name; });
    out2.students = d.students.filter(function (s) { return s.group_id === exam.group_id; });
    return out2;
  }

  async function renderOnlineExamPage(examId, studentParam) {
    app.innerHTML = studentPageShell('<div class="loading">جاري تحميل الامتحان…</div>');
    var page = null;
    try { page = await oeFetchExamPage(examId); } catch (e) { page = null; }
    if (!page) {
      app.innerHTML = studentPageShell('<div class="card stu-card"><div class="stu-ic">🔍</div>' +
        '<h3 class="stu-title">الامتحان مش موجود</h3>' +
        '<p class="note">اتأكد من اللينك اللي بعتهولك مدرسك، أو اسأله يبعت لينك الامتحان من تاني.</p></div>');
      return;
    }
    var e = page.exam;
    var head = '<div class="stu-hero"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<h1>' + esc(e.title) + '</h1><p>' +
      [page.groupName, page.teacherName ? 'مع ' + page.teacherName : '',
       page.questions.length + ' سؤال', 'من ' + oeTotalMarks(page.questions) + ' درجة',
       e.duration_min ? 'المدة ' + e.duration_min + ' دقيقة' : ''].filter(Boolean).map(esc).join(' • ') +
      '</p></div>';
    if (!e.is_open) {
      app.innerHTML = studentPageShell(head + '<div class="card stu-card"><div class="stu-ic">🔒</div>' +
        '<h3 class="stu-title">الامتحان مقفل دلوقتي</h3>' +
        '<p class="note">مدرسك لسه ما فتحش الامتحان أو قفله خلاص. استنى لما يقولك إنه فتح.</p></div>');
      return;
    }
    /* الطالب جاي من كارته: نعرفه على طول */
    var knownStudent = null;
    if (studentParam) {
      page.students.forEach(function (s) { if (s.id === studentParam) knownStudent = s; });
      if (!knownStudent && useSupabase) {
        try {
          var rs = await sb.from('daftari_students').select('id,name').eq('id', studentParam).maybeSingle();
          if (rs.data) knownStudent = rs.data;
        } catch (err) { /* نكمل من غيره */ }
      }
    }
    var h = head + '<div class="card"><h3>قبل ما تبدأ</h3>';
    if (knownStudent) {
      h += '<p class="note">أهلاً <b>' + esc(knownStudent.name) + '</b> 👋 الامتحان ده باسمك.</p>' +
        '<input type="hidden" id="oe-student-id" value="' + esc(knownStudent.id) + '">' +
        '<input type="hidden" id="oe-student-name" value="' + esc(knownStudent.name) + '">';
    } else {
      if (page.students.length) {
        h += '<div class="field"><label>اختر اسمك من المجموعة</label><select id="oe-student-id">' +
          '<option value="">— اختر اسمك —</option>' +
          page.students.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') +
          '</select></div>';
      }
      h += '<div class="field"><label>' + (page.students.length ? 'أو اكتب اسمك لو مش لاقيه' : 'اكتب اسمك بالكامل') + '</label>' +
        '<input id="oe-student-name" placeholder="اسمك ثلاثي"></div>';
    }
    h += '<p class="note">جاوب على كل الأسئلة وبعدين دوس «تسليم الامتحان».' +
      (e.duration_min ? ' الوقت هيتحسب من أول ما تبدأ، والامتحان هيتسلم تلقائيًا لما الوقت يخلص.' : '') + '</p>' +
      '<div class="form-error" id="oe-start-error"></div>' +
      '<button class="btn btn-primary btn-block" id="btn-oe-start">ابدأ الامتحان ✏️</button></div>';
    app.innerHTML = studentPageShell(h);
    window.scrollTo(0, 0);
    el('btn-oe-start').onclick = async function () {
      var sid = el('oe-student-id') ? el('oe-student-id').value : '';
      var name = '';
      if (sid && page.students.length) {
        page.students.forEach(function (s) { if (s.id === sid) name = s.name; });
      }
      if (!name && el('oe-student-name')) name = el('oe-student-name').value.trim();
      if (!name) { el('oe-start-error').textContent = 'اختر اسمك أو اكتبه الأول'; return; }
      /* منع الحل مرتين لنفس الطالب المسجل */
      if (sid) {
        try {
          var atts = await call(function () { return DB.listExamAttempts(e.id); });
          var done = atts.filter(function (a) { return a.student_id === sid; });
          if (done.length) {
            app.innerHTML = studentPageShell(head + '<div class="card stu-card"><div class="stu-ic">✅</div>' +
              '<h3 class="stu-title">انت حلّيت الامتحان ده قبل كده يا ' + esc(name) + '</h3>' +
              '<p class="note">نتيجتك هتلاقيها في كارتك — امسح كود الـQR بتاعك وشوفها هناك 📷</p></div>');
            return;
          }
        } catch (err) { /* لو الفحص فشل نكمل الحل عادي */ }
      }
      oeTake = { exam: e, questions: page.questions, studentId: sid || null, studentName: name, timer: null, submitted: false };
      var qh = head +
        (e.duration_min ? '<div class="banner info" id="oe-timer">⏱️ الوقت المتبقي: ' + e.duration_min + ':00</div>' : '') +
        '<div class="card"><h3>الأسئلة</h3>' + oeStudentQuestionsHtml(page.questions, false) +
        '<div class="form-error" id="oe-submit-error"></div>' +
        '<button class="btn btn-primary btn-block" id="btn-oe-submit">تسليم الامتحان ✅</button></div>';
      app.innerHTML = studentPageShell(qh);
      window.scrollTo(0, 0);
      el('btn-oe-submit').onclick = function () { oeSubmitAttempt(false); };
      if (e.duration_min) {
        var endsAt = Date.now() + e.duration_min * 60 * 1000;
        oeTake.timer = setInterval(function () {
          var left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
          var t = el('oe-timer');
          if (t) t.textContent = '⏱️ الوقت المتبقي: ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
          if (left <= 0) { clearInterval(oeTake.timer); oeSubmitAttempt(true); }
        }, 1000);
      }
    };
  }

  async function oeSubmitAttempt(auto) {
    if (!oeTake || oeTake.submitted) return;
    var answers = {}, unanswered = 0;
    oeTake.questions.forEach(function (q) {
      var value = '';
      if (q.type === 'mcq' || q.type === 'tf') {
        var sel = document.querySelector('input[name="oe-ans-' + q.id + '"]:checked');
        value = sel ? sel.value : '';
      } else if (q.type === 'fill') {
        var f = document.querySelector('[data-oe-fill="' + q.id + '"]');
        value = f ? f.value.trim() : '';
      } else if (q.type === 'essay') {
        var t = document.querySelector('[data-oe-essay="' + q.id + '"]');
        value = t ? t.value.trim() : '';
      } else if (q.type === 'match') {
        value = {};
        var sels = document.querySelectorAll('[data-oe-match="' + q.id + '"]');
        Array.prototype.forEach.call(sels, function (s) {
          value[s.getAttribute('data-oe-match-left')] = s.value;
        });
        if (!Object.keys(value).some(function (k) { return value[k]; })) value = {};
      }
      var empty = (q.type === 'match') ? !Object.keys(value).length : !String(value).trim();
      if (empty) unanswered++;
      /* مقالي فاضي = صفر على طول، ما يستناش تصحيح المعلم ويعلّق النتيجة */
      answers[q.id] = { value: value,
        awarded: (q.type === 'essay' && empty) ? 0 : oeGradeQuestion(q, value) };
    });
    if (!auto && unanswered && !window.confirm('لسه فيه ' + unanswered + ' سؤال من غير إجابة. تسلّم كده؟')) return;
    oeTake.submitted = true;
    if (oeTake.timer) clearInterval(oeTake.timer);
    var total = oeTotalMarks(oeTake.questions);
    var score = 0, pending = false;
    oeTake.questions.forEach(function (q) {
      var aw = answers[q.id].awarded;
      if (aw == null) pending = true; else score += aw;
    });
    score = Math.round(score * 100) / 100;
    var btn = el('btn-oe-submit');
    if (btn) { btn.disabled = true; btn.textContent = 'جاري التسليم…'; }
    try {
      /* فحص أخير قبل التسليم: الطالب المسجل ما يحلّش مرتين
         (تاب تاني، أو رجوع بالخلف، أو تسليم من جهازين) */
      if (oeTake.studentId) {
        var existing = await call(function () { return DB.listExamAttempts(oeTake.exam.id); });
        if (existing.some(function (a) { return a.student_id === oeTake.studentId; })) {
          app.innerHTML = studentPageShell(
            '<div class="card stu-card"><div class="stu-ic">✅</div>' +
            '<h3 class="stu-title">انت حلّيت الامتحان ده قبل كده يا ' + esc(oeTake.studentName) + '</h3>' +
            '<p class="note">نتيجتك هتلاقيها في كارتك — امسح كود الـQR بتاعك وشوفها هناك 📷</p></div>');
          window.scrollTo(0, 0);
          return;
        }
      }
      await call(function () {
        return DB.createExamAttempt({
          exam_id: oeTake.exam.id, student_id: oeTake.studentId,
          student_name: oeTake.studentName, answers: answers,
          score: score, total: total, status: pending ? 'pending_essay' : 'graded'
        });
      });
      app.innerHTML = studentPageShell(
        '<div class="card stu-card"><div class="stu-ic">✅</div>' +
        '<h3 class="stu-title">تم تسليم الامتحان بنجاح ✅</h3>' +
        '<p class="note">' + esc(oeTake.exam.title) + '</p>' +
        '<p class="note">نتيجتك هتظهر في كارتك — امسح كود الـQR بتاعك وشوف نتيجتك هناك 📷</p>' +
        '<p class="note">بالتوفيق يا ' + esc(oeTake.studentName) + ' 💪</p></div>');
      window.scrollTo(0, 0);
    } catch (err) {
      if (/duplicate|unique/i.test(err.message || '')) {
        /* قاعدة البيانات رفضت محاولة مكررة لنفس الطالب */
        app.innerHTML = studentPageShell(
          '<div class="card stu-card"><div class="stu-ic">✅</div>' +
          '<h3 class="stu-title">انت حلّيت الامتحان ده قبل كده يا ' + esc(oeTake.studentName) + '</h3>' +
          '<p class="note">نتيجتك هتلاقيها في كارتك — امسح كود الـQR بتاعك وشوفها هناك 📷</p></div>');
        window.scrollTo(0, 0);
        return;
      }
      oeTake.submitted = false;
      if (btn) { btn.disabled = false; btn.textContent = 'تسليم الامتحان ✅'; }
      var er = el('oe-submit-error');
      if (er) er.textContent = 'حصلت مشكلة في التسليم، جرّب تاني: ' + err.message;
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
    var out = { student: null, group: null, teacherName: '', teacherPhoto: '', results: [], att: { present: 0, absent: 0, late: 0 }, paid: null, openExams: [], oeResults: [] };
    if (useSupabase) {
      var rs = await sb.from('daftari_students').select('id,name,group_id,teacher_id').eq('id', sid).maybeSingle();
      if (rs.error || !rs.data) return null;
      out.student = rs.data;
      var grades = [];
      var jobs = [];
      if (rs.data.group_id) jobs.push(sb.from('daftari_groups').select('name,level').eq('id', rs.data.group_id).maybeSingle()
        .then(function (r) { out.group = r.data || null; }));
      jobs.push((async function () {
        var r = await sb.from('daftari_teachers').select('name,photo').eq('id', rs.data.teacher_id).maybeSingle();
        if (r.error) {
          /* عمود الصورة لسه متضفش (جداول قديمة) — هات الاسم بس */
          r = await sb.from('daftari_teachers').select('name').eq('id', rs.data.teacher_id).maybeSingle();
        }
        if (r.data) { out.teacherName = r.data.name; out.teacherPhoto = r.data.photo || ''; }
      })());
      jobs.push(sb.from('daftari_grades').select('exam_id,mark').eq('student_id', sid)
        .then(function (r) { grades = r.data || []; }));
      jobs.push(sb.from('daftari_attendance').select('status').eq('student_id', sid)
        .gte('att_date', monthStart).lt('att_date', nextStart)
        .then(function (r) { (r.data || []).forEach(function (a) { countAtt(out.att, a.status); }); }));
      jobs.push(sb.from('daftari_payments').select('paid').eq('student_id', sid).eq('month', m).maybeSingle()
        .then(function (r) { out.paid = r.data ? !!r.data.paid : null; }));
      if (rs.data.group_id) jobs.push(sb.from('daftari_online_exams').select('id,title,duration_min')
        .eq('group_id', rs.data.group_id).eq('is_open', true)
        .then(function (r) { out.openExams = r.data || []; }, function () { out.openExams = []; }));
      var oeAtts = [];
      jobs.push(sb.from('daftari_exam_attempts').select('exam_id,score,total,status,created_at')
        .eq('student_id', sid).order('created_at', { ascending: false })
        .then(function (r) { oeAtts = r.data || []; }, function () { oeAtts = []; }));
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
      if (oeAtts.length) {
        var oeIds = oeAtts.map(function (a) { return a.exam_id; });
        var roe = await sb.from('daftari_online_exams').select('id,title').in('id', oeIds);
        var oeById = {};
        (roe.data || []).forEach(function (e) { oeById[e.id] = e; });
        out.oeResults = oeAtts.filter(function (a) { return oeById[a.exam_id]; }).map(function (a) {
          return { title: oeById[a.exam_id].title, date: a.created_at, score: a.score, total: a.total, status: a.status };
        });
      }
    } else {
      var d = localLoad();
      var st = null;
      d.students.forEach(function (s) { if (s.id === sid) st = s; });
      if (!st) return null;
      out.student = st;
      d.groups.forEach(function (g) { if (g.id === st.group_id) out.group = g; });
      d.teachers.forEach(function (t) { if (t.id === st.teacher_id) { out.teacherName = t.name; out.teacherPhoto = t.photo || ''; } });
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
      out.openExams = (d.onlineExams || []).filter(function (e) { return e.group_id === st.group_id && e.is_open; });
      var oeExById = {};
      (d.onlineExams || []).forEach(function (e) { oeExById[e.id] = e; });
      out.oeResults = (d.examAttempts || []).filter(function (a) { return a.student_id === sid && oeExById[a.exam_id]; })
        .map(function (a) { return { title: oeExById[a.exam_id].title, date: a.created_at, score: a.score, total: a.total, status: a.status }; })
        .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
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
    if (d.teacherName) {
      var tp = validPhoto(d.teacherPhoto);
      sub.push('<span class="stu-teacher">' +
        (tp ? '<img class="stu-teacher-photo" src="' + esc(tp) + '" alt="">' : '') +
        'مع ' + esc(d.teacherName) + '</span>');
    }
    var h = '<div class="stu-hero"><div class="brand-mark">' + LOGO_SVG + '</div>' +
      '<h1>' + esc(s.name) + '</h1>' +
      (sub.length ? '<p>' + sub.join(' — ') + '</p>' : '') + '</div>';
    h += '<div class="card"><h3>📝 درجات الامتحان الورقي</h3>';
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
    h += '<div class="card"><h3>🧪 نتائج الامتحانات الإلكترونية</h3>';
    if (!d.oeResults || !d.oeResults.length) h += '<div class="empty">لسه مفيش نتائج امتحانات إلكترونية — أول ما تحل امتحان نتيجته هتظهر هنا في كارتك.</div>';
    (d.oeResults || []).forEach(function (r) {
      var pendingEssay = r.status === 'pending_essay';
      var tot = parseFloat(r.total) || 0, sc = parseFloat(r.score) || 0;
      var pc = tot > 0 ? Math.round(sc / tot * 100) : 0;
      h += '<div class="list-item"><div><div class="t">' + esc(r.title) + '</div>' +
        '<div class="s">' + (r.date ? fmtDate(String(r.date).slice(0, 10)) : '') + '</div></div>' +
        (pendingEssay
          ? '<span class="badge unpaid">قيد التصحيح ⏳</span>'
          : '<div class="stu-mark"><b>' + sc + ' / ' + tot + '</b>' +
            '<span class="badge ' + (pc >= 50 ? 'paid' : 'unpaid') + '">' + pc + '٪</span></div>') +
        '</div>';
    });
    h += '</div>';
    if (d.openExams && d.openExams.length) {
      h += '<div class="card"><h3>🧪 امتحانات إلكترونية مفتوحة</h3>';
      d.openExams.forEach(function (e) {
        h += '<div class="list-item"><div><div class="t">' + esc(e.title) + '</div>' +
          '<div class="s">' + (e.duration_min ? 'المدة ' + e.duration_min + ' دقيقة' : 'من غير مدة محددة') + '</div></div>' +
          '<a class="btn btn-primary btn-sm" href="?exam=' + encodeURIComponent(e.id) + '&student=' + encodeURIComponent(s.id) + '">حل الامتحان ✏️</a></div>';
      });
      h += '</div>';
    }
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
    var studentParam = '', examParam = '';
    try {
      var qs = new URLSearchParams(location.search);
      studentParam = qs.get('student') || '';
      examParam = qs.get('exam') || '';
    } catch (e) { studentParam = ''; examParam = ''; }
    if (examParam) { renderOnlineExamPage(examParam, studentParam); return; }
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
