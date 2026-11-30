/* ============================================================================
   نظام إجازات الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة
   - كلمات السر: SHA-256 مملّح مكتوب بالكود نفسه (بدون crypto.subtle
     حتى يعمل في WebView الآيفون والسياقات غير الآمنة)
   - التخزين: sessionStorage محمي بـ try/catch (قد يرفضه WebView)
   - بدون مفاتيح Supabase يعمل "وضع تجريبي محلي" (localStorage)
     لاختبار شاشة الدخول، مع تنبيه واضح.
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
  var cfg = (window.LEAVE_CONFIG || {});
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
  var LOCAL_KEY = 'leave_system_local_v1';
  function localLoad() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { users: [], departments: [], employees: [], requests: [] };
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
    listUsers: function () { return localLoad().users.slice(); },
    listDepartments: function () { return localLoad().departments.slice(); },
    createDepartment: function (dep) { var d = localLoad(); dep.id = newId(); d.departments.push(dep); localSave(d); return dep; },
    updateDepartment: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.departments.length; i++) if (d.departments[i].id === id) {
        for (var k in f) d.departments[i][k] = f[k];
        localSave(d); return d.departments[i];
      }
      return null;
    },
    deleteDepartment: function (id) {
      var d = localLoad();
      d.departments = d.departments.filter(function (x) { return x.id !== id; });
      var empIds = d.employees.filter(function (e) { return e.department_id === id; }).map(function (e) { return e.id; });
      d.employees = d.employees.filter(function (e) { return e.department_id !== id; });
      d.requests = d.requests.filter(function (r) { return r.department_id !== id; });
      d.users = d.users.filter(function (u) { return !(u.role === 'manager' && u.department_id === id) && empIds.indexOf(u.employee_id) === -1; });
      localSave(d);
    },
    listEmployees: function () { return localLoad().employees.slice(); },
    createEmployee: function (e) { var d = localLoad(); e.id = newId(); d.employees.push(e); localSave(d); return e; },
    updateEmployee: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.employees.length; i++) if (d.employees[i].id === id) {
        for (var k in f) d.employees[i][k] = f[k];
        localSave(d); return d.employees[i];
      }
      return null;
    },
    deleteEmployee: function (id) {
      var d = localLoad();
      d.employees = d.employees.filter(function (e) { return e.id !== id; });
      d.requests = d.requests.filter(function (r) { return r.employee_id !== id; });
      d.users = d.users.filter(function (u) { return u.employee_id !== id; });
      localSave(d);
    },
    listRequests: function () { return localLoad().requests.slice().sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); }); },
    createRequest: function (r) { var d = localLoad(); r.id = newId(); r.created_at = new Date().toISOString(); d.requests.push(r); localSave(d); return r; },
    updateRequest: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.requests.length; i++) if (d.requests[i].id === id) {
        for (var k in f) d.requests[i][k] = f[k];
        localSave(d); return d.requests[i];
      }
      return null;
    }
  };

  /* --- Supabase adapter (same interface, async) --- */
  function sbRow(table) { return sb.from(table); }
  var SupaDB = {
    mode: 'supabase',
    getAdmin: async function () {
      var r = await sbRow('users').select('*').eq('role', 'admin').limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    getUserByUsername: async function (u) {
      var r = await sbRow('users').select('*').eq('username', u).limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    getUserById: async function (id) {
      var r = await sbRow('users').select('*').eq('id', id).limit(1).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createUser: async function (u) {
      var r = await sbRow('users').insert(u).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateUser: async function (id, f) {
      var r = await sbRow('users').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    listUsers: async function () {
      var r = await sbRow('users').select('*').order('created_at', { ascending: true });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    listDepartments: async function () {
      var r = await sbRow('departments').select('*').order('created_at', { ascending: true });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createDepartment: async function (dep) {
      var r = await sbRow('departments').insert(dep).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateDepartment: async function (id, f) {
      var r = await sbRow('departments').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    deleteDepartment: async function (id) {
      var r = await sbRow('departments').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listEmployees: async function () {
      var r = await sbRow('employees').select('*').order('created_at', { ascending: true });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createEmployee: async function (e) {
      var r = await sbRow('employees').insert(e).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateEmployee: async function (id, f) {
      var r = await sbRow('employees').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    deleteEmployee: async function (id) {
      var r = await sbRow('employees').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listRequests: async function () {
      var r = await sbRow('leave_requests').select('*').order('created_at', { ascending: false });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    createRequest: async function (req) {
      var r = await sbRow('leave_requests').insert(req).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    updateRequest: async function (id, f) {
      var r = await sbRow('leave_requests').update(f).eq('id', id).select().single();
      if (r.error) throw new Error(r.error.message);
      return r.data;
    }
  };

  var DB = useSupabase ? SupaDB : LocalDB;
  function call(fn) { var v = fn(); return (v && typeof v.then === 'function') ? v : Promise.resolve(v); }

  /* ---------------- App state ---------------- */
  var currentUser = null;
  var tab = 'home';
  var filters = { status: '', type: '', dept: '' };
  var LEAVE_TYPES = ['اعتيادي', 'عارضة', 'خط سير', 'إذن', 'مرضي'];
  var TYPE_LABEL = { 'اعتيادي': 'اعتيادي', 'عارضة': 'عارضة', 'خط سير': 'خط سير', 'إذن': 'إذن بالساعات', 'مرضي': 'مرضي' };
  var STATUS_LABEL = { pending: 'قيد الانتظار', approved: 'موافق عليها', rejected: 'مرفوضة' };
  var ROLE_LABEL = { admin: 'مدير عام', manager: 'مدير إدارة', employee: 'موظف' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 86400000) + 1;
  }
  function el(id) { return document.getElementById(id); }

  /* ---------------- Rendering ---------------- */
  var app = document.getElementById('app');

  function headerHtml() {
    return '<div class="header">' +
      '<div class="header-brand">' +
      '<img class="logo" src="https://uhia.gov.eg/wp-content/uploads/2024/09/logo_uhia.png" alt="شعار الهيئة">' +
      '<div class="header-title"><h1>نظام إجازات الهيئة العامة للتأمين الصحي الشامل</h1><p>فرع الأقصر</p></div>' +
      '</div>' +
      (currentUser ? '<div class="header-user"><span class="user-chip">' + esc(currentUser.display_name) + ' • ' + ROLE_LABEL[currentUser.role] + '</span>' +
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

  /* ----- Login ----- */
  function renderLogin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="https://uhia.gov.eg/wp-content/uploads/2024/09/logo_uhia.png" alt="شعار الهيئة">' +
      '<h2>تسجيل الدخول</h2>' +
      '<p class="sub">نظام إجازات الهيئة — فرع الأقصر</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="login-user" type="text" autocomplete="username" placeholder="اكتب اسم المستخدم"></div>' +
      '<div class="form-group"><label>كلمة السر</label><input id="login-pass" type="password" autocomplete="current-password" placeholder="اكتب كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-login">دخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-forgot">نسيت اسم المستخدم أو كلمة السر؟</button></div>' +
      '</div>';
    el('btn-login').onclick = doLogin;
    el('login-pass').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doLogin(); });
    el('btn-forgot').onclick = renderResetAdmin;
    el('btn-logout') && (el('btn-logout').onclick = doLogout);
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
      storeSet('leave_session', JSON.stringify({ userId: user.id }));
      renderMain();
    } catch (err) {
      showError('حدث خطأ أثناء الدخول: ' + err.message);
      el('btn-login').disabled = false;
    }
  }

  function doLogout() {
    currentUser = null;
    storeDel('leave_session');
    renderLogin();
  }

  /* ----- First-run admin setup ----- */
  function renderSetupAdmin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="https://uhia.gov.eg/wp-content/uploads/2024/09/logo_uhia.png" alt="شعار الهيئة">' +
      '<h2>إنشاء حساب المدير العام</h2>' +
      '<p class="sub">أول مرة تفتح النظام — اعمل حسابك كمدير عام، وستدخل به دائمًا.<br>احفظ اسم المستخدم وكلمة السر في مكان آمن.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>الاسم بالكامل</label><input id="setup-name" type="text" placeholder="مثال: أحمد محمد حلبي محمود"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="setup-user" type="text" autocomplete="username" placeholder="مثال: ahmed.admin"></div>' +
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
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'admin', display_name: name, department_id: null, employee_id: null });
        });
        currentUser = user;
        storeSet('leave_session', JSON.stringify({ userId: user.id }));
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-setup').disabled = false; }
    };
  }

  /* ----- Reset admin (forgot credentials) ----- */
  function renderResetAdmin() {
    document.body.classList.add('auth-page');
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<img class="logo" src="https://uhia.gov.eg/wp-content/uploads/2024/09/logo_uhia.png" alt="شعار الهيئة">' +
      '<h2>استعادة حساب المدير العام</h2>' +
      '<p class="sub">سيتم تغيير اسم المستخدم وكلمة السر لحساب المدير العام فقط.<br>الإدارات والموظفون والطلبات المسجلة لن تتأثر.</p>' +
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
        if (!admin) { showError('لا يوجد حساب مدير عام بعد — أنشئه من شاشة الإعداد'); el('btn-reset').disabled = false; return; }
        var other = await call(function () { return DB.getUserByUsername(u); });
        if (other && other.id !== admin.id) { showError('اسم المستخدم مستخدم من حساب آخر'); el('btn-reset').disabled = false; return; }
        var updated = await call(function () {
          return DB.updateUser(admin.id, { username: u, password_hash: hashPassword(p, salt), salt: salt });
        });
        currentUser = updated;
        storeSet('leave_session', JSON.stringify({ userId: updated.id }));
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-reset').disabled = false; }
    };
  }

  /* ---------------- Main app ---------------- */
  async function loadAll() {
    var deps = await call(function () { return DB.listDepartments(); });
    var emps = await call(function () { return DB.listEmployees(); });
    var reqs = await call(function () { return DB.listRequests(); });
    var users = currentUser.role === 'admin' ? await call(function () { return DB.listUsers(); }) : [];
    return { deps: deps, emps: emps, reqs: reqs, users: users };
  }
  function empName(data, id) {
    for (var i = 0; i < data.emps.length; i++) if (data.emps[i].id === id) return data.emps[i].name;
    return '—';
  }
  function deptName(data, id) {
    for (var i = 0; i < data.deps.length; i++) if (data.deps[i].id === id) return data.deps[i].name;
    return '—';
  }
  function visibleRequests(data) {
    var reqs = data.reqs;
    if (currentUser.role === 'manager') reqs = reqs.filter(function (r) { return r.department_id === currentUser.department_id; });
    if (currentUser.role === 'employee') reqs = reqs.filter(function (r) { return r.employee_id === currentUser.employee_id; });
    if (filters.status) reqs = reqs.filter(function (r) { return r.status === filters.status; });
    if (filters.type) reqs = reqs.filter(function (r) { return r.type === filters.type; });
    if (filters.dept && currentUser.role === 'admin') reqs = reqs.filter(function (r) { return r.department_id === filters.dept; });
    return reqs;
  }
  function myBalance(data) {
    var emp = null;
    for (var i = 0; i < data.emps.length; i++) if (data.emps[i].id === currentUser.employee_id) emp = data.emps[i];
    if (!emp) return null;
    var usedReg = 0, usedCas = 0;
    data.reqs.forEach(function (r) {
      if (r.employee_id !== emp.id || r.status !== 'approved') return;
      var d = daysBetween(r.start_date, r.end_date);
      if (r.type === 'اعتيادي') usedReg += d;
      if (r.type === 'عارضة') usedCas += d;
    });
    return { emp: emp, usedReg: usedReg, usedCas: usedCas,
      remReg: (emp.annual_regular || 0) - usedReg,
      remCas: (emp.annual_casual || 0) - usedCas };
  }

  function requestRowHtml(data, r) {
    var canDecide = r.status === 'pending' &&
      (currentUser.role === 'admin' ||
       (currentUser.role === 'manager' && r.department_id === currentUser.department_id));
    var when = r.type === 'إذن'
      ? esc(r.start_date) + ' • ' + esc(r.hours || '') + ' ساعة'
      : esc(r.start_date) + ' ← ' + esc(r.end_date) + ' (' + daysBetween(r.start_date, r.end_date) + ' يوم)';
    var html = '<tr><td>' + esc(empName(data, r.employee_id)) + '</td>' +
      '<td>' + esc(deptName(data, r.department_id)) + '</td>' +
      '<td>' + esc(TYPE_LABEL[r.type] || r.type) + '</td>' +
      '<td>' + when + '</td>' +
      '<td>' + esc(r.reason || '') + '</td>' +
      '<td><span class="badge ' + r.status + '">' + STATUS_LABEL[r.status] + '</span>' +
      (r.decided_by ? '<br><span class="note">بواسطة: ' + esc(r.decided_by) + '</span>' : '') +
      (r.decision_note ? '<br><span class="note">' + esc(r.decision_note) + '</span>' : '') + '</td>';
    if (canDecide) {
      html += '<td><div class="row-actions">' +
        '<button class="btn btn-green btn-sm" data-act="approve" data-id="' + r.id + '">موافقة</button>' +
        '<button class="btn btn-danger btn-sm" data-act="reject" data-id="' + r.id + '">رفض</button>' +
        '</div></td>';
    } else if (currentUser.role === 'admin') {
      html += '<td><button class="btn btn-ghost btn-sm" data-act="del-req" data-id="' + r.id + '">حذف</button></td>';
    } else { html += '<td>—</td>'; }
    return html + '</tr>';
  }

  function requestsTableHtml(data, reqs) {
    if (!reqs.length) return '<div class="empty">لا توجد طلبات مطابقة</div>';
    var h = '<div class="table-wrap"><table><thead><tr><th>الموظف</th><th>الإدارة</th><th>النوع</th><th>الفترة</th><th>السبب</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>';
    reqs.forEach(function (r) { h += requestRowHtml(data, r); });
    return h + '</tbody></table></div>';
  }

  function filtersHtml(data) {
    var h = '<div class="filters">' +
      '<select id="f-status"><option value="">كل الحالات</option>' +
      '<option value="pending"' + (filters.status === 'pending' ? ' selected' : '') + '>قيد الانتظار</option>' +
      '<option value="approved"' + (filters.status === 'approved' ? ' selected' : '') + '>موافق عليها</option>' +
      '<option value="rejected"' + (filters.status === 'rejected' ? ' selected' : '') + '>مرفوضة</option></select>' +
      '<select id="f-type"><option value="">كل الأنواع</option>';
    LEAVE_TYPES.forEach(function (t) {
      h += '<option value="' + t + '"' + (filters.type === t ? ' selected' : '') + '>' + TYPE_LABEL[t] + '</option>';
    });
    h += '</select>';
    if (currentUser.role === 'admin') {
      h += '<select id="f-dept"><option value="">كل الإدارات</option>';
      data.deps.forEach(function (d) {
        h += '<option value="' + d.id + '"' + (filters.dept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>';
      });
      h += '</select>';
    }
    return h + '</div>';
  }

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
    var tabs = [];
    if (currentUser.role === 'admin') tabs = [['home', 'الرئيسية'], ['requests', 'الطلبات'], ['depts', 'الإدارات'], ['emps', 'الموظفون'], ['accounts', 'الحسابات'], ['account', 'حسابي']];
    else if (currentUser.role === 'manager') tabs = [['home', 'الرئيسية'], ['requests', 'طلبات إدارتي'], ['new', 'تقديم طلب'], ['account', 'حسابي']];
    else tabs = [['home', 'الرئيسية'], ['requests', 'طلباتي'], ['new', 'تقديم طلب'], ['account', 'حسابي']];
    if (tabs.map(function (t) { return t[0]; }).indexOf(tab) === -1) tab = 'home';

    var html = headerHtml() + modeBanner() + '<div class="tabs">';
    tabs.forEach(function (t) {
      html += '<button class="tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div><div id="tab-content"></div>';
    app.innerHTML = html;
    el('btn-logout').onclick = doLogout;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.onclick = function () { tab = b.getAttribute('data-tab'); renderMain(); };
    });
    var content = el('tab-content');
    if (tab === 'home') content.innerHTML = homeHtml(data);
    else if (tab === 'requests') content.innerHTML = requestsHtml(data);
    else if (tab === 'new') content.innerHTML = newRequestHtml(data);
    else if (tab === 'depts') content.innerHTML = deptsHtml(data);
    else if (tab === 'emps') content.innerHTML = empsHtml(data);
    else if (tab === 'accounts') content.innerHTML = accountsHtml(data);
    else if (tab === 'account') content.innerHTML = myAccountHtml();
    bindTabEvents(data, content);
  }

  function homeHtml(data) {
    var today = todayStr();
    var onLeave = data.reqs.filter(function (r) {
      return r.status === 'approved' && r.start_date <= today && r.end_date >= today &&
        (currentUser.role === 'admin' || r.department_id === currentUser.department_id);
    });
    if (currentUser.role === 'employee') onLeave = onLeave.filter(function (r) { return r.employee_id === currentUser.employee_id; });
    var pending = visibleRequests(data).filter(function (r) { return r.status === 'pending'; }).length;
    var h = '<div class="card"><h3>لوحة المتابعة</h3><div class="stat-grid">' +
      '<div class="stat"><b>' + data.deps.length + '</b><span>إدارة</span></div>' +
      '<div class="stat"><b>' + data.emps.length + '</b><span>موظف</span></div>' +
      '<div class="stat"><b>' + pending + '</b><span>طلب قيد الانتظار</span></div>' +
      '<div class="stat"><b>' + onLeave.length + '</b><span>في إجازة اليوم</span></div>' +
      '</div></div>';
    var bal = myBalance(data);
    if (bal) {
      h += '<div class="card"><h3>رصيد إجازاتي — ' + esc(bal.emp.name) + '</h3>' +
        '<div class="stat-grid">' +
        '<div class="stat"><b>' + bal.remReg + '</b><span>متبقٍ اعتيادي (من ' + (bal.emp.annual_regular || 0) + ')</span></div>' +
        '<div class="stat"><b>' + bal.usedReg + '</b><span>مستخدم اعتيادي</span></div>' +
        '<div class="stat"><b>' + bal.remCas + '</b><span>متبقٍ عارضة (من ' + (bal.emp.annual_casual || 0) + ')</span></div>' +
        '<div class="stat"><b>' + bal.usedCas + '</b><span>مستخدم عارضة</span></div>' +
        '</div></div>';
    }
    h += '<div class="card"><h3>في إجازة اليوم (' + today + ')</h3>';
    if (!onLeave.length) h += '<div class="empty">لا أحد في إجازة اليوم</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>الموظف</th><th>الإدارة</th><th>النوع</th><th>حتى</th></tr></thead><tbody>';
      onLeave.forEach(function (r) {
        h += '<tr><td>' + esc(empName(data, r.employee_id)) + '</td><td>' + esc(deptName(data, r.department_id)) + '</td><td>' + esc(TYPE_LABEL[r.type] || r.type) + '</td><td>' + esc(r.end_date) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function requestsHtml(data) {
    var reqs = visibleRequests(data);
    return '<div class="card"><h3>' + (currentUser.role === 'admin' ? 'كل الطلبات' : currentUser.role === 'manager' ? 'طلبات إدارتي' : 'طلباتي') + '</h3>' +
      filtersHtml(data) + requestsTableHtml(data, reqs) + '</div>';
  }

  function newRequestHtml(data) {
    var opts = '';
    if (currentUser.role === 'admin') {
      data.emps.forEach(function (e) {
        opts += '<option value="' + e.id + '">' + esc(e.name) + ' — ' + esc(deptName(data, e.department_id)) + '</option>';
      });
    }
    var selfEmp = null;
    for (var i = 0; i < data.emps.length; i++) if (data.emps[i].id === currentUser.employee_id) selfEmp = data.emps[i];
    var h = '<div class="card"><h3>تقديم طلب إجازة</h3><div class="form-error" id="form-error"></div>';
    if (currentUser.role !== 'admin' && !selfEmp) {
      return h + '<div class="banner warn">ليس لديك سجل موظف مرتبط بحسابك — اطلب من المدير العام إضافتك كموظف أولًا.</div></div>';
    }
    if (currentUser.role === 'admin') {
      if (!data.emps.length) return h + '<div class="empty">أضف موظفين أولًا من تبويب «الموظفون»</div></div>';
      h += '<div class="form-group"><label>الموظف</label><select id="nr-emp">' + opts + '</select></div>';
    }
    h += '<div class="form-group"><label>نوع الإجازة</label><select id="nr-type">' +
      LEAVE_TYPES.map(function (t) { return '<option value="' + t + '">' + TYPE_LABEL[t] + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="flex-row">' +
      '<div class="form-group"><label>من تاريخ</label><input id="nr-start" type="date" value="' + todayStr() + '"></div>' +
      '<div class="form-group" id="nr-end-wrap"><label>إلى تاريخ</label><input id="nr-end" type="date" value="' + todayStr() + '"></div>' +
      '<div class="form-group" id="nr-hours-wrap" style="display:none"><label>عدد الساعات</label><input id="nr-hours" type="number" min="1" max="8" value="2"></div>' +
      '</div>' +
      '<div class="form-group"><label>السبب (اختياري)</label><textarea id="nr-reason" rows="2"></textarea></div>' +
      '<button class="btn btn-primary" id="btn-submit-req" style="width:auto">إرسال الطلب</button></div>';
    return h;
  }

  function deptsHtml(data) {
    var h = '<div class="card"><h3>إضافة إدارة جديدة</h3><div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم الإدارة</label><input id="nd-name" type="text" placeholder="مثال: إدارة المستفيدين"></div>' +
      '<div class="form-group"><label>اسم مدير الإدارة</label><input id="nd-manager" type="text" placeholder="اسم مدير الإدارة"></div>' +
      '<div class="flex-row"><div class="form-group"><label>اسم مستخدم المدير</label><input id="nd-user" type="text" placeholder="مثال: mohamed.mgr"></div>' +
      '<div class="form-group"><label>كلمة سر المدير</label><input id="nd-pass" type="password" placeholder="6 أحرف على الأقل"></div></div>' +
      '<button class="btn btn-primary" id="btn-add-dept" style="width:auto">إضافة الإدارة</button></div>';
    h += '<div class="card"><h3>الإدارات (' + data.deps.length + ')</h3>';
    if (!data.deps.length) h += '<div class="empty">لا توجد إدارات بعد — أضف أول إدارة من النموذج أعلاه</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>الإدارة</th><th>المدير</th><th>الموظفون</th><th>إجراء</th></tr></thead><tbody>';
      data.deps.forEach(function (d) {
        var count = data.emps.filter(function (e) { return e.department_id === d.id; }).length;
        h += '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.manager_name || '') + '</td><td>' + count + '</td>' +
          '<td><button class="btn btn-danger btn-sm" data-act="del-dept" data-id="' + d.id + '">حذف</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function empsHtml(data) {
    var opts = data.deps.map(function (d) { return '<option value="' + d.id + '">' + esc(d.name) + '</option>'; }).join('');
    var h = '<div class="card"><h3>إضافة موظف جديد</h3><div class="form-error" id="form-error"></div>';
    if (!data.deps.length) return h + '<div class="empty">أضف إدارة أولًا من تبويب «الإدارات»</div></div>';
    h += '<div class="flex-row"><div class="form-group"><label>اسم الموظف</label><input id="ne-name" type="text" placeholder="اسم الموظف"></div>' +
      '<div class="form-group"><label>المسمى الوظيفي</label><input id="ne-title" type="text" placeholder="اختياري"></div></div>' +
      '<div class="form-group"><label>الإدارة</label><select id="ne-dept">' + opts + '</select></div>' +
      '<div class="flex-row"><div class="form-group"><label>رصيد الاعتيادي السنوي (يوم)</label><input id="ne-reg" type="number" min="0" value="21"></div>' +
      '<div class="form-group"><label>رصيد العارضة السنوي (يوم)</label><input id="ne-cas" type="number" min="0" value="7"></div></div>' +
      '<div class="flex-row"><div class="form-group"><label>اسم مستخدم الموظف</label><input id="ne-user" type="text" placeholder="مثال: ali.emp"></div>' +
      '<div class="form-group"><label>كلمة سر الموظف</label><input id="ne-pass" type="password" placeholder="6 أحرف على الأقل"></div></div>' +
      '<button class="btn btn-primary" id="btn-add-emp" style="width:auto">إضافة الموظف</button></div>';
    h += '<div class="card"><h3>الموظفون (' + data.emps.length + ')</h3>';
    if (!data.emps.length) h += '<div class="empty">لا يوجد موظفون بعد</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>الموظف</th><th>الإدارة</th><th>اعتيادي متبقٍ</th><th>عارضة متبقٍ</th><th>إجراء</th></tr></thead><tbody>';
      data.emps.forEach(function (e) {
        var usedReg = 0, usedCas = 0;
        data.reqs.forEach(function (r) {
          if (r.employee_id !== e.id || r.status !== 'approved') return;
          var d = daysBetween(r.start_date, r.end_date);
          if (r.type === 'اعتيادي') usedReg += d;
          if (r.type === 'عارضة') usedCas += d;
        });
        h += '<tr><td>' + esc(e.name) + (e.job_title ? '<br><span class="note">' + esc(e.job_title) + '</span>' : '') + '</td>' +
          '<td>' + esc(deptName(data, e.department_id)) + '</td>' +
          '<td>' + ((e.annual_regular || 0) - usedReg) + ' / ' + (e.annual_regular || 0) + '</td>' +
          '<td>' + ((e.annual_casual || 0) - usedCas) + ' / ' + (e.annual_casual || 0) + '</td>' +
          '<td><button class="btn btn-danger btn-sm" data-act="del-emp" data-id="' + e.id + '">حذف</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function accountsHtml(data) {
    var h = '<div class="card"><h3>حسابات الدخول (' + data.users.length + ')</h3>' +
      '<p class="note" style="margin-bottom:10px">من هنا تغيّر اسم المستخدم أو تعيد تعيين كلمة سر أي حساب. كلمة السر الجديدة تُحفظ مشفرة.</p>';
    if (!data.users.length) h += '<div class="empty">لا توجد حسابات بعد</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>الإدارة / الموظف</th><th>إجراء</th></tr></thead><tbody>';
      data.users.forEach(function (u) {
        var scope = u.role === 'manager' ? deptName(data, u.department_id) : u.role === 'employee' ? empName(data, u.employee_id) : 'كل النظام';
        h += '<tr><td>' + esc(u.display_name) + '</td><td dir="ltr" style="text-align:left">' + esc(u.username) + '</td>' +
          '<td><span class="badge ' + u.role + '">' + ROLE_LABEL[u.role] + '</span></td><td>' + esc(scope) + '</td>' +
          '<td><button class="btn btn-ghost btn-sm" data-act="edit-user" data-id="' + u.id + '" data-username="' + esc(u.username) + '">تعديل بيانات الدخول</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function myAccountHtml() {
    return '<div class="card"><h3>حسابي — تغيير كلمة السر</h3><div class="form-error" id="form-error"></div>' +
      '<p class="note" style="margin-bottom:12px">اسم المستخدم الحالي: <b dir="ltr">' + esc(currentUser.username) + '</b></p>' +
      '<div class="form-group"><label>كلمة السر الحالية</label><input id="cp-old" type="password"></div>' +
      '<div class="form-group"><label>كلمة السر الجديدة</label><input id="cp-new" type="password"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر الجديدة</label><input id="cp-new2" type="password"></div>' +
      '<button class="btn btn-primary" id="btn-change-pass" style="width:auto">تغيير كلمة السر</button></div>';
  }

  /* ----- Tab events ----- */
  function bindTabEvents(data, content) {
    var f;
    if ((f = el('f-status'))) f.onchange = function () { filters.status = f.value; renderMain(); };
    if ((f = el('f-type'))) f.onchange = function () { filters.type = f.value; renderMain(); };
    if ((f = el('f-dept'))) f.onchange = function () { filters.dept = f.value; renderMain(); };

    Array.prototype.forEach.call(content.querySelectorAll('[data-act]'), function (btn) {
      btn.onclick = async function () {
        var act = btn.getAttribute('data-act'), id = btn.getAttribute('data-id');
        try {
          if (act === 'approve' || act === 'reject') {
            var note = '';
            if (act === 'reject') {
              note = window.prompt('سبب الرفض (اختياري):') || '';
              if (note === null) return;
            }
            await call(function () {
              return DB.updateRequest(id, {
                status: act === 'approve' ? 'approved' : 'rejected',
                decided_by: currentUser.display_name, decision_note: note
              });
            });
            renderMain();
          } else if (act === 'del-req') {
            if (!window.confirm('حذف هذا الطلب نهائيًا؟')) return;
            await call(function () { return DB.updateRequest(id, { status: 'rejected', decision_note: 'تم الحذف بواسطة المدير العام' }); });
            renderMain();
          } else if (act === 'del-dept') {
            if (!window.confirm('حذف هذه الإدارة مع موظفيها وطلباتهم وحساباتهم؟ لا يمكن التراجع.')) return;
            await call(function () { return DB.deleteDepartment(id); });
            renderMain();
          } else if (act === 'del-emp') {
            if (!window.confirm('حذف هذا الموظف مع طلباته وحساب دخوله؟ لا يمكن التراجع.')) return;
            await call(function () { return DB.deleteEmployee(id); });
            renderMain();
          } else if (act === 'edit-user') {
            var newUser = window.prompt('اسم المستخدم الجديد:', btn.getAttribute('data-username'));
            if (newUser === null) return;
            newUser = newUser.trim();
            if (!newUser) { alert('اسم المستخدم لا يمكن أن يكون فارغًا'); return; }
            var newPass = window.prompt('كلمة سر جديدة (اتركها فارغة للإبقاء على الحالية):');
            if (newPass === null) return;
            var fields = { username: newUser };
            if (newPass) {
              if (newPass.length < 6) { alert('كلمة السر 6 أحرف على الأقل'); return; }
              var salt = randomSalt();
              fields.salt = salt;
              fields.password_hash = hashPassword(newPass, salt);
            }
            await call(function () { return DB.updateUser(id, fields); });
            alert('تم تحديث بيانات الدخول');
            renderMain();
          }
        } catch (err) { alert('حدث خطأ: ' + err.message); }
      };
    });

    var bAddDept = el('btn-add-dept');
    if (bAddDept) bAddDept.onclick = async function () {
      var name = el('nd-name').value.trim();
      var mgr = el('nd-manager').value.trim();
      var u = el('nd-user').value.trim();
      var p = el('nd-pass').value;
      if (!name || !mgr || !u || !p) { showError('املأ كل الخانات'); return; }
      if (p.length < 6) { showError('كلمة السر 6 أحرف على الأقل'); return; }
      bAddDept.disabled = true;
      try {
        var ex = await call(function () { return DB.getUserByUsername(u); });
        if (ex) { showError('اسم المستخدم مستخدم بالفعل'); bAddDept.disabled = false; return; }
        var dep = await call(function () { return DB.createDepartment({ name: name, manager_name: mgr }); });
        var salt = randomSalt();
        var mgrUser = await call(function () {
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'manager', display_name: mgr, department_id: dep.id, employee_id: null });
        });
        await call(function () { return DB.updateDepartment(dep.id, { manager_user_id: mgrUser.id }); });
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bAddDept.disabled = false; }
    };

    var bAddEmp = el('btn-add-emp');
    if (bAddEmp) bAddEmp.onclick = async function () {
      var name = el('ne-name').value.trim();
      var title = el('ne-title').value.trim();
      var deptId = el('ne-dept').value;
      var reg = parseInt(el('ne-reg').value, 10) || 0;
      var cas = parseInt(el('ne-cas').value, 10) || 0;
      var u = el('ne-user').value.trim();
      var p = el('ne-pass').value;
      if (!name || !u || !p) { showError('املأ الاسم واسم المستخدم وكلمة السر'); return; }
      if (p.length < 6) { showError('كلمة السر 6 أحرف على الأقل'); return; }
      bAddEmp.disabled = true;
      try {
        var ex = await call(function () { return DB.getUserByUsername(u); });
        if (ex) { showError('اسم المستخدم مستخدم بالفعل'); bAddEmp.disabled = false; return; }
        var emp = await call(function () {
          return DB.createEmployee({ name: name, job_title: title || null, department_id: deptId, annual_regular: reg, annual_casual: cas });
        });
        var salt = randomSalt();
        var empUser = await call(function () {
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'employee', display_name: name, department_id: deptId, employee_id: emp.id });
        });
        await call(function () { return DB.updateEmployee(emp.id, { user_id: empUser.id }); });
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bAddEmp.disabled = false; }
    };

    var bSubmitReq = el('btn-submit-req');
    if (bSubmitReq) bSubmitReq.onclick = async function () {
      var type = el('nr-type').value;
      var start = el('nr-start').value;
      var end = type === 'إذن' ? start : el('nr-end').value;
      var hours = type === 'إذن' ? (parseInt(el('nr-hours').value, 10) || 1) : null;
      var reason = el('nr-reason').value.trim();
      var empId = currentUser.role === 'admin' ? el('nr-emp').value : currentUser.employee_id;
      if (!start || (type !== 'إذن' && !end)) { showError('حدد التاريخ'); return; }
      if (type !== 'إذن' && end < start) { showError('تاريخ النهاية قبل تاريخ البداية'); return; }
      bSubmitReq.disabled = true;
      try {
        var empRec = null;
        for (var i = 0; i < data.emps.length; i++) if (data.emps[i].id === empId) empRec = data.emps[i];
        await call(function () {
          return DB.createRequest({
            employee_id: empId, department_id: empRec ? empRec.department_id : currentUser.department_id,
            type: type, start_date: start, end_date: end, hours: hours,
            reason: reason || null, status: 'pending', decided_by: null, decision_note: null
          });
        });
        tab = 'requests';
        renderMain();
      } catch (err) { showError('حدث خطأ: ' + err.message); bSubmitReq.disabled = false; }
    };

    var typeSel = el('nr-type');
    if (typeSel) typeSel.onchange = function () {
      var isPerm = typeSel.value === 'إذن';
      el('nr-end-wrap').style.display = isPerm ? 'none' : '';
      el('nr-hours-wrap').style.display = isPerm ? '' : 'none';
    };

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
      var saved = storeGet('leave_session');
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          var me = await call(function () { return DB.getUserById(parsed.userId); });
          if (me) { currentUser = me; renderMain(); return; }
        } catch (e) { storeDel('leave_session'); }
      }
      var admin = await call(function () { return DB.getAdmin(); });
      if (!admin) renderSetupAdmin();
      else renderLogin();
    } catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تشغيل النظام: ' + esc(err.message) +
        '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
    }
  }
  init();
})();
