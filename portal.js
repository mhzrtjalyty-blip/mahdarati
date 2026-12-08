// بوابة حسابات محظرتي: الطالب، المعلم، ولي الأمر، الإدارة
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CFG = window.MAHDARATI_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) { $("#configView").hidden = false; return; }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  window.__sb = sb;

  // ---------- ثوابت ونصوص ----------
  const RIW = { warsh: "ورش عن نافع", qalun: "قالون عن نافع", hafs: "حفص عن عاصم" };
  const TRACK = { kids: "الأطفال", youth: "الشباب", adults: "الكبار", reading: "القراءة من الصفر", new: "المسلمون الجدد" };
  const LANGS = { ar: "العربية", fr: "الفرنسية", en: "الإنجليزية", es: "الإسبانية" };
  const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const STATUS = { scheduled: "مجدولة", live: "جارية الآن", completed: "تمت", cancelled: "ملغاة", missed: "فائتة" };
  const TIPS = ["كرر اللوح 20 مرة قبل الحصة", "استمع للآيات بصوت قارئ قبل الحفظ", "راجع الحزب السابق يوميًا", "انتبه لأحكام المد", "انتبه لمخارج الحروف", "اقرأ ببطء وتدبر", "اكتب الآيات المتشابهة وقارن بينها"];
  const ISSUES = ["ممتاز", "تأخر عن الموعد", "الاتصال كان سيئًا", "لم يشرح بوضوح", "صبور ومشجع"];
  const roleName = (r, g) => ({ student: g === "f" ? "طالبة" : "طالب", teacher: g === "f" ? "معلمة" : "معلم", parent: "ولي أمر", admin: "الإدارة" }[r] || r);
  const secName = g => g === "f" ? "قسم النساء" : "قسم الرجال";
  const LOC = "ar-u-nu-latn";
  const fmtDT = d => new Date(d).toLocaleString(LOC, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const fmtD = d => new Date(d).toLocaleDateString(LOC, { day: "numeric", month: "short" });
  const fmtT = d => new Date(d).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" });
  const surahName = n => (typeof SURAHS !== "undefined" && SURAHS[n - 1]) || ("سورة " + n);

  let me = null;          // auth user
  let profile = null;     // صف profiles

  // ---------- أدوات ----------
  function toast(m) {
    const t = document.createElement("div"); t.className = "toast"; t.textContent = m;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
  }
  function errText(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login credentials/i.test(m)) return "البريد أو كلمة السر غير صحيحة.";
    if (/Email not confirmed/i.test(m)) return "أكّد بريدك أولًا من الرسالة التي وصلتك، ثم ادخل.";
    if (/already registered|already been registered/i.test(m)) return "هذا البريد مسجل من قبل. اضغط «دخول».";
    if (/sessions_no_double_booking|duplicate key/i.test(m)) return "هذا الموعد حُجز للتو. اختر موعدًا آخر.";
    if (/Password should be/i.test(m)) return "كلمة السر قصيرة: 8 أحرف على الأقل.";
    if (/email rate limit/i.test(m)) return "وصلنا إلى حد رسائل التأكيد المسموح به في الساعة. حاول بعد ساعة، أو اطلب من الإدارة إيقاف تأكيد البريد مؤقتًا.";
    if (/rate limit/i.test(m)) return "محاولات كثيرة. انتظر قليلًا ثم حاول.";
    return m;
  }
  async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
  function modal(html, onMount) {
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="modal-box">${html}</div>`;
    m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-close]")) m.remove(); });
    document.body.appendChild(m); if (onMount) onMount(m.firstElementChild, () => m.remove());
    return m;
  }
  function msg(el, text, kind = "err") { el.innerHTML = text ? `<div class="msg ${kind}">${esc(text)}</div>` : ""; }
  const normMap = a => { const r = Array(60).fill(0); (Array.isArray(a) ? a : []).forEach((v, i) => { if (i < 60) r[i] = +v || 0; }); return r; };

  function hizbMap(arr, editable, onChange) {
    const wrap = document.createElement("div");
    const draw = () => {
      let h = `<div class="legend"><span><i style="background:#e6dece"></i>لم يبدأ</span><span><i style="background:var(--gold)"></i>يحتاج مراجعة</span><span><i style="background:var(--green)"></i>محفوظ</span></div><div class="hmap">`;
      for (let j = 0; j < 30; j++) {
        h += `<div class="juz"><small>ج${j + 1}</small>`;
        for (let k = 0; k < 2; k++) { const i = j * 2 + k; h += `<button class="hz s${arr[i]} ${editable ? "edit" : ""}" data-i="${i}" title="الحزب ${i + 1}" ${editable ? "" : "tabindex=-1"}>${i + 1}</button>`; }
        h += `</div>`;
      }
      wrap.innerHTML = h + "</div>";
    };
    draw();
    if (editable) wrap.addEventListener("click", e => {
      const b = e.target.closest(".hz"); if (!b) return;
      const i = +b.dataset.i; arr[i] = (arr[i] + 1) % 3; draw(); onChange && onChange(arr);
    });
    return wrap;
  }

  // رسم خطي بسيط للدرجات (0 إلى 10)
  function lineChart(points, max = 10, unit = "") {
    if (!points.length) return `<p class="empty">لا توجد بيانات بعد.</p>`;
    const W = 640, H = 200, L = 34, R = 16, T = 18, B = 30;
    const x = i => points.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (points.length - 1);
    const y = v => T + (1 - v / max) * (H - T - B);
    const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
    let g = "";
    for (let v = 0; v <= max; v += max / 5) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#ece5d6"/><text x="${L - 6}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#5d6b67">${+v.toFixed(1)}</text>`;
    const step = Math.ceil(points.length / 8);
    const labels = points.map((p, i) => i % step === 0 || i === points.length - 1 ? `<text x="${x(i)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="#5d6b67">${esc(p.label)}</text>` : "").join("");
    const last = points[points.length - 1];
    const dots = points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4" fill="var(--accent)"><title>${esc(p.label)}: ${p.v}${unit}</title></circle>`).join("");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" direction="ltr">${g}<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>${dots}<text x="${x(points.length - 1)}" y="${y(last.v) - 10}" font-size="12" font-weight="700" text-anchor="middle" fill="var(--ink)">${last.v}${unit}</text>${labels}</svg>`;
  }
  // أعمدة: ساعات الحصص في آخر 8 أسابيع
  function weeklyHours(sessions) {
    const weeks = [];
    const now = new Date();
    for (let w = 7; w >= 0; w--) {
      const end = new Date(now); end.setDate(end.getDate() - w * 7);
      const start = new Date(end); start.setDate(start.getDate() - 7);
      const min = sessions.filter(s => s.status === "completed" && new Date(s.starts_at) > start && new Date(s.starts_at) <= end).reduce((a, s) => a + (s.actual_minutes || 0), 0);
      weeks.push({ label: fmtD(end), v: +(min / 60).toFixed(1) });
    }
    const max = Math.max(2, ...weeks.map(w => w.v));
    const W = 640, H = 180, L = 30, B = 28, T = 18, bw = (W - L - 10) / weeks.length;
    const y = v => T + (1 - v / max) * (H - T - B);
    const bars = weeks.map((w, i) => `<rect x="${L + i * bw + bw * .2}" y="${y(w.v)}" width="${bw * .6}" height="${H - B - y(w.v)}" rx="4" fill="var(--accent)" fill-opacity="${w.v ? .85 : .15}"><title>${w.label}: ${w.v} ساعة</title></rect>${w.v ? `<text x="${L + i * bw + bw / 2}" y="${y(w.v) - 5}" font-size="11" text-anchor="middle" fill="var(--ink)">${w.v}</text>` : ""}<text x="${L + i * bw + bw / 2}" y="${H - 8}" font-size="11" text-anchor="middle" fill="#5d6b67">${w.label}</text>`).join("");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" direction="ltr"><line x1="${L}" x2="${W - 10}" y1="${H - B}" y2="${H - B}" stroke="#d9d0bd"/>${bars}</svg>`;
  }
  function sessionStats(sessions) {
    const past = sessions.filter(s => ["completed", "missed"].includes(s.status));
    const done = sessions.filter(s => s.status === "completed");
    const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
    const monthMin = done.filter(s => new Date(s.starts_at) >= m0).reduce((a, s) => a + (s.actual_minutes || 0), 0);
    const totalMin = done.reduce((a, s) => a + (s.actual_minutes || 0), 0);
    return { monthH: +(monthMin / 60).toFixed(1), totalH: +(totalMin / 60).toFixed(1), attendance: past.length ? Math.round(done.length / past.length * 100) : null, done: done.length };
  }
  const canJoin = s => ["scheduled", "live"].includes(s.status) && Date.now() >= new Date(s.starts_at) - 10 * 60e3 && Date.now() <= +new Date(s.starts_at) + (s.duration_min + 30) * 60e3;
  const gradeOf = v => v >= 9 ? "ممتاز" : v >= 8 ? "جيد جدًا" : v >= 6.5 ? "جيد" : "يحتاج تحسينًا";

  function evalBox(e) {
    return `<div class="eval-box">
      <div><span class="grade">${esc(e.grade || "")} ${e.overall != null ? `(${e.overall} / 10)` : ""}</span> · <small>${fmtD(e.created_at)}</small></div>
      <small>الحفظ ${e.memorization ?? "-"} · التجويد ${e.tajwid ?? "-"} · المخارج ${e.makharij ?? "-"} · الطلاقة ${e.fluency ?? "-"} · المراجعة ${e.revision ?? "-"}</small>
      ${e.achieved ? `<div><b>أنجز:</b> ${esc(e.achieved)}</div>` : ""}
      ${e.mistakes ? `<div><b>أخطاء متكررة:</b> ${esc(e.mistakes)}</div>` : ""}
      ${e.tips && e.tips.length ? `<div><b>نصائح:</b> ${e.tips.map(esc).join("، ")}</div>` : ""}
      ${e.homework ? `<div><b>الواجب:</b> ${esc(e.homework)}</div>` : ""}
    </div>`;
  }
  function sessionItem(s, otherName, opts = {}) {
    const join = canJoin(s) ? `<a class="btn sm" href="room.html?s=${s.id}">ادخل الحصة</a>` : "";
    const cancel = opts.cancel && s.status === "scheduled" && new Date(s.starts_at) > Date.now() ? `<button class="btn soft sm" data-cancel="${s.id}">إلغاء</button>` : "";
    return `<li class="item"><div class="grow"><b>${fmtDT(s.starts_at)}</b><small>${esc(otherName || "")} · ${s.duration_min} دقيقة · <span class="badge ${s.status === "completed" ? "ok" : s.status === "cancelled" || s.status === "missed" ? "bad" : "warn"}">${STATUS[s.status]}</span></small></div>${join}${cancel}${opts.extra ? opts.extra(s) : ""}</li>`;
  }

  // ---------- الدخول والتسجيل ----------
  const authMsg = $("#authMsg");
  $("#tabLogin").onclick = () => { $("#tabLogin").classList.add("on"); $("#tabSignup").classList.remove("on"); $("#loginForm").hidden = false; $("#signupForm").hidden = true; msg(authMsg, ""); };
  $("#tabSignup").onclick = () => { $("#tabSignup").classList.add("on"); $("#tabLogin").classList.remove("on"); $("#loginForm").hidden = true; $("#signupForm").hidden = false; msg(authMsg, ""); };
  $$("#signupForm input[name=role]").forEach(r => r.addEventListener("change", () => {
    const role = $("#signupForm input[name=role]:checked").value;
    $("#trackField").hidden = role !== "student"; $("#kidNote").hidden = role !== "student";
  }));
  $("#loginForm").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target); const b = e.target.querySelector("button.btn"); b.disabled = true;
    try { await q(sb.auth.signInWithPassword({ email: f.get("email").trim(), password: f.get("password") })); await boot(); }
    catch (err) { msg(authMsg, errText(err)); }
    b.disabled = false;
  };
  $("#signupForm").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target); const b = e.target.querySelector("button.btn"); b.disabled = true;
    try {
      const data = await q(sb.auth.signUp({
        email: f.get("email").trim(), password: f.get("password"),
        options: {
          emailRedirectTo: location.origin + location.pathname,
          data: { role: f.get("role"), gender: f.get("gender"), full_name: f.get("full_name").trim(), phone: f.get("phone"), country: f.get("country"), track: f.get("track"), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ui_lang: "ar" }
        }
      }));
      if (data.session) await boot();
      else { e.target.reset(); $("#tabLogin").click(); msg(authMsg, "تم إنشاء الحساب. افتح بريدك واضغط رابط التأكيد، ثم ادخل.", "ok"); }
    } catch (err) { msg(authMsg, errText(err)); }
    b.disabled = false;
  };
  $("#forgotBtn").onclick = async () => {
    const email = $("#loginForm input[name=email]").value.trim();
    if (!email) { msg(authMsg, "اكتب بريدك في الخانة أولًا."); return; }
    try { await q(sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "?reset=1" })); msg(authMsg, "أرسلنا رابط تغيير كلمة السر إلى بريدك.", "ok"); }
    catch (err) { msg(authMsg, errText(err)); }
  };
  $("#logoutBtn").onclick = async () => { await sb.auth.signOut(); location.href = "portal.html"; };

  sb.auth.onAuthStateChange((ev) => {
    if (ev === "PASSWORD_RECOVERY") {
      modal(`<h3>كلمة سر جديدة</h3><label class="field">كلمة السر الجديدة<input type="password" id="np" dir="ltr" minlength="8"></label><div id="npm"></div><div class="modal-actions"><button class="btn" id="npb">حفظ</button></div>`, (box, close) => {
        $("#npb", box).onclick = async () => {
          try { await q(sb.auth.updateUser({ password: $("#np", box).value })); close(); toast("تم تغيير كلمة السر"); }
          catch (err) { msg($("#npm", box), errText(err)); }
        };
      });
    }
  });

  // ---------- البدء ----------
  async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { $("#authView").hidden = false; $("#appView").hidden = true; return; }
    me = session.user;
    profile = await q(sb.from("profiles").select("*").eq("id", me.id).maybeSingle());
    if (!profile) {
      $("#authView").hidden = false; $("#appView").hidden = true;
      msg(authMsg, "حسابك موجود لكن ملفه غير جاهز. تأكد أن ملف platform.sql نُفّذ في قاعدة البيانات، ثم أعد المحاولة.");
      return;
    }
    $("#authView").hidden = true; $("#appView").hidden = false;
    document.body.classList.toggle("sec-f", profile.gender === "f");
    $("#whoName").textContent = profile.full_name || me.email;
    $("#whoRole").textContent = roleName(profile.role, profile.gender);
    $("#whoSec").textContent = secName(profile.gender);
    $("#whoSec").className = "badge " + profile.gender;
    const views = { student: viewStudent, teacher: viewTeacher, parent: viewParent, admin: viewAdmin };
    try { await (views[profile.role] || viewStudent)(); }
    catch (err) { $("#main").innerHTML = `<div class="msg err">${esc(errText(err))}</div>`; console.error(err); }
  }

  // =====================================================================
  // الطالب
  // =====================================================================
  async function viewStudent() {
    const main = $("#main");
    const [stu, prog, sessions, evals, assigns, recs, myRatings] = await Promise.all([
      q(sb.from("students").select("*").eq("id", me.id).maybeSingle()),
      q(sb.from("student_progress").select("*").eq("user_id", me.id).maybeSingle()),
      q(sb.from("sessions").select("*").eq("student_id", me.id).order("starts_at", { ascending: false }).limit(200)),
      q(sb.from("evaluations").select("*").eq("student_id", me.id).order("created_at", { ascending: true })),
      q(sb.from("assignments").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(20)),
      q(sb.from("recitations").select("*").eq("student_id", me.id).order("created_at", { ascending: false }).limit(20)),
      q(sb.from("teacher_ratings").select("session_id").eq("rater_id", me.id))
    ]);
    const map = normMap(prog && prog.hizb);
    const memorized = map.filter(v => v === 2).length;
    const st = sessionStats(sessions);
    const last5 = evals.slice(-5).filter(e => e.overall != null);
    const avg = last5.length ? (last5.reduce((a, e) => a + +e.overall, 0) / last5.length).toFixed(1) : "-";
    let teacher = null, tinfo = null;
    if (stu && stu.teacher_id) {
      [teacher, tinfo] = await Promise.all([
        q(sb.from("profiles").select("id,full_name,gender").eq("id", stu.teacher_id).maybeSingle()),
        q(sb.from("teachers").select("*").eq("id", stu.teacher_id).maybeSingle())
      ]);
    }
    const rated = new Set(myRatings.map(r => r.session_id));
    const toRate = sessions.filter(s => s.status === "completed" && !rated.has(s.id)).slice(0, 3);
    const upcoming = sessions.filter(s => ["scheduled", "live"].includes(s.status) && +new Date(s.starts_at) + s.duration_min * 60e3 > Date.now() - 30 * 60e3).reverse();
    const pastS = sessions.filter(s => !upcoming.includes(s)).slice(0, 8);
    const openLawh = assigns.filter(a => !a.done);

    main.innerHTML = `
      <h1 class="page-title">السلام عليكم، ${esc(profile.full_name || "")}</h1>
      <p class="page-sub">${secName(profile.gender)} · ${TRACK[stu && stu.track] || ""} · ${RIW[stu && stu.riwaya] || ""}</p>
      <div class="stats">
        <div class="stat"><b>${Math.round(memorized / 60 * 100)}%</b><span>من القرآن محفوظ</span></div>
        <div class="stat"><b>${memorized}</b><span>حزبًا من 60</span></div>
        <div class="stat"><b>${st.monthH}</b><span>ساعة هذا الشهر</span></div>
        <div class="stat"><b>${st.attendance == null ? "-" : st.attendance + "%"}</b><span>نسبة الحضور</span></div>
        <div class="stat"><b>${avg}</b><span>متوسط آخر التقييمات</span></div>
      </div>
      ${toRate.length ? `<div class="card" style="margin-bottom:16px"><h3>قيّم حصصك الأخيرة</h3><ul class="list">${toRate.map(s => `<li class="item"><div class="grow"><b>${fmtDT(s.starts_at)}</b></div><button class="btn gold sm" data-rate="${s.id}">قيّم المعلم</button></li>`).join("")}</ul></div>` : ""}
      <div class="grid g2">
        <div class="card" id="teacherCard"></div>
        <div class="card"><h3>لوح اليوم</h3>${openLawh.length ? openLawh.map(a => `<div class="lawh-card" style="margin-bottom:8px"><b>${esc(a.surah)}</b><span>الآيات ${a.ayah_from ?? ""}${a.ayah_to ? "–" + a.ayah_to : ""}</span>${a.note ? `<div>${esc(a.note)}</div>` : ""}<div style="margin-top:6px"><button class="btn soft sm" data-done="${a.id}">حفظته ✓</button></div></div>`).join("") : `<p class="empty">لا يوجد لوح جديد من معلمك.</p>`}</div>
        <div class="card span2"><h3>حصصي القادمة</h3><ul class="list">${upcoming.length ? upcoming.map(s => sessionItem(s, teacher && teacher.full_name, { cancel: true })).join("") : `<li class="empty">لا توجد حصص قادمة.</li>`}</ul><div id="bookBox"></div></div>
        <div class="card span2" id="reciteCard"><h3>اللوح الرقمي: أرسل تلاوتك للمعلم</h3></div>
        <div class="card span2"><h3>خريطة الحفظ <small class="badge" id="saveState"></small></h3><div id="mapBox"></div></div>
        <div class="card"><h3>تطور درجاتي</h3>${lineChart(evals.filter(e => e.overall != null).map(e => ({ label: fmtD(e.created_at), v: +e.overall })))}</div>
        <div class="card"><h3>ساعات الحصص (آخر 8 أسابيع)</h3>${weeklyHours(sessions)}</div>
        <div class="card span2"><h3>ملاحظات المعلم</h3>${evals.length ? evals.slice(-4).reverse().map(evalBox).join("") : `<p class="empty">ستظهر هنا تقييمات معلمك بعد كل حصة.</p>`}</div>
        <div class="card"><h3>ربط ولي الأمر</h3><p class="empty">أعطِ هذا الكود لأبيك أو أمك ليتابعا تقدمك. الكود صالح 48 ساعة ويُستخدم مرة واحدة.</p><div id="codeBox"></div><button class="btn" id="mkCode">أنشئ كود الربط</button></div>
        <div class="card"><h3>حصص سابقة</h3><ul class="list">${pastS.length ? pastS.map(s => sessionItem(s, teacher && teacher.full_name)).join("") : `<li class="empty">لا توجد.</li>`}</ul><p style="margin-top:10px"><button class="linkbtn" id="reportBtn">الإبلاغ عن مشكلة</button></p></div>
      </div>`;

    // المعلم
    const tc = $("#teacherCard");
    if (teacher) {
      tc.innerHTML = `<h3>${profile.gender === "f" ? "معلمتي" : "معلمي"}</h3><div class="item"><div class="grow"><b>${esc(teacher.full_name)}</b><small>${(tinfo && tinfo.riwayat || []).map(r => RIW[r]).join("، ")}</small><small>${(tinfo && tinfo.langs || []).map(l => LANGS[l] || l).join("، ")}</small></div></div>`;
    } else {
      const ts = await q(sb.from("teachers").select("*").eq("status", "approved"));
      const ps = ts.length ? await q(sb.from("profiles").select("id,full_name").in("id", ts.map(t => t.id))) : [];
      const nm = Object.fromEntries(ps.map(p => [p.id, p.full_name]));
      tc.innerHTML = `<h3>اختر ${profile.gender === "f" ? "معلمتك" : "معلمك"}</h3>${ts.length ? `<ul class="list">${ts.map(t => `<li class="item"><div class="grow"><b>${esc(nm[t.id] || "")}</b><small>${(t.riwayat || []).map(r => RIW[r]).join("، ")} · ${(t.langs || []).map(l => LANGS[l] || l).join("، ")}${t.years ? ` · ${t.years} سنة خبرة` : ""}</small>${t.bio ? `<small>${esc(t.bio)}</small>` : ""}</div><button class="btn sm" data-pick="${t.id}">اختيار</button></li>`).join("")}</ul>` : `<p class="empty">لا يوجد معلمون معتمدون في قسمك بعد. ستتواصل معك الإدارة.</p>`}`;
      $$("[data-pick]", tc).forEach(b => b.onclick = async () => {
        try { await q(sb.from("students").update({ teacher_id: b.dataset.pick }).eq("id", me.id)); toast("تم اختيار المعلم"); viewStudent(); }
        catch (err) { toast(errText(err)); }
      });
    }

    // الحجز
    if (teacher && tinfo) renderBooking($("#bookBox"), tinfo, teacher);

    // الخريطة
    let saveT = null;
    $("#mapBox").appendChild(hizbMap(map, true, arr => {
      $("#saveState").textContent = "جارٍ الحفظ…"; clearTimeout(saveT);
      saveT = setTimeout(async () => {
        try { await q(sb.from("student_progress").upsert({ user_id: me.id, hizb: arr, updated_at: new Date().toISOString() })); $("#saveState").textContent = "حُفظ ✓"; }
        catch (err) { $("#saveState").textContent = "تعذر الحفظ"; }
      }, 700);
    }));

    // التلاوة
    renderRecite($("#reciteCard"), recs, stu, openLawh[0]);

    // الأحداث
    $$("[data-done]").forEach(b => b.onclick = async () => { await q(sb.from("assignments").update({ done: true }).eq("id", b.dataset.done)); toast("بارك الله فيك"); viewStudent(); });
    $$("[data-cancel]").forEach(b => b.onclick = async () => {
      if (!confirm("إلغاء هذه الحصة؟")) return;
      try { await q(sb.from("sessions").update({ status: "cancelled" }).eq("id", b.dataset.cancel)); toast("أُلغيت الحصة"); viewStudent(); } catch (err) { toast(errText(err)); }
    });
    $$("[data-rate]").forEach(b => b.onclick = () => rateModal(sessions.find(s => s.id == b.dataset.rate), me.id, viewStudent));
    $("#mkCode").onclick = async () => {
      try { const code = await q(sb.rpc("create_invite")); $("#codeBox").innerHTML = `<div class="code-box">${esc(code)}</div><p class="empty">أرسله لولي أمرك ليكتبه في حسابه.</p>`; }
      catch (err) { toast(errText(err)); }
    };
    $("#reportBtn").onclick = () => reportModal();
    const p = new URLSearchParams(location.search);
    if (p.get("rate")) { const s = sessions.find(x => x.id == p.get("rate")); if (s && !rated.has(s.id)) rateModal(s, me.id, viewStudent); history.replaceState(null, "", "portal.html"); }
  }

  function renderBooking(box, tinfo, teacher) {
    const slots = Array.isArray(tinfo.slots) ? tinfo.slots : [];
    if (!slots.length) { box.innerHTML = `<p class="empty">لم يحدد المعلم مواعيده المتاحة بعد.</p>`; return; }
    box.innerHTML = `<h4 style="margin-top:16px">احجز حصة جديدة <small class="badge">بتوقيتك: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small></h4><div class="book-days" id="bd"></div><div class="book-times" id="bt"></div><div style="margin-top:12px"><button class="btn" id="bookBtn" disabled>احجز الموعد</button></div>`;
    sb.rpc("teacher_busy", { p_teacher: teacher.id }).then(({ data }) => {
      const busy = new Set((data || []).map(d => +new Date(d)));
      const now = Date.now(), opts = [];
      const base = new Date(); base.setUTCHours(0, 0, 0, 0);
      for (let d = 0; d < 14; d++) {
        const day = new Date(+base + d * 864e5);
        slots.filter(s => s.dow === day.getUTCDay()).forEach(s => {
          const t = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), s.hour);
          if (t > now + 3600e3 && !busy.has(t)) opts.push(t);
        });
      }
      opts.sort((a, b) => a - b);
      if (!opts.length) { $("#bd", box).innerHTML = `<p class="empty">لا توجد مواعيد متاحة في الأسبوعين القادمين.</p>`; return; }
      const byDay = {};
      opts.forEach(t => { const k = new Date(t).toLocaleDateString("en-CA"); (byDay[k] = byDay[k] || []).push(t); });
      let selDay = Object.keys(byDay)[0], selT = null;
      const draw = () => {
        $("#bd", box).innerHTML = Object.keys(byDay).map(k => `<button class="book-day ${k === selDay ? "on" : ""}" data-d="${k}">${new Date(byDay[k][0]).toLocaleDateString(LOC, { weekday: "short" })}<br><b>${new Date(byDay[k][0]).toLocaleDateString(LOC, { day: "numeric", month: "short" })}</b></button>`).join("");
        $("#bt", box).innerHTML = byDay[selDay].map(t => `<button class="${t === selT ? "on" : ""}" data-t="${t}">${fmtT(t)}</button>`).join("");
        $("#bookBtn", box).disabled = !selT;
      };
      draw();
      box.addEventListener("click", e => {
        const d = e.target.closest("[data-d]"), t = e.target.closest("[data-t]");
        if (d) { selDay = d.dataset.d; selT = null; draw(); }
        if (t) { selT = +t.dataset.t; draw(); }
      });
      $("#bookBtn", box).onclick = async () => {
        try {
          await q(sb.from("sessions").insert({ teacher_id: teacher.id, student_id: me.id, starts_at: new Date(selT).toISOString(), duration_min: 30 }));
          toast("تم حجز الحصة"); viewStudent();
        } catch (err) { toast(errText(err)); }
      };
    });
  }

  function renderRecite(card, recs, stu, lawh) {
    const opts = SURAHS.map((s, i) => `<option value="${i + 1}" ${lawh && lawh.surah_no === i + 1 ? "selected" : ""}>${i + 1}. ${s}</option>`).join("");
    card.insertAdjacentHTML("beforeend", `
      ${stu && stu.teacher_id ? "" : `<p class="msg info">اختر معلمك أولًا ليصله تسجيلك.</p>`}
      <div class="grid g3" style="gap:10px">
        <label class="field">السورة<select id="rs">${opts}</select></label>
        <label class="field">من الآية<input type="number" id="rf" min="1" value="${lawh && lawh.ayah_from || 1}"></label>
        <label class="field">إلى الآية<input type="number" id="rt" min="1" value="${lawh && lawh.ayah_to || 5}"></label>
      </div>
      <div class="rec-row"><button class="btn" id="recB"><span class="rec-dot"></span> <span id="recL">ابدأ التسجيل</span></button><b id="recTm" dir="ltr">00:00</b></div>
      <audio id="recP" controls hidden></audio>
      <div class="rec-row" id="recA" hidden><button class="btn gold" id="recS">أرسل للمعلم</button><button class="btn soft" id="recX">أعد التسجيل</button></div>
      <h4 style="margin-top:18px">تلاواتي المرسلة</h4>
      <ul class="list" id="recList">${recs.length ? "" : `<li class="empty">لم ترسل أي تلاوة بعد.</li>`}</ul>`);
    // القائمة مع روابط صوت مؤقتة
    recs.forEach(async r => {
      const li = document.createElement("li"); li.className = "item";
      li.innerHTML = `<div class="grow"><b>${surahName(r.surah_no)} ${r.ayah_from}–${r.ayah_to}</b><small>${fmtDT(r.created_at)}</small>${r.status === "reviewed" ? `<small><span class="badge ok">صُحّحت ${r.score ? `· ${r.score}/10` : ""}</span> ${esc(r.feedback || "")}</small>` : `<small><span class="badge warn">بانتظار التصحيح</span></small>`}</div><audio controls preload="none"></audio>`;
      $("#recList", card).appendChild(li);
      const { data } = await sb.storage.from("recitations").createSignedUrl(r.audio_path, 3600);
      if (data) $("audio", li).src = data.signedUrl;
    });
    let rec = null, chunks = [], blob = null, t0 = 0, timer = null;
    const fm = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    $("#recB", card).onclick = async () => {
      if (rec && rec.state === "recording") { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        rec = new MediaRecorder(stream); chunks = [];
        rec.ondataavailable = e => chunks.push(e.data);
        rec.onstop = () => {
          stream.getTracks().forEach(t => t.stop()); clearInterval(timer);
          $("#recB", card).classList.remove("recording", "red"); $("#recL", card).textContent = "ابدأ التسجيل";
          blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          $("#recP", card).src = URL.createObjectURL(blob); $("#recP", card).hidden = false; $("#recA", card).hidden = false;
        };
        rec.start(); t0 = Date.now();
        $("#recB", card).classList.add("recording", "red"); $("#recL", card).textContent = "أوقف التسجيل";
        $("#recP", card).hidden = true; $("#recA", card).hidden = true;
        timer = setInterval(() => $("#recTm", card).textContent = fm(Math.floor((Date.now() - t0) / 1000)), 300);
      } catch { toast("تعذر الوصول إلى الميكروفون. اسمح للمتصفح باستخدامه."); }
    };
    $("#recX", card).onclick = () => { blob = null; $("#recP", card).hidden = true; $("#recA", card).hidden = true; $("#recTm", card).textContent = "00:00"; };
    $("#recS", card).onclick = async () => {
      if (!blob) return;
      const btn = $("#recS", card); btn.disabled = true;
      const ext = (blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm");
      const path = `${me.id}/${Date.now()}.${ext}`;
      try {
        await q(sb.storage.from("recitations").upload(path, blob, { contentType: blob.type }));
        await q(sb.from("recitations").insert({
          student_id: me.id, teacher_id: stu && stu.teacher_id, surah_no: +$("#rs", card).value,
          ayah_from: +$("#rf", card).value || 1, ayah_to: +$("#rt", card).value || 1, audio_path: path,
          duration_sec: Math.round((Date.now() - t0) / 1000)
        }));
        toast("وصلت تلاوتك للمعلم"); viewStudent();
      } catch (err) { toast(errText(err)); btn.disabled = false; }
    };
  }

  function rateModal(s, studentId, after) {
    if (!s) return;
    modal(`<h3>كيف كانت الحصة؟</h3><p class="empty">${fmtDT(s.starts_at)}</p>
      <div class="stars" id="st">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}">★</button>`).join("")}</div>
      <div class="chips">${ISSUES.map(i => `<label class="chip"><input type="checkbox" value="${esc(i)}">${esc(i)}</label>`).join("")}</div>
      <label class="field">تعليق (اختياري)<textarea id="rc"></textarea></label><div id="rm"></div>
      <div class="modal-actions"><button class="btn soft" data-close>لاحقًا</button><button class="btn" id="rb">أرسل التقييم</button></div>`, (box, close) => {
      let stars = 0;
      $("#st", box).onclick = e => { const b = e.target.closest("[data-n]"); if (!b) return; stars = +b.dataset.n; $$("#st button", box).forEach(x => x.classList.toggle("on", +x.dataset.n <= stars)); };
      $("#rb", box).onclick = async () => {
        if (!stars) { msg($("#rm", box), "اختر عدد النجوم."); return; }
        try {
          await q(sb.from("teacher_ratings").insert({ session_id: s.id, teacher_id: s.teacher_id, student_id: studentId, rater_id: me.id, stars, issues: $$(".chip input:checked", box).map(i => i.value), comment: $("#rc", box).value.trim() || null }));
          close(); toast("شكرًا لتقييمك"); after && after();
        } catch (err) { msg($("#rm", box), errText(err)); }
      };
    });
  }

  function reportModal(sessionId) {
    modal(`<h3>الإبلاغ عن مشكلة</h3><p class="empty">يصل بلاغك إلى الإدارة مباشرة، ولا يراه المعلم.</p>
      <label class="field">نوع المشكلة<select id="ik"><option value="behavior">سلوك غير لائق</option><option value="absence">غياب المعلم</option><option value="technical">مشكلة تقنية</option><option value="payment">الدفع</option><option value="other">أخرى</option></select></label>
      <label class="field">التفاصيل<textarea id="id"></textarea></label><div id="im"></div>
      <div class="modal-actions"><button class="btn soft" data-close>إغلاق</button><button class="btn red" id="ib">أرسل البلاغ</button></div>`, (box, close) => {
      $("#ib", box).onclick = async () => {
        try { await q(sb.from("incidents").insert({ reporter_id: me.id, session_id: sessionId || null, kind: $("#ik", box).value, details: $("#id", box).value.trim() })); close(); toast("وصل بلاغك للإدارة"); }
        catch (err) { msg($("#im", box), errText(err)); }
      };
    });
  }

  // =====================================================================
  // المعلم
  // =====================================================================
  async function viewTeacher() {
    const main = $("#main");
    const t = await q(sb.from("teachers").select("*").eq("id", me.id).maybeSingle());
    if (!t) { main.innerHTML = `<div class="msg err">ملف المعلم غير موجود. تواصل مع الإدارة.</div>`; return; }
    const pending = t.status !== "approved";
    const [studs, sessions, evals, recs, ratings] = await Promise.all([
      q(sb.from("students").select("*").eq("teacher_id", me.id)),
      q(sb.from("sessions").select("*").eq("teacher_id", me.id).order("starts_at", { ascending: false }).limit(300)),
      q(sb.from("evaluations").select("*").eq("teacher_id", me.id).order("created_at", { ascending: false }).limit(300)),
      q(sb.from("recitations").select("*").eq("teacher_id", me.id).eq("status", "pending").order("created_at")),
      q(sb.from("teacher_ratings").select("stars,issues,created_at").eq("teacher_id", me.id))
    ]);
    const ids = studs.map(s => s.id);
    const names = ids.length ? Object.fromEntries((await q(sb.from("profiles").select("id,full_name").in("id", ids))).map(p => [p.id, p.full_name])) : {};
    const evaluated = new Set(evals.map(e => e.session_id));
    const toEval = sessions.filter(s => s.status === "completed" && !evaluated.has(s.id));
    const upcoming = sessions.filter(s => ["scheduled", "live"].includes(s.status) && +new Date(s.starts_at) + s.duration_min * 60e3 > Date.now() - 30 * 60e3).reverse();
    const missedCandidates = sessions.filter(s => s.status === "scheduled" && +new Date(s.starts_at) + (s.duration_min + 30) * 60e3 < Date.now());
    const st = sessionStats(sessions);
    const avgR = ratings.length ? (ratings.reduce((a, r) => a + r.stars, 0) / ratings.length).toFixed(1) : "-";

    main.innerHTML = `
      <h1 class="page-title">${profile.gender === "f" ? "لوحة المعلمة" : "لوحة المعلم"}</h1>
      <p class="page-sub">${secName(profile.gender)}</p>
      ${pending ? `<div class="msg info">${t.status === "rejected" ? "لم يُقبل طلبك. تواصل مع الإدارة." : "حسابك بانتظار موافقة الإدارة بعد اختبار التلاوة. أكمل ملفك ومواعيدك الآن ليكون جاهزًا."}</div>` : ""}
      <div class="stats">
        <div class="stat"><b>${studs.length}</b><span>طالبًا</span></div>
        <div class="stat"><b>${st.monthH}</b><span>ساعة هذا الشهر</span></div>
        <div class="stat"><b>${avgR}</b><span>متوسط تقييمك (${ratings.length})</span></div>
        <div class="stat"><b>${recs.length}</b><span>تلاوة بانتظار التصحيح</span></div>
        <div class="stat"><b>${toEval.length}</b><span>حصة بلا تقييم</span></div>
      </div>
      <div class="grid g2">
        ${toEval.length ? `<div class="card span2"><h3>قيّم حصصك المنتهية</h3><ul class="list">${toEval.map(s => `<li class="item"><div class="grow"><b>${esc(names[s.student_id] || "طالب")}</b><small>${fmtDT(s.starts_at)} · ${s.actual_minutes || 0} دقيقة</small></div><button class="btn gold sm" data-eval="${s.id}">قيّم الطالب</button></li>`).join("")}</ul></div>` : ""}
        <div class="card span2"><h3>الحصص القادمة <button class="btn soft sm" id="newSess" ${studs.length ? "" : "disabled"}>+ حصة لطالب</button></h3><ul class="list">${upcoming.length ? upcoming.map(s => sessionItem(s, names[s.student_id])).join("") : `<li class="empty">لا توجد حصص قادمة.</li>`}</ul>
          ${missedCandidates.length ? `<h4 style="margin-top:14px">حصص فات موعدها ولم تُعقد</h4><ul class="list">${missedCandidates.map(s => sessionItem(s, names[s.student_id], { extra: x => `<button class="btn soft sm" data-missed="${x.id}">غياب الطالب</button>` })).join("")}</ul>` : ""}</div>
        <div class="card span2" id="recsCard"><h3>تلاوات الطلاب بانتظار التصحيح</h3>${recs.length ? "" : `<p class="empty">لا توجد تلاوات جديدة.</p>`}<ul class="list" id="recsList"></ul></div>
        <div class="card span2"><h3>طلابي</h3>${studs.length ? `<ul class="list">${studs.map(s => `<li class="item"><div class="grow"><b>${esc(names[s.id] || "")}</b><small>${TRACK[s.track] || ""} · ${RIW[s.riwaya] || ""}</small></div><button class="btn sm" data-stu="${s.id}">ملف الطالب</button></li>`).join("")}</ul>` : `<p class="empty">${pending ? "سيظهر طلابك بعد اعتماد حسابك." : "لا يوجد طلاب بعد. سيظهرون عندما يختارك الطلاب أو توزعهم الإدارة."}</p>`}</div>
        <div class="card"><h3>ساعات التدريس (آخر 8 أسابيع)</h3>${weeklyHours(sessions)}</div>
        <div class="card" id="profCard"><h3>ملفي</h3></div>
        <div class="card span2" id="slotCard"><h3>مواعيدي المتاحة أسبوعيًا <small class="badge">بتوقيتك: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small></h3></div>
      </div>`;

    // تصحيح التلاوات
    recs.forEach(async r => {
      const li = document.createElement("li"); li.className = "item";
      li.innerHTML = `<div class="grow"><b>${esc(names[r.student_id] || "")}: ${surahName(r.surah_no)} ${r.ayah_from}–${r.ayah_to}</b><small>${fmtDT(r.created_at)}</small><audio controls preload="none"></audio></div>
        <div style="flex-basis:100%;display:grid;grid-template-columns:110px 1fr auto;gap:8px"><select class="inp sc">${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => `<option>${n}</option>`).join("")}</select><input class="inp fb" placeholder="ملاحظتك للطالب"><button class="btn sm">حفظ التصحيح</button></div>`;
      $("#recsList").appendChild(li);
      const { data } = await sb.storage.from("recitations").createSignedUrl(r.audio_path, 3600);
      if (data) $("audio", li).src = data.signedUrl;
      $("button", li).onclick = async () => {
        try { await q(sb.from("recitations").update({ status: "reviewed", score: +$(".sc", li).value, feedback: $(".fb", li).value.trim() || null, reviewed_at: new Date().toISOString() }).eq("id", r.id)); li.remove(); toast("حُفظ التصحيح"); }
        catch (err) { toast(errText(err)); }
      };
    });

    // ملف المعلم
    const pc = $("#profCard");
    pc.insertAdjacentHTML("beforeend", `
      <div class="field">الروايات</div><div class="chips">${Object.keys(RIW).map(k => `<label class="chip"><input type="checkbox" name="riw" value="${k}" ${(t.riwayat || []).includes(k) ? "checked" : ""}>${RIW[k]}</label>`).join("")}</div>
      <div class="field">لغات الشرح</div><div class="chips">${Object.keys(LANGS).map(k => `<label class="chip"><input type="checkbox" name="lng" value="${k}" ${(t.langs || []).includes(k) ? "checked" : ""}>${LANGS[k]}</label>`).join("")}</div>
      <label class="field">سنوات التدريس<input type="number" min="0" id="py" value="${t.years ?? ""}"></label>
      <label class="field">الإجازة والسند<input id="pi" value="${esc(t.ijaza || "")}"></label>
      <label class="field">نبذة قصيرة<textarea id="pb">${esc(t.bio || "")}</textarea></label>
      <button class="btn" id="pSave">حفظ الملف</button>`);
    $("#pSave").onclick = async () => {
      try {
        await q(sb.from("teachers").update({ riwayat: $$("input[name=riw]:checked", pc).map(i => i.value), langs: $$("input[name=lng]:checked", pc).map(i => i.value), years: $("#py").value ? +$("#py").value : null, ijaza: $("#pi").value.trim() || null, bio: $("#pb").value.trim() || null }).eq("id", me.id));
        toast("حُفظ ملفك");
      } catch (err) { toast(errText(err)); }
    };

    // جدول المواعيد: نعرضه بتوقيت المعلم ونحفظه بتوقيت غرينتش
    const slotSet = new Set((t.slots || []).map(s => `${s.dow}-${s.hour}`));
    const ref = new Date(); ref.setHours(0, 0, 0, 0); ref.setDate(ref.getDate() - ref.getDay()); // الأحد المحلي
    const toUtc = (dow, hour) => { const d = new Date(ref); d.setDate(d.getDate() + dow); d.setHours(hour); return `${d.getUTCDay()}-${d.getUTCHours()}`; };
    const sc = $("#slotCard");
    let g = `<div class="slots-grid"><div></div>${DAYS.map(d => `<div class="h">${d}</div>`).join("")}`;
    for (let h = 5; h <= 23; h++) {
      g += `<div class="t">${String(h).padStart(2, "0")}:00</div>`;
      for (let d = 0; d < 7; d++) g += `<button data-k="${toUtc(d, h)}" class="${slotSet.has(toUtc(d, h)) ? "on" : ""}" title="${DAYS[d]} ${h}:00"></button>`;
    }
    sc.insertAdjacentHTML("beforeend", g + `</div><p class="empty">اضغط على الخانات لتحديد الساعات التي تستطيع التدريس فيها كل أسبوع. الطلاب يرونها بتوقيت بلدانهم.</p><button class="btn" id="slotSave">حفظ المواعيد</button>`);
    sc.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; b.classList.toggle("on"); b.classList.contains("on") ? slotSet.add(b.dataset.k) : slotSet.delete(b.dataset.k); });
    $("#slotSave").onclick = async () => {
      const slots = [...slotSet].map(k => { const [dow, hour] = k.split("-").map(Number); return { dow, hour }; });
      try { await q(sb.from("teachers").update({ slots }).eq("id", me.id)); toast("حُفظت مواعيدك"); } catch (err) { toast(errText(err)); }
    };

    // الأحداث
    $$("[data-eval]").forEach(b => b.onclick = () => evalModal(sessions.find(s => s.id == b.dataset.eval), names));
    $$("[data-stu]").forEach(b => b.onclick = () => studentFile(b.dataset.stu, names[b.dataset.stu]));
    $$("[data-missed]").forEach(b => b.onclick = async () => { await q(sb.from("sessions").update({ status: "missed" }).eq("id", b.dataset.missed)); toast("سُجل الغياب"); viewTeacher(); });
    $("#newSess").onclick = () => modal(`<h3>حصة جديدة</h3>
      <label class="field">الطالب<select id="ns">${studs.map(s => `<option value="${s.id}">${esc(names[s.id] || "")}</option>`).join("")}</select></label>
      <label class="field">الموعد (بتوقيتك)<input type="datetime-local" id="nt"></label>
      <label class="field">المدة<select id="nd"><option>30</option><option>45</option><option>60</option></select></label><div id="nm"></div>
      <div class="modal-actions"><button class="btn soft" data-close>إلغاء</button><button class="btn" id="nb">حفظ</button></div>`, (box, close) => {
      $("#nb", box).onclick = async () => {
        if (!$("#nt", box).value) { msg($("#nm", box), "اختر الموعد."); return; }
        try { await q(sb.from("sessions").insert({ teacher_id: me.id, student_id: $("#ns", box).value, starts_at: new Date($("#nt", box).value).toISOString(), duration_min: +$("#nd", box).value })); close(); toast("أُضيفت الحصة"); viewTeacher(); }
        catch (err) { msg($("#nm", box), errText(err)); }
      };
    });
    const p = new URLSearchParams(location.search);
    if (p.get("eval")) { const s = sessions.find(x => x.id == p.get("eval")); if (s && !evaluated.has(s.id)) evalModal(s, names); history.replaceState(null, "", "portal.html"); }
  }

  function evalModal(s, names) {
    if (!s) return;
    const crit = [["memorization", "جودة الحفظ"], ["tajwid", "التجويد"], ["makharij", "مخارج الحروف"], ["fluency", "الطلاقة"], ["revision", "المراجعة"]];
    modal(`<h3>تقييم ${esc(names[s.student_id] || "الطالب")}</h3><p class="empty">${fmtDT(s.starts_at)}</p>
      ${crit.map(([k, l]) => `<div class="score-row"><span>${l}</span><span><input type="range" min="1" max="10" value="8" data-k="${k}"> <output>8</output></span></div>`).join("")}
      <div class="score-row"><span>الانضباط والحضور</span><span><input type="range" min="1" max="5" value="5" data-k="discipline"> <output>5</output></span></div>
      <p><b>النتيجة: <span id="ov"></span></b></p>
      <label class="field">ما الذي سمّعه بنجاح؟<input id="ea" placeholder="مثال: البقرة 1–20"></label>
      <label class="field">الأخطاء المتكررة<textarea id="em"></textarea></label>
      <div class="field">نصائح للتحسين</div><div class="chips">${TIPS.map(x => `<label class="chip"><input type="checkbox" value="${esc(x)}">${esc(x)}</label>`).join("")}</div>
      <div class="field">لوح الحصة القادمة (يظهر للطالب)</div>
      <div class="grid g3" style="gap:8px"><select class="inp" id="hs"><option value="">بدون لوح جديد</option>${SURAHS.map((x, i) => `<option value="${i + 1}">${i + 1}. ${x}</option>`).join("")}</select><input class="inp" type="number" id="hf" placeholder="من آية" min="1"><input class="inp" type="number" id="ht" placeholder="إلى آية" min="1"></div>
      <label class="field" style="margin-top:10px">ملاحظة الواجب<input id="eh"></label><div id="emsg"></div>
      <div class="modal-actions"><button class="btn soft" data-close>لاحقًا</button><button class="btn" id="eb">حفظ التقييم</button></div>`, (box, close) => {
      const calc = () => { const vals = crit.map(([k]) => +$(`[data-k=${k}]`, box).value); const ov = +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1); $("#ov", box).textContent = `${gradeOf(ov)} (${ov} / 10)`; return ov; };
      $$("input[type=range]", box).forEach(r => r.oninput = () => { r.nextElementSibling.textContent = r.value; calc(); });
      calc();
      // أخطاء اللوح التي علّمها المعلم أثناء الحصة
      try {
        const mk = JSON.parse(localStorage.getItem("mahdarati-marks-" + s.id) || "null");
        if (mk && mk.lawh) {
          const kinds = { 1: "حفظ", 2: "تجويد", 3: "تردد" };
          const list = (mk.words || []).map(w => `${w.w} (${kinds[w.m]})`).join("، ");
          $("#ea", box).value = `${surahName(mk.lawh.surah)} ${mk.lawh.from}–${mk.lawh.to}`;
          if (list) $("#em", box).value = list;
        }
      } catch {}
      $("#eb", box).onclick = async () => {
        const ov = calc(); const row = { session_id: s.id, teacher_id: me.id, student_id: s.student_id, overall: ov, grade: gradeOf(ov) };
        $$("input[type=range]", box).forEach(r => row[r.dataset.k] = +r.value);
        row.achieved = $("#ea", box).value.trim() || null; row.mistakes = $("#em", box).value.trim() || null;
        row.tips = $$(".chip input:checked", box).map(i => i.value);
        const hs = +$("#hs", box).value;
        if (hs) { const mx = (typeof AYAHS !== "undefined" && AYAHS[hs - 1]) || 286; let f = Math.min(mx, Math.max(1, +$("#hf", box).value || 1)), t = Math.min(mx, Math.max(f, +$("#ht", box).value || f)); $("#hf", box).value = f; $("#ht", box).value = t; }
        row.homework = [hs ? `${surahName(hs)} ${$("#hf", box).value || ""}${$("#ht", box).value ? "–" + $("#ht", box).value : ""}` : "", $("#eh", box).value.trim()].filter(Boolean).join(" · ") || null;
        try {
          await q(sb.from("evaluations").insert(row));
          if (hs) await q(sb.from("assignments").insert({ user_id: s.student_id, teacher_id: me.id, surah: surahName(hs), surah_no: hs, ayah_from: +$("#hf", box).value || null, ayah_to: +$("#ht", box).value || null, note: $("#eh", box).value.trim() || null }));
          localStorage.removeItem("mahdarati-marks-" + s.id);
          close(); toast("حُفظ التقييم ووصل للطالب وولي أمره"); viewTeacher();
        } catch (err) { msg($("#emsg", box), errText(err)); }
      };
    });
  }

  async function studentFile(sid, name) {
    const [prog, evals, assigns] = await Promise.all([
      q(sb.from("student_progress").select("*").eq("user_id", sid).maybeSingle()),
      q(sb.from("evaluations").select("*").eq("student_id", sid).order("created_at")),
      q(sb.from("assignments").select("*").eq("user_id", sid).order("created_at", { ascending: false }).limit(5))
    ]);
    const map = normMap(prog && prog.hizb);
    modal(`<h3>${esc(name || "")}</h3><div id="sfMap"></div><p class="empty">يمكنك تعديل الخريطة بعد كل اختبار.</p>
      <h4>تطور الدرجات</h4>${lineChart(evals.filter(e => e.overall != null).map(e => ({ label: fmtD(e.created_at), v: +e.overall })))}
      <h4>آخر الألواح</h4><ul class="list">${assigns.length ? assigns.map(a => `<li class="item"><div class="grow"><b>${esc(a.surah)} ${a.ayah_from ?? ""}${a.ayah_to ? "–" + a.ayah_to : ""}</b><small>${a.done ? "حفظه ✓" : "قيد الحفظ"}</small></div></li>`).join("") : `<li class="empty">لا يوجد.</li>`}</ul>
      <h4 style="margin-top:12px">آخر التقييمات</h4>${evals.slice(-3).reverse().map(evalBox).join("") || `<p class="empty">لا يوجد.</p>`}
      <div class="modal-actions"><button class="btn soft" data-close>إغلاق</button></div>`, box => {
      let tm = null;
      $("#sfMap", box).appendChild(hizbMap(map, true, arr => { clearTimeout(tm); tm = setTimeout(() => sb.from("student_progress").upsert({ user_id: sid, hizb: arr, updated_at: new Date().toISOString() }).then(({ error }) => toast(error ? errText(error) : "حُفظت الخريطة")), 700); }));
    });
  }

  // =====================================================================
  // ولي الأمر
  // =====================================================================
  async function viewParent() {
    const main = $("#main");
    const links = await q(sb.from("parent_links").select("student_id").eq("parent_id", me.id));
    main.innerHTML = `<h1 class="page-title">متابعة الأبناء</h1><p class="page-sub">ترى هنا تقدم أبنائك المربوطين بحسابك.</p>
      <div class="card" style="margin-bottom:16px"><h3>ربط ابن أو ابنة</h3><p class="empty">اطلب من ابنك الدخول إلى حسابه والضغط على «أنشئ كود الربط»، ثم اكتب الكود هنا.</p>
      <div class="rec-row"><input class="inp" id="code" placeholder="الكود من 6 أرقام" dir="ltr" maxlength="6" style="max-width:200px"><button class="btn" id="link">ربط</button></div><div id="lm"></div></div>
      <div id="kids"></div>`;
    $("#link").onclick = async () => {
      try { await q(sb.rpc("redeem_invite", { p_code: $("#code").value.trim() })); toast("تم الربط"); viewParent(); }
      catch (err) { msg($("#lm"), errText(err)); }
    };
    if (!links.length) { $("#kids").innerHTML = `<p class="empty">لم تربط أي حساب بعد.</p>`; return; }
    for (const { student_id: sid } of links) {
      const [p, stu, prog, sessions, evals, assigns, myRatings] = await Promise.all([
        q(sb.from("profiles").select("*").eq("id", sid).maybeSingle()),
        q(sb.from("students").select("*").eq("id", sid).maybeSingle()),
        q(sb.from("student_progress").select("*").eq("user_id", sid).maybeSingle()),
        q(sb.from("sessions").select("*").eq("student_id", sid).order("starts_at", { ascending: false }).limit(300)),
        q(sb.from("evaluations").select("*").eq("student_id", sid).order("created_at")),
        q(sb.from("assignments").select("*").eq("user_id", sid).eq("done", false).order("created_at", { ascending: false }).limit(1)),
        q(sb.from("teacher_ratings").select("session_id").eq("rater_id", me.id))
      ]);
      const teacher = stu && stu.teacher_id ? await q(sb.from("profiles").select("full_name").eq("id", stu.teacher_id).maybeSingle()) : null;
      const map = normMap(prog && prog.hizb), mem = map.filter(v => v === 2).length, rev = map.filter(v => v === 1).length;
      const st = sessionStats(sessions);
      const upcoming = sessions.filter(s => ["scheduled", "live"].includes(s.status) && new Date(s.starts_at) > Date.now() - 30 * 60e3).reverse().slice(0, 3);
      const rated = new Set(myRatings.map(r => r.session_id));
      const toRate = sessions.filter(s => s.status === "completed" && !rated.has(s.id)).slice(0, 1);
      const sec = document.createElement("section"); sec.className = "card"; sec.style.marginBottom = "18px";
      sec.innerHTML = `<h3>${esc(p && p.full_name || "")} <span class="badge ${p && p.gender}">${secName(p && p.gender)}</span> <small class="badge">${TRACK[stu && stu.track] || ""}</small></h3>
        <p class="empty">${teacher ? `${p && p.gender === "f" ? "المعلمة" : "المعلم"}: ${esc(teacher.full_name)}` : "لم يُختر المعلم بعد"}</p>
        <div class="stats">
          <div class="stat"><b>${Math.round(mem / 60 * 100)}%</b><span>من القرآن</span></div>
          <div class="stat"><b>${mem}</b><span>حزبًا محفوظًا</span></div>
          <div class="stat"><b>${rev}</b><span>حزبًا يحتاج مراجعة</span></div>
          <div class="stat"><b>${st.totalH}</b><span>ساعة إجمالًا</span></div>
          <div class="stat"><b>${st.monthH}</b><span>ساعة هذا الشهر</span></div>
          <div class="stat"><b>${st.attendance == null ? "-" : st.attendance + "%"}</b><span>نسبة الحضور</span></div>
        </div>
        <div class="grid g2">
          <div><h4>أين وصل الآن</h4>${assigns[0] ? `<div class="lawh-card"><b>${esc(assigns[0].surah)}</b><span>الآيات ${assigns[0].ayah_from ?? ""}${assigns[0].ayah_to ? "–" + assigns[0].ayah_to : ""}</span></div>` : `<p class="empty">لا يوجد لوح حالي.</p>`}
            <h4 style="margin-top:14px">الحصص القادمة</h4><ul class="list">${upcoming.length ? upcoming.map(s => `<li class="item"><div class="grow"><b>${fmtDT(s.starts_at)}</b></div></li>`).join("") : `<li class="empty">لا توجد.</li>`}</ul>
            ${toRate.length ? `<p style="margin-top:12px"><button class="btn gold sm" data-prate="${toRate[0].id}">قيّم آخر حصة</button></p>` : ""}</div>
          <div><h4>تطور الدرجات</h4>${lineChart(evals.filter(e => e.overall != null).map(e => ({ label: fmtD(e.created_at), v: +e.overall })))}</div>
          <div><h4>ساعات الحصص</h4>${weeklyHours(sessions)}</div>
          <div><h4>آخر ملاحظات المعلم</h4>${evals.slice(-2).reverse().map(evalBox).join("") || `<p class="empty">لا توجد بعد.</p>`}</div>
          <div class="span2"><h4>خريطة الحفظ</h4><div class="mapbox"></div></div>
        </div>`;
      $(".mapbox", sec).appendChild(hizbMap(map, false));
      $("#kids").appendChild(sec);
      const rb = $("[data-prate]", sec);
      if (rb) rb.onclick = () => rateModal(sessions.find(s => s.id == rb.dataset.prate), sid, viewParent);
    }
    $("#kids").insertAdjacentHTML("beforeend", `<p><button class="linkbtn" id="reportBtn">الإبلاغ عن مشكلة</button></p>`);
    $("#reportBtn").onclick = () => reportModal();
  }

  // =====================================================================
  // الإدارة
  // =====================================================================
  async function viewAdmin() {
    const main = $("#main");
    const [profiles, teachers, students, sessions, ratings, incidents] = await Promise.all([
      q(sb.from("profiles").select("*").order("created_at", { ascending: false })),
      q(sb.from("teachers").select("*")),
      q(sb.from("students").select("*")),
      q(sb.from("sessions").select("id,teacher_id,student_id,status,starts_at,actual_minutes").order("starts_at", { ascending: false }).limit(2000)),
      q(sb.from("teacher_ratings").select("teacher_id,stars")),
      q(sb.from("incidents").select("*").order("created_at", { ascending: false }))
    ]);
    let regs = [], apps = [];
    try { regs = await q(sb.from("student_registrations").select("*").order("created_at", { ascending: false }).limit(50)); } catch {}
    try { apps = await q(sb.from("teacher_applications").select("*").order("created_at", { ascending: false }).limit(50)); } catch {}
    const P = Object.fromEntries(profiles.map(p => [p.id, p]));
    const cnt = (role, g) => profiles.filter(p => p.role === role && (!g || p.gender === g)).length;
    const st = sessionStats(sessions);
    const wk = Date.now() - 7 * 864e5;
    const tRate = id => { const r = ratings.filter(x => x.teacher_id === id); return r.length ? (r.reduce((a, x) => a + x.stars, 0) / r.length).toFixed(1) : "-"; };
    const pendingT = teachers.filter(t => t.status === "pending");
    const approved = teachers.filter(t => t.status === "approved");
    const openInc = incidents.filter(i => i.status === "open");

    main.innerHTML = `<h1 class="page-title">لوحة الإدارة</h1><p class="page-sub">كل الأقسام والمستخدمين</p>
      <div class="stats">
        <div class="stat"><b>${cnt("student", "m")}</b><span>طالبًا (قسم الرجال)</span></div>
        <div class="stat"><b>${cnt("student", "f")}</b><span>طالبة (قسم النساء)</span></div>
        <div class="stat"><b>${approved.length}</b><span>معلمًا معتمدًا</span></div>
        <div class="stat"><b>${pendingT.length}</b><span>طلب معلم جديد</span></div>
        <div class="stat"><b>${cnt("parent")}</b><span>ولي أمر</span></div>
        <div class="stat"><b>${sessions.filter(s => new Date(s.starts_at) > wk && new Date(s.starts_at) <= Date.now()).length}</b><span>حصة هذا الأسبوع</span></div>
        <div class="stat"><b>${st.monthH}</b><span>ساعة تدريس هذا الشهر</span></div>
        <div class="stat"><b>${openInc.length}</b><span>بلاغ مفتوح</span></div>
      </div>
      <div class="grid g2">
        ${openInc.length ? `<div class="card span2"><h3>البلاغات المفتوحة</h3><ul class="list">${openInc.map(i => `<li class="item"><div class="grow"><b>${esc(P[i.reporter_id] && P[i.reporter_id].full_name)} · ${esc(i.kind)}</b><small>${fmtDT(i.created_at)}</small><div>${esc(i.details || "")}</div></div><button class="btn soft sm" data-close-inc="${i.id}">إغلاق</button></li>`).join("")}</ul></div>` : ""}
        <div class="card span2"><h3>طلبات المعلمين بانتظار الموافقة</h3>${pendingT.length ? `<ul class="list">${pendingT.map(t => { const p = P[t.id] || {}; return `<li class="item"><div class="grow"><b>${esc(p.full_name)}</b> <span class="badge ${p.gender}">${secName(p.gender)}</span><small>${(t.riwayat || []).map(r => RIW[r]).join("، ")} · ${t.years ?? "-"} سنة · ${esc(t.ijaza || "")} · ${esc(p.phone || "")}</small></div><button class="btn sm" data-appr="${t.id}">اعتماد</button><button class="btn soft sm" data-rej="${t.id}">رفض</button></li>`; }).join("")}</ul>` : `<p class="empty">لا توجد طلبات.</p>`}</div>
        <div class="card span2"><h3>الطلاب وتوزيعهم على المعلمين</h3><div class="table-wrap"><table class="t"><thead><tr><th>الاسم</th><th>القسم</th><th>المسار</th><th>الهاتف</th><th>المعلم</th><th>الحصص</th></tr></thead><tbody>
          ${students.filter(s => (P[s.id] || {}).role === "student").map(s => { const p = P[s.id] || {}; const opts = approved.filter(t => (P[t.id] || {}).gender === p.gender); return `<tr><td>${esc(p.full_name)}</td><td><span class="badge ${p.gender}">${secName(p.gender)}</span></td><td>${TRACK[s.track] || ""}</td><td dir="ltr">${esc(p.phone || "")}</td><td><select class="inp" data-assign="${s.id}" style="min-width:150px"><option value="">بدون معلم</option>${opts.map(t => `<option value="${t.id}" ${s.teacher_id === t.id ? "selected" : ""}>${esc(P[t.id].full_name)}</option>`).join("")}</select></td><td>${sessions.filter(x => x.student_id === s.id && x.status === "completed").length}</td></tr>`; }).join("") || `<tr><td colspan="6" class="empty">لا يوجد طلاب.</td></tr>`}
        </tbody></table></div></div>
        <div class="card span2"><h3>المعلمون المعتمدون وجودتهم</h3><div class="table-wrap"><table class="t"><thead><tr><th>الاسم</th><th>القسم</th><th>الطلاب</th><th>حصص تمت</th><th>ساعات</th><th>التقييم</th><th></th></tr></thead><tbody>
          ${approved.map(t => { const p = P[t.id] || {}; const ss = sessions.filter(x => x.teacher_id === t.id && x.status === "completed"); const r = tRate(t.id); return `<tr><td>${esc(p.full_name)}</td><td><span class="badge ${p.gender}">${secName(p.gender)}</span></td><td>${students.filter(s => s.teacher_id === t.id).length}</td><td>${ss.length}</td><td>${(ss.reduce((a, x) => a + (x.actual_minutes || 0), 0) / 60).toFixed(1)}</td><td>${r !== "-" && +r < 3.5 ? `<span class="badge bad">${r}</span>` : r}</td><td><button class="btn soft sm" data-susp="${t.id}">إيقاف</button></td></tr>`; }).join("") || `<tr><td colspan="7" class="empty">لا يوجد.</td></tr>`}
        </tbody></table></div></div>
        <div class="card"><h3>طلبات التسجيل من الموقع</h3><ul class="list">${regs.length ? regs.slice(0, 15).map(r => `<li class="item"><div class="grow"><b>${esc(r.name)}</b> <span class="badge ${r.gender}">${secName(r.gender)}</span><small dir="ltr" style="text-align:end">${esc(r.contact)}</small><small>${fmtDT(r.created_at)}</small></div></li>`).join("") : `<li class="empty">لا توجد طلبات.</li>`}</ul></div>
        <div class="card"><h3>طلبات انضمام من الموقع</h3><ul class="list">${apps.length ? apps.slice(0, 15).map(r => `<li class="item"><div class="grow"><b>${esc(r.name)}</b> <span class="badge ${r.gender}">${secName(r.gender)}</span><small dir="ltr" style="text-align:end">${esc(r.contact)}</small><small>${fmtDT(r.created_at)}</small></div></li>`).join("") : `<li class="empty">لا توجد طلبات.</li>`}</ul></div>
        <div class="card"><h3>ساعات التدريس في المنصة</h3>${weeklyHours(sessions)}</div>
        <div class="card"><h3>آخر المسجلين</h3><ul class="list">${profiles.slice(0, 8).map(p => `<li class="item"><div class="grow"><b>${esc(p.full_name)}</b><small>${roleName(p.role, p.gender)} · ${secName(p.gender)} · ${fmtD(p.created_at)}</small></div></li>`).join("")}</ul></div>
      </div>`;

    const setStatus = async (id, status) => { try { await q(sb.from("teachers").update({ status }).eq("id", id)); toast("تم"); viewAdmin(); } catch (err) { toast(errText(err)); } };
    $$("[data-appr]").forEach(b => b.onclick = () => setStatus(b.dataset.appr, "approved"));
    $$("[data-rej]").forEach(b => b.onclick = () => setStatus(b.dataset.rej, "rejected"));
    $$("[data-susp]").forEach(b => b.onclick = () => { if (confirm("إيقاف هذا المعلم؟ لن يظهر للطلاب الجدد.")) setStatus(b.dataset.susp, "pending"); });
    $$("[data-assign]").forEach(sel => sel.onchange = async () => {
      try { await q(sb.from("students").update({ teacher_id: sel.value || null }).eq("id", sel.dataset.assign)); toast("حُفظ التوزيع"); } catch (err) { toast(errText(err)); }
    });
    $$("[data-close-inc]").forEach(b => b.onclick = async () => { await q(sb.from("incidents").update({ status: "closed" }).eq("id", b.dataset.closeInc)); viewAdmin(); });
  }

  boot();
})();
