/* ============================================================
   منصة حجز العيادات الخارجية — مستشفيات قنا الجامعية  v1
   موقع ثابت + Supabase (REST) — جداول qena_
   ============================================================ */
"use strict";
const CFG = window.QENA_CONFIG || {};
const SB = CFG.SUPABASE_URL, KEY = CFG.SUPABASE_ANON_KEY;
const LOGO_B64 = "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Xz34NUJ+3R4jG3GGuz+grU/aU8aNp3hm38I2cxW41A+bc4PIhU8L/wACYfpXqZVjI4LAV676Sl9/Q5c8yqebZzgsLHZ0oX8lq2/uPn3x54tu/Gvjm91y6JCSNsgi7RxDhVH4c/U1zNLk+tJX5/VqyqzdSbu3qz9ww9CGHpxo0laMVZLyQUUUVmbBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQBs+E/EV34R8caV4nsLWzurrTblLqKG9hEsLspyA6nqK+tNa+Mn7I3xslj1z4seA/EHhTxQyAXV9oJ3R3DY5YlfvfVkz7mvjLoeKMn1oA+z9H+OX7LHwMgudW+CXgbXfEPi14Wit9U144SDcME5JyB6hVBPTIr5K8W+Kdb8a+NtT8V+JL1rzVNSna4uJmGMsewHYAYAHYACsbJ9aSgAooooAKKKKACiiigAooooAKKKKACiiigAooooAUda+rfhN8Uv2WfhR4X0bxnF4M8S638SLG0G6O4YfZFusYMiFmwo98EjsM18o5x0pcmgDo/H3jfW/iP8SNX8a+IpRJqOp3BnkC52xjoqKOyqoCj2Fc3RRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAC5r1T4AeNR4R+LVtBcy7NP1UfYp8nCgk/Ix+jY/AmvKqfHI0UiyRsVZSGDDqCO9b4avKhVjVjunc4sxwNPH4WphavwzTX9eh9I+GJUg/bh8TzTOscaLdM7McBVCgk/lXjHxJ8Vv4y+Jeqa3uYwPJ5VuD2iXhf8fxqObxxqsvijVtf3Bb3U7VraWQdg6qrke5Cn865ckGuvE4/2lH2MduZy+/Y83LslWHxKxU9ZKnCC+V7/fp9wlFFFeae+FFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAf/Z";
const DAY_NAMES = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const CLINIC_ICONS = ["🩺","❤️","🦴","🔪","🤰","🧒","👁️","👂","🧴","🧠","💧","🦷","🏥","💉","🩻","🧪"];
const $app = document.getElementById("app");

let state = {
  view: "public",            // public | lookup | auth | admin
  clinics: [], loaded: false, loadError: false,
  selClinic: null, selDate: null, dates: [], remaining: {},
  visitType: "كشف", confirmation: null, lookupResults: null,
  admin: null, tab: "today", bookings: [], admins: [],
  filters: { date: "", clinic: "", status: "", q: "" },
  report: { from: "", to: "", rows: null },
  busy: false
};
try { state.admin = JSON.parse(localStorage.getItem("qena_admin") || "null"); } catch(e) {}

/* ---------- helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate());
const todayIso = () => iso(new Date());
function fmtDate(isoStr){
  const d = new Date(isoStr + "T00:00:00");
  return DAY_NAMES[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth()+1) + "/" + d.getFullYear();
}
function toast(msg){
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3400);
}
async function api(path, opts = {}){
  const res = await fetch(SB + "/rest/v1/" + path, {
    method: opts.method || "GET",
    headers: {
      "apikey": KEY, "Authorization": "Bearer " + KEY,
      "Content-Type": "application/json",
      ...(opts.prefer ? { "Prefer": opts.prefer } : {})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch(e) {}
  if (!res.ok) {
    const err = new Error((data && (data.message || data.hint)) || ("HTTP " + res.status));
    err.status = res.status; err.data = data; throw err;
  }
  return data;
}
const isMissingTable = e => e && (e.status === 404 || (e.data && e.data.code === "PGRST205") || /does not exist|Could not find the table/i.test(e.message || ""));
async function sha256(str){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,"0")).join("");
}
const randSalt = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2,"0")).join("");
const validNationalId = v => /^[23]\d{13}$/.test(v);
const validPhone = v => /^01[0125]\d{8}$/.test(v);
const clinicName = id => (state.clinics.find(c => c.id === id) || {}).name || "—";
const statusBadge = s => s === "حضر" ? '<span class="badge b-came">حضر</span>'
  : s === "ملغي" ? '<span class="badge b-cancel">ملغي</span>'
  : '<span class="badge b-book">محجوز</span>';

/* ---------- data ---------- */
async function loadClinics(){
  state.clinics = await api("qena_clinics?select=*&order=sort.asc,created_at.asc");
  state.loaded = true;
}
async function remainingFor(clinic, dateIso){
  const rows = await api("qena_bookings?select=id&clinic_id=eq." + clinic.id +
    "&booking_date=eq." + dateIso + "&status=neq.ملغي");
  return Math.max(0, clinic.daily_capacity - rows.length);
}
function nextDates(clinic){
  const out = [], d = new Date(); d.setHours(0,0,0,0);
  for (let i = 0; i < 14 && out.length < 14; i++){
    const cur = new Date(d); cur.setDate(d.getDate() + i);
    if ((clinic.days || []).includes(cur.getDay())) out.push(iso(cur));
  }
  return out;
}

/* ---------- shell ---------- */
function shell(inner){
  const adminBtn = state.admin
    ? '<button class="btn btn-ghost btn-sm" onclick="goAdmin()">لوحة المسئول</button>'
    : '<button class="btn btn-ghost btn-sm" onclick="goAuth()">دخول المسئول</button>';
  $app.innerHTML = `
  <header class="topbar"><div class="wrap topbar-in">
    <div class="logo-tile">✚</div>
    <div class="brand" onclick="goHome()" style="cursor:pointer"><b>مبادرة الحوكمة الإلكترونية</b><span>لمستشفيات قنا الجامعية</span></div>
    <div class="spacer"></div>
    <button class="btn btn-ghost btn-sm" onclick="goHome()">الخدمات</button>
    <button class="btn btn-ghost btn-sm" onclick="goPublic()">احجز موعدك</button>
    <button class="btn btn-ghost btn-sm" onclick="goLookup()">متابعة حجز</button>
    ${adminBtn}
  </div></header>
  <main class="wrap" style="flex:1">${inner}</main>
  <footer><div class="foot-strip">
    <div class="by">من تطوير شركة</div>
    <img src="data:image/jpeg;base64,${LOGO_B64}" alt="MindSketch Agency">
  </div></footer>`;
}
function setupErrorView(){
  shell(`<div class="card auth-box" style="text-align:center">
    <div style="font-size:52px">🛠️</div>
    <h2 style="color:var(--deep);font-weight:900;margin:10px 0">النظام لسه بيتم تجهيزه</h2>
    <p style="color:var(--muted);font-weight:700;line-height:1.9">
      مبادرة الحوكمة الإلكترونية لمستشفيات قنا الجامعية في مرحلة الإعداد حاليًا،
      وستكون متاحة للحجز قريبًا إن شاء الله.</p>
    <button class="btn btn-primary" style="margin-top:18px" onclick="location.reload()">إعادة المحاولة</button>
  </div>`);
}


