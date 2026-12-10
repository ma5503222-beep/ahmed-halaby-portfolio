/* ============================================================================
   نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - كلمات السر: SHA-256 مملّح مكتوب بالكود نفسه (بدون crypto.subtle
     حتى يعمل في WebView الآيفون والسياقات غير الآمنة)
   - التخزين: sessionStorage محمي بـ try/catch (قد يرفضه WebView)
   - بدون مفاتيح Supabase يعمل "وضع تجريبي محلي" (localStorage)
     لاختبار شاشة الدخول، مع تنبيه واضح.
   - الجداول تبدأ فارغة تمامًا — لا توجد أي شكاوى وهمية.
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
    try { sessionStorage.setItem(key, value); return; } catch (e) {}
    try { localStorage.setItem(key, value); return; } catch (e) {}
    memStore[key] = value;
  }
  function storeGet(key) {
    try { var v = sessionStorage.getItem(key); if (v !== null) return v; } catch (e) {}
    try { var w = localStorage.getItem(key); if (w !== null) return w; } catch (e) {}
    return memStore[key] || null;
  }
  function storeDel(key) {
    try { sessionStorage.removeItem(key); } catch (e) {}
    try { localStorage.removeItem(key); } catch (e) {}
    delete memStore[key];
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

  /* ---------------- Data layer ---------------- */
  function newId() { return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }

  /* --- Local mock (وضع تجريبي محلي) --- */
  var LOCAL_KEY = 'complaints_system_local_v1';
  function localLoad() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { users: [], complaints: [] };
  }
  function localSave(data) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); } catch (e) { memStore[LOCAL_KEY] = JSON.stringify(data); }
  }
  var LocalDB = {
    mode: 'local',
    getAdmin: function () {
      var d = localLoad();
      for (var i = 0; i < d.users.length; i++) if (d.users[i].role === 'admin') return d.users[i];
      return null;
    },
    getUserByUsername: function (u) {
      var d = localLoad();
      for (var i = 0; i < d.users.length; i++) if (d.users[i].username === u) return d.users[i];
      return null;
    },
    getUserById: function (id) {
      var d = localLoad();
      for (var i = 0; i < d.users.length; i++) if (d.users[i].id === id) return d.users[i];
      return null;
    },
    createUser: function (u) { var d = localLoad(); u.id = newId(); d.users.push(u); localSave(d); return u; },
    updateUser: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.users.length; i++) if (d.users[i].id === id) {
        for (var k in f) d.users[i][k] = f[k];
        localSave(d); return d.users[i];
      }
      return null;
    },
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
    getAdmin: async function () {
      var r = await sbRow('complaints_users').select('*').eq('role', 'admin').limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    getUserByUsername: async function (u) {
      var r = await sbRow('complaints_users').select('*').eq('username', u).limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    getUserById: async function (id) {
      var r = await sbRow('complaints_users').select('*').eq('id', id).limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createUser: async function (u) {
      var r = await sbRow('complaints_users').insert(u).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateUser: async function (id, f) {
      var r = await sbRow('complaints_users').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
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
  var currentUser = null;
  var tab = 'home';
  var filters = { status: '', source: '', search: '' };
  var selectedId = null;
  var reportMonth = '';
  var SOURCES = ['مجلس الوزراء', 'الفرع مباشرة', 'سيستم التسجيل'];
  var STATUSES = ['جديدة', 'قيد المعالجة', 'تم الرد', 'مغلقة'];
  var STATUS_CLASS = { 'جديدة': 'new', 'قيد المعالجة': 'progress', 'تم الرد': 'replied', 'مغلقة': 'closed' };
  var OUTCOMES = ['تم حل الشكوى لصالح الشاكي', 'تم الفحص والتوضيح للشاكي', 'تم تحويل الشكوى لجهة أخرى'];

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
      '<div class="header-title"><h1>نظام متابعة الشكاوى — الهيئة العامة للتأمين الصحي الشامل</h1><p>إدارة الشكاوى — فرع الأقصر</p></div>' +
      '</div>' +
      (currentUser ? '<div class="header-user"><span class="user-chip">' + esc(currentUser.display_name) + ' • مدير إدارة الشكاوى</span>' +
      '<button class="btn btn-danger btn-sm" id="btn-logout">تسجيل الخروج</button></div>' : '') +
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
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() +
      '<div class="auth-box" style="max-width:560px;text-align:right">' +
      '<h2 style="text-align:center">⚙️ خطوة إعداد واحدة متبقية</h2>' +
      '<p class="sub" style="text-align:center">جداول النظام غير موجودة بعد في قاعدة البيانات — الموقع يعمل، لكنه لا يستطيع حفظ أي شكوى قبل هذه الخطوة.</p>' +
      '<div class="banner warn"><b>نفّذ ملف إنشاء الجداول مرة واحدة:</b>' +
      '<ol>' +
      '<li>افتح لوحة تحكم مشروع Supabase (نفس مشروع نظام الإجازات ونظام الحجز).</li>' +
      '<li>من القائمة اليسرى اضغط <b>SQL Editor</b> ثم <b>New query</b>.</li>' +
      '<li>افتح ملف <b>supabase-schema.sql</b> الموجود مع ملفات الموقع، انسخ كل محتواه والصقه في المحرر.</li>' +
      '<li>اضغط <b>Run</b> حتى تظهر رسالة النجاح.</li>' +
      '<li>أعد تحميل هذه الصفحة — ستظهر شاشة إنشاء حساب المدير.</li>' +
      '</ol></div>' +
      '<p class="note">تفاصيل الخطأ الفني: ' + esc(errMsg || '') + '</p>' +
      '<button class="btn btn-primary" id="btn-retry-setup">إعادة المحاولة بعد تنفيذ الملف</button>' +
      '</div>';
    el('btn-retry-setup').onclick = function () { window.location.reload(); };
  }

  /* ----- Login ----- */
  function renderLogin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="HCA.svg" alt="شعار الهيئة">' +
      '<h2>تسجيل الدخول</h2>' +
      '<p class="sub">نظام متابعة الشكاوى — إدارة الشكاوى، فرع الأقصر</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="login-user" type="text" autocomplete="username" placeholder="اكتب اسم المستخدم"></div>' +
      '<div class="form-group"><label>كلمة السر</label><input id="login-pass" type="password" autocomplete="current-password" placeholder="اكتب كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-login">دخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-forgot">نسيت اسم المستخدم أو كلمة السر؟</button></div>' +
      '</div>';
    el('btn-login').onclick = doLogin;
    el('login-pass').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doLogin(); });
    el('btn-forgot').onclick = renderResetAdmin;
  }

  async function doLogin() {
    var u = el('login-user').value.trim();
    var p = el('login-pass').value;
    if (!u || !p) { showError('اكتب اسم المستخدم وكلمة السر'); return; }
    el('btn-login').disabled = true;
    try {
      var user = await call(function () { return DB.getUserByUsername(u); });
      if (!user || hashPassword(p, user.salt) !== user.password_hash) {
        showError('اسم المستخدم أو كلمة السر غير صحيحة');
        el('btn-login').disabled = false;
        return;
      }
      currentUser = user;
      storeSet('complaints_session', JSON.stringify({ userId: user.id }));
      renderMain();
    } catch (err) {
      showError('حدث خطأ أثناء الدخول: ' + err.message);
      el('btn-login').disabled = false;
    }
  }

  function doLogout() {
    currentUser = null;
    storeDel('complaints_session');
    selectedId = null;
    renderLogin();
  }

  /* ----- First-run admin setup ----- */
  function renderSetupAdmin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="HCA.svg" alt="شعار الهيئة">' +
      '<h2>إنشاء حساب المدير</h2>' +
      '<p class="sub">أول مرة تفتح النظام — اعمل حسابك كمدير إدارة الشكاوى، وستدخل به دائمًا.<br>احفظ اسم المستخدم وكلمة السر في مكان آمن.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>الاسم بالكامل</label><input id="setup-name" type="text" value="أحمد محمد حلبي محمود"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="setup-user" type="text" autocomplete="username" value="ahmed.mhm"></div>' +
      '<div class="form-group"><label>كلمة السر</label><input id="setup-pass" type="password" autocomplete="new-password" placeholder="كلمة سر قوية"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر</label><input id="setup-pass2" type="password" autocomplete="new-password" placeholder="أعد كتابة كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-setup">إنشاء الحساب والدخول</button>' +
      '</div>';
    el('btn-setup').onclick = async function () {
      var name = el('setup-name').value.trim();
      var u = el('setup-user').value.trim();
      var p = el('setup-pass').value, p2 = el('setup-pass2').value;
      if (!name || !u || !p) { showError('املأ كل الخانات'); return; }
      if (p.length < 6) { showError('كلمة السر 6 أحرف على الأقل'); return; }
      if (p !== p2) { showError('كلمتا السر غير متطابقتين'); return; }
      el('btn-setup').disabled = true;
      try {
        var existing = await call(function () { return DB.getUserByUsername(u); });
        if (existing) { showError('اسم المستخدم مستخدم بالفعل'); el('btn-setup').disabled = false; return; }
        var salt = randomSalt();
        var user = await call(function () {
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'admin', display_name: name });
        });
        currentUser = user;
        storeSet('complaints_session', JSON.stringify({ userId: user.id }));
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-setup').disabled = false; }
    };
  }

  /* ----- Reset admin (forgot credentials) ----- */
  function renderResetAdmin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="HCA.svg" alt="شعار الهيئة">' +
      '<h2>استعادة حساب المدير</h2>' +
      '<p class="sub">سيتم تغيير اسم المستخدم وكلمة السر لحساب المدير فقط.<br>الشكاوى المسجلة لن تتأثر.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم مستخدم جديد</label><input id="reset-user" type="text" autocomplete="username" placeholder="اسم مستخدم جديد"></div>' +
      '<div class="form-group"><label>كلمة سر جديدة</label><input id="reset-pass" type="password" autocomplete="new-password" placeholder="كلمة سر جديدة"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر</label><input id="reset-pass2" type="password" autocomplete="new-password" placeholder="أعد كتابة كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-reset">إعادة التعيين والدخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-back-login">رجوع لتسجيل الدخول</button></div>' +
      '</div>';
    el('btn-back-login').onclick = renderLogin;
    el('btn-reset').onclick = async function () {
      var u = el('reset-user').value.trim();
      var p = el('reset-pass').value, p2 = el('reset-pass2').value;
      if (!u || !p) { showError('املأ كل الخانات'); return; }
      if (p.length < 6) { showError('كلمة السر 6 أحرف على الأقل'); return; }
      if (p !== p2) { showError('كلمتا السر غير متطابقتين'); return; }
      el('btn-reset').disabled = true;
      try {
        var admin = await call(function () { return DB.getAdmin(); });
        var salt = randomSalt();
        if (!admin) { showError('لا يوجد حساب مدير بعد — أنشئه من شاشة الإعداد'); el('btn-reset').disabled = false; return; }
        var other = await call(function () { return DB.getUserByUsername(u); });
        if (other && other.id !== admin.id) { showError('اسم المستخدم مستخدم من حساب آخر'); el('btn-reset').disabled = false; return; }
        var updated = await call(function () {
          return DB.updateUser(admin.id, { username: u, password_hash: hashPassword(p, salt), salt: salt });
        });
        currentUser = updated;
        storeSet('complaints_session', JSON.stringify({ userId: updated.id }));
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-reset').disabled = false; }
    };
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
      (c.reply_text ? '<h4>الرد الرسمي المحفوظ</h4><p style="font-size:15px;white-space:pre-wrap;background:#f4fbf8;border:1px solid #bfe6d8;border-radius:8px;padding:10px 12px">' + esc(c.reply_text) + '</p>' : '') +
      (c.notes ? '<h4>ملاحظات</h4><p style="font-size:15px;white-space:pre-wrap">' + esc(c.notes) + '</p>' : '') +
      '</div>';

    /* --- Edit form --- */
    h += '<div class="card"><h3>تعديل بيانات الشكوى</h3><div class="form-error" id="form-error"></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>رقم الشكوى</label><input id="ed-number" type="text" value="' + esc(c.complaint_number) + '"></div>' +
      '<div class="form-group"><label>المصدر</label><select id="ed-source">' +
      SOURCES.map(function (s) { return '<option value="' + s + '"' + (c.source === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
      '</select></div></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>تاريخ ورود الشكوى</label><input id="ed-received" type="date" value="' + esc(c.received_date) + '"></div>' +
      '<div class="form-group"><label>ميعاد الرد</label><input id="ed-deadline" type="date" value="' + esc(c.deadline || '') + '"></div></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>اسم الشاكي</label><input id="ed-name" type="text" value="' + esc(c.citizen_name) + '"></div>' +
      '<div class="form-group"><label>رقم تليفون الشاكي (اختياري)</label><input id="ed-phone" type="tel" dir="ltr" style="text-align:right" value="' + esc(c.citizen_phone || '') + '"></div></div>' +
      '<div class="form-group"><label>موضوع الشكوى</label><input id="ed-subject" type="text" value="' + esc(c.subject) + '"></div>' +
      '<div class="form-group"><label>تفاصيل الشكوى</label><textarea id="ed-details" rows="3">' + esc(c.details || '') + '</textarea></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>القسم / الجهة المعنية داخل الفرع</label><input id="ed-dept" type="text" value="' + esc(c.department || '') + '"></div>' +
      '<div class="form-group"><label>الحالة</label><select id="ed-status">' +
      STATUSES.map(function (s) { return '<option value="' + s + '"' + (c.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
      '</select></div></div>' +
      '<div class="form-group"><label>الإجراء المتخذ</label><textarea id="ed-action" rows="2">' + esc(c.action_taken || '') + '</textarea></div>' +
      '<div class="form-group"><label>ملاحظات</label><textarea id="ed-notes" rows="2">' + esc(c.notes || '') + '</textarea></div>' +
      '<div class="flex-row">' +
      '<button class="btn btn-primary" id="btn-save-edit" style="width:auto">حفظ التعديلات</button>' +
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
      '<button class="btn btn-ghost" id="btn-copy-reply" style="width:auto">📋 نسخ الرد</button>' +
      '<button class="btn btn-green" id="btn-save-reply" style="width:auto">حفظ الرد في الشكوى</button>' +
      '</div>' +
      '<div class="form-group" style="margin-top:10px;margin-bottom:0"><label style="font-weight:400"><input type="checkbox" id="rp-mark-replied" checked style="width:auto"> تغيير الحالة إلى «تم الرد» عند الحفظ</label></div>' +
      '</div></div>';
    return h;
  }

  function newComplaintHtml() {
    return '<div class="card"><h3>تسجيل شكوى جديدة</h3><div class="form-error" id="form-error"></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>رقم الشكوى *</label><input id="nc-number" type="text" placeholder="رقمها من موقع مجلس الوزراء أو رقم داخلي"></div>' +
      '<div class="form-group"><label>المصدر *</label><select id="nc-source">' +
      SOURCES.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join('') +
      '</select></div></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>تاريخ ورود الشكوى *</label><input id="nc-received" type="date" value="' + todayStr() + '"></div>' +
      '<div class="form-group"><label>ميعاد الرد</label><input id="nc-deadline" type="date"></div></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>اسم الشاكي *</label><input id="nc-name" type="text" placeholder="اسم المواطن الشاكي"></div>' +
      '<div class="form-group"><label>رقم تليفون الشاكي (اختياري)</label><input id="nc-phone" type="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></div></div>' +
      '<div class="form-group"><label>موضوع الشكوى *</label><input id="nc-subject" type="text" placeholder="موضوع الشكوى باختصار"></div>' +
      '<div class="form-group"><label>تفاصيل الشكوى</label><textarea id="nc-details" rows="3" placeholder="تفاصيل ما ذكره الشاكي…"></textarea></div>' +
      '<div class="form-group"><label>القسم / الجهة المعنية داخل الفرع</label><input id="nc-dept" type="text" placeholder="مثال: وحدة طب أسرة الدولي"></div>' +
      '<div class="form-group"><label>الإجراء المتخذ (إن وُجد)</label><textarea id="nc-action" rows="2"></textarea></div>' +
      '<div class="form-group"><label>ملاحظات</label><textarea id="nc-notes" rows="2"></textarea></div>' +
      '<button class="btn btn-primary" id="btn-add-complaint" style="width:auto">تسجيل الشكوى</button></div>';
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

  function myAccountHtml() {
    return '<div class="card"><h3>حسابي — تغيير كلمة السر</h3><div class="form-error" id="form-error"></div>' +
      '<p class="note" style="margin-bottom:12px">اسم المستخدم الحالي: <b dir="ltr">' + esc(currentUser.username) + '</b></p>' +
      '<div class="form-group"><label>كلمة السر الحالية</label><input id="cp-old" type="password"></div>' +
      '<div class="form-group"><label>كلمة السر الجديدة</label><input id="cp-new" type="password"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر الجديدة</label><input id="cp-new2" type="password"></div>' +
      '<button class="btn btn-primary" id="btn-change-pass" style="width:auto">تغيير كلمة السر</button></div>';
  }

  /* ---------------- Main render ---------------- */
  async function renderMain() {
    document.body.classList.remove('auth-page');
    app.innerHTML = headerHtml() + modeBanner() + '<div class="loading">جاري تحميل البيانات…</div>';
    el('btn-logout').onclick = doLogout;
    var data;
    try { data = await loadAll(); }
    catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تحميل البيانات: ' + esc(err.message) +
        '<br>تأكد من تنفيذ ملف supabase-schema.sql في Supabase، وأن مفاتيح config.js صحيحة.</div>';
      el('btn-logout').onclick = doLogout;
      return;
    }
    var tabs = [['home', 'لوحة المتابعة'], ['complaints', 'الشكاوى'], ['new', 'تسجيل شكوى'], ['report', 'تقرير القاهرة'], ['account', 'حسابي']];
    var html = headerHtml() + modeBanner() + '<div class="tabs">';
    tabs.forEach(function (t) {
      html += '<button class="tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div><div id="tab-content"></div>';
    app.innerHTML = html;
    el('btn-logout').onclick = doLogout;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.onclick = function () { tab = b.getAttribute('data-tab'); selectedId = null; renderMain(); };
    });
    var content = el('tab-content');
    if (tab === 'home') content.innerHTML = homeHtml(data);
    else if (tab === 'complaints') content.innerHTML = complaintsHtml(data);
    else if (tab === 'new') content.innerHTML = newComplaintHtml();
    else if (tab === 'report') content.innerHTML = reportHtml(data);
    else if (tab === 'account') content.innerHTML = myAccountHtml();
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

    /* --- New complaint --- */
    var bAdd = el('btn-add-complaint');
    if (bAdd) bAdd.onclick = async function () {
      var number = el('nc-number').value.trim();
      var source = el('nc-source').value;
      var received = el('nc-received').value;
      var deadline = el('nc-deadline').value || null;
      var name = el('nc-name').value.trim();
      var phone = el('nc-phone').value.trim() || null;
      var subject = el('nc-subject').value.trim();
      var details = el('nc-details').value.trim() || null;
      var dept = el('nc-dept').value.trim() || null;
      var action = el('nc-action').value.trim() || null;
      var notes = el('nc-notes').value.trim() || null;
      if (!number || !received || !name || !subject) { showError('املأ الخانات المطلوبة: رقم الشكوى، تاريخ الورود، اسم الشاكي، الموضوع'); return; }
      bAdd.disabled = true;
      try {
        var created = await call(function () {
          return DB.createComplaint({
            complaint_number: number, source: source, received_date: received,
            citizen_name: name, citizen_phone: phone, subject: subject,
            details: details, department: dept, status: 'جديدة',
            deadline: deadline, action_taken: action, reply_text: null, notes: notes
          });
        });
        selectedId = created.id;
        tab = 'complaints';
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bAdd.disabled = false; }
    };

    /* --- Edit complaint --- */
    var bSave = el('btn-save-edit');
    if (bSave) bSave.onclick = async function () {
      var fields = {
        complaint_number: el('ed-number').value.trim(),
        source: el('ed-source').value,
        received_date: el('ed-received').value,
        deadline: el('ed-deadline').value || null,
        citizen_name: el('ed-name').value.trim(),
        citizen_phone: el('ed-phone').value.trim() || null,
        subject: el('ed-subject').value.trim(),
        details: el('ed-details').value.trim() || null,
        department: el('ed-dept').value.trim() || null,
        status: el('ed-status').value,
        action_taken: el('ed-action').value.trim() || null,
        notes: el('ed-notes').value.trim() || null
      };
      if (!fields.complaint_number || !fields.received_date || !fields.citizen_name || !fields.subject) {
        showError('املأ الخانات المطلوبة: رقم الشكوى، تاريخ الورود، اسم الشاكي، الموضوع');
        return;
      }
      bSave.disabled = true;
      try {
        await call(function () { return DB.updateComplaint(selectedId, fields); });
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bSave.disabled = false; }
    };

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
        if (errEl) { errEl.textContent = ok ? 'تم نسخ الرد — يمكنك لصقه في موقع مجلس الوزراء أو في رسالتك للشاكي' : 'تعذر النسخ التلقائي — حدّد النص يدويًا وانسخه'; errEl.style.color = ok ? '#1e7d32' : '#b3261e'; }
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

    /* --- Change password --- */
    var bChangePass = el('btn-change-pass');
    if (bChangePass) bChangePass.onclick = async function () {
      var oldP = el('cp-old').value, newP = el('cp-new').value, newP2 = el('cp-new2').value;
      if (!oldP || !newP) { showError('املأ كل الخانات'); return; }
      if (newP.length < 6) { showError('كلمة السر الجديدة 6 أحرف على الأقل'); return; }
      if (newP !== newP2) { showError('كلمتا السر غير متطابقتين'); return; }
      bChangePass.disabled = true;
      try {
        var me = await call(function () { return DB.getUserById(currentUser.id); });
        if (!me || hashPassword(oldP, me.salt) !== me.password_hash) {
          showError('كلمة السر الحالية غير صحيحة'); bChangePass.disabled = false; return;
        }
        var salt = randomSalt();
        var updated = await call(function () {
          return DB.updateUser(currentUser.id, { salt: salt, password_hash: hashPassword(newP, salt) });
        });
        currentUser = updated;
        alert('تم تغيير كلمة السر بنجاح');
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bChangePass.disabled = false; }
    };
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    try {
      var saved = storeGet('complaints_session');
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          var me = await call(function () { return DB.getUserById(parsed.userId); });
          if (me) { currentUser = me; renderMain(); return; }
        } catch (e) { storeDel('complaints_session'); }
      }
      var admin = await call(function () { return DB.getAdmin(); });
      if (!admin) renderSetupAdmin();
      else renderLogin();
    } catch (err) {
      var msg = err && err.message ? err.message : String(err);
      var looksLikeMissingTables = /relation|does not exist|PGRST|schema cache|Could not find/i.test(msg);
      if (useSupabase && looksLikeMissingTables) renderSetupRequired(msg);
      else {
        app.innerHTML = headerHtml() + '<div class="banner error">تعذر تشغيل النظام: ' + esc(msg) +
          '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
      }
    }
  }
  init();
})();
