/* ============================================================================
   نظام الحجز ببصمة الوجه
   الهيئة العامة للتأمين الصحي الشامل — فرع الأقصر
   نسخة موقع مستقل (Static) + Supabase كقاعدة بيانات مشتركة

   - التعرف على الوجه: face-api.js داخل المتصفح (لا تُرسل صور لأي طرف).
     بصمة الوجه = descriptor من 128 رقمًا يُحفظ في Supabase.
     المطابقة بمسافة إقليدية وعتبة 0.6.
   - التعرف وتأكيد الحجز يتم بالكاميرا الحية فقط — لا يُقبل رفع صورة
     في هاتين الخطوتين (قاعدة ضد الاحتيال). التسجيل يستخدم الكاميرا
     أساسًا، مع رفع صورة كبديل عند الضرورة فقط.
   - قاعدة الحجز (بناءً على توضيح أحمد 2026-12-03):
     رب الأسرة يحجز لنفسه ولأي فرد من الأسرة، وأي فرد آخر يحجز
     لنفسه فقط (وليس لأي فرد آخر).
   - كلمات السر: SHA-256 مملّح مكتوب بالكود نفسه (بدون crypto.subtle
     حتى يعمل في WebView الآيفون والسياقات غير الآمنة).
   - التخزين: sessionStorage محمي بـ try/catch (قد يرفضه WebView).
   - بدون مفاتيح Supabase يعمل "وضع تجريبي محلي" (localStorage)
     لاختبار الشاشات، مع تنبيه واضح.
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
  var cfg = (window.FACE_CONFIG || {});
  var SUPABASE_URL = (cfg.SUPABASE_URL || '').trim();
  var SUPABASE_KEY = (cfg.SUPABASE_ANON_KEY || '').trim();
  var useSupabase = !!(SUPABASE_URL && SUPABASE_KEY && window.supabase && window.supabase.createClient);
  var sb = null;
  if (useSupabase) {
    try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); }
    catch (e) { useSupabase = false; }
  }

  /* ---------------- Constants ---------------- */
  var LOGO_URL = 'https://uhia.gov.eg/wp-content/uploads/2024/09/logo_uhia.png';
  var EHA_LOGO_URL = 'HCA.svg'; // لوجو الرعاية الصحية محفوظ مع الموقع نفسه (كان رابط خارجي وبيفشل عند بعض المستخدمين)

  /* ---------------- الربط مع سيستم الهيئة (الرعاية) — بانتظار موافقة الـ IT ----------------
     التصميم: سيستم الحجوزات بتاعنا مسؤول عن التعرف بالوش + الحجز فقط.
     الـ vital والكشف والصيدلية والأسنان والمعمل تفضل في سيستم الرعاية نفسه — مفيش ازدواج
     ومفيش مصدرين لنفس البيانات.
     لما إدارة الـ IT توافق: يزودونا بـ endpoint + طريقة المصادقة، ونفعّل pushBookingToExternalSystem
     فتبعت كل حجز مؤكد لسيستم الرعاية، ويرجع external_ref (رقم الزيارة عندهم) يتسجل على الحجز.
     لحد ما ده يحصل: الدالة دي بترجع configured:false ومبتعملش أي اتصال خارجي. */
  var EXTERNAL_SYSTEM = { configured: false, name: 'سيستم الهيئة العامة للرعاية الصحية', endpoint: null, auth: null };
  function pushBookingToExternalSystem(booking) {
    // نقطة الربط الوحيدة — تُفعَّل بعد موافقة الـ IT وتوفير الـ endpoint.
    if (!EXTERNAL_SYSTEM.configured || !EXTERNAL_SYSTEM.endpoint) {
      return Promise.resolve({ ok: false, reason: 'not_configured', note: 'بانتظار موافقة إدارة الـ IT وتوفير نقطة الربط' });
    }
    // TODO (بعد الموافقة): POST الـ payload ده لـ EXTERNAL_SYSTEM.endpoint مع المصادقة المتفق عليها،
    // والرد المتوقع: رقم الزيارة عندهم → يُحفظ في bookings.external_ref و sync_status='synced'.
    var payload = { booking_number: booking.booking_number, member_id: booking.member_id, booked_by_member_id: booking.booked_by_member_id, facility_id: booking.facility_id, clinic_id: booking.clinic_id, date: booking.date, time_slot: booking.time_slot, status: booking.status };
    return Promise.resolve({ ok: false, reason: 'not_implemented', payload: payload });
  }

  /* ---------------- المواعيد المتاحة — مصدرها سيستم الرعاية بعد الربط ----------------
     مهم جدًا: بعد تفعيل الربط مع سيستم الهيئة، المواعيد المتاحة (الأيام والفترات
     والمحجوز منها) لازم تيجي من سيستم الرعاية نفسه — هو مصدر الحقيقة الوحيد:
     جداول عمل العيادات والأطباء، والإجازات، والمواعيد المحجوزة عندهم.
     القواعد المحلية الحالية (14 يوم، الجمعة إجازة، 9ص–2م كل نصف ساعة، والمحجوز
     من حجوزاتنا فقط) هي قواعد مؤقتة لحد ما الربط يتفعّل، ويجب عدم استخدامها بعده.
     نقطة التبديل الوحيدة هي هذه الدالة — كل شاشات الحجز (اختيار اليوم، اختيار
     الموعد، وإعادة التحقق قبل التثبيت في finalizeBooking) تمر من هنا. */
  async function getAvailability(facilityId, clinicId, date) {
    if (EXTERNAL_SYSTEM.configured && EXTERNAL_SYSTEM.endpoint) {
      // TODO (بعد موافقة الـ IT): استدعاء سيستم الرعاية هنا وإرجاع:
      // { days: [...الأيام المتاحة...], slots: [...الفترات...], taken: { '09:00': true, ... } }
      // وأي حجز يُثبَّت لازم يُعاد التحقق منه عندهم قبل التثبيت.
      throw new Error('الربط مع سيستم الرعاية غير مفعّل بعد');
    }
    var days = nextDays(14);
    var slots = TIME_SLOTS.slice();
    var taken = {};
    if (facilityId && clinicId && date) {
      var dayBookings = await call(function () { return DB.listBookingsByDay(date, facilityId); });
      dayBookings.forEach(function (b) {
        if (b.status === 'confirmed' && b.clinic_id === clinicId) taken[b.time_slot] = true;
      });
    }
    return { days: days, slots: slots, taken: taken, source: 'local' };
  }
  var MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
  var MATCH_THRESHOLD = 0.6;      // Euclidean distance — أقل = تطابق أقوى
  var CONFIRM_SELF_THRESHOLD = 0.35; // تطابق البصمتين المتتاليتين في تأكيد الحجز
  var RELATIONS = ['رب الأسرة', 'زوجة', 'ابن', 'ابنة', 'أب', 'أم', 'أخرى'];
  var FACILITY_TYPES = ['وحدة صحية', 'مركز طب أسرة', 'مستشفى'];
  var TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30'];
  var STATUS_LABEL = { confirmed: 'مؤكد', cancelled: 'ملغي', completed: 'تم' };
  var ROLE_LABEL = { admin: 'مدير عام', reception: 'موظف استقبال' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(id) { return document.getElementById(id); }
  function todayStr(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function dateLabel(iso) {
    var d = new Date(iso + 'T12:00:00');
    var days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return days[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function nextDays(n) {
    // الأيام التالية ما عدا الجمعة (إجازة)
    var out = [], d = new Date();
    while (out.length < n) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 5) continue;
      out.push(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2));
    }
    return out;
  }
  function newId() { return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }
  function validNationalId(s) { return /^\d{14}$/.test(s || ''); }
  // تاريخ الميلاد من الرقم القومي المصري: الخانة 1 قرن (2=1900، 3=2000)، خانات 2-7 سنة/شهر/يوم
  function birthdateFromNationalId(nid) {
    if (!validNationalId(nid)) return null;
    var century = nid.charAt(0) === '3' ? 2000 : (nid.charAt(0) === '2' ? 1900 : null);
    if (century === null) return null;
    var yy = parseInt(nid.substr(1, 2), 10), mm = parseInt(nid.substr(3, 2), 10), dd = parseInt(nid.substr(5, 2), 10);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return (century + yy) + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  }
  function euclidean(a, b) {
    var sum = 0;
    for (var i = 0; i < a.length; i++) { var d = a[i] - b[i]; sum += d * d; }
    return Math.sqrt(sum);
  }

  /* ---------------- Face engine (face-api.js) ---------------- */
  var modelsLoaded = false;      // كاشف الوجه الصغير فقط (سريع ~190KB)
  var modelsLoading = null;
  var captureModelsLoaded = false; // landmarks + recognition (للالتقاط فقط — الأثقل ~6 ميجا)
  var captureModelsLoading = null;
  function loadModels() {
    if (modelsLoaded) return Promise.resolve(true);
    if (modelsLoading) return modelsLoading;
    if (!window.faceapi) return Promise.reject(new Error('مكتبة التعرف على الوجه لم تُحمَّل — تأكد من الاتصال بالإنترنت'));
    modelsLoading = faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL)
      .then(function () { modelsLoaded = true; return true; });
    return modelsLoading;
  }
  // نماذج الالتقاط تُحمَّل في الخلفية بعد الكاشف، وتُنتظَر عند الالتقاط فقط
  // لو لسه مخلصتش — عشان الكاميرا «تسمع» بسرعة من غير ما تستنى الـ 6 ميجا.
  function loadCaptureModels() {
    if (captureModelsLoaded) return Promise.resolve(true);
    if (captureModelsLoading) return captureModelsLoading;
    if (!window.faceapi) return Promise.reject(new Error('مكتبة التعرف على الوجه لم تُحمَّل — تأكد من الاتصال بالإنترنت'));
    captureModelsLoading = Promise.all([
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]).then(function () { captureModelsLoaded = true; return true; });
    return captureModelsLoading;
  }
  function preloadCaptureModels() {
    // في الخلفية بدون انتظار — عشان لما المستخدم يدوس «التقاط» تكون جاهزة غالبًا
    loadCaptureModels().catch(function () { captureModelsLoading = null; });
  }

  var camStream = null;
  var camRAF = null;
  var camVideo = null;
  var camCanvas = null;
  var lastDetection = null;   // آخر صندوق وجه مكتشف في الفيديو الحي (كشف فقط — بدون descriptor)
  var lastBox = null;

  function stopCamera() {
    if (camRAF) {
      try { cancelAnimationFrame(camRAF); } catch (e) {}
      try { clearTimeout(camRAF); } catch (e) {}
      camRAF = null;
    }
    if (camStream) {
      camStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      camStream = null;
    }
    camVideo = null; camCanvas = null; lastDetection = null; lastBox = null;
  }

  async function startCamera(videoEl, canvasEl, onDetect) {
    stopCamera();
    camVideo = videoEl; camCanvas = canvasEl;
    var stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    camStream = stream;
    videoEl.srcObject = stream;
    await videoEl.play();
    // حلقة كشف مُهدَّأة: كشف واحد كل ~250 مللي ثانية كحد أقصى، وبدون تداخل —
    // الكشف كل إطار (60/ثانية) كان بيشغّل المعالج على طول وبيخلي التطبيق يعلّق،
    // خصوصًا على الموبايلات الضعيفة. ولا كشف قبل تحميل النماذج.
    // مرحلتان: البحث هنا يكشف صندوق الوجه فقط (بدون landmarks/descriptor)
    // فهو أرخص بكتير على المعالج — والـ descriptor بيتحسب مرة واحدة بس
    // عند الضغط على زرار الالتقاط (captureLiveDescriptor).
    var detecting = false;
    var loop = function () {
      if (!camVideo) return;
      if (!modelsLoaded) { camRAF = setTimeout(loop, 200); return; }
      if (detecting) { camRAF = setTimeout(loop, 120); return; }
      detecting = true;
      faceapi.detectSingleFace(
        camVideo, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
      ).then(function (det) {
        lastDetection = det || null;
        if (onDetect) onDetect(det || null);
        drawBox();
      }).catch(function () { /* تجاهل خطأ إطار واحد */ }).finally(function () {
        detecting = false;
        camRAF = setTimeout(loop, 250);
      });
    };
    loop();
  }

  // يفتح الكاميرا فورًا ويحمّل نماذج التعرف بالتوازي — الكاميرا تظهر للمستخدم
  // في الحال، والكشف يبدأ لوحده أول ما النماذج تخلص. قبل كده كان التسلسل
  // "نماذج (تحميل ~6 ميجا) ثم كاميرا"، فالكاميرا كانت بتتأخر وتظهر كأن
  // السيستم معلّق. statusEl (اختياري) يُحدَّث برسالة "النت بطيء" لو التحميل طوّل.
  function openCameraWithModels(videoEl, canvasEl, onDetect, statusEl, onReady, onError) {
    var slowTimer = null;
    if (statusEl) {
      slowTimer = setTimeout(function () {
        if (!modelsLoaded && statusEl) {
          statusEl.textContent = 'النت بطيء — نماذج التعرف لسه بتحمّل (أول مرة بس)، استنى شوية…';
          statusEl.className = 'scan-status info';
        }
      }, 15000);
    }
    var modelsP = loadModels().then(function (r) { preloadCaptureModels(); return r; });
    var camP = startCamera(videoEl, canvasEl, onDetect);
    Promise.all([modelsP, camP]).then(function () {
      if (slowTimer) clearTimeout(slowTimer);
      if (onReady) onReady();
    }).catch(function (err) {
      if (slowTimer) clearTimeout(slowTimer);
      if (onError) onError(err);
    });
  }

  function drawBox() {
    try {
      if (!camCanvas || !camVideo) return;
      var ctx = camCanvas.getContext('2d');
      var w = camVideo.videoWidth || 640, h = camVideo.videoHeight || 480;
      if (camCanvas.width !== w) { camCanvas.width = w; camCanvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      if (lastDetection) {
        // الكشف الكامل (مع landmarks) يحمل الصندوق في .detection.box،
        // أما كشف البحث (صندوق فقط) فيحمله في .box مباشرة.
        var box = (lastDetection.detection && lastDetection.detection.box) || lastDetection.box;
        if (!box) return;
        lastBox = box;
        ctx.strokeStyle = '#1e7d32'; ctx.lineWidth = 4;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        ctx.fillStyle = '#1e7d32';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('وجه مكتشف ✓', box.x, Math.max(22, box.y - 8));
        var frame = camCanvas.closest ? camCanvas.closest('.scan-frame') : null;
        if (frame) frame.classList.add('detected');
      } else {
        lastBox = null;
        var frame2 = camCanvas.closest ? camCanvas.closest('.scan-frame') : null;
        if (frame2) frame2.classList.remove('detected');
      }
    } catch (e) { /* رسم المربع تجميلي فقط — لا يعطّل الكشف أبدًا */ }
  }

  // يلتقط descriptor من الإطار الحي الحالي — حساب لمرة واحدة عند الطلب فقط:
  // يتأكد أن نماذج الالتقاط جاهزة، ثم يشغّل الكشف الكامل (كشف + landmarks +
  // descriptor) مرة واحدة على الإطار الحالي ويرجع البصمة.
  async function captureLiveDescriptor() {
    if (!camVideo) return null;
    try { await loadCaptureModels(); } catch (e) { return null; }
    try {
      var det = await faceapi.detectSingleFace(
        camVideo, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })
      ).withFaceLandmarks().withFaceDescriptor();
      if (!det) return null;
      lastDetection = det;
      drawBox();
      return Array.from(det.descriptor);
    } catch (e) { return null; }
  }

  // يلتقط descriptor من صورة مرفوعة (للتسجيل فقط — لا يُستخدم للتعرف أو التأكيد)
  async function descriptorFromImage(imgEl) {
    try { await loadCaptureModels(); } catch (e) { return null; }
    var det = await faceapi.detectSingleFace(
      imgEl, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 })
    ).withFaceLandmarks().withFaceDescriptor();
    if (!det) return null;
    return Array.from(det.descriptor);
  }

  // يجد أقرب عضو مسجل للبصمة المعطاة (أو null إن لم يوجد تطابق)
  function findBestMatch(descriptor, members) {
    var best = null, bestDist = Infinity;
    members.forEach(function (m) {
      if (!m.face_descriptor || !m.face_descriptor.length) return;
      var d = euclidean(descriptor, m.face_descriptor);
      if (d < bestDist) { bestDist = d; best = m; }
    });
    if (best && bestDist <= MATCH_THRESHOLD) return { member: best, distance: bestDist };
    return null;
  }

  /* ---------------- Data layer ---------------- */
  /* --- Local mock (وضع تجريبي محلي) --- */
  var LOCAL_KEY = 'face_booking_local_v1';
  function localLoad() {
    try {
      var raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { users: [], families: [], members: [], facilities: [], clinics: [], bookings: [] };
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
    createUser: function (u) { var d = localLoad(); u.id = newId(); u.created_at = new Date().toISOString(); d.users.push(u); localSave(d); return u; },
    updateUser: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.users.length; i++) if (d.users[i].id === id) {
        for (var k in f) d.users[i][k] = f[k];
        localSave(d); return d.users[i];
      }
      return null;
    },
    deleteUser: function (id) {
      var d = localLoad();
      d.users = d.users.filter(function (u) { return u.id !== id; });
      localSave(d);
    },
    listUsers: function () { return localLoad().users.slice(); },
    createFamily: function (f) { var d = localLoad(); f.id = newId(); f.created_at = new Date().toISOString(); d.families.push(f); localSave(d); return f; },
    getFamilyByHeadNationalId: function (nid) {
      var d = localLoad();
      for (var i = 0; i < d.families.length; i++) if (d.families[i].head_national_id === nid) return d.families[i];
      return null;
    },
    getFamilyById: function (id) {
      var d = localLoad();
      for (var i = 0; i < d.families.length; i++) if (d.families[i].id === id) return d.families[i];
      return null;
    },
    listFamilies: function () { return localLoad().families.slice(); },
    deleteFamily: function (id) {
      var d = localLoad();
      var memIds = d.members.filter(function (m) { return m.family_id === id; }).map(function (m) { return m.id; });
      d.families = d.families.filter(function (f) { return f.id !== id; });
      d.members = d.members.filter(function (m) { return m.family_id !== id; });
      d.bookings = d.bookings.filter(function (b) { return memIds.indexOf(b.member_id) === -1 && memIds.indexOf(b.booked_by_member_id) === -1; });
      localSave(d);
    },
    createMember: function (m) { var d = localLoad(); m.id = newId(); m.created_at = new Date().toISOString(); d.members.push(m); localSave(d); return m; },
    getMemberById: function (id) {
      var d = localLoad();
      for (var i = 0; i < d.members.length; i++) if (d.members[i].id === id) return d.members[i];
      return null;
    },
    getMemberByNationalId: function (nid) {
      var d = localLoad();
      for (var i = 0; i < d.members.length; i++) if (d.members[i].national_id === nid) return d.members[i];
      return null;
    },
    listMembers: function () { return localLoad().members.slice(); },
    listMembersByFamily: function (fid) {
      return localLoad().members.filter(function (m) { return m.family_id === fid; });
    },
    listMembersWithDescriptors: function () {
      return localLoad().members.filter(function (m) { return m.face_descriptor && m.face_descriptor.length; });
    },
    updateMember: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.members.length; i++) if (d.members[i].id === id) {
        for (var k in f) d.members[i][k] = f[k];
        localSave(d); return d.members[i];
      }
      return null;
    },
    deleteMember: function (id) {
      var d = localLoad();
      d.members = d.members.filter(function (m) { return m.id !== id; });
      d.bookings = d.bookings.filter(function (b) { return b.member_id !== id && b.booked_by_member_id !== id; });
      localSave(d);
    },
    listFacilities: function () { return localLoad().facilities.slice(); },
    createFacility: function (f) { var d = localLoad(); f.id = newId(); f.created_at = new Date().toISOString(); d.facilities.push(f); localSave(d); return f; },
    deleteFacility: function (id) {
      var d = localLoad();
      var clinicIds = d.clinics.filter(function (c) { return c.facility_id === id; }).map(function (c) { return c.id; });
      d.facilities = d.facilities.filter(function (f) { return f.id !== id; });
      d.clinics = d.clinics.filter(function (c) { return c.facility_id !== id; });
      d.bookings = d.bookings.filter(function (b) { return b.facility_id !== id && clinicIds.indexOf(b.clinic_id) === -1; });
      localSave(d);
    },
    listClinics: function () { return localLoad().clinics.slice(); },
    listClinicsByFacility: function (fid) {
      return localLoad().clinics.filter(function (c) { return c.facility_id === fid; });
    },
    createClinic: function (c) { var d = localLoad(); c.id = newId(); c.created_at = new Date().toISOString(); d.clinics.push(c); localSave(d); return c; },
    deleteClinic: function (id) {
      var d = localLoad();
      d.clinics = d.clinics.filter(function (c) { return c.id !== id; });
      d.bookings = d.bookings.filter(function (b) { return b.clinic_id !== id; });
      localSave(d);
    },
    createBooking: function (b) { var d = localLoad(); b.id = newId(); b.created_at = new Date().toISOString(); d.bookings.push(b); localSave(d); return b; },
    getBookingByNumber: function (num) {
      var d = localLoad();
      for (var i = 0; i < d.bookings.length; i++) if (d.bookings[i].booking_number === num) return d.bookings[i];
      return null;
    },
    listBookings: function () {
      return localLoad().bookings.slice().sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); });
    },
    listBookingsByDay: function (date, facilityId) {
      return localLoad().bookings.filter(function (b) {
        return b.date === date && (!facilityId || b.facility_id === facilityId);
      });
    },
    countBookingsByYear: function (year) {
      var prefix = 'LX-' + year + '-';
      return localLoad().bookings.filter(function (b) { return (b.booking_number || '').indexOf(prefix) === 0; }).length;
    },
    updateBooking: function (id, f) {
      var d = localLoad();
      for (var i = 0; i < d.bookings.length; i++) if (d.bookings[i].id === id) {
        for (var k in f) d.bookings[i][k] = f[k];
        localSave(d); return d.bookings[i];
      }
      return null;
    }
  };

  /* --- Supabase adapter (same interface, async) --- */
  function sbRow(table) { return sb.from(table); }
  function sbErr(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  var SupaDB = {
    mode: 'supabase',
    getAdmin: async function () {
      var r = await sbRow('booking_users').select('*').eq('role', 'admin').limit(1).maybeSingle();
      return sbErr(r);
    },
    getUserByUsername: async function (u) {
      var r = await sbRow('booking_users').select('*').eq('username', u).limit(1).maybeSingle();
      return sbErr(r);
    },
    getUserById: async function (id) {
      var r = await sbRow('booking_users').select('*').eq('id', id).limit(1).maybeSingle();
      return sbErr(r);
    },
    createUser: async function (u) {
      var r = await sbRow('booking_users').insert(u).select().single();
      return sbErr(r);
    },
    updateUser: async function (id, f) {
      var r = await sbRow('booking_users').update(f).eq('id', id).select().single();
      return sbErr(r);
    },
    deleteUser: async function (id) {
      var r = await sbRow('booking_users').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listUsers: async function () {
      var r = await sbRow('booking_users').select('*').order('created_at', { ascending: true });
      return sbErr(r);
    },
    createFamily: async function (f) {
      var r = await sbRow('families').insert(f).select().single();
      return sbErr(r);
    },
    getFamilyByHeadNationalId: async function (nid) {
      var r = await sbRow('families').select('*').eq('head_national_id', nid).limit(1).maybeSingle();
      return sbErr(r);
    },
    getFamilyById: async function (id) {
      var r = await sbRow('families').select('*').eq('id', id).limit(1).maybeSingle();
      return sbErr(r);
    },
    listFamilies: async function () {
      var r = await sbRow('families').select('*').order('created_at', { ascending: true });
      return sbErr(r);
    },
    deleteFamily: async function (id) {
      var r = await sbRow('families').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    createMember: async function (m) {
      var r = await sbRow('members').insert(m).select().single();
      return sbErr(r);
    },
    getMemberById: async function (id) {
      var r = await sbRow('members').select('*').eq('id', id).limit(1).maybeSingle();
      return sbErr(r);
    },
    getMemberByNationalId: async function (nid) {
      var r = await sbRow('members').select('*').eq('national_id', nid).limit(1).maybeSingle();
      return sbErr(r);
    },
    listMembers: async function () {
      // بدون face_descriptor (بصمة الوجه لا تُحمَّل في شاشات الموظفين)
      var r = await sbRow('members').select('id, family_id, national_id, full_name, relation, birthdate, created_at').order('created_at', { ascending: true });
      return sbErr(r);
    },
    listMembersByFamily: async function (fid) {
      var r = await sbRow('members').select('id, family_id, national_id, full_name, relation, birthdate, created_at').eq('family_id', fid).order('created_at', { ascending: true });
      return sbErr(r);
    },
    listMembersWithDescriptors: async function () {
      var r = await sbRow('members').select('*').not('face_descriptor', 'is', null);
      return sbErr(r);
    },
    updateMember: async function (id, f) {
      var r = await sbRow('members').update(f).eq('id', id).select().single();
      return sbErr(r);
    },
    deleteMember: async function (id) {
      var r = await sbRow('members').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listFacilities: async function () {
      var r = await sbRow('facilities').select('*').order('created_at', { ascending: true });
      return sbErr(r);
    },
    createFacility: async function (f) {
      var r = await sbRow('facilities').insert(f).select().single();
      return sbErr(r);
    },
    deleteFacility: async function (id) {
      var r = await sbRow('facilities').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    listClinics: async function () {
      var r = await sbRow('clinics').select('*').order('created_at', { ascending: true });
      return sbErr(r);
    },
    listClinicsByFacility: async function (fid) {
      var r = await sbRow('clinics').select('*').eq('facility_id', fid).order('created_at', { ascending: true });
      return sbErr(r);
    },
    createClinic: async function (c) {
      var r = await sbRow('clinics').insert(c).select().single();
      return sbErr(r);
    },
    deleteClinic: async function (id) {
      var r = await sbRow('clinics').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    },
    createBooking: async function (b) {
      var r = await sbRow('bookings').insert(b).select().single();
      return sbErr(r);
    },
    getBookingByNumber: async function (num) {
      var r = await sbRow('bookings').select('*').eq('booking_number', num).limit(1).maybeSingle();
      return sbErr(r);
    },
    listBookings: async function () {
      var r = await sbRow('bookings').select('*').order('created_at', { ascending: false });
      return sbErr(r);
    },
    listBookingsByDay: async function (date, facilityId) {
      var q = sbRow('bookings').select('*').eq('date', date).order('time_slot', { ascending: true });
      if (facilityId) q = q.eq('facility_id', facilityId);
      var r = await q;
      return sbErr(r);
    },
    countBookingsByYear: async function (year) {
      var r = await sbRow('bookings').select('id', { count: 'exact', head: true }).like('booking_number', 'LX-' + year + '-%');
      if (r.error) throw new Error(r.error.message);
      return r.count || 0;
    },
    updateBooking: async function (id, f) {
      var r = await sbRow('bookings').update(f).eq('id', id).select().single();
      return sbErr(r);
    }
  };

  var DB = useSupabase ? SupaDB : LocalDB;
  function call(fn) { var v = fn(); return (v && typeof v.then === 'function') ? v : Promise.resolve(v); }

  /* ---------------- App state ---------------- */
  var app = document.getElementById('app');
  var currentUser = null;      // موظف مسجل دخوله (null للمواطن)
  var screen = 'home';         // home | scan | family | wizard | success | mybookings | faceonly | staff | setup | reset
  var kiosk = false;           // وضع الاستقبال (يبقى على شاشة المسح)
  try { kiosk = storeGet('face_kiosk') === '1'; } catch (e) {}
  var staffTab = 'today';
  var scanPurpose = 'identify'; // identify | confirm | mybookings
  var scanStatus = 'idle';
  var scanTimer = null;

  // حالة الحجز الجارية للمواطن
  var flow = null; // { member, family, members, patientId, facilityId, clinicId, date, slot, step }
  function resetFlow() { flow = null; }

  function isHead(member) { return member && member.relation === 'رب الأسرة'; }
  // من يستطيع الحجز عنه؟ رب الأسرة: أي فرد. غيره: نفسه فقط.
  function bookableMembers() {
    if (!flow) return [];
    if (isHead(flow.member)) return flow.members.slice();
    return flow.members.filter(function (m) { return m.id === flow.member.id; });
  }

  function headerHtml() {
    return '<div class="header">' +
      '<div class="header-brand">' +
      '<div class="header-logos">' +
      '<img class="logo logo-eha" src="' + EHA_LOGO_URL + '" alt="شعار الهيئة العامة للرعاية الصحية">' +
      '<span class="logo-divider"></span>' +
      '<img class="logo logo-uhia" src="' + LOGO_URL + '" alt="شعار الهيئة العامة للتأمين الصحي الشامل">' +
      '</div>' +
      '<div class="header-title"><h1>الحجز ببصمة الوجه — الهيئة العامة للتأمين الصحي الشامل</h1><p>فرع الأقصر — وحدات ومراكز ومستشفيات هيئة الرعاية الصحية</p></div>' +
      '</div>' +
      (currentUser ? '<div class="header-user"><span class="user-chip">' + esc(currentUser.display_name) + ' • ' + ROLE_LABEL[currentUser.role] + '</span>' +
      '<button class="btn btn-danger btn-sm" id="btn-logout">تسجيل الخروج</button></div>' : '') +
      '</div>';
  }
  function modeBanner() {
    if (useSupabase) return '';
    return '<div class="banner warn">⚠️ <b>وضع تجريبي محلي:</b> مفاتيح Supabase غير مضبوطة في ملف config.js، فالبيانات محفوظة على هذا الجهاز فقط. اضبط المفاتيح قبل النشر حتى يرى الجميع نفس البيانات. (راجع README.md)</div>';
  }
  function kioskBanner() {
    if (!kiosk) return '';
    return '<div class="kiosk-banner">وضع الاستقبال — هذه الشاشة مخصصة للحجز في الوحدة / المركز / المستشفى</div>';
  }
  function showError(msg) {
    var e = el('form-error');
    if (e) e.textContent = msg;
  }
  function goHome() {
    stopCamera();
    resetFlow();
    if (currentUser) { screen = 'staff'; renderStaff(); }
    else { screen = 'home'; renderHome(); }
  }

  /* ---------------- Home (citizen) ---------------- */
  function renderHome() {
    document.body.classList.remove('auth-page');
    stopCamera();
    screen = 'home';
    app.innerHTML = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card" style="text-align:center">' +
      '<h3 style="font-size:19px">احجز خدمتك الطبية ببصمة وجهك</h3>' +
      '<p class="note" style="margin-bottom:16px">بدون كول سنتر وبدون رقم قومي — افتح الكاميرا، يتعرف النظام عليك ويظهر ملفك الأسري، وتحجز في دقيقة. تأكيد الحجز يتم بمسح ثانٍ لوجهك حتى لا يحجز أحد عنك.</p>' +
      '<div class="big-grid">' +
      '<button class="big-btn primary" id="btn-book"><span class="icon">📷</span><b>احجز ببصمة الوجه</b><span>مسح الوجه ← الملف الأسري ← اختيار الموعد</span></button>' +
      '<button class="big-btn gold" id="btn-mybookings"><span class="icon">📋</span><b>حجوزاتي</b><span>اعرض حجوزاتك أو ألغِ حجزًا بمسح وجهك</span></button>' +
      '<button class="big-btn gold" id="btn-faceonly"><span class="icon">👤</span><b>سجّل بصمة وجهك فقط</b><span>أسرتك مسجلة من كشف الوحدة — فاضل بصمتك بس</span></button>' +
      '</div></div>' +
      '<div class="card"><div class="flex-row" style="justify-content:space-between">' +
      '<button class="btn btn-ghost" id="btn-staff">تسجيل دخول الموظفين</button>' +
      '<button class="btn btn-ghost" id="btn-kiosk">' + (kiosk ? 'إيقاف وضع الاستقبال' : 'تشغيل وضع الاستقبال') + '</button>' +
      '</div>' +
      '<p class="note" style="margin-top:10px">وضع الاستقبال: شاشة ثابتة على مسح الوجه لأجهزة الوحدات والمراكز والمستشفيات. لإيقافه اضغط الزر مرة أخرى.</p>' +
      '<p class="note">أول مرة؟ لو أسرتك مسجلة من كشف الوحدة دوس «سجّل بصمة وجهك فقط» وخلّص بصمتك من موبايلك — ولو أسرتك مش مسجلة خالص، سجّلها في الاستقبال بالرقم القومي.</p>' +
      '</div>';
    el('btn-book').onclick = function () { startScan('identify'); };
    el('btn-mybookings').onclick = function () { startScan('mybookings'); };
    el('btn-faceonly').onclick = function () { renderFaceOnly(); };
    el('btn-staff').onclick = function () { stopCamera(); initStaff(); };
    el('btn-kiosk').onclick = function () {
      kiosk = !kiosk;
      storeSet('face_kiosk', kiosk ? '1' : '0');
      renderHome();
    };
    var lb = el('btn-logout');
    if (lb) lb.onclick = doLogout;
    // تحميل نماذج التعرف في الخلفية بعد ثانيتين — عشان لما المستخدم يدوس
    // أي زرار كاميرا تكون النماذج جاهزة والكاميرا تفتح فورًا (أول مرة بس)
    setTimeout(function () { loadModels().catch(function () {}); }, 2000);
  }

  /* ---------------- تسجيل بصمة وجه فقط (للأسر المستوردة من كشف الوحدة) ---------------- */
  var faceOnlyMember = null;
  function renderFaceOnly() {
    document.body.classList.remove('auth-page');
    stopCamera();
    screen = 'faceonly';
    app.innerHTML = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card" style="text-align:center;max-width:560px;margin:0 auto">' +
      '<h3 style="font-size:19px">سجّل بصمة وجهك فقط</h3>' +
      '<p class="note" style="margin-bottom:16px">أسرتك مسجلة بالفعل من كشف الوحدة — كل اللي فاضل بصمة وجهك. اكتب رقمك القومي، هيطلع اسمك، وبعدها التقط بصمتك بالكاميرا. خطوة واحدة بس.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group" style="text-align:right"><label>الرقم القومي (14 رقمًا)</label>' +
      '<input id="fo-nid" type="text" inputmode="numeric" maxlength="14" placeholder="14 رقمًا" style="text-align:center;font-size:18px"></div>' +
      '<button class="btn btn-primary" id="btn-fo-find" style="width:auto;min-width:220px">ابحث عن اسمي</button>' +
      '<div id="fo-result" style="margin-top:16px"></div>' +
      '<div class="flex-row" style="justify-content:center;margin-top:14px"><button class="btn btn-ghost" id="btn-fo-home">رجوع للرئيسية</button></div>' +
      '</div>';
    el('btn-fo-home').onclick = goHome;
    el('btn-fo-find').onclick = async function () {
      stopCamera();
      var nid = el('fo-nid').value.trim();
      if (!validNationalId(nid)) { showError('اكتب رقمًا قوميًا صحيحًا (14 رقمًا)'); return; }
      var btn = el('btn-fo-find'); btn.disabled = true;
      try {
        var mem = await call(function () { return DB.getMemberByNationalId(nid); });
        if (!mem) { showError('الرقم القومي ده مش مسجل في النظام — اتأكد منه، أو روح الاستقبال يسجّلك'); btn.disabled = false; return; }
        var wd = await call(function () { return DB.listMembersWithDescriptors(); });
        var hasFace = wd.some(function (m) { return m.id === mem.id; });
        faceOnlyMember = mem;
        var res = el('fo-result');
        res.innerHTML = '<div class="summary" style="text-align:right">' +
          '<div><span>الاسم</span><b>' + esc(mem.full_name) + '</b></div>' +
          '<div><span>الصلة</span><b>' + esc(mem.relation) + '</b></div>' +
          '<div><span>بصمة الوجه</span><b>' + (hasFace ? 'مسجلة ✓' : 'غير مسجلة بعد') + '</b></div></div>' +
          (hasFace
            ? '<p class="note" style="margin-top:12px">بصمتك مسجلة بالفعل — تقدر تحجز من البيت على طول. لو عايز تحدّثها، دوس الزرار:</p><button class="btn btn-ghost" id="btn-fo-recapture" style="width:auto">تحديث البصمة</button>'
            : '<p class="note" style="margin-top:12px">تمام، ده اسمك ✓ — دلوقتي بص للكاميرا ودوس الزرار:</p>' +
              '<div class="scan-frame" id="fo-frame"><video id="fo-cam" autoplay muted playsinline></video><canvas id="fo-canvas"></canvas></div>' +
              '<div class="scan-status info" id="fo-status">جاري تجهيز الكاميرا…</div>' +
              '<div class="flex-row" style="justify-content:center;margin-top:10px"><button class="btn btn-primary" id="btn-fo-capture" style="width:auto;min-width:220px" disabled>التقاط بصمة وجهي 📷</button></div>');
        if (hasFace) {
          el('btn-fo-recapture').onclick = function () { showFaceOnlyCamera(); };
        } else {
          showFaceOnlyCamera();
        }
      } catch (err) { showError('حدث خطأ: ' + err.message); btn.disabled = false; }
    };
  }

  function showFaceOnlyCamera() {
    // يرسم منطقة الكاميرا لو كانت مخفية (حالة تحديث بصمة موجودة)، ثم يشغّلها
    var res = el('fo-result');
    if (res && !el('fo-cam')) {
      res.innerHTML += '<div class="scan-frame" id="fo-frame"><video id="fo-cam" autoplay muted playsinline></video><canvas id="fo-canvas"></canvas></div>' +
        '<div class="scan-status info" id="fo-status">جاري تجهيز الكاميرا…</div>' +
        '<div class="flex-row" style="justify-content:center;margin-top:10px"><button class="btn btn-primary" id="btn-fo-capture" style="width:auto;min-width:220px" disabled>التقاط بصمة وجهي 📷</button></div>';
    }
    var statusEl = el('fo-status'), capBtn = el('btn-fo-capture');
    statusEl.textContent = 'بيفتح الكاميرا وبيحمّل نماذج التعرف (أول مرة بس)…';
    openCameraWithModels(el('fo-cam'), el('fo-canvas'), function (det) {
      if (det) { statusEl.textContent = 'وجه مكتشف ✓ — اضغط «التقاط بصمة وجهي»'; statusEl.className = 'scan-status ok'; capBtn.disabled = false; }
      else { statusEl.textContent = 'ابحث عن وجه… ضع الوجه داخل الإطار'; statusEl.className = 'scan-status info'; capBtn.disabled = true; }
    }, statusEl, function () {
      statusEl.textContent = 'الكاميرا جاهزة — ضع الوجه داخل الإطار';
      statusEl.className = 'scan-status info';
    }, function (err) {
      statusEl.textContent = 'تعذر تشغيل الكاميرا — تأكد من السماح بها وأن الموقع يُفتح عبر HTTPS';
      statusEl.className = 'scan-status bad';
      showError(err.message || '');
    });
    capBtn.onclick = async function () {
      capBtn.disabled = true;
      statusEl.textContent = 'جاري التقاط البصمة…';
      statusEl.className = 'scan-status info';
      var desc = await captureLiveDescriptor();
      if (!desc) { statusEl.textContent = 'لم يتم التقاط وجه واضح — حاول مرة أخرى'; statusEl.className = 'scan-status bad'; capBtn.disabled = false; return; }
      statusEl.textContent = 'جاري حفظ البصمة…';
      statusEl.className = 'scan-status info';
      try {
        await call(function () { return DB.updateMember(faceOnlyMember.id, { face_descriptor: desc }); });
        stopCamera();
        app.innerHTML = headerHtml() + modeBanner() + kioskBanner() +
          '<div class="card" style="text-align:center;max-width:560px;margin:0 auto">' +
          '<div style="font-size:52px">✓</div>' +
          '<h3 style="font-size:20px">تم تسجيل بصمتك يا ' + esc(faceOnlyMember.full_name.split(' ')[0]) + ' ✓</h3>' +
          '<p class="note" style="margin-bottom:16px">دلوقتي تقدر تحجز من البيت على طول: افتح اللينك، دوس «احجز ببصمة الوجه»، وامسح وشك.</p>' +
          '<button class="btn btn-primary" id="btn-fo-done" style="width:auto">احجز دلوقتي</button> ' +
          '<button class="btn btn-ghost" id="btn-fo-home2">رجوع للرئيسية</button></div>';
        el('btn-fo-done').onclick = function () { startScan('identify'); };
        el('btn-fo-home2').onclick = goHome;
      } catch (err) { showError('حدث خطأ أثناء الحفظ: ' + err.message); capBtn.disabled = false; }
    };
  }

  /* ---------------- Face scan screen ---------------- */
  function startScan(purpose) {
    scanPurpose = purpose;
    screen = 'scan';
    stopCamera();
    app.innerHTML = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card scan-wrap">' +
      '<h3>' + (purpose === 'confirm' ? 'تأكيد الحجز ببصمة الوجه' : purpose === 'mybookings' ? 'اعرض حجوزاتك ببصمة وجهك' : 'التعرف عليك ببصمة الوجه') + '</h3>' +
      '<p class="note" style="margin-bottom:12px">' + (purpose === 'confirm'
        ? 'للتأكيد أنك أنت صاحب الحجز: انظر للكاميرا وسيتم التقاط بصمتك مرتين.'
        : 'انظر للكاميرا مباشرة في إضاءة جيدة، ووجهك داخل الإطار. لا تُستخدم صور مرفوعة هنا — الكاميرا الحية فقط.') + '</p>' +
      '<div class="scan-frame" id="scan-frame"><video id="cam" autoplay muted playsinline></video><canvas id="cam-canvas"></canvas></div>' +
      '<div class="scan-status info" id="scan-status">جاري تجهيز الكاميرا ونماذج التعرف على الوجه…</div>' +
      '<div class="face-score" id="face-score" style="display:none"></div>' +
      '<p class="scan-hint" id="scan-hint">يُرجى السماح للمتصفح باستخدام الكاميرا عند الطلب.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="flex-row" style="justify-content:center">' +
      '<button class="btn btn-primary" id="btn-do-scan" style="width:auto;min-width:220px" disabled>تعرّف عليّ الآن</button>' +
      '<button class="btn btn-ghost" id="btn-cancel-scan">رجوع</button>' +
      '</div></div>';
    el('btn-cancel-scan').onclick = goHome;
    var statusEl = el('scan-status');
    var btn = el('btn-do-scan');
    var hintEl = el('scan-hint');

    statusEl.textContent = 'بيفتح الكاميرا وبيحمّل نماذج التعرف (أول مرة بس)…';
    openCameraWithModels(el('cam'), el('cam-canvas'), function (det) {
      if (det) {
        statusEl.textContent = 'وجه مكتشف ✓ — اضغط «تعرّف عليّ الآن»';
        statusEl.className = 'scan-status ok';
        btn.disabled = false;
      } else {
        statusEl.textContent = 'ابحث عن وجه… ضع وجهك داخل الإطار';
        statusEl.className = 'scan-status info';
        btn.disabled = true;
      }
    }, statusEl, function () {
      statusEl.textContent = 'الكاميرا جاهزة — ضع وجهك داخل الإطار';
      statusEl.className = 'scan-status info';
      hintEl.textContent = 'تأكد أن وجهك واضح ومضاء جيدًا وأنك تنظر للكاميرا.';
    }, function (err) {
      statusEl.textContent = 'تعذر تشغيل الكاميرا أو تحميل النماذج';
      statusEl.className = 'scan-status bad';
      showError(err.message + ' — تأكد من السماح بالكاميرا وأن الاتصال بالإنترنت يعمل، وأن الموقع يُفتح عبر HTTPS.');
    });

    btn.onclick = function () { doScanIdentify(); };
  }

  async function doScanIdentify() {
    var statusEl = el('scan-status');
    var scoreEl = el('face-score');
    var btn = el('btn-do-scan');
    btn.disabled = true;
    try {
      if (scanPurpose === 'confirm') { await doConfirmScan(); return; }
      statusEl.textContent = 'جاري التقاط بصمتك…';
      statusEl.className = 'scan-status info';
      var desc = await captureLiveDescriptor();
      if (!desc) { statusEl.textContent = 'لم يتم التقاط وجه واضح — حاول مرة أخرى'; statusEl.className = 'scan-status bad'; btn.disabled = false; return; }
      statusEl.textContent = 'تم التقاط بصمتك… جاري المطابقة مع الأسر المسجلة';
      statusEl.className = 'scan-status info';
      var members = await call(function () { return DB.listMembersWithDescriptors(); });
      var match = findBestMatch(desc, members);
      if (!match) {
        stopCamera();
        app.innerHTML = headerHtml() + modeBanner() +
          '<div class="card" style="text-align:center"><div class="success-check">🙁</div>' +
          '<h3>وجهك غير مسجل لدينا</h3>' +
          '<p class="note">لم نجد بصمة وجهك في أي ملف أسري مسجل. للتسجيل أول مرة توجه إلى الاستقبال في أقرب وحدة صحية أو مركز طب أسرة أو مستشفى ومعك الرقم القومي، وسيتم تسجيل أسرتك وبصمة وجهك.</p>' +
          '<div style="margin-top:16px"><button class="btn btn-primary" id="btn-back-home" style="width:auto">رجوع للرئيسية</button></div></div>';
        el('btn-back-home').onclick = goHome;
        return;
      }
      scoreEl.style.display = '';
      scoreEl.textContent = 'درجة التطابق: ' + match.distance.toFixed(2) + ' (أقل من 0.6 = تطابق مؤكد)';
      var family = await call(function () { return DB.getFamilyById(match.member.family_id); });
      var famMembers = await call(function () { return DB.listMembersByFamily(match.member.family_id); });
      // قوائم الأعضاء لا تحمل البصمة نفسها — نعلّم فقط من لديه بصمة مسجلة
      // (نعيد استخدام نتيجة المطابقة بدل تحميل نفس القائمة مرة تانية)
      var withDescIds = {};
      members.forEach(function (m) { withDescIds[m.id] = true; });
      famMembers.forEach(function (m) { m.has_face = !!withDescIds[m.id]; });
      stopCamera();
      flow = { member: match.member, family: family, members: famMembers, patientId: null, facilityId: null, clinicId: null, date: null, slot: null, step: 1 };
      if (scanPurpose === 'mybookings') { screen = 'mybookings'; renderMyBookings(); }
      else { screen = 'family'; renderFamily(); }
    } catch (err) {
      statusEl.textContent = 'حدث خطأ أثناء المطابقة';
      statusEl.className = 'scan-status bad';
      showError(err.message);
      btn.disabled = false;
    }
  }

  // تأكيد الحجز: بصمتان متتاليتان من فيديو حي لنفس الوجه، ثم مطابقتهما بالشخص الذي بدأ الحجز
  async function doConfirmScan() {
    var statusEl = el('scan-status');
    var btn = el('btn-do-scan');
    try {
      statusEl.textContent = 'البصمة الأولى… ابقَ ثابتًا وانظر للكاميرا';
      statusEl.className = 'scan-status info';
      var d1 = await captureLiveDescriptor();
      if (!d1) { statusEl.textContent = 'لم يتم التقاط وجه واضح — حاول مرة أخرى'; statusEl.className = 'scan-status bad'; btn.disabled = false; return; }
      await new Promise(function (res) { setTimeout(res, 800); });
      statusEl.textContent = 'البصمة الثانية…';
      var d2 = await captureLiveDescriptor();
      if (!d2) { statusEl.textContent = 'لم يتم التقاط البصمة الثانية — حاول مرة أخرى'; statusEl.className = 'scan-status bad'; btn.disabled = false; return; }
      var liveDist = euclidean(d1, d2);
      if (liveDist > CONFIRM_SELF_THRESHOLD) {
        statusEl.textContent = 'البصمتان غير متطابقتين — تأكد أنك أنت أمام الكاميرا وحاول مرة أخرى';
        statusEl.className = 'scan-status bad';
        btn.disabled = false;
        return;
      }
      var members = await call(function () { return DB.listMembersWithDescriptors(); });
      var match = findBestMatch(d2, members);
      if (!match || match.member.id !== flow.member.id) {
        stopCamera();
        app.innerHTML = headerHtml() + modeBanner() +
          '<div class="card" style="text-align:center"><div class="success-check">⛔</div>' +
          '<h3>تعذر تأكيد هويتك</h3>' +
          '<p class="note">الوجه أمام الكاميرا الآن ليس هو نفس الشخص الذي بدأ الحجز. لا يمكن إتمام الحجز إلا ببصمة وجه صاحب الحجز نفسه.</p>' +
          '<div style="margin-top:16px"><button class="btn btn-primary" id="btn-back-home" style="width:auto">رجوع للرئيسية</button></div></div>';
        el('btn-back-home').onclick = goHome;
        return;
      }
      stopCamera();
      await finalizeBooking();
    } catch (err) {
      statusEl.textContent = 'حدث خطأ أثناء التأكيد';
      statusEl.className = 'scan-status bad';
      showError(err.message);
      btn.disabled = false;
    }
  }

  /* ---------------- Family file + booking wizard ---------------- */
  function memberById(id) {
    for (var i = 0; i < flow.members.length; i++) if (flow.members[i].id === id) return flow.members[i];
    return null;
  }
  function renderFamily() {
    stopCamera();
    screen = 'family';
    var bookable = bookableMembers();
    var h = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card"><h3>أهلًا بك، ' + esc(flow.member.full_name) + ' 👋</h3>' +
      '<p class="note">تم التعرف عليك بنجاح. هذا هو ملفك الأسري (رب الأسرة: ' + esc(flow.family ? flow.family.head_name : '—') + ' — الرقم القومي لرب الأسرة: <span dir="ltr">' + esc(flow.family ? flow.family.head_national_id : '—') + '</span>)</p>' +
      '<h4>أفراد الأسرة</h4>';
    flow.members.forEach(function (m) {
      var canBook = bookable.some(function (b) { return b.id === m.id; });
      h += '<button class="member-pick' + (flow.patientId === m.id ? ' selected' : '') + '" data-member="' + m.id + '"' + (canBook ? '' : ' disabled style="opacity:.55;cursor:not-allowed"') + '>' +
        '<b>' + esc(m.full_name) + (m.id === flow.member.id ? ' (أنت)' : '') + '</b>' +
        '<span>' + esc(m.relation) + ' • الرقم القومي: <span dir="ltr">' + esc(m.national_id) + '</span>' +
        (m.has_face ? ' • بصمة الوجه مسجلة ✓' : ' • بصمة الوجه غير مسجلة') +
        (canBook ? '' : ' • الحجز لهذا الفرد يتم بواسطة رب الأسرة') + '</span></button>';
    });
    h += '<p class="note">' + (isHead(flow.member)
      ? 'بصفتك رب الأسرة يمكنك الحجز لنفسك أو لأي فرد من الأسرة.'
      : 'يمكنك الحجز لنفسك فقط — الحجز لأي فرد آخر من الأسرة يتم بواسطة رب الأسرة.') + '</p>' +
      '<div class="flex-row" style="margin-top:12px">' +
      '<button class="btn btn-primary" id="btn-to-wizard" style="width:auto" ' + (flow.patientId ? '' : 'disabled') + '>متابعة الحجز ←</button>' +
      '<button class="btn btn-ghost" id="btn-mybookings2">حجوزاتي</button>' +
      '<button class="btn btn-ghost" id="btn-exit-family">خروج</button>' +
      '</div></div>';
    app.innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('[data-member]'), function (b) {
      b.onclick = function () {
        if (b.disabled) return;
        flow.patientId = b.getAttribute('data-member');
        flow.step = 1;
        renderFamily();
      };
    });
    el('btn-to-wizard').onclick = function () { screen = 'wizard'; renderWizard(); };
    el('btn-mybookings2').onclick = function () { screen = 'mybookings'; renderMyBookings(); };
    el('btn-exit-family').onclick = goHome;
    var lb = el('btn-logout');
    if (lb) lb.onclick = doLogout;
  }

  function stepsHtml() {
    var steps = ['المريض', 'المنشأة', 'العيادة', 'اليوم', 'الموعد', 'مراجعة'];
    var h = '<div class="steps">';
    steps.forEach(function (s, i) {
      var n = i + 1;
      h += '<div class="step' + (flow.step === n ? ' active' : flow.step > n ? ' done' : '') + '">' + n + ' — ' + s + '</div>';
    });
    return h + '</div>';
  }

  async function renderWizard() {
    stopCamera();
    screen = 'wizard';
    var data;
    try {
      var facilities = await call(function () { return DB.listFacilities(); });
      var clinics = flow.facilityId ? await call(function () { return DB.listClinicsByFacility(flow.facilityId); }) : [];
      var availability = await getAvailability(flow.facilityId, flow.clinicId, flow.date);
      data = { facilities: facilities, clinics: clinics, availability: availability };
    } catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تحميل البيانات: ' + esc(err.message) + '</div>';
      return;
    }
    var patient = memberById(flow.patientId);
    var facility = null, clinic = null;
    data.facilities.forEach(function (f) { if (f.id === flow.facilityId) facility = f; });
    data.clinics.forEach(function (c) { if (c.id === flow.clinicId) clinic = c; });

    var h = headerHtml() + modeBanner() + kioskBanner() + '<div class="card">' + stepsHtml() +
      '<h3>حجز خدمة طبية — ' + esc(patient ? patient.full_name : '') + '</h3>' +
      '<div class="form-error" id="form-error"></div>';

    if (flow.step === 1) {
      h += '<p class="note" style="margin-bottom:10px">المريض: <b>' + esc(patient.full_name) + '</b> (' + esc(patient.relation) + ')</p>' +
        '<button class="btn btn-primary" id="btn-step-next" style="width:auto">متابعة ← اختيار المنشأة</button>';
    } else if (flow.step === 2) {
      if (!data.facilities.length) h += '<div class="empty">لا توجد منشآت مسجلة بعد — أضفها من حساب موظف الاستقبال أولًا</div>';
      else {
        h += '<div class="form-group"><label>اختر المنشأة (وحدة صحية / مركز طب أسرة / مستشفى)</label><select id="wz-facility">' +
          '<option value="">— اختر —</option>' +
          data.facilities.map(function (f) {
            return '<option value="' + f.id + '"' + (flow.facilityId === f.id ? ' selected' : '') + '>' + esc(f.name) + ' — ' + esc(f.type) + '</option>';
          }).join('') + '</select></div>' +
          '<button class="btn btn-primary" id="btn-step-next" style="width:auto">متابعة ← اختيار العيادة</button>';
      }
    } else if (flow.step === 3) {
      if (!data.clinics.length) h += '<div class="empty">لا توجد عيادات مسجلة في هذه المنشأة بعد</div>';
      else {
        h += '<div class="form-group"><label>اختر العيادة في ' + esc(facility.name) + '</label><select id="wz-clinic">' +
          '<option value="">— اختر —</option>' +
          data.clinics.map(function (c) {
            return '<option value="' + c.id + '"' + (flow.clinicId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
          }).join('') + '</select></div>' +
          '<button class="btn btn-primary" id="btn-step-next" style="width:auto">متابعة ← اختيار اليوم</button>';
      }
    } else if (flow.step === 4) {
      var days = data.availability.days;
      h += '<p class="note" style="margin-bottom:10px">' + (data.availability.source === 'local' ? 'الأيام الـ 14 التالية (الجمعة إجازة)' : 'الأيام المتاحة حسب مواعيد سيستم الرعاية') + '</p><div class="date-grid">' +
        days.map(function (d) {
          return '<button class="date-btn' + (flow.date === d ? ' selected' : '') + '" data-date="' + d + '">' + esc(dateLabel(d)) + '<small>' + esc(d) + '</small></button>';
        }).join('') + '</div>' +
        '<div style="margin-top:14px"><button class="btn btn-primary" id="btn-step-next" style="width:auto">متابعة ← اختيار الموعد</button></div>';
    } else if (flow.step === 5) {
      var taken = data.availability.taken;
      h += '<p class="note" style="margin-bottom:10px">المواعيد المتاحة في ' + esc(facility.name) + ' — ' + esc(clinic.name) + ' — يوم ' + esc(dateLabel(flow.date)) + (data.availability.source === 'local' ? ' (من 9 صباحًا حتى 2 ظهرًا)' : ' (حسب مواعيد سيستم الرعاية)') + '</p><div class="slot-grid">' +
        data.availability.slots.map(function (s) {
          var isTaken = !!taken[s];
          return '<button class="slot' + (flow.slot === s ? ' selected' : '') + '" data-slot="' + s + '"' + (isTaken ? ' disabled' : '') + '>' + s + (isTaken ? ' ✕' : '') + '</button>';
        }).join('') + '</div>' +
        '<div style="margin-top:14px"><button class="btn btn-primary" id="btn-step-next" style="width:auto">مراجعة الحجز ←</button></div>';
    } else if (flow.step === 6) {
      h += '<div class="summary">' +
        '<div><span>المريض</span><b>' + esc(patient.full_name) + ' (' + esc(patient.relation) + ')</b></div>' +
        '<div><span>حجز بواسطة</span><b>' + esc(flow.member.full_name) + '</b></div>' +
        '<div><span>المنشأة</span><b>' + esc(facility.name) + ' — ' + esc(facility.type) + '</b></div>' +
        '<div><span>العيادة</span><b>' + esc(clinic.name) + '</b></div>' +
        '<div><span>اليوم</span><b>' + esc(dateLabel(flow.date)) + ' — ' + esc(flow.date) + '</b></div>' +
        '<div><span>الموعد</span><b>' + esc(flow.slot) + '</b></div>' +
        '</div>' +
        '<p class="note" style="margin:12px 0">بالضغط على «تأكيد ببصمة الوجه» سيُفتح الكاميرا لمسح وجهك مرة ثانية للتأكد أنك أنت صاحب الحجز.</p>' +
        '<button class="btn btn-primary" id="btn-confirm-face" style="width:auto">تأكيد ببصمة الوجه 📷</button>';
    }
    h += '<div style="margin-top:14px" class="flex-row">' +
      (flow.step > 1 ? '<button class="btn btn-ghost" id="btn-step-back">← رجوع</button>' : '') +
      '<button class="btn btn-ghost" id="btn-cancel-flow">إلغاء الحجز</button>' +
      '</div></div>';
    app.innerHTML = h;

    var back = el('btn-step-back');
    if (back) back.onclick = function () { flow.step--; renderWizard(); };
    el('btn-cancel-flow').onclick = goHome;
    var lb = el('btn-logout');
    if (lb) lb.onclick = doLogout;

    if (flow.step === 2) {
      el('btn-step-next').onclick = function () {
        var v = el('wz-facility').value;
        if (!v) { showError('اختر المنشأة أولًا'); return; }
        if (v !== flow.facilityId) { flow.clinicId = null; flow.slot = null; }
        flow.facilityId = v; flow.step = 3; renderWizard();
      };
    } else if (flow.step === 3) {
      el('btn-step-next').onclick = function () {
        var v = el('wz-clinic').value;
        if (!v) { showError('اختر العيادة أولًا'); return; }
        if (v !== flow.clinicId) { flow.slot = null; }
        flow.clinicId = v; flow.step = 4; renderWizard();
      };
    } else if (flow.step === 4) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-date]'), function (b) {
        b.onclick = function () {
          flow.date = b.getAttribute('data-date');
          flow.slot = null;
          renderWizard();
        };
      });
      el('btn-step-next').onclick = function () {
        if (!flow.date) { showError('اختر اليوم أولًا'); return; }
        flow.step = 5; renderWizard();
      };
    } else if (flow.step === 5) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-slot]'), function (b) {
        b.onclick = function () {
          flow.slot = b.getAttribute('data-slot');
          renderWizard();
        };
      });
      el('btn-step-next').onclick = function () {
        if (!flow.slot) { showError('اختر الموعد أولًا'); return; }
        flow.step = 6; renderWizard();
      };
    } else if (flow.step === 1) {
      el('btn-step-next').onclick = function () { flow.step = 2; renderWizard(); };
    } else if (flow.step === 6) {
      el('btn-confirm-face').onclick = function () { startScan('confirm'); };
    }
  }

  async function nextBookingNumber() {
    var year = new Date().getFullYear();
    var count = await call(function () { return DB.countBookingsByYear(year); });
    return 'LX-' + year + '-' + String(count + 1).padStart(4, '0');
  }

  async function finalizeBooking() {
    // إعادة التحقق أن الموعد ما زال متاحًا قبل التثبيت (من نفس مصدر المواعيد — سيستم الرعاية بعد الربط)
    var availability = await getAvailability(flow.facilityId, flow.clinicId, flow.date);
    var clash = !!availability.taken[flow.slot];
    if (clash) {
      app.innerHTML = headerHtml() + modeBanner() +
        '<div class="card" style="text-align:center"><h3>عذرًا، الموعد لم يعد متاحًا</h3>' +
        '<p class="note">تم حجز هذا الموعد من شخص آخر أثناء إتمام حجزك. اختر موعدًا آخر.</p>' +
        '<div style="margin-top:16px"><button class="btn btn-primary" id="btn-retry" style="width:auto">اختيار موعد آخر</button></div></div>';
      el('btn-retry').onclick = function () { flow.step = 5; flow.slot = null; renderWizard(); };
      return;
    }
    var num = await nextBookingNumber();
    var booking = await call(function () {
      return DB.createBooking({
        member_id: flow.patientId, booked_by_member_id: flow.member.id,
        facility_id: flow.facilityId, clinic_id: flow.clinicId,
        date: flow.date, time_slot: flow.slot,
        status: 'confirmed', booking_number: num
      });
    });
    // إرسال الحجز لسيستم الرعاية — حاليًا غير مفعّل (بانتظار موافقة الـ IT) ولا يؤثر على تأكيد الحجز.
    pushBookingToExternalSystem(booking);
    screen = 'success';
    var patient = memberById(flow.patientId);
    var facilities = await call(function () { return DB.listFacilities(); });
    var facility = null, clinicName = '';
    facilities.forEach(function (f) { if (f.id === flow.facilityId) facility = f; });
    var clinics = await call(function () { return DB.listClinicsByFacility(flow.facilityId); });
    clinics.forEach(function (c) { if (c.id === flow.clinicId) clinicName = c.name; });
    app.innerHTML = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card" style="text-align:center"><div class="success-check">✅</div>' +
      '<h3>تم تأكيد حجزك بنجاح</h3>' +
      '<p class="note">رقم الحجز — احتفظ به واحضره معك يوم الكشف</p>' +
      '<div class="booking-number">' + esc(booking.booking_number) + '</div>' +
      '<div class="summary" style="text-align:right">' +
      '<div><span>المريض</span><b>' + esc(patient.full_name) + '</b></div>' +
      '<div><span>المنشأة</span><b>' + esc(facility ? facility.name : '') + '</b></div>' +
      '<div><span>العيادة</span><b>' + esc(clinicName) + '</b></div>' +
      '<div><span>اليوم</span><b>' + esc(dateLabel(flow.date)) + '</b></div>' +
      '<div><span>الموعد</span><b>' + esc(flow.slot) + '</b></div>' +
      '<div><span>الربط مع سيستم الرعاية</span><b>بانتظار موافقة الـ IT</b></div>' +
      '</div>' +
      '<div style="margin-top:16px" class="flex-row">' +
      '<button class="btn btn-primary" id="btn-done" style="width:auto">تم — رجوع للرئيسية</button>' +
      (kiosk ? '<button class="btn btn-ghost" id="btn-next-patient">حجز جديد لمريض آخر</button>' : '') +
      '</div></div>';
    el('btn-done').onclick = goHome;
    var nx = el('btn-next-patient');
    if (nx) nx.onclick = function () { resetFlow(); startScan('identify'); };
  }

  /* ---------------- My bookings (citizen) ---------------- */
  async function renderMyBookings() {
    stopCamera();
    screen = 'mybookings';
    var data;
    try {
      var all = await call(function () { return DB.listBookings(); });
      var facilities = await call(function () { return DB.listFacilities(); });
      var clinics = await call(function () { return DB.listClinics(); });
      var members = await call(function () { return DB.listMembers(); });
      data = { all: all, facilities: facilities, clinics: clinics, members: members };
    } catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تحميل الحجوزات: ' + esc(err.message) + '</div>';
      return;
    }
    function facName(id) { for (var i = 0; i < data.facilities.length; i++) if (data.facilities[i].id === id) return data.facilities[i].name; return '—'; }
    function clinicName(id) { for (var i = 0; i < data.clinics.length; i++) if (data.clinics[i].id === id) return data.clinics[i].name; return '—'; }
    function memName(id) { for (var i = 0; i < data.members.length; i++) if (data.members[i].id === id) return data.members[i].full_name; return '—'; }
    // قاعدة العرض (تصحيح أحمد 2026-12-03): رب الأسرة يرى حجوزات الأسرة
    // كلها، وأي فرد آخر يرى حجوزاته هو فقط (حيث هو المريض).
    var isHeadUser = isHead(flow.member);
    var famIds = {};
    flow.members.forEach(function (m) { famIds[m.id] = true; });
    var mine = data.all.filter(function (b) {
      if (b.status === 'cancelled') return false;
      if (isHeadUser) return !!famIds[b.member_id];
      return b.member_id === flow.member.id;
    });
    var h = headerHtml() + modeBanner() + kioskBanner() +
      '<div class="card"><h3>حجوزات ' + esc(flow.member.full_name) + '</h3>';
    if (!mine.length) h += '<div class="empty">لا توجد حجوزات سارية</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>رقم الحجز</th><th>المريض</th><th>المنشأة</th><th>العيادة</th><th>اليوم</th><th>الموعد</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>';
      mine.forEach(function (b) {
        h += '<tr><td dir="ltr" style="text-align:left"><b>' + esc(b.booking_number) + '</b></td>' +
          '<td>' + esc(memName(b.member_id)) + '</td>' +
          '<td>' + esc(facName(b.facility_id)) + '</td>' +
          '<td>' + esc(clinicName(b.clinic_id)) + '</td>' +
          '<td>' + esc(dateLabel(b.date)) + '</td>' +
          '<td>' + esc(b.time_slot) + '</td>' +
          '<td><span class="badge ' + b.status + '">' + STATUS_LABEL[b.status] + '</span></td>' +
          '<td>' + (b.status === 'confirmed' ? '<button class="btn btn-danger btn-sm" data-cancel="' + b.id + '">إلغاء</button>' : '—') + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '<div style="margin-top:14px"><button class="btn btn-ghost" id="btn-back-home2">رجوع للرئيسية</button></div></div>';
    app.innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('[data-cancel]'), function (b) {
      b.onclick = async function () {
        if (!window.confirm('إلغاء هذا الحجز نهائيًا؟')) return;
        try {
          await call(function () { return DB.updateBooking(b.getAttribute('data-cancel'), { status: 'cancelled' }); });
          renderMyBookings();
        } catch (err) { alert('حدث خطأ: ' + err.message); }
      };
    });
    el('btn-back-home2').onclick = goHome;
    var lb = el('btn-logout');
    if (lb) lb.onclick = doLogout;
  }

  /* ---------------- Staff auth ---------------- */
  function renderStaffLogin() {
    document.body.classList.add('auth-page');
    stopCamera();
    screen = 'staff-login';
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<div class="auth-logos"><img class="logo logo-eha" src="' + EHA_LOGO_URL + '" alt="شعار الهيئة العامة للرعاية الصحية"><span class="logo-divider"></span><img class="logo logo-uhia" src="' + LOGO_URL + '" alt="شعار الهيئة العامة للتأمين الصحي الشامل"></div>' +
      '<h2>تسجيل دخول الموظفين</h2>' +
      '<p class="sub">نظام الحجز ببصمة الوجه — فرع الأقصر</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="login-user" type="text" autocomplete="username" placeholder="اكتب اسم المستخدم"></div>' +
      '<div class="form-group"><label>كلمة السر</label><input id="login-pass" type="password" autocomplete="current-password" placeholder="اكتب كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-login">دخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-forgot">نسيت اسم المستخدم أو كلمة السر؟</button></div>' +
      '<div style="margin-top:6px"><button class="link-btn" id="btn-back-home">رجوع للرئيسية (حجز المواطنين)</button></div>' +
      '</div>';
    el('btn-login').onclick = doStaffLogin;
    el('login-pass').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doStaffLogin(); });
    el('btn-forgot').onclick = renderResetAdmin;
    el('btn-back-home').onclick = function () { renderHome(); };
  }

  async function doStaffLogin() {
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
      storeSet('face_booking_session', JSON.stringify({ userId: user.id }));
      renderStaff();
    } catch (err) {
      showError('حدث خطأ أثناء الدخول: ' + err.message);
      el('btn-login').disabled = false;
    }
  }

  function doLogout() {
    currentUser = null;
    storeDel('face_booking_session');
    renderHome();
  }

  function renderSetupAdmin() {
    document.body.classList.add('auth-page');
    stopCamera();
    screen = 'setup';
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<div class="auth-logos"><img class="logo logo-eha" src="' + EHA_LOGO_URL + '" alt="شعار الهيئة العامة للرعاية الصحية"><span class="logo-divider"></span><img class="logo logo-uhia" src="' + LOGO_URL + '" alt="شعار الهيئة العامة للتأمين الصحي الشامل"></div>' +
      '<h2>إنشاء حساب المدير العام</h2>' +
      '<p class="sub">أول مرة تفتح النظام — اعمل حسابك كمدير عام، وستدخل به دائمًا.<br>احفظ اسم المستخدم وكلمة السر في مكان آمن.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>الاسم بالكامل</label><input id="setup-name" type="text" placeholder="مثال: أحمد محمد حلبي محمود"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="setup-user" type="text" autocomplete="username" placeholder="مثال: ahmed.admin"></div>' +
      '<div class="form-group"><label>كلمة السر</label><input id="setup-pass" type="password" autocomplete="new-password" placeholder="كلمة سر قوية"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر</label><input id="setup-pass2" type="password" autocomplete="new-password" placeholder="أعد كتابة كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-setup">إنشاء الحساب والدخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-back-home">رجوع للرئيسية</button></div>' +
      '</div>';
    el('btn-back-home').onclick = function () { renderHome(); };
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
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'admin', display_name: name, facility_id: null });
        });
        currentUser = user;
        storeSet('face_booking_session', JSON.stringify({ userId: user.id }));
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-setup').disabled = false; }
    };
  }

  function renderResetAdmin() {
    document.body.classList.add('auth-page');
    stopCamera();
    screen = 'reset';
    app.innerHTML = headerHtml() + modeBanner() +
      '<div class="auth-box">' +
      '<div class="auth-logos"><img class="logo logo-eha" src="' + EHA_LOGO_URL + '" alt="شعار الهيئة العامة للرعاية الصحية"><span class="logo-divider"></span><img class="logo logo-uhia" src="' + LOGO_URL + '" alt="شعار الهيئة العامة للتأمين الصحي الشامل"></div>' +
      '<h2>استعادة حساب المدير العام</h2>' +
      '<p class="sub">سيتم تغيير اسم المستخدم وكلمة السر لحساب المدير العام فقط.<br>الأسر والمنشآت والحجوزات المسجلة لن تتأثر.</p>' +
      '<div class="form-error" id="form-error"></div>' +
      '<div class="form-group"><label>اسم مستخدم جديد</label><input id="reset-user" type="text" autocomplete="username" placeholder="اسم مستخدم جديد"></div>' +
      '<div class="form-group"><label>كلمة سر جديدة</label><input id="reset-pass" type="password" autocomplete="new-password" placeholder="كلمة سر جديدة"></div>' +
      '<div class="form-group"><label>تأكيد كلمة السر</label><input id="reset-pass2" type="password" autocomplete="new-password" placeholder="أعد كتابة كلمة السر"></div>' +
      '<button class="btn btn-primary" id="btn-reset">إعادة التعيين والدخول</button>' +
      '<div style="margin-top:12px"><button class="link-btn" id="btn-back-login">رجوع لتسجيل الدخول</button></div>' +
      '</div>';
    el('btn-back-login').onclick = renderStaffLogin;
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
        storeSet('face_booking_session', JSON.stringify({ userId: updated.id }));
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); el('btn-reset').disabled = false; }
    };
  }

  async function initStaff() {
    try {
      var admin = await call(function () { return DB.getAdmin(); });
      if (!admin) renderSetupAdmin();
      else renderStaffLogin();
    } catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تشغيل النظام: ' + esc(err.message) +
        '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
    }
  }

  /* ---------------- Staff main ---------------- */
  var enrollState = { family: null, members: [], capturingFor: 'new', capturedDescriptor: null };

  async function loadStaffData() {
    var facilities = await call(function () { return DB.listFacilities(); });
    var clinics = await call(function () { return DB.listClinics(); });
    var families = await call(function () { return DB.listFamilies(); });
    var members = await call(function () { return DB.listMembers(); });
    var bookings = await call(function () { return DB.listBookings(); });
    var users = currentUser.role === 'admin' ? await call(function () { return DB.listUsers(); }) : [];
    return { facilities: facilities, clinics: clinics, families: families, members: members, bookings: bookings, users: users };
  }
  function facNameOf(data, id) { for (var i = 0; i < data.facilities.length; i++) if (data.facilities[i].id === id) return data.facilities[i].name; return '—'; }
  function clinicNameOf(data, id) { for (var i = 0; i < data.clinics.length; i++) if (data.clinics[i].id === id) return data.clinics[i].name; return '—'; }
  function memNameOf(data, id) { for (var i = 0; i < data.members.length; i++) if (data.members[i].id === id) return data.members[i].full_name; return '—'; }
  function scopedBookings(data) {
    if (currentUser.role === 'admin') return data.bookings;
    return data.bookings.filter(function (b) { return b.facility_id === currentUser.facility_id; });
  }

  async function renderStaff() {
    document.body.classList.remove('auth-page');
    stopCamera();
    screen = 'staff';
    app.innerHTML = headerHtml() + modeBanner() + '<div class="loading">جاري تحميل البيانات…</div>';
    el('btn-logout').onclick = doLogout;
    var data;
    try { data = await loadStaffData(); }
    catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تحميل البيانات: ' + esc(err.message) +
        '<br>تأكد من تنفيذ ملف supabase-schema.sql في Supabase، وأن مفاتيح config.js صحيحة.</div>';
      el('btn-logout').onclick = doLogout;
      return;
    }
    var tabs = [];
    if (currentUser.role === 'admin') tabs = [['today', 'حجوزات اليوم'], ['enroll', 'تسجيل أسرة'], ['facilities', 'المنشآت والعيادات'], ['bookings', 'الحجوزات'], ['accounts', 'الحسابات'], ['account', 'حسابي']];
    else tabs = [['today', 'حجوزات اليوم'], ['enroll', 'تسجيل أسرة'], ['facilities', 'المنشآت والعيادات'], ['bookings', 'الحجوزات'], ['account', 'حسابي']];
    if (tabs.map(function (t) { return t[0]; }).indexOf(staffTab) === -1) staffTab = 'today';

    var html = headerHtml() + modeBanner() + '<div class="tabs">';
    tabs.forEach(function (t) {
      html += '<button class="tab' + (staffTab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div><div id="tab-content"></div>';
    app.innerHTML = html;
    el('btn-logout').onclick = doLogout;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.onclick = function () { staffTab = b.getAttribute('data-tab'); renderStaff(); };
    });
    var content = el('tab-content');
    if (staffTab === 'today') content.innerHTML = todayHtml(data);
    else if (staffTab === 'enroll') content.innerHTML = enrollHtml(data);
    else if (staffTab === 'facilities') content.innerHTML = facilitiesHtml(data);
    else if (staffTab === 'bookings') content.innerHTML = bookingsHtml(data);
    else if (staffTab === 'accounts') content.innerHTML = accountsHtml(data);
    else if (staffTab === 'account') content.innerHTML = myAccountHtml();
    bindStaffEvents(data, content);
  }

  function bookingsTableHtml(data, list, showActions) {
    if (!list.length) return '<div class="empty">لا توجد حجوزات</div>';
    var h = '<div class="table-wrap"><table><thead><tr><th>رقم الحجز</th><th>المريض</th><th>حجز بواسطة</th><th>المنشأة</th><th>العيادة</th><th>اليوم</th><th>الموعد</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>';
    list.forEach(function (b) {
      h += '<tr><td dir="ltr" style="text-align:left"><b>' + esc(b.booking_number) + '</b></td>' +
        '<td>' + esc(memNameOf(data, b.member_id)) + '</td>' +
        '<td>' + esc(memNameOf(data, b.booked_by_member_id)) + '</td>' +
        '<td>' + esc(facNameOf(data, b.facility_id)) + '</td>' +
        '<td>' + esc(clinicNameOf(data, b.clinic_id)) + '</td>' +
        '<td>' + esc(dateLabel(b.date)) + '</td>' +
        '<td>' + esc(b.time_slot) + '</td>' +
        '<td><span class="badge ' + b.status + '">' + STATUS_LABEL[b.status] + '</span></td>' +
        '<td><div class="row-actions">' +
        (showActions && b.status === 'confirmed' ? '<button class="btn btn-green btn-sm" data-act="done" data-id="' + b.id + '">تم ✓</button>' : '') +
        (showActions && b.status === 'confirmed' ? '<button class="btn btn-danger btn-sm" data-act="cancel-bk" data-id="' + b.id + '">إلغاء</button>' : '') +
        '</div></td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function todayHtml(data) {
    var today = todayStr();
    var list = scopedBookings(data).filter(function (b) { return b.date === today; });
    var confirmed = list.filter(function (b) { return b.status === 'confirmed'; }).length;
    var done = list.filter(function (b) { return b.status === 'completed'; }).length;
    var cancelled = list.filter(function (b) { return b.status === 'cancelled'; }).length;
    var h = '<div class="card"><h3>حجوزات اليوم — ' + esc(dateLabel(today)) + '</h3>' +
      (currentUser.role === 'reception' ? '<p class="note">منشأتك: <b>' + esc(facNameOf(data, currentUser.facility_id)) + '</b></p>' : '') +
      '<div class="stat-grid">' +
      '<div class="stat"><b>' + list.length + '</b><span>إجمالي حجوزات اليوم</span></div>' +
      '<div class="stat"><b>' + confirmed + '</b><span>مؤكدة (بانتظار الحضور)</span></div>' +
      '<div class="stat"><b>' + done + '</b><span>تمت</span></div>' +
      '<div class="stat"><b>' + cancelled + '</b><span>ملغاة</span></div>' +
      '</div></div>' +
      '<div class="card">' + bookingsTableHtml(data, list, true) + '</div>';
    return h;
  }

  function enrollHtml(data) {
    var f = enrollState.family;
    var h = '<div class="card"><h3>تسجيل أسرة جديدة / إضافة أفراد</h3><div class="form-error" id="form-error"></div>' +
      '<p class="note" style="margin-bottom:10px">ابحث بالرقم القومي لرب الأسرة (14 رقمًا). إن وُجدت الأسرة ستظهر أفرادها، وإن لم توجد أنشئها من هنا ثم أضف أفرادها وبصمات وجوههم بالكاميرا.</p>' +
      '<div class="flex-row"><div class="form-group"><label>الرقم القومي لرب الأسرة</label><input id="en-nid" type="text" inputmode="numeric" maxlength="14" placeholder="14 رقمًا" value="' + (f ? esc(f.head_national_id) : '') + '"></div>' +
      '<div class="form-group"><label>اسم رب الأسرة</label><input id="en-head" type="text" placeholder="اسم رب الأسرة بالكامل" value="' + (f ? esc(f.head_name) : '') + '"></div>' +
      '<div class="form-group"><label>رقم التليفون</label><input id="en-phone" type="tel" placeholder="01xxxxxxxxx" value="' + (f && f.phone ? esc(f.phone) : '') + '"></div></div>' +
      '<button class="btn btn-primary" id="btn-find-family" style="width:auto">بحث عن الأسرة / إنشاء أسرة جديدة</button></div>';
    if (f) {
      h += '<div class="card"><h3>أفراد الأسرة — ' + esc(f.head_name) + '</h3>';
      if (!enrollState.members.length) h += '<div class="empty">لا يوجد أفراد مسجلون في هذه الأسرة بعد — أضف أول فرد من النموذج بالأسفل</div>';
      else {
        h += '<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الصلة</th><th>الرقم القومي</th><th>تاريخ الميلاد</th><th>بصمة الوجه</th><th>إجراء</th></tr></thead><tbody>';
        enrollState.members.forEach(function (m) {
          h += '<tr><td>' + esc(m.full_name) + '</td><td>' + esc(m.relation) + '</td><td dir="ltr" style="text-align:left">' + esc(m.national_id) + '</td>' +
            '<td>' + esc(m.birthdate || '—') + '</td>' +
            '<td>' + (m.has_face ? '<span class="badge confirmed">مسجلة ✓</span>' : '<span class="badge cancelled">غير مسجلة</span>') + '</td>' +
            '<td><div class="row-actions">' +
            '<button class="btn btn-ghost btn-sm" data-capture-for="' + m.id + '">التقاط بصمة</button>' +
            '<button class="btn btn-danger btn-sm" data-act="del-member" data-id="' + m.id + '">حذف</button>' +
            '</div></td></tr>';
        });
        h += '</tbody></table></div>';
      }
      h += '<div style="margin-bottom:10px"><button class="btn btn-ghost" id="btn-head-only">👤 تسجيل رب الأسرة فقط (ملف فردي)</button> <span class="note">لشخص يعيش بمفرده — يملأ بيانات رب الأسرة تلقائيًا، وتلتقط بصمته وتحفظه كفرد واحد في الملف.</span></div>' +
        '<hr class="sep"><h4>إضافة فرد جديد للأسرة</h4>' +
        '<div class="flex-row"><div class="form-group"><label>اسم الفرد</label><input id="nm-name" type="text" placeholder="الاسم بالكامل"></div>' +
        '<div class="form-group"><label>الرقم القومي</label><input id="nm-nid" type="text" inputmode="numeric" maxlength="14" placeholder="14 رقمًا"></div></div>' +
        '<div class="flex-row"><div class="form-group"><label>الصلة برب الأسرة</label><select id="nm-relation">' +
        RELATIONS.map(function (r) { return '<option value="' + r + '">' + r + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-group"><label>تاريخ الميلاد</label><input id="nm-birth" type="date"></div></div>' +
        '<h4>بصمة وجه الفرد (إلزامية)</h4>' +
        '<div class="scan-wrap">' +
        '<div class="scan-frame" id="enroll-frame"><video id="enroll-cam" autoplay muted playsinline></video><canvas id="enroll-canvas"></canvas></div>' +
        '<div class="scan-status info" id="enroll-status">جاري تجهيز الكاميرا…</div>' +
        '<div class="face-score" id="enroll-score" style="display:none"></div>' +
        '<div class="flex-row" style="justify-content:center">' +
        '<button class="btn btn-primary" id="btn-capture-face" style="width:auto" disabled>التقاط بصمة الوجه 📷</button>' +
        '<label class="btn btn-ghost" style="cursor:pointer">رفع صورة بدلًا من الكاميرا<input type="file" id="enroll-photo" accept="image/*" style="display:none"></label>' +
        '</div>' +
        '<p class="scan-hint">الكاميرا أساسًا. رفع الصورة بديل عند الضرورة فقط (للتسجيل — لا يُستخدم أبدًا للتعرف أو تأكيد الحجز).</p>' +
        '</div>' +
        '<div style="margin-top:14px"><button class="btn btn-primary" id="btn-save-member" style="width:auto">حفظ الفرد في الأسرة</button>' +
        ' <button class="btn btn-ghost" id="btn-save-face-only" style="display:none">حفظ البصمة لهذا الفرد</button></div>' +
        '<p class="note" style="margin-top:10px">ملاحظة: رب الأسرة نفسه يجب أن يُضاف كفرد بصلة «رب الأسرة» مع بصمة وجهه حتى يستطيع الحجز.</p>' +
        '</div>';
    }
    return h;
  }

  function facilitiesHtml(data) {
    var isAdmin = currentUser.role === 'admin';
    var h = '';
    if (isAdmin) {
      h += '<div class="card"><h3>إضافة منشأة جديدة</h3><div class="form-error" id="form-error"></div>' +
        '<div class="flex-row"><div class="form-group"><label>اسم المنشأة</label><input id="nf-name" type="text" placeholder="مثال: وحدة طب أسرة الأقصر"></div>' +
        '<div class="form-group"><label>النوع</label><select id="nf-type">' +
        FACILITY_TYPES.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="flex-row"><div class="form-group"><label>العنوان</label><input id="nf-addr" type="text" placeholder="اختياري"></div>' +
        '<div class="form-group"><label>التليفون</label><input id="nf-phone" type="tel" placeholder="اختياري"></div></div>' +
        '<button class="btn btn-primary" id="btn-add-facility" style="width:auto">إضافة المنشأة</button></div>';
    }
    h += '<div class="card"><h3>المنشآت (' + data.facilities.length + ')</h3>';
    if (!data.facilities.length) h += '<div class="empty">لا توجد منشآت بعد — أضف أول منشأة من النموذج أعلاه</div>';
    else {
      data.facilities.forEach(function (fac) {
        var cls = data.clinics.filter(function (c) { return c.facility_id === fac.id; });
        var canAddClinic = isAdmin || currentUser.facility_id === fac.id;
        h += '<div class="card" style="background:#f8fafc"><b>' + esc(fac.name) + '</b> — ' + esc(fac.type) +
          (fac.address ? ' • ' + esc(fac.address) : '') +
          (isAdmin ? ' <button class="btn btn-danger btn-sm" data-act="del-facility" data-id="' + fac.id + '" style="float:left">حذف المنشأة</button>' : '') +
          '<div style="margin-top:8px"><span class="note">العيادات (' + cls.length + '): ' +
          (cls.length ? cls.map(function (c) {
            return esc(c.name) + (isAdmin ? ' <a href="#" data-act="del-clinic" data-id="' + c.id + '" style="color:var(--red)">✕</a>' : '');
          }).join('، ') : 'لا توجد عيادات بعد') + '</span></div>';
        if (canAddClinic) {
          h += '<div class="flex-row" style="margin-top:8px"><div class="form-group"><input id="nc-name-' + fac.id + '" type="text" placeholder="اسم عيادة جديدة (مثال: طب أسرة)"></div>' +
            '<button class="btn btn-ghost btn-sm" data-act="add-clinic" data-id="' + fac.id + '">إضافة عيادة</button></div>';
        }
        h += '</div>';
      });
    }
    return h + '</div>';
  }

  function bookingsHtml(data) {
    var list = scopedBookings(data);
    var h = '<div class="card"><h3>الحجوزات</h3>' +
      (currentUser.role === 'reception' ? '<p class="note">منشأتك: <b>' + esc(facNameOf(data, currentUser.facility_id)) + '</b></p>' : '') +
      '<div class="flex-row" style="margin-bottom:12px">' +
      '<div class="form-group" style="margin-bottom:0"><input id="bk-search" type="text" placeholder="ابحث برقم الحجز (LX-2026-0001) أو الرقم القومي"></div>' +
      '<button class="btn btn-primary" id="btn-search-bk" style="width:auto">بحث</button>' +
      '<button class="btn btn-ghost" id="btn-all-bk">عرض الكل</button>' +
      '</div><div id="bk-results">' + bookingsTableHtml(data, list, true) + '</div></div>';
    return h;
  }

  function accountsHtml(data) {
    var h = '<div class="card"><h3>إضافة موظف استقبال</h3><div class="form-error" id="form-error"></div>' +
      '<div class="flex-row"><div class="form-group"><label>الاسم بالكامل</label><input id="nu-name" type="text" placeholder="اسم الموظف"></div>' +
      '<div class="form-group"><label>اسم المستخدم</label><input id="nu-user" type="text" placeholder="مثال: reception.luxor1"></div></div>' +
      '<div class="flex-row"><div class="form-group"><label>كلمة السر</label><input id="nu-pass" type="password" placeholder="6 أحرف على الأقل"></div>' +
      '<div class="form-group"><label>المنشأة</label><select id="nu-facility"><option value="">— بدون منشأة محددة —</option>' +
      data.facilities.map(function (f) { return '<option value="' + f.id + '">' + esc(f.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<button class="btn btn-primary" id="btn-add-user" style="width:auto">إضافة الموظف</button></div>';
    h += '<div class="card"><h3>حسابات الدخول (' + data.users.length + ')</h3>';
    if (!data.users.length) h += '<div class="empty">لا توجد حسابات بعد</div>';
    else {
      h += '<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>المنشأة</th><th>إجراء</th></tr></thead><tbody>';
      data.users.forEach(function (u) {
        h += '<tr><td>' + esc(u.display_name) + '</td><td dir="ltr" style="text-align:left">' + esc(u.username) + '</td>' +
          '<td><span class="badge ' + u.role + '">' + ROLE_LABEL[u.role] + '</span></td><td>' + esc(u.facility_id ? facNameOf(data, u.facility_id) : 'كل النظام') + '</td>' +
          '<td><div class="row-actions">' +
          '<button class="btn btn-ghost btn-sm" data-act="edit-user" data-id="' + u.id + '" data-username="' + esc(u.username) + '">تعديل بيانات الدخول</button>' +
          (u.id !== currentUser.id ? '<button class="btn btn-danger btn-sm" data-act="del-user" data-id="' + u.id + '">حذف</button>' : '') +
          '</div></td></tr>';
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

  /* ----- Staff tab events ----- */
  function bindStaffEvents(data, content) {
    Array.prototype.forEach.call(content.querySelectorAll('[data-act]'), function (btn) {
      btn.onclick = async function (ev) {
        if (ev) ev.preventDefault();
        var act = btn.getAttribute('data-act'), id = btn.getAttribute('data-id');
        try {
          if (act === 'done' || act === 'cancel-bk') {
            if (act === 'cancel-bk' && !window.confirm('إلغاء هذا الحجز؟')) return;
            await call(function () {
              return DB.updateBooking(id, { status: act === 'done' ? 'completed' : 'cancelled' });
            });
            renderStaff();
          } else if (act === 'del-member') {
            if (!window.confirm('حذف هذا الفرد من الأسرة؟ سيتم حذف حجوزاته أيضًا.')) return;
            await call(function () { return DB.deleteMember(id); });
            enrollState.members = enrollState.members.filter(function (m) { return m.id !== id; });
            renderStaff();
          } else if (act === 'del-facility') {
            if (!window.confirm('حذف هذه المنشأة مع عياداتها وحجوزاتها؟ لا يمكن التراجع.')) return;
            await call(function () { return DB.deleteFacility(id); });
            renderStaff();
          } else if (act === 'del-clinic') {
            if (!window.confirm('حذف هذه العيادة مع حجوزاتها؟')) return;
            await call(function () { return DB.deleteClinic(id); });
            renderStaff();
          } else if (act === 'add-clinic') {
            var input = el('nc-name-' + id);
            var name = input ? input.value.trim() : '';
            if (!name) { alert('اكتب اسم العيادة'); return; }
            await call(function () { return DB.createClinic({ facility_id: id, name: name }); });
            renderStaff();
          } else if (act === 'del-user') {
            if (!window.confirm('حذف حساب هذا الموظف نهائيًا؟')) return;
            await call(function () { return DB.deleteUser(id); });
            renderStaff();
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
            renderStaff();
          }
        } catch (err) { alert('حدث خطأ: ' + err.message); }
      };
    });

    // --- تسجيل أسرة: بحث / إنشاء ---
    var bFind = el('btn-find-family');
    if (bFind) bFind.onclick = async function () {
      var nid = el('en-nid').value.trim();
      var head = el('en-head').value.trim();
      var phone = el('en-phone').value.trim();
      if (!validNationalId(nid)) { showError('الرقم القومي لرب الأسرة يجب أن يكون 14 رقمًا'); return; }
      bFind.disabled = true;
      try {
        var fam = await call(function () { return DB.getFamilyByHeadNationalId(nid); });
        if (!fam) {
          if (!head) { showError('هذه أسرة جديدة — اكتب اسم رب الأسرة لإنشائها'); bFind.disabled = false; return; }
          fam = await call(function () {
            return DB.createFamily({ head_national_id: nid, head_name: head, phone: phone || null });
          });
        }
        enrollState.family = fam;
        enrollState.capturingFor = 'new';
        enrollState.capturedDescriptor = null;
        enrollState.members = await call(function () { return DB.listMembersByFamily(fam.id); });
        var wd = await call(function () { return DB.listMembersWithDescriptors(); });
        var wdIds = {};
        wd.forEach(function (m) { wdIds[m.id] = true; });
        enrollState.members.forEach(function (m) { m.has_face = !!wdIds[m.id]; });
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bFind.disabled = false; }
    };

    // --- تسجيل أسرة: اختيار فرد لالتقاط بصمته ---
    Array.prototype.forEach.call(content.querySelectorAll('[data-capture-for]'), function (b) {
      b.onclick = function () {
        enrollState.capturingFor = b.getAttribute('data-capture-for');
        enrollState.capturedDescriptor = null;
        var saveOnly = el('btn-save-face-only');
        if (saveOnly) saveOnly.style.display = '';
        var st = el('enroll-status');
        if (st) { st.textContent = 'سيتم التقاط بصمة هذا الفرد — ضع وجهه أمام الكاميرا'; st.className = 'scan-status info'; }
        var sc = el('enroll-score');
        if (sc) sc.style.display = 'none';
      };
    });

    // --- تسجيل أسرة: كاميرا التقاط البصمة ---
    var camEl = el('enroll-cam');
    if (camEl) {
      var capBtn = el('btn-capture-face');
      var statusEl = el('enroll-status');
      var scoreEl = el('enroll-score');
      statusEl.textContent = 'بيفتح الكاميرا وبيحمّل نماذج التعرف (أول مرة بس)…';
      openCameraWithModels(camEl, el('enroll-canvas'), function (det) {
        if (det) {
          statusEl.textContent = 'وجه مكتشف ✓ — اضغط «التقاط بصمة الوجه»';
          statusEl.className = 'scan-status ok';
          capBtn.disabled = false;
        } else {
          statusEl.textContent = 'ابحث عن وجه… ضع الوجه داخل الإطار';
          statusEl.className = 'scan-status info';
          capBtn.disabled = true;
        }
      }, statusEl, function () {
        statusEl.textContent = 'الكاميرا جاهزة — ضع الوجه داخل الإطار';
        statusEl.className = 'scan-status info';
      }, function (err) {
        statusEl.textContent = 'تعذر تشغيل الكاميرا أو تحميل النماذج';
        statusEl.className = 'scan-status bad';
        showError(err.message + ' — تأكد من السماح بالكاميرا وأن الموقع يُفتح عبر HTTPS.');
      });
      capBtn.onclick = async function () {
        statusEl.textContent = 'جاري التقاط البصمة…';
        statusEl.className = 'scan-status info';
        var desc = await captureLiveDescriptor();
        if (!desc) { statusEl.textContent = 'لم يتم التقاط وجه واضح — حاول مرة أخرى'; statusEl.className = 'scan-status bad'; return; }
        enrollState.capturedDescriptor = desc;
        statusEl.textContent = 'تم التقاط بصمة الوجه ✓';
        statusEl.className = 'scan-status ok';
        scoreEl.style.display = '';
        scoreEl.textContent = 'بصمة رقمية من 128 رقمًا جاهزة للحفظ';
      };
      var photoInput = el('enroll-photo');
      if (photoInput) photoInput.onchange = function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        var img = new Image();
        img.onload = async function () {
          try {
            statusEl.textContent = 'جاري تحليل الصورة…';
            var desc = await descriptorFromImage(img);
            if (!desc) { statusEl.textContent = 'لم يتم العثور على وجه واضح في الصورة'; statusEl.className = 'scan-status bad'; return; }
            enrollState.capturedDescriptor = desc;
            statusEl.textContent = 'تم التقاط بصمة الوجه من الصورة ✓';
            statusEl.className = 'scan-status ok';
            scoreEl.style.display = '';
            scoreEl.textContent = 'بصمة رقمية من 128 رقمًا جاهزة للحفظ';
          } catch (err) { statusEl.textContent = 'تعذر تحليل الصورة: ' + err.message; statusEl.className = 'scan-status bad'; }
          try { URL.revokeObjectURL(img.src); } catch (e) {}
        };
        img.onerror = function () { statusEl.textContent = 'تعذر قراءة الصورة'; statusEl.className = 'scan-status bad'; };
        img.src = URL.createObjectURL(file);
      };
    }

    // --- تسجيل أسرة: ملف فردي (رب الأسرة فقط) ---
    var bHeadOnly = el('btn-head-only');
    if (bHeadOnly) bHeadOnly.onclick = function () {
      var f = enrollState.family;
      if (!f) return;
      var already = enrollState.members.some(function (m) { return m.national_id === f.head_national_id; });
      if (already) { showError('رب الأسرة مسجل بالفعل في هذه الأسرة'); return; }
      var nameEl = el('nm-name'), nidEl = el('nm-nid'), relEl = el('nm-relation'), birthEl = el('nm-birth');
      if (nameEl) nameEl.value = f.head_name || '';
      if (nidEl) nidEl.value = f.head_national_id || '';
      if (relEl) relEl.value = 'رب الأسرة';
      if (birthEl) { var bd = birthdateFromNationalId(f.head_national_id); if (bd) birthEl.value = bd; }
      enrollState.capturingFor = 'new';
      enrollState.capturedDescriptor = null;
      var st = el('enroll-status');
      if (st) { st.textContent = 'تم تعبئة بيانات رب الأسرة — التقط بصمة وجهه بالكاميرا ثم اضغط «حفظ الفرد في الأسرة»'; st.className = 'scan-status info'; }
      var frame = el('enroll-frame');
      if (frame && frame.scrollIntoView) frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    // --- تسجيل أسرة: تاريخ الميلاد تلقائيًا من الرقم القومي ---
    var nidInput = el('nm-nid');
    if (nidInput) nidInput.addEventListener('input', function () {
      var v = nidInput.value.trim();
      var birthEl = el('nm-birth');
      if (birthEl && !birthEl.value && validNationalId(v)) {
        var bd = birthdateFromNationalId(v);
        if (bd) birthEl.value = bd;
      }
    });

    // --- تسجيل أسرة: حفظ فرد جديد ---
    var bSaveMember = el('btn-save-member');
    if (bSaveMember) bSaveMember.onclick = async function () {
      var name = el('nm-name').value.trim();
      var nid = el('nm-nid').value.trim();
      var rel = el('nm-relation').value;
      var birth = el('nm-birth').value || null;
      if (!name || !validNationalId(nid)) { showError('اكتب اسم الفرد ورقمًا قوميًا صحيحًا (14 رقمًا)'); return; }
      if (enrollState.capturingFor !== 'new') { showError('أنت تلتقط بصمة فرد موجود — اضغط «حفظ البصمة لهذا الفرد» بدلًا من إضافة فرد جديد'); return; }
      if (!enrollState.capturedDescriptor) { showError('التقط بصمة وجه الفرد أولًا بالكاميرا (أو ارفع صورة)'); return; }
      bSaveMember.disabled = true;
      try {
        var ex = await call(function () { return DB.getMemberByNationalId(nid); });
        if (ex) { showError('هذا الرقم القومي مسجل بالفعل باسم: ' + ex.full_name); bSaveMember.disabled = false; return; }
        var member = await call(function () {
          return DB.createMember({
            family_id: enrollState.family.id, national_id: nid, full_name: name,
            relation: rel, birthdate: birth, face_descriptor: enrollState.capturedDescriptor
          });
        });
        enrollState.members.push(member);
        member.has_face = true;
        enrollState.capturedDescriptor = null;
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bSaveMember.disabled = false; }
    };

    // --- تسجيل أسرة: حفظ بصمة لفرد موجود ---
    var bSaveFace = el('btn-save-face-only');
    if (bSaveFace) bSaveFace.onclick = async function () {
      if (!enrollState.capturedDescriptor) { showError('التقط بصمة الوجه أولًا'); return; }
      bSaveFace.disabled = true;
      try {
        var updated = await call(function () {
          return DB.updateMember(enrollState.capturingFor, { face_descriptor: enrollState.capturedDescriptor });
        });
        for (var i = 0; i < enrollState.members.length; i++) {
          if (enrollState.members[i].id === updated.id) { enrollState.members[i] = updated; enrollState.members[i].has_face = true; }
        }
        enrollState.capturingFor = 'new';
        enrollState.capturedDescriptor = null;
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bSaveFace.disabled = false; }
    };

    // --- منشآت: إضافة منشأة ---
    var bAddFac = el('btn-add-facility');
    if (bAddFac) bAddFac.onclick = async function () {
      var name = el('nf-name').value.trim();
      var type = el('nf-type').value;
      var addr = el('nf-addr').value.trim();
      var phone = el('nf-phone').value.trim();
      if (!name) { showError('اكتب اسم المنشأة'); return; }
      bAddFac.disabled = true;
      try {
        await call(function () {
          return DB.createFacility({ name: name, type: type, address: addr || null, phone: phone || null });
        });
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bAddFac.disabled = false; }
    };

    // --- حجوزات: بحث ---
    var bSearch = el('btn-search-bk');
    if (bSearch) bSearch.onclick = async function () {
      var q = el('bk-search').value.trim();
      if (!q) { renderStaff(); return; }
      bSearch.disabled = true;
      try {
        var list = scopedBookings(data);
        var found = null;
        if (/^LX-/i.test(q)) {
          found = await call(function () { return DB.getBookingByNumber(q.toUpperCase()); });
          list = found ? [found] : [];
          if (currentUser.role === 'reception' && found && found.facility_id !== currentUser.facility_id) list = [];
        } else if (validNationalId(q)) {
          var mem = await call(function () { return DB.getMemberByNationalId(q); });
          list = mem ? list.filter(function (b) { return b.member_id === mem.id || b.booked_by_member_id === mem.id; }) : [];
        } else {
          list = list.filter(function (b) { return (b.booking_number || '').toUpperCase().indexOf(q.toUpperCase()) !== -1; });
        }
        el('bk-results').innerHTML = bookingsTableHtml(data, list, true);
        bindStaffEvents(data, el('bk-results').parentNode);
      } catch (err) { alert('حدث خطأ: ' + err.message); }
      bSearch.disabled = false;
    };
    var bAll = el('btn-all-bk');
    if (bAll) bAll.onclick = function () { renderStaff(); };

    // --- حسابات: إضافة موظف استقبال ---
    var bAddUser = el('btn-add-user');
    if (bAddUser) bAddUser.onclick = async function () {
      var name = el('nu-name').value.trim();
      var u = el('nu-user').value.trim();
      var p = el('nu-pass').value;
      var fac = el('nu-facility').value || null;
      if (!name || !u || !p) { showError('املأ الاسم واسم المستخدم وكلمة السر'); return; }
      if (p.length < 6) { showError('كلمة السر 6 أحرف على الأقل'); return; }
      bAddUser.disabled = true;
      try {
        var ex = await call(function () { return DB.getUserByUsername(u); });
        if (ex) { showError('اسم المستخدم مستخدم بالفعل'); bAddUser.disabled = false; return; }
        var salt = randomSalt();
        await call(function () {
          return DB.createUser({ username: u, password_hash: hashPassword(p, salt), salt: salt, role: 'reception', display_name: name, facility_id: fac });
        });
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bAddUser.disabled = false; }
    };

    // --- حسابي: تغيير كلمة السر ---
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
        renderStaff();
      } catch (err) { showError('حدث خطأ: ' + err.message); bChangePass.disabled = false; }
    };
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    try {
      var saved = storeGet('face_booking_session');
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          var me = await call(function () { return DB.getUserById(parsed.userId); });
          if (me) { currentUser = me; renderStaff(); return; }
        } catch (e) { storeDel('face_booking_session'); }
      }
      renderHome();
    } catch (err) {
      app.innerHTML = headerHtml() + '<div class="banner error">تعذر تشغيل النظام: ' + esc(err.message) +
        '<br>إذا كنت تستخدم Supabase، تأكد من تنفيذ ملف supabase-schema.sql ومن صحة مفاتيح config.js.</div>';
    }
  }
  init();
})();