/* ---------- home panels (same panels as the hospitals' page) ---------- */
window.goHome = () => { state.view = "home"; renderHome(); window.scrollTo(0,0); };
const PANELS = [
  {icon:"📋", title:"تسجيل مريض جديد", action:"goPublic()", sub:"بدء التسجيل"},
  {icon:"🧑‍⚕️", title:"مريض سابق", action:"goLookup()", sub:"متابعة حجزك"},
  {icon:"🔐", title:"الدخول إلى التطبيقات", action:"goAuth()", sub:"لمقدمي الخدمة"},
  {icon:"❤️", title:"مركز صحتك", action:"goInfo('sehtek')", sub:"خدمات صحية"},
  {icon:"🌙", title:"العيادات المسائية", action:"goPublic()", sub:"حجز العيادات المسائية"},
  {icon:"🏥", title:"الزيارات", action:"goInfo('visits')", sub:"زيارات المرضى"},
  {icon:"❓", title:"الأسئلة الشائعة", action:"goInfo('faq')", sub:"إجابات سريعة"},
  {icon:"💬", title:"الشكاوى و المقترحات", action:"goInfo('complaints')", sub:"رأيك يهمنا"},
  {icon:"🎓", title:"التأمين الطبي لطلاب جامعة جنوب الوادى الأهلية", action:"goInfo('insurance')", sub:"التأمين الطبي"},
];
function renderHome(){
  if (state.loadError) return setupErrorView();
  const cards = PANELS.map(p => `
    <button class="panel-card" onclick="${p.action}">
      <div class="panel-ic">${p.icon}</div>
      <h3>${p.title}</h3>
      <div class="panel-sub">${p.sub}</div>
    </button>`).join("");
  shell(`
  <section class="gov-hero">
    <h1>مبادرة الحوكمة الإلكترونية لمستشفيات قنا الجامعية</h1>
    <p>احجز موعدك في العيادات الخارجية إلكترونيًا وتابع حجزك برقمك القومي</p>
  </section>
  <div class="panels-grid">${cards}</div>
  <div style="text-align:center;margin:30px 0 6px">
    <a class="btn btn-map" target="_blank" rel="noopener"
       href="https://www.google.com/maps/search/?api=1&query=%D9%85%D8%B3%D8%AA%D8%B4%D9%81%D9%89+%D9%82%D9%86%D8%A7+%D8%A7%D9%84%D8%AC%D8%A7%D9%85%D8%B9%D9%8A+%D8%A7%D9%84%D8%B9%D9%8A%D8%A7%D8%AF%D8%A7%D8%AA+%D8%A7%D9%84%D8%AE%D8%A7%D8%B1%D8%AC%D9%8A%D8%A9">
      📍 عرض عنوان العيادات الخارجية بمستشفى قنا الجامعى على خرائط جوجل</a>
  </div>
  <nav class="gov-links">
    <button onclick="goInfo('privacy')">سياسة الخصوصية</button><span>|</span>
    <button onclick="goInfo('access')">إمكانية الوصول</button><span>|</span>
    <button onclick="goInfo('faq')">الأسئلة الشائعة</button><span>|</span>
    <button onclick="goInfo('status')">حالة الخدمات الإلكترونية</button><span>|</span>
    <button onclick="goInfo('complaints')">الشكاوى و المقترحات</button>
  </nav>
  <p class="gov-copy">© جميع الحقوق محفوظة - مستشفيات قنا الجامعية</p>`);
}
const INFO_PAGES = {
  sehtek:{t:"مركز صحتك", b:"خدمة مركز صحتك بمستشفيات قنا الجامعية. سيتم ربط هذه الخدمة إلكترونيًا ضمن مبادرة الحوكمة الإلكترونية، وستظهر هنا فور اعتماد الربط مع أنظمة المستشفى."},
  visits:{t:"الزيارات", b:"خدمة زيارات المرضى بمستشفيات قنا الجامعية. سيتم تفعيل طلبات الزيارة إلكترونيًا فور اعتماد الربط مع أنظمة المستشفى."},
  complaints:{t:"الشكاوى و المقترحات", b:"رأيك يهمنا لتحسين الخدمة. سيتم تفعيل استقبال الشكاوى والمقترحات إلكترونيًا فور اعتماد الربط مع أنظمة المستشفى، وستصل كل شكوى للإدارة المختصة برقم متابعة."},
  privacy:{t:"سياسة الخصوصية", b:"بيانات المريض (الاسم والرقم القومي ورقم الموبايل) تُستخدم فقط لإتمام الحجز ومتابعته داخل مستشفيات قنا الجامعية، ولا تُشارك مع أي جهة خارجية."},
  access:{t:"إمكانية الوصول", b:"المنصة مصممة لتعمل على الموبايل والكمبيوتر، بخط عربي واضح وأزرار كبيرة، لتسهيل الاستخدام على جميع المرضى."},
  status:{t:"حالة الخدمات الإلكترونية", b:"خدمة حجز العيادات الخارجية تعمل إلكترونيًا. باقي الخدمات (مركز صحتك، الزيارات، الشكاوى والمقترحات) في مرحلة الربط مع أنظمة المستشفى."},
  insurance:{t:"التأمين الطبي لطلاب جامعة جنوب الوادى الأهلية", b:"خدمة التأمين الطبي لطلاب جامعة جنوب الوادي الأهلية بمستشفيات قنا الجامعية. سيتم تفعيلها إلكترونيًا فور اعتماد الربط مع أنظمة المستشفى والجامعة."},
  faq:{t:"الأسئلة الشائعة", b:"إزاي أحجز؟ من «تسجيل مريض جديد» اختر العيادة واليوم وسجّل بياناتك وهيظهر رقم دورك. إزاي أتابع حجزي؟ من «مريض سابق» برقمك القومي ورقم موبايلك. أقدر ألغي؟ أيوه، من صفحة متابعة الحجز قبل يوم الموعد."},
};
window.goInfo = key => {
  const p = INFO_PAGES[key]; if (!p) return goHome();
  state.view = "info";
  shell(`<div class="card auth-box" style="max-width:680px;text-align:center">
    <h2 style="color:var(--deep);font-weight:900;margin-bottom:14px">${p.t}</h2>
    <p style="color:var(--muted);font-weight:700;line-height:2">${p.b}</p>
    <button class="btn btn-primary" style="margin-top:20px" onclick="goHome()">رجوع للخدمات</button>
  </div>`);
  window.scrollTo(0,0);
};

/* ---------- public booking ---------- */
window.goPublic = () => { state.view = "public"; state.confirmation = null; renderPublic(); window.scrollTo(0,0); };
window.goLookup = () => { state.view = "lookup"; state.lookupResults = null; renderLookup(); window.scrollTo(0,0); };

function renderPublic(){
  if (state.loadError) return setupErrorView();
  const active = state.clinics.filter(c => c.active);
  let body = `
  <section class="hero">
    <h1>احجز موعدك في العيادات الخارجية بمستشفيات قنا الجامعية</h1>
    <p>اختر العيادة واليوم المناسب، وسجّل بياناتك في أقل من دقيقة،
       وهيظهر لك رقم دورك على طول — من غير وقوف في طوابير.</p>
    <div class="cta">
      <a class="btn btn-white" href="#clinics">ابدأ الحجز</a>
      <button class="btn btn-outline-w" onclick="goLookup()">عندي حجز، عايز أتابعه</button>
    </div>
  </section>
  <h2 class="sec-title" id="clinics">اختر العيادة</h2>
  <p class="sec-sub">الخطوة الأولى: اختر التخصص اللي محتاجه</p>`;
  if (!active.length) {
    body += `<div class="card empty"><span class="big">🏥</span>لا توجد عيادات متاحة للحجز حاليًا.</div>`;
  } else {
    body += `<div class="grid clinics-grid">` + active.map((c, i) => `
      <button class="clinic-card" onclick="pickClinic('${c.id}')">
        <div class="ic">${CLINIC_ICONS[i % CLINIC_ICONS.length]}</div>
        <h3>${esc(c.name)}</h3>
        ${c.doctor_name ? `<div class="doc">${esc(c.doctor_name)}</div>` : ""}
        <div class="days">أيام العمل: ${(c.days||[]).slice().sort((a,b)=>((a+1)%7)-((b+1)%7)).map(d=>DAY_NAMES[d]).join("، ")}</div>
      </button>`).join("") + `</div>`;
  }
  if (state.selClinic) body += bookingSection();
  shell(body);
  if (state.selClinic) document.getElementById("booking-sec")?.scrollIntoView({behavior:"smooth"});
}
function bookingSection(){
  const c = state.selClinic;
  const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const todayIso = new Date().toISOString().slice(0,10);
  const tmr = new Date(); tmr.setDate(tmr.getDate()+1);
  const tmrIso = tmr.toISOString().slice(0,10);
  const dateCards = state.dates.map(d => {
    const left = state.remaining[d];
    const dt = new Date(d + "T00:00:00");
    const full = left !== undefined && left <= 0;
    const tag = d===todayIso ? "النهارده" : d===tmrIso ? "بكره" : "";
    const cap = c.capacity || 50;
    const pct = left===undefined ? 0 : Math.max(0, Math.min(100, Math.round(left/cap*100)));
    return `<button class="day-card ${state.selDate===d?"sel":""} ${full?"full":""}" ${full?"disabled":""} onclick="pickDate('${d}')">
      ${tag?`<span class="day-tag">${tag}</span>`:""}
      <span class="day-dow">${DAY_NAMES[dt.getDay()]}</span>
      <span class="day-num">${dt.getDate()}</span>
      <span class="day-mon">${MONTHS[dt.getMonth()]} ${dt.getFullYear()}</span>
      <span class="day-bar"><i style="width:${pct}%"></i></span>
      <span class="day-left">${left===undefined?"جاري التحقق…":full?"اكتمل العدد":"متبقي "+left+" مكان"}</span>
      ${state.selDate===d?'<span class="day-check">✓</span>':""}
    </button>`;
  }).join("");
  return `
  <div id="booking-sec">
    <div class="steps">
      <span class="step-chip on">1 · العيادة: ${esc(c.name)}</span>
      <span class="step-chip ${state.selDate?"on":""}">2 · اختيار اليوم</span>
      <span class="step-chip">3 · بيانات المريض</span>
    </div>
    <h2 class="sec-title">اختر يوم الحجز</h2>
    <p class="sec-sub">الأيام المتاحة خلال الأسبوعين الجايين حسب أيام عمل العيادة</p>
    <div class="days-strip">${dateCards || '<div class="empty">لا توجد أيام متاحة قريبًا.</div>'}</div>
    ${state.selDate ? `
    <h2 class="sec-title">بيانات المريض</h2>
    <p class="sec-sub">حجز في عيادة ${esc(c.name)} — ${fmtDate(state.selDate)}</p>
    <div class="card" style="max-width:760px">
      <div id="book-err"></div>
      <div class="form-grid">
        <div><label class="f">الاسم رباعي *</label>
          <input class="in" id="f-name" placeholder="مثال: أحمد محمد علي حسن" autocomplete="name"></div>
        <div><label class="f">الرقم القومي *</label>
          <input class="in" id="f-nid" inputmode="numeric" maxlength="14" placeholder="14 رقم">
          <div class="hint">الرقم القومي المكوّن من 14 رقمًا كما في البطاقة</div></div>
        <div><label class="f">رقم الموبايل *</label>
          <input class="in" id="f-phone" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx"></div>
        <div><label class="f">نوع الزيارة</label>
          <div class="seg">
            <button type="button" class="${state.visitType==="كشف"?"on":""}" onclick="setVisit('كشف')">كشف</button>
            <button type="button" class="${state.visitType==="متابعة"?"on":""}" onclick="setVisit('متابعة')">متابعة</button>
          </div></div>
      </div>
      <label class="f">ملاحظات (اختياري)</label>
      <input class="in" id="f-notes" placeholder="أي معلومة تحب توصلها للعيادة">
      <button class="btn btn-primary" id="book-btn" style="width:100%;margin-top:22px;padding:15px;font-size:17px" onclick="submitBooking()">
        تأكيد الحجز</button>
    </div>` : ""}
  </div>`;
}
window.pickClinic = async id => {
  state.selClinic = state.clinics.find(c => c.id === id);
  state.selDate = null; state.remaining = {};
  state.dates = nextDates(state.selClinic);
  renderPublic();
  for (const d of state.dates) {
    try { state.remaining[d] = await remainingFor(state.selClinic, d); }
    catch(e) { state.remaining[d] = undefined; }
    if (state.view === "public" && state.selClinic && state.selClinic.id === id) renderPublicSoft();
  }
};
function renderPublicSoft(){
  const y = window.scrollY; renderPublic(); window.scrollTo(0, y);
}
window.pickDate = d => { state.selDate = d; renderPublicSoft(); };
window.setVisit = v => { state.visitType = v; renderPublicSoft(); };

window.submitBooking = async () => {
  const name = document.getElementById("f-name").value.trim();
  const nid = document.getElementById("f-nid").value.trim();
  const phone = document.getElementById("f-phone").value.trim();
  const notes = document.getElementById("f-notes").value.trim();
  const errBox = document.getElementById("book-err");
  const fail = m => { errBox.innerHTML = `<div class="err">${m}</div>`; toast(m); errBox.scrollIntoView({behavior:"smooth", block:"center"}); };
  if (name.split(/\s+/).length < 3) return fail("من فضلك اكتب الاسم رباعيًا كما في البطاقة.");
  if (!validNationalId(nid)) return fail("الرقم القومي غير صحيح — لازم يكون 14 رقمًا ويبدأ بـ 2 أو 3.");
  if (!validPhone(phone)) return fail("رقم الموبايل غير صحيح — لازم يكون 11 رقمًا ويبدأ بـ 01.");
  const btn = document.getElementById("book-btn");
  btn.disabled = true; btn.textContent = "جاري تأكيد الحجز…";
  try {
    const c = state.selClinic, date = state.selDate;
    const left = await remainingFor(c, date);
    if (left <= 0) { btn.disabled = false; btn.textContent = "تأكيد الحجز"; return fail("للأسف اكتمل عدد الحجوزات في هذا اليوم، اختر يومًا آخر."); }
    const last = await api("qena_bookings?select=ticket_no&clinic_id=eq." + c.id +
      "&booking_date=eq." + date + "&order=ticket_no.desc&limit=1");
    const ticket = (last.length ? last[0].ticket_no : 0) + 1;
    const rows = await api("qena_bookings", {
      method: "POST", prefer: "return=representation",
      body: { clinic_id: c.id, patient_name: name, national_id: nid, phone,
              visit_type: state.visitType, booking_date: date, ticket_no: ticket,
              status: "محجوز", notes: notes || null }
    });
    state.confirmation = rows[0];
    renderConfirmation();
    window.scrollTo(0, 0);
  } catch(e) {
    btn.disabled = false; btn.textContent = "تأكيد الحجز";
    if (e.status === 409 || (e.data && e.data.code === "23505"))
      fail("عندك حجز مسجل بالفعل في نفس العيادة ونفس اليوم بهذا الرقم القومي. تقدر تتابع حجزك من «متابعة حجز».");
    else if (isMissingTable(e)) setupErrorView();
    else fail("حصلت مشكلة أثناء الحجز، حاول مرة تانية. (" + esc(e.message) + ")");
  }
};
function renderConfirmation(){
  const b = state.confirmation;
  shell(`
  <div style="padding:36px 0 10px;text-align:center">
    <div style="font-size:56px">✅</div>
    <h2 style="font-size:27px;font-weight:900;color:var(--deep)">تم تأكيد حجزك بنجاح</h2>
    <p style="color:var(--muted);font-weight:700;margin-top:6px">احتفظ برقم دورك، واعرضه عند الوصول للعيادة</p>
  </div>
  <div class="ticket">
    <div class="tlabel">رقم الدور</div>
    <div class="tno">${b.ticket_no}</div>
    <div style="margin-top:16px;text-align:start">
      <div class="kv"><span>العيادة</span><span>${esc(clinicName(b.clinic_id))}</span></div>
      <div class="kv"><span>اليوم</span><span>${fmtDate(b.booking_date)}</span></div>
      <div class="kv"><span>اسم المريض</span><span>${esc(b.patient_name)}</span></div>
      <div class="kv"><span>الرقم القومي</span><span dir="ltr">${esc(b.national_id)}</span></div>
      <div class="kv"><span>نوع الزيارة</span><span>${esc(b.visit_type)}</span></div>
      <div class="kv"><span>الحالة</span><span>${statusBadge(b.status)}</span></div>
    </div>
  </div>
  <div class="no-print" style="display:flex;gap:12px;justify-content:center;margin-top:24px;flex-wrap:wrap">
    <button class="btn btn-primary" onclick="window.print()">🖨️ طباعة الحجز</button>
    <button class="btn btn-ghost" onclick="goPublic()">حجز جديد</button>
  </div>`);
}

/* ---------- lookup ---------- */
function renderLookup(){
  const res = state.lookupResults;
  shell(`
  <h2 class="sec-title">متابعة حجز</h2>
  <p class="sec-sub">اكتب الرقم القومي ورقم الموبايل اللي حجزت بيهم</p>
  <div class="card" style="max-width:560px">
    <div id="lk-err"></div>
    <label class="f">الرقم القومي</label>
    <input class="in" id="lk-nid" inputmode="numeric" maxlength="14" placeholder="14 رقم">
    <label class="f">رقم الموبايل</label>
    <input class="in" id="lk-phone" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx">
    <button class="btn btn-primary" id="lk-btn" style="width:100%;margin-top:20px;padding:14px" onclick="doLookup()">عرض حجوزاتي</button>
  </div>
  <div id="lk-results" style="margin-top:22px;max-width:760px">
  ${res === null ? "" : !res.length
    ? `<div class="card empty"><span class="big">🔍</span>لا توجد حجوزات بهذه البيانات.</div>`
    : res.map(b => `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <b style="color:var(--deep);font-size:18px">عيادة ${esc(clinicName(b.clinic_id))}</b>
          ${statusBadge(b.status)}
        </div>
        <div style="margin-top:10px">
          <div class="kv"><span>رقم الدور</span><span>${b.ticket_no}</span></div>
          <div class="kv"><span>اليوم</span><span>${fmtDate(b.booking_date)}</span></div>
          <div class="kv"><span>اسم المريض</span><span>${esc(b.patient_name)}</span></div>
          <div class="kv"><span>نوع الزيارة</span><span>${esc(b.visit_type)}</span></div>
        </div>
        ${b.status === "محجوز" && b.booking_date >= todayIso() ? `
        <button class="btn btn-danger btn-sm no-print" style="margin-top:14px" onclick="cancelOwn('${b.id}')">إلغاء هذا الحجز</button>` : ""}
      </div>`).join("")}
  </div>`);
}
window.doLookup = async () => {
  const nid = document.getElementById("lk-nid").value.trim();
  const phone = document.getElementById("lk-phone").value.trim();
  const errBox = document.getElementById("lk-err");
  if (!validNationalId(nid) || !validPhone(phone)) {
    errBox.innerHTML = `<div class="err">تأكد من الرقم القومي (14 رقمًا) ورقم الموبايل (11 رقمًا).</div>`; return;
  }
  const btn = document.getElementById("lk-btn"); btn.disabled = true; btn.textContent = "جاري البحث…";
  try {
    state.lookupResults = await api("qena_bookings?select=*&national_id=eq." + nid +
      "&phone=eq." + phone + "&order=booking_date.desc");
    state._lk = { nid, phone };
    renderLookup();
  } catch(e) {
    btn.disabled = false; btn.textContent = "عرض حجوزاتي";
    if (isMissingTable(e)) setupErrorView();
    else errBox.innerHTML = `<div class="err">حصلت مشكلة، حاول مرة تانية.</div>`;
  }
};
window.cancelOwn = async id => {
  if (!confirm("متأكد إنك عايز تلغي الحجز ده؟")) return;
  try {
    await api("qena_bookings?id=eq." + id, { method: "PATCH", body: { status: "ملغي" } });
    toast("تم إلغاء الحجز");
    state.lookupResults = await api("qena_bookings?select=*&national_id=eq." + state._lk.nid +
      "&phone=eq." + state._lk.phone + "&order=booking_date.desc");
    renderLookup();
  } catch(e) { toast("حصلت مشكلة أثناء الإلغاء"); }
};

/* ---------- admin auth ---------- */
window.goAuth = async () => {
  if (state.admin) return goAdmin();
  state.view = "auth";
  shell(`<div class="card auth-box empty"><span class="big">⏳</span>جاري التحقق…</div>`);
  try {
    const admins = await api("qena_admins?select=id&limit=1");
    renderAuth(admins.length === 0);
  } catch(e) {
    if (isMissingTable(e)) setupErrorView();
    else renderAuth(false);
  }
};
function renderAuth(firstRun){
  shell(`
  <div class="card auth-box">
    <div style="text-align:center;font-size:46px">${firstRun ? "🛡️" : "🔐"}</div>
    <h2 style="text-align:center;color:var(--deep);font-weight:900;margin:8px 0 4px">
      ${firstRun ? "إنشاء حساب المسئول" : "دخول المسئول"}</h2>
    <p style="text-align:center;color:var(--muted);font-weight:700">
      ${firstRun ? "دي أول مرة — أنشئ حساب المسئول عن المنصة قبل مشاركة الرابط مع أي حد."
                 : "لوحة إدارة حجوزات العيادات الخارجية"}</p>
    <div id="auth-err"></div>
    ${firstRun ? `<label class="f">الاسم</label><input class="in" id="a-name" placeholder="اسم المسئول">` : ""}
    <label class="f">رقم الموبايل</label>
    <input class="in" id="a-phone" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx">
    <label class="f">كلمة السر</label>
    <input class="in" id="a-pass" type="password" placeholder="••••••••">
    ${firstRun ? `<label class="f">تأكيد كلمة السر</label><input class="in" id="a-pass2" type="password" placeholder="••••••••">` : ""}
    <button class="btn btn-primary" id="auth-btn" style="width:100%;margin-top:22px;padding:14px"
      onclick="${firstRun ? "createAdmin()" : "doLogin()"}">${firstRun ? "إنشاء الحساب والدخول" : "تسجيل الدخول"}</button>
  </div>`);
}
window.createAdmin = async () => {
  const name = document.getElementById("a-name").value.trim();
  const phone = document.getElementById("a-phone").value.trim();
  const pass = document.getElementById("a-pass").value;
  const pass2 = document.getElementById("a-pass2").value;
  const errBox = document.getElementById("auth-err");
  const fail = m => errBox.innerHTML = `<div class="err">${m}</div>`;
  if (name.length < 3) return fail("اكتب اسم المسئول.");
  if (!validPhone(phone)) return fail("رقم الموبايل غير صحيح.");
  if (pass.length < 6) return fail("كلمة السر لازم تكون 6 حروف على الأقل.");
  if (pass !== pass2) return fail("كلمتا السر غير متطابقتين.");
  const btn = document.getElementById("auth-btn"); btn.disabled = true;
  try {
    const existing = await api("qena_admins?select=id&limit=1");
    if (existing.length) return fail("تم إنشاء حساب المسئول بالفعل، سجّل دخولك.");
    const salt = randSalt();
    const rows = await api("qena_admins", { method: "POST", prefer: "return=representation",
      body: { name, phone, salt, pass_hash: await sha256(salt + pass), is_admin: true } });
    setAdmin(rows[0]); toast("أهلًا بيك يا " + name); goAdmin();
  } catch(e) { btn.disabled = false; fail("حصلت مشكلة: " + esc(e.message)); }
};
window.doLogin = async () => {
  const phone = document.getElementById("a-phone").value.trim();
  const pass = document.getElementById("a-pass").value;
  const errBox = document.getElementById("auth-err");
  const btn = document.getElementById("auth-btn"); btn.disabled = true;
  try {
    const rows = await api("qena_admins?select=*&phone=eq." + encodeURIComponent(phone) + "&limit=1");
    if (!rows.length || rows[0].pass_hash !== await sha256(rows[0].salt + pass)) {
      btn.disabled = false;
      errBox.innerHTML = `<div class="err">رقم الموبايل أو كلمة السر غير صحيحة.</div>`; return;
    }
    setAdmin(rows[0]); goAdmin();
  } catch(e) {
    btn.disabled = false;
    if (isMissingTable(e)) setupErrorView();
    else errBox.innerHTML = `<div class="err">حصلت مشكلة: ${esc(e.message)}</div>`;
  }
};
function setAdmin(a){
  state.admin = { id: a.id, name: a.name, phone: a.phone, is_admin: a.is_admin };
  localStorage.setItem("qena_admin", JSON.stringify(state.admin));
}
window.logout = () => {
  state.admin = null; localStorage.removeItem("qena_admin"); goPublic();
};

/* ---------- admin dashboard ---------- */
window.goAdmin = async () => {
  if (!state.admin) return goAuth();
  state.view = "admin";
  shell(`<div class="card auth-box empty"><span class="big">⏳</span>جاري تحميل لوحة المسئول…</div>`);
  try {
    await loadClinics();
    await loadAdminData();
    renderAdmin();
  } catch(e) {
    if (isMissingTable(e)) setupErrorView();
    else shell(`<div class="card auth-box"><div class="err">حصلت مشكلة في التحميل: ${esc(e.message)}</div>
      <button class="btn btn-primary" onclick="goAdmin()">إعادة المحاولة</button></div>`);
  }
};
async function loadAdminData(){
  const from = new Date(); from.setDate(from.getDate() - 30);
  const to = new Date(); to.setDate(to.getDate() + 14);
  state.bookings = await api("qena_bookings?select=*&booking_date=gte." + iso(from) +
    "&booking_date=lte." + iso(to) + "&order=booking_date.asc,ticket_no.asc&limit=5000");
  if (state.admin.is_admin)
    state.admins = await api("qena_admins?select=id,name,phone,is_admin,created_at&order=created_at.asc");
}
window.setTab = t => { state.tab = t; renderAdmin(); };
function renderAdmin(){
  const tabs = [
    ["today","📊","النهارده"], ["bookings","🎫","الحجوزات"],
    ["clinics","🏥","العيادات"], ["reports","📈","التقارير"]
  ];
  if (state.admin.is_admin) tabs.push(["accounts","👥","الحسابات"]);
  const side = `<aside class="side no-print">
    <div class="who"><b>${esc(state.admin.name)}</b>
      <span>${state.admin.is_admin ? "مسئول المنصة" : "استقبال"}</span></div>
    ${tabs.map(([k,ic,l]) => `<button class="${state.tab===k?"on":""}" onclick="setTab('${k}')">${ic} ${l}</button>`).join("")}
    <button onclick="goPublic()">🌐 صفحة الحجز</button>
    <button onclick="logout()">🚪 تسجيل الخروج</button>
  </aside>`;
  const content = { today: tabToday, bookings: tabBookings, clinics: tabClinics,
                    reports: tabReports, accounts: tabAccounts }[state.tab]();
  shell(`<div class="admin-layout">${side}<section>${content}</section></div>`);
}
function tabToday(){
  const t = todayIso();
  const todays = state.bookings.filter(b => b.booking_date === t && b.status !== "ملغي");
  const came = todays.filter(b => b.status === "حضر").length;
  const week = [];
  for (let i = 0; i < 7; i++){
    const d = new Date(); d.setDate(d.getDate() + i);
    week.push({ date: iso(d), n: state.bookings.filter(b => b.booking_date === iso(d) && b.status !== "ملغي").length });
  }
  const perClinic = state.clinics.map(c => ({
    c, n: todays.filter(b => b.clinic_id === c.id).length
  })).filter(x => x.n > 0 || x.c.active);
  return `
  <h2 class="sec-title" style="margin-top:0">حجوزات النهارده</h2>
  <p class="sec-sub">${fmtDate(t)}</p>
  <div class="grid tiles">
    <div class="tile"><div class="num">${todays.length}</div><div class="lbl">حجز النهارده</div></div>
    <div class="tile teal"><div class="num">${came}</div><div class="lbl">حضروا فعلًا</div></div>
    <div class="tile"><div class="num">${todays.length - came}</div><div class="lbl">لسه في الانتظار</div></div>
    <div class="tile"><div class="num">${state.clinics.filter(c=>c.active).length}</div><div class="lbl">عيادة مفعّلة</div></div>
  </div>
  <div class="card" style="margin-bottom:18px">
    <h3 style="color:var(--deep);font-weight:900;margin-bottom:12px">حجوزات النهارده لكل عيادة</h3>
    ${perClinic.length ? `<div class="tbl-wrap"><table class="tbl">
      <tr><th>العيادة</th><th>الحجوزات</th><th>السعة</th><th></th></tr>
      ${perClinic.map(({c,n}) => `<tr><td><b>${esc(c.name)}</b></td><td>${n}</td><td>${c.daily_capacity}</td>
        <td><button class="btn btn-ghost btn-sm" onclick="printDayList('${c.id}','${t}')">🖨️ كشف اليوم</button></td></tr>`).join("")}
    </table></div>` : `<div class="empty">لا توجد حجوزات النهارده.</div>`}
  </div>
  <div class="card">
    <h3 style="color:var(--deep);font-weight:900;margin-bottom:12px">الـ 7 أيام الجاية</h3>
    <div class="grid dates-grid">
      ${week.map(w => `<div class="date-card" style="cursor:default">
        <div class="dow">${DAY_NAMES[new Date(w.date+"T00:00:00").getDay()]}</div>
        <div class="dnum">${fmtDate(w.date).split(" ").slice(1).join(" ")}</div>
        <div class="left">${w.n} حجز</div></div>`).join("")}
    </div>
  </div>`;
}
function filteredBookings(){
  const f = state.filters;
  return state.bookings.filter(b =>
    (!f.date || b.booking_date === f.date) &&
    (!f.clinic || b.clinic_id === f.clinic) &&
    (!f.status || b.status === f.status) &&
    (!f.q || b.patient_name.includes(f.q) || b.national_id.includes(f.q) || b.phone.includes(f.q))
  ).slice().sort((a,b) => b.booking_date.localeCompare(a.booking_date) || a.ticket_no - b.ticket_no);
}
function tabBookings(){
  const f = state.filters, rows = filteredBookings();
  return `
  <h2 class="sec-title" style="margin-top:0">الحجوزات</h2>
  <p class="sec-sub">${rows.length} حجز مطابق للفلاتر</p>
  <div class="filters no-print">
    <input class="in" type="date" value="${f.date}" onchange="setFilter('date',this.value)">
    <select class="in" onchange="setFilter('clinic',this.value)">
      <option value="">كل العيادات</option>
      ${state.clinics.map(c => `<option value="${c.id}" ${f.clinic===c.id?"selected":""}>${esc(c.name)}</option>`).join("")}
    </select>
    <select class="in" onchange="setFilter('status',this.value)">
      <option value="">كل الحالات</option>
      ${["محجوز","حضر","ملغي"].map(s => `<option ${f.status===s?"selected":""}>${s}</option>`).join("")}
    </select>
    <input class="in" placeholder="بحث بالاسم أو الرقم القومي أو الموبايل" value="${esc(f.q)}"
      oninput="setFilter('q',this.value)">
    ${f.clinic && f.date ? `<button class="btn btn-ghost" onclick="printDayList('${f.clinic}','${f.date}')">🖨️ طباعة الكشف</button>` : ""}
  </div>
  <div class="card tbl-wrap" style="padding:8px 18px">
  ${rows.length ? `<table class="tbl">
    <tr><th>الدور</th><th>المريض</th><th>العيادة</th><th>اليوم</th><th>النوع</th><th>الموبايل</th><th>الحالة</th><th class="no-print">إجراءات</th></tr>
    ${rows.map(b => `<tr>
      <td><b>${b.ticket_no}</b></td>
      <td><b>${esc(b.patient_name)}</b><br><small style="color:var(--muted)" dir="ltr">${esc(b.national_id)}</small></td>
      <td>${esc(clinicName(b.clinic_id))}</td>
      <td style="white-space:nowrap">${fmtDate(b.booking_date)}</td>
      <td>${esc(b.visit_type)}</td>
      <td dir="ltr" style="text-align:end">${esc(b.phone)}</td>
      <td>${statusBadge(b.status)}</td>
      <td class="no-print"><div class="row-actions">
        ${b.status !== "حضر" ? `<button class="btn btn-ghost btn-sm" onclick="setStatus('${b.id}','حضر')">حضر ✓</button>` : ""}
        ${b.status !== "محجوز" ? `<button class="btn btn-ghost btn-sm" onclick="setStatus('${b.id}','محجوز')">محجوز</button>` : ""}
        ${b.status !== "ملغي" ? `<button class="btn btn-danger btn-sm" onclick="setStatus('${b.id}','ملغي')">إلغاء</button>` : ""}
      </div></td></tr>`).join("")}
  </table>` : `<div class="empty"><span class="big">🎫</span>لا توجد حجوزات مطابقة.</div>`}
  </div>`;
}
window.setFilter = (k, v) => { state.filters[k] = v; renderAdmin(); };
window.setStatus = async (id, status) => {
  try {
    await api("qena_bookings?id=eq." + id, { method: "PATCH", body: { status } });
    const b = state.bookings.find(x => x.id === id); if (b) b.status = status;
    toast("تم تحديث حالة الحجز: " + status); renderAdmin();
  } catch(e) { toast("حصلت مشكلة: " + e.message); }
};
window.printDayList = (clinicId, date) => {
  const rows = state.bookings
    .filter(b => b.clinic_id === clinicId && b.booking_date === date && b.status !== "ملغي")
    .sort((a,b) => a.ticket_no - b.ticket_no);
  const w = window.open("", "_blank");
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
    <title>كشف حجوزات ${esc(clinicName(clinicId))}</title>
    <style>body{font-family:'Cairo',sans-serif;padding:28px;color:#10344d}
    h1{font-size:21px}h2{font-size:16px;color:#0d9488}
    table{width:100%;border-collapse:collapse;margin-top:16px}
    th,td{border:1px solid #cbd5e1;padding:9px;text-align:right;font-size:14px}
    th{background:#eef6fb}</style></head><body>
    <h1>منصة حجز العيادات الخارجية — مستشفيات قنا الجامعية</h1>
    <h2>كشف حجوزات عيادة ${esc(clinicName(clinicId))} — ${fmtDate(date)} (${rows.length} حجز)</h2>
    <table><tr><th>الدور</th><th>اسم المريض</th><th>الرقم القومي</th><th>الموبايل</th><th>النوع</th><th>الحالة</th><th>توقيع الحضور</th></tr>
    ${rows.map(b => `<tr><td>${b.ticket_no}</td><td>${esc(b.patient_name)}</td><td dir="ltr">${esc(b.national_id)}</td>
      <td dir="ltr">${esc(b.phone)}</td><td>${esc(b.visit_type)}</td><td>${esc(b.status)}</td><td></td></tr>`).join("")}
    </table><script>window.print()<\/script></body></html>`);
  w.document.close();
};

/* ---------- clinics management ---------- */
function tabClinics(){
  return `
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
    <div><h2 class="sec-title" style="margin-top:0">العيادات</h2>
    <p class="sec-sub" style="margin-bottom:0">إضافة وتعديل العيادات وأيام عملها وسعتها اليومية</p></div>
    <button class="btn btn-primary" onclick="clinicForm()">➕ عيادة جديدة</button>
  </div>
  <div class="card tbl-wrap" style="padding:8px 18px;margin-top:18px">
    <table class="tbl">
      <tr><th>العيادة</th><th>الطبيب</th><th>أيام العمل</th><th>السعة اليومية</th><th>الحالة</th><th></th></tr>
      ${state.clinics.map(c => `<tr>
        <td><b>${esc(c.name)}</b></td>
        <td>${esc(c.doctor_name || "—")}</td>
        <td>${(c.days||[]).slice().sort((a,b)=>((a+1)%7)-((b+1)%7)).map(d=>DAY_NAMES[d]).join("، ")}</td>
        <td>${c.daily_capacity}</td>
        <td>${c.active ? '<span class="badge b-came">مفعّلة</span>' : '<span class="badge b-off">موقوفة</span>'}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-sm" onclick="clinicForm('${c.id}')">تعديل</button>
          <button class="btn ${c.active?"btn-danger":"btn-ghost"} btn-sm" onclick="toggleClinic('${c.id}')">${c.active?"إيقاف":"تفعيل"}</button>
        </div></td></tr>`).join("")}
    </table>
  </div>`;
}
window.toggleClinic = async id => {
  const c = state.clinics.find(x => x.id === id);
  try {
    await api("qena_clinics?id=eq." + id, { method: "PATCH", body: { active: !c.active } });
    c.active = !c.active; toast(c.active ? "تم تفعيل العيادة" : "تم إيقاف العيادة"); renderAdmin();
  } catch(e) { toast("حصلت مشكلة: " + e.message); }
};
window.clinicForm = id => {
  const c = id ? state.clinics.find(x => x.id === id)
               : { name:"", specialty:"", doctor_name:"", days:[6,0,1,2,3,4], daily_capacity:50, active:true };
  state._clinicDays = [...(c.days || [])];
  const order = [6,0,1,2,3,4,5];
  document.body.insertAdjacentHTML("beforeend", `
  <div class="modal-bg" id="modal-bg" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <h3>${id ? "تعديل عيادة" : "عيادة جديدة"}</h3>
      <div id="cl-err"></div>
      <label class="f">اسم العيادة / التخصص *</label>
      <input class="in" id="cl-name" value="${esc(c.name)}" placeholder="مثال: الباطنة العامة">
      <label class="f">اسم الطبيب (اختياري)</label>
      <input class="in" id="cl-doc" value="${esc(c.doctor_name || "")}" placeholder="د. …">
      <label class="f">أيام العمل</label>
      <div class="days-pick" id="cl-days">
        ${order.map(d => `<button type="button" data-day="${d}" class="${state._clinicDays.includes(d)?"on":""}"
          onclick="toggleDay(${d},this)">${DAY_NAMES[d]}</button>`).join("")}
      </div>
      <label class="f">السعة اليومية (عدد الحجوزات)</label>
      <input class="in" id="cl-cap" type="number" min="1" max="1000" value="${c.daily_capacity}">
      <div style="display:flex;gap:10px;margin-top:24px">
        <button class="btn btn-primary" style="flex:1" onclick="saveClinic('${id || ""}')">حفظ</button>
        <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>
      </div>
    </div>
  </div>`);
};
window.toggleDay = (d, el) => {
  const i = state._clinicDays.indexOf(d);
  if (i >= 0) state._clinicDays.splice(i, 1); else state._clinicDays.push(d);
  el.classList.toggle("on");
};
window.closeModal = () => document.getElementById("modal-bg")?.remove();
window.saveClinic = async id => {
  const name = document.getElementById("cl-name").value.trim();
  const doc = document.getElementById("cl-doc").value.trim();
  const cap = parseInt(document.getElementById("cl-cap").value, 10);
  const errBox = document.getElementById("cl-err");
  if (!name) return errBox.innerHTML = `<div class="err">اكتب اسم العيادة.</div>`;
  if (!state._clinicDays.length) return errBox.innerHTML = `<div class="err">اختر يوم عمل واحد على الأقل.</div>`;
  if (!cap || cap < 1) return errBox.innerHTML = `<div class="err">السعة اليومية لازم تكون رقمًا صحيحًا.</div>`;
  const body = { name, specialty: name, doctor_name: doc || null,
                 days: state._clinicDays, daily_capacity: cap };
  try {
    if (id) await api("qena_clinics?id=eq." + id, { method: "PATCH", body });
    else await api("qena_clinics", { method: "POST",
      body: { ...body, active: true, sort: state.clinics.length + 1 } });
    await loadClinics(); closeModal(); toast("تم حفظ العيادة"); renderAdmin();
  } catch(e) { errBox.innerHTML = `<div class="err">حصلت مشكلة: ${esc(e.message)}</div>`; }
};

/* ---------- reports ---------- */
function tabReports(){
  const r = state.report;
  if (!r.from) { const d = new Date(); d.setDate(1); r.from = iso(d); r.to = todayIso(); }
  return `
  <h2 class="sec-title" style="margin-top:0">التقارير</h2>
  <p class="sec-sub">عدد الحجوزات لكل عيادة في فترة محددة</p>
  <div class="card">
    <div class="filters" style="margin-bottom:0">
      <div><label class="f" style="margin-top:0">من</label>
        <input class="in" type="date" id="r-from" value="${r.from}"></div>
      <div><label class="f" style="margin-top:0">إلى</label>
        <input class="in" type="date" id="r-to" value="${r.to}"></div>
      <button class="btn btn-primary" style="align-self:flex-end" onclick="runReport()">عرض التقرير</button>
      ${r.rows ? `<button class="btn btn-ghost" style="align-self:flex-end" onclick="window.print()">🖨️ طباعة</button>` : ""}
    </div>
    <div id="r-out" style="margin-top:18px">
    ${r.rows === null ? `<div class="empty">اختر الفترة ودوس «عرض التقرير».</div>` : `
      <div class="tbl-wrap"><table class="tbl">
        <tr><th>العيادة</th><th>إجمالي الحجوزات</th><th>حضر</th><th>محجوز</th><th>ملغي</th><th>كشف</th><th>متابعة</th></tr>
        ${r.rows.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${x.total}</td><td>${x.came}</td>
          <td>${x.booked}</td><td>${x.cancelled}</td><td>${x.newVisit}</td><td>${x.follow}</td></tr>`).join("")}
        <tr><td><b>الإجمالي</b></td>
          ${["total","came","booked","cancelled","newVisit","follow"]
            .map(k => `<td><b>${r.rows.reduce((s,x)=>s+x[k],0)}</b></td>`).join("")}</tr>
      </table></div>`}
    </div>
  </div>`;
}
window.runReport = async () => {
  const from = document.getElementById("r-from").value;
  const to = document.getElementById("r-to").value;
  if (!from || !to || from > to) return toast("تأكد من تاريخي البداية والنهاية");
  state.report.from = from; state.report.to = to;
  try {
    const rows = await api("qena_bookings?select=clinic_id,status,visit_type" +
      "&booking_date=gte." + from + "&booking_date=lte." + to + "&limit=20000");
    state.report.rows = state.clinics.map(c => {
      const mine = rows.filter(b => b.clinic_id === c.id);
      return { name: c.name, total: mine.length,
        came: mine.filter(b => b.status === "حضر").length,
        booked: mine.filter(b => b.status === "محجوز").length,
        cancelled: mine.filter(b => b.status === "ملغي").length,
        newVisit: mine.filter(b => b.visit_type === "كشف").length,
        follow: mine.filter(b => b.visit_type === "متابعة").length };
    }).filter(x => x.total > 0);
    renderAdmin();
  } catch(e) { toast("حصلت مشكلة: " + e.message); }
};

/* ---------- accounts ---------- */
function tabAccounts(){
  return `
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
    <div><h2 class="sec-title" style="margin-top:0">الحسابات</h2>
    <p class="sec-sub" style="margin-bottom:0">حسابات المسئولين والاستقبال اللي تقدر تدخل لوحة التحكم</p></div>
    <button class="btn btn-primary" onclick="accountForm()">➕ حساب جديد</button>
  </div>
  <div class="card tbl-wrap" style="padding:8px 18px;margin-top:18px">
    <table class="tbl">
      <tr><th>الاسم</th><th>رقم الموبايل</th><th>الدور</th><th></th></tr>
      ${state.admins.map(a => `<tr>
        <td><b>${esc(a.name)}</b>${a.id === state.admin.id ? ' <span class="badge b-book">انت</span>' : ""}</td>
        <td dir="ltr" style="text-align:end">${esc(a.phone)}</td>
        <td>${a.is_admin ? "مسئول" : "استقبال"}</td>
        <td>${a.id !== state.admin.id
          ? `<button class="btn btn-danger btn-sm" onclick="deleteAccount('${a.id}')">حذف</button>` : ""}</td>
      </tr>`).join("")}
    </table>
  </div>`;
}
window.accountForm = () => {
  document.body.insertAdjacentHTML("beforeend", `
  <div class="modal-bg" id="modal-bg" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <h3>حساب جديد</h3>
      <div id="ac-err"></div>
      <label class="f">الاسم *</label>
      <input class="in" id="ac-name" placeholder="اسم الموظف">
      <label class="f">رقم الموبايل *</label>
      <input class="in" id="ac-phone" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx">
      <label class="f">كلمة السر *</label>
      <input class="in" id="ac-pass" type="text" placeholder="6 حروف على الأقل">
      <label class="f">الدور</label>
      <div class="seg">
        <button type="button" id="ac-role-staff" class="on" onclick="setRole(false)">استقبال</button>
        <button type="button" id="ac-role-admin" onclick="setRole(true)">مسئول</button>
      </div>
      <div style="display:flex;gap:10px;margin-top:24px">
        <button class="btn btn-primary" style="flex:1" onclick="saveAccount()">إنشاء الحساب</button>
        <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>
      </div>
    </div>
  </div>`);
  state._newRoleAdmin = false;
};
window.setRole = isAdmin => {
  state._newRoleAdmin = isAdmin;
  document.getElementById("ac-role-staff").classList.toggle("on", !isAdmin);
  document.getElementById("ac-role-admin").classList.toggle("on", isAdmin);
};
window.saveAccount = async () => {
  const name = document.getElementById("ac-name").value.trim();
  const phone = document.getElementById("ac-phone").value.trim();
  const pass = document.getElementById("ac-pass").value;
  const errBox = document.getElementById("ac-err");
  if (name.length < 3) return errBox.innerHTML = `<div class="err">اكتب الاسم.</div>`;
  if (!validPhone(phone)) return errBox.innerHTML = `<div class="err">رقم الموبايل غير صحيح.</div>`;
  if (pass.length < 6) return errBox.innerHTML = `<div class="err">كلمة السر 6 حروف على الأقل.</div>`;
  try {
    const salt = randSalt();
    await api("qena_admins", { method: "POST",
      body: { name, phone, salt, pass_hash: await sha256(salt + pass), is_admin: !!state._newRoleAdmin } });
    await loadAdminData(); closeModal(); toast("تم إنشاء الحساب"); renderAdmin();
  } catch(e) {
    errBox.innerHTML = `<div class="err">${e.status === 409 ? "رقم الموبايل ده مسجل بحساب تاني." : "حصلت مشكلة: " + esc(e.message)}</div>`;
  }
};
window.deleteAccount = async id => {
  if (!confirm("متأكد إنك عايز تحذف الحساب ده؟")) return;
  try {
    await api("qena_admins?id=eq." + id, { method: "DELETE" });
    await loadAdminData(); toast("تم حذف الحساب"); renderAdmin();
  } catch(e) { toast("حصلت مشكلة: " + e.message); }
};

/* ---------- boot ---------- */
(async function boot(){
  try {
    await loadClinics();
    renderHome();
  } catch(e) {
    state.loadError = true;
    setupErrorView();
  }
})();
