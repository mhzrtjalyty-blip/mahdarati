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
  const SPECS = { hifz: "تحفيظ القرآن", tajwid: "التجويد", muraja: "المراجعة والتثبيت", noorania: "القاعدة النورانية", mutoon: "المتون", tafsir: "التفسير", qiraat: "القراءات", ijaza: "الإجازة بالسند" };
  const ACCEPTS = { kids: "الأطفال", youth: "الشباب", adults: "الكبار", beginners: "المبتدئون", new: "المسلمون الجدد", special: "ذوو الاحتياجات الخاصة" };
  const GOALS = { full: "حفظ القرآن كاملًا", parts: "حفظ أجزاء محددة", amma: "جزء عمّ", tajwid: "تحسين التلاوة والتجويد", reading: "تعلّم القراءة", revision: "مراجعة المحفوظ", ijaza: "الإجازة بالسند" };
  const DOCK = { ijaza: "إجازة", sanad: "سند", certificate: "شهادة", other: "أخرى" };
  const AUD = { all: "الجميع", m: "قسم الرجال", f: "قسم النساء", student: "الطلاب", teacher: "المعلمون", parent: "أولياء الأمور" };
  const INC = { behavior: "سلوك غير لائق", absence: "غياب المعلم", technical: "مشكلة تقنية", payment: "الدفع", change_teacher: "طلب تغيير المعلم", message: "رسالة غير لائقة", late_teacher: "تأخر المعلم أو إلغاءاته", other: "أخرى" };
  const CKIND = { question: "استفسار", signup: "التسجيل والاشتراك", teacher: "انضمام معلم", suggestion: "اقتراح", complaint: "شكوى", other: "أخرى" };
  const REVST = { pending: "بانتظار المراجعة", published: "منشور", hidden: "مخفي", deleted: "محذوف" };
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
    if (/Invalid login credentials/i.test(m)) return "رقم الهاتف أو كلمة السر غير صحيحة.";
    if (/Email not confirmed/i.test(m)) return "الحساب لم يُفعَّل بعد. تواصل مع الإدارة.";
    if (/already registered|already been registered/i.test(m)) return "هذا الرقم أو الاسم مسجل من قبل. اضغط «دخول».";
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
  const mushafUrl = (riw, su, a, to, lawh) => "mushaf.html?" + new URLSearchParams(Object.entries({ r: riw || "", s: su || "", a: a || "", to: to || "", lawh: lawh ? 1 : "" }).filter(([, v]) => v !== "" && v != null)).toString();
  const bmLine = b => b && b.s ? `سورة ${esc(surahName(b.s))} · الآية ${+b.a || 1}${RIW[b.r] ? ` (${RIW[b.r]})` : ""}${b.at ? " · " + fmtD(b.at) : ""}` : "";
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

  // صور شخصية: تُصغَّر في المتصفح ثم تُرفع إلى مجلد المستخدم
  function resizeImage(file, max = 480) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(b => b ? res(b) : rej(new Error("تعذر تجهيز الصورة")), "image/jpeg", .86);
      };
      img.onerror = () => rej(new Error("الملف ليس صورة صالحة")); img.src = url;
    });
  }
  const urlCache = {};
  async function signed(bucket, path) {
    if (!path) return null;
    const k = bucket + "/" + path; if (urlCache[k]) return urlCache[k];
    const { data } = await sb.storage.from(bucket).createSignedUrl(path, 3600);
    return (urlCache[k] = data ? data.signedUrl : null);
  }
  const initial = n => esc((String(n || "?").trim()[0]) || "?");
  function avatarEl(name, url, cls = "") { return url ? `<img class="av ${cls}" src="${esc(url)}" alt="">` : `<span class="av ${cls}">${initial(name)}</span>`; }
  async function uploadAvatar(file) {
    const blob = await resizeImage(file);
    const path = `${me.id}/avatar-${Date.now()}.jpg`;
    await q(sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: true }));
    const old = profile.avatar_path;
    await q(sb.from("profiles").update({ avatar_path: path }).eq("id", me.id));
    if (old) sb.storage.from("avatars").remove([old]);
    profile.avatar_path = path; return path;
  }
  const chipSet = (name, map, sel) => `<div class="chips">${Object.keys(map).map(k => `<label class="chip"><input type="checkbox" name="${name}" value="${k}" ${(sel || []).includes(k) ? "checked" : ""}>${map[k]}</label>`).join("")}</div>`;
  const chipVals = (name, root) => $$(`input[name=${name}]:checked`, root).map(i => i.value);

  // إعلانات الإدارة أعلى كل لوحة
  async function announcements() {
    const { data } = await sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(5);
    const seen = JSON.parse(localStorage.getItem("mahdarati-ann-seen") || "[]");
    const list = (data || []).filter(a => profile.role === "admin" ? false : !seen.includes(a.id));
    if (!list.length) return;
    $("#main").insertAdjacentHTML("afterbegin", list.map(a => `<div class="ann" data-ann="${a.id}"><div class="grow"><b>📢 ${esc(a.title)}</b>${a.body ? `<div>${esc(a.body)}</div>` : ""}<small>${fmtD(a.created_at)}</small></div><button class="linkbtn" data-ann-x="${a.id}">إخفاء</button></div>`).join(""));
    $$("[data-ann-x]").forEach(b => b.onclick = () => { seen.push(+b.dataset.annX); localStorage.setItem("mahdarati-ann-seen", JSON.stringify(seen.slice(-50))); b.closest(".ann").remove(); });
  }

  // إعدادات الحساب لكل الأدوار
  async function settingsModal() {
    const stu = profile.role === "student" ? await q(sb.from("students").select("*").eq("id", me.id).maybeSingle()) : null;
    let zones = []; try { zones = Intl.supportedValuesOf("timeZone"); } catch {}
    const tz = profile.tz && profile.tz !== "UTC" ? profile.tz : Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zones.length && !zones.includes(tz)) zones = [tz, ...zones];
    const av = await signed("avatars", profile.avatar_path);
    const yr = new Date().getFullYear();
    modal(`<h3>إعدادات حسابي</h3>
      <div class="av-row"><span id="sAv">${avatarEl(profile.full_name, av, "lg")}</span><div><label class="btn soft sm">تغيير الصورة<input type="file" accept="image/*" id="sAvF" hidden></label>
        <p class="empty" style="margin:6px 0 0">${profile.gender === "f" ? "صورتك لا تظهر إلا لقسم النساء والإدارة." : "تظهر صورتك لمن يحق له رؤية ملفك."}</p></div></div>
      <label class="field">الاسم الكامل<input id="sN" value="${esc(profile.full_name)}"></label>
      <div class="grid g2" style="gap:10px">
        <label class="field">رقم واتساب<input id="sP" dir="ltr" value="${esc(profile.phone || "")}"></label>
        <label class="field">بلد الإقامة<input id="sC" value="${esc(profile.country || "")}"></label>
        <label class="field">المنطقة الزمنية${zones.length ? `<select id="sT">${zones.map(z => `<option ${z === tz ? "selected" : ""}>${z}</option>`).join("")}</select>` : `<input id="sT" dir="ltr" value="${esc(tz)}">`}</label>
        <label class="field">سنة الميلاد<input id="sY" type="number" min="1920" max="${yr}" value="${profile.birth_year || ""}"></label>
      </div>
      ${stu ? `<h4>أهدافي في الحفظ</h4>
        <label class="field">هدفي<select id="sG"><option value="">اختر</option>${Object.keys(GOALS).map(k => `<option value="${k}" ${stu.goal === k ? "selected" : ""}>${GOALS[k]}</option>`).join("")}</select></label>
        <label class="field">مقدار الحفظ اليومي الذي أستطيعه<input id="sD" placeholder="مثال: 5 أسطر، أو ثمن حزب" value="${esc(stu.daily_target || "")}"></label>
        <label class="field">ملاحظات لمعلمي<textarea id="sNo" placeholder="أوقات الحفظ المناسبة، صعوبات، أي شيء تريد أن يعرفه معلمك">${esc(stu.notes || "")}</textarea></label>` : ""}
      <h4>تغيير كلمة السر</h4>
      <label class="field">كلمة سر جديدة (اتركها فارغة إن لم ترد تغييرها)<input id="sPw" type="password" dir="ltr" minlength="8" autocomplete="new-password"></label>
      <div id="sM"></div>
      <div class="modal-actions"><button class="btn soft" data-close>إغلاق</button><button class="btn" id="sS">حفظ</button></div>`, (box, close) => {
      $("#sAvF", box).onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        try { msg($("#sM", box), "جارٍ رفع الصورة…", "info"); await uploadAvatar(f); const u = await signed("avatars", profile.avatar_path); $("#sAv", box).innerHTML = avatarEl(profile.full_name, u, "lg"); setWho(); msg($("#sM", box), "حُفظت الصورة", "ok"); }
        catch (err) { msg($("#sM", box), errText(err)); }
      };
      $("#sS", box).onclick = async () => {
        try {
          const upd = { full_name: $("#sN", box).value.trim() || profile.full_name, phone: $("#sP", box).value.trim() || null, country: $("#sC", box).value.trim() || null, tz: $("#sT", box).value, birth_year: +$("#sY", box).value || null };
          await q(sb.from("profiles").update(upd).eq("id", me.id)); Object.assign(profile, upd);
          if (stu) await q(sb.from("students").update({ goal: $("#sG", box).value || null, daily_target: $("#sD", box).value.trim() || null, notes: $("#sNo", box).value.trim() || null }).eq("id", me.id));
          const pw = $("#sPw", box).value; if (pw) await q(sb.auth.updateUser({ password: pw }));
          close(); toast("حُفظت إعداداتك"); setWho(); boot();
        } catch (err) { msg($("#sM", box), errText(err)); }
      };
    });
  }
  async function setWho() {
    $("#whoName").textContent = profile.full_name || me.email;
    const u = await signed("avatars", profile.avatar_path);
    $("#whoAv").innerHTML = avatarEl(profile.full_name, u);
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
  // تفاصيل الشفافية: من ألغى ومتى، ومتى دخل كل طرف، والتأخر
  function sessionTrace(s) {
    const out = [];
    if (s.status === "cancelled" && s.cancelled_by) {
      const who = s.cancelled_by === s.teacher_id ? "المعلم" : s.cancelled_by === s.student_id ? "الطالب" : s.cancelled_by === (me && me.id) ? "أنت" : "ولي الأمر أو الإدارة";
      const late = s.cancelled_at && new Date(s.starts_at) - new Date(s.cancelled_at) < 12 * 3600e3;
      out.push(`ألغاها ${who}${s.cancelled_at ? " في " + fmtD(s.cancelled_at) + " " + fmtT(s.cancelled_at) : ""}${late ? ' <span class="badge bad">إلغاء متأخر</span>' : ""}${s.cancel_reason ? " · السبب: " + esc(s.cancel_reason) : ""}`);
    }
    const lateMin = t => Math.round((new Date(t) - new Date(s.starts_at)) / 60e3);
    if (s.teacher_joined_at || s.student_joined_at) {
      const p = [];
      if (s.teacher_joined_at) { const l = lateMin(s.teacher_joined_at); p.push(`دخل المعلم ${fmtT(s.teacher_joined_at)}${l > 5 ? ` <span class="badge warn">تأخر ${l} د</span>` : ""}`); }
      if (s.student_joined_at) { const l = lateMin(s.student_joined_at); p.push(`دخل الطالب ${fmtT(s.student_joined_at)}${l > 5 ? ` <span class="badge warn">تأخر ${l} د</span>` : ""}`); }
      out.push(p.join(" · "));
    }
    if (s.status === "completed" && s.actual_minutes) out.push(`المدة الفعلية ${s.actual_minutes} دقيقة`);
    return out.length ? `<small class="trace">${out.join("<br>")}</small>` : "";
  }
  function sessionItem(s, otherName, opts = {}) {
    const join = canJoin(s) ? `<a class="btn sm" href="room.html?s=${s.id}">ادخل الحصة</a>` : "";
    const cancel = opts.cancel && s.status === "scheduled" && new Date(s.starts_at) > Date.now() ? `<button class="btn soft sm" data-cancel="${s.id}">إلغاء</button>` : "";
    return `<li class="item"><div class="grow"><b>${fmtDT(s.starts_at)}</b><small>${esc(otherName || "")} · ${s.duration_min} دقيقة · <span class="badge ${s.status === "completed" ? "ok" : s.status === "cancelled" || s.status === "missed" ? "bad" : "warn"}">${STATUS[s.status]}</span></small>${sessionTrace(s)}</div>${join}${cancel}${opts.extra ? opts.extra(s) : ""}</li>`;
  }
  // إلغاء حصة مع السبب، وتنبيه بالإلغاء المتأخر
  function cancelSession(s, after) {
    const late = new Date(s.starts_at) - Date.now() < 12 * 3600e3;
    modal(`<h3>إلغاء الحصة</h3><p class="empty">${fmtDT(s.starts_at)}</p>
      ${late ? `<div class="msg info">الإلغاء قبل أقل من 12 ساعة يُسجَّل «إلغاءً متأخرًا»، ويراه الطرف الآخر وولي الأمر والإدارة.</div>` : ""}
      <label class="field">السبب (يراه الطرف الآخر)<select id="cr"><option>ظرف طارئ</option><option>مرض</option><option>سفر</option><option>مشكلة في الإنترنت</option><option>تعارض مع موعد آخر</option><option value="">سبب آخر</option></select></label>
      <label class="field">توضيح (اختياري)<input id="cx" maxlength="200"></label><div id="cm"></div>
      <div class="modal-actions"><button class="btn soft" data-close>تراجع</button><button class="btn red" id="cb">إلغاء الحصة</button></div>`, (box, close) => {
      $("#cb", box).onclick = async () => {
        const reason = [$("#cr", box).value, $("#cx", box).value.trim()].filter(Boolean).join(": ") || null;
        try { await q(sb.from("sessions").update({ status: "cancelled", cancel_reason: reason }).eq("id", s.id)); close(); toast("أُلغيت الحصة، وسيظهر الإلغاء للطرف الآخر"); after && after(); }
        catch (err) { msg($("#cm", box), errText(err)); }
      };
    });
  }

  // ---------- الدخول والتسجيل ----------
  // الدخول برقم الهاتف أو اسم مستخدم: يُربط داخليًا بعنوان فرعي من بريد المنصة نفسه
  const PLATFORM_MAIL = ["mhzrtjalyty", "gmail.com"];
  function loginId(raw) {
    const v = String(raw || "").trim();
    if (v.includes("@")) return { email: v.toLowerCase() };
    const digits = v.replace(/[\s\-().+]/g, "").replace(/^00/, "");
    if (/^\d{8,15}$/.test(digits)) return { email: `${PLATFORM_MAIL[0]}+${digits}@${PLATFORM_MAIL[1]}`, phone: "+" + digits };
    const user = v.toLowerCase();
    if (/^[a-z][a-z0-9_.]{2,24}$/.test(user)) return { email: `${PLATFORM_MAIL[0]}+u.${user}@${PLATFORM_MAIL[1]}` };
    return { error: "اكتب رقم الهاتف مع رمز الدولة (أرقام فقط)، أو اسم مستخدم بالأحرف اللاتينية يبدأ بحرف." };
  }
  const authMsg = $("#authMsg");
  $("#tabLogin").onclick = () => { $("#tabLogin").classList.add("on"); $("#tabSignup").classList.remove("on"); $("#loginForm").hidden = false; $("#signupForm").hidden = true; msg(authMsg, ""); };
  $("#tabSignup").onclick = () => { $("#tabSignup").classList.add("on"); $("#tabLogin").classList.remove("on"); $("#loginForm").hidden = true; $("#signupForm").hidden = false; msg(authMsg, ""); };
  $$("#signupForm input[name=role]").forEach(r => r.addEventListener("change", () => {
    const role = $("#signupForm input[name=role]:checked").value;
    $("#trackField").hidden = role !== "student"; $("#kidNote").hidden = role !== "student";
  }));
  // فتح نموذج التسجيل مباشرة من الصفحة الرئيسية: portal.html?signup=student|parent|teacher
  (() => {
    const r = new URLSearchParams(location.search).get("signup");
    if (!r) return;
    $("#tabSignup").click();
    const radio = $(`#signupForm input[name=role][value="${["student", "parent", "teacher"].includes(r) ? r : "student"}"]`);
    if (radio) { radio.checked = true; radio.dispatchEvent(new Event("change")); }
  })();
  $("#loginForm").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target); const b = e.target.querySelector("button.btn"); b.disabled = true;
    const id = loginId(f.get("email"));
    if (id.error) { msg(authMsg, id.error); b.disabled = false; return; }
    try { await q(sb.auth.signInWithPassword({ email: id.email, password: f.get("password") })); await boot(); }
    catch (err) { msg(authMsg, errText(err)); }
    b.disabled = false;
  };
  $("#signupForm").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target); const b = e.target.querySelector("button.btn"); b.disabled = true;
    const id = loginId(f.get("phone"));
    if (id.error || f.get("phone").includes("@")) { msg(authMsg, id.error || "اكتب رقم الهاتف أو اسم مستخدم، وليس بريدًا."); b.disabled = false; return; }
    try {
      const data = await q(sb.auth.signUp({
        email: id.email, password: f.get("password"),
        options: {
          emailRedirectTo: location.origin + location.pathname,
          data: { role: f.get("role"), gender: f.get("gender"), full_name: f.get("full_name").trim(), phone: id.phone || null, country: f.get("country"), track: f.get("track"), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ui_lang: "ar" }
        }
      }));
      if (data.session) await boot();
      else { e.target.reset(); $("#tabLogin").click(); msg(authMsg, "تم إنشاء الحساب، لكنه ينتظر تفعيل الإدارة. تواصل مع الإدارة على واتساب.", "ok"); }
    } catch (err) { msg(authMsg, errText(err)); }
    b.disabled = false;
  };
  $("#forgotBtn").onclick = async () => {
    const raw = $("#loginForm input[name=email]").value.trim();
    if (!raw) { msg(authMsg, "اكتب رقم هاتفك أو بريدك في الخانة أولًا."); return; }
    const id = loginId(raw);
    if (id.error) { msg(authMsg, id.error); return; }
    try {
      await q(sb.auth.resetPasswordForEmail(id.email, { redirectTo: location.origin + location.pathname + "?reset=1" }));
      msg(authMsg, raw.includes("@") ? "أرسلنا رابط تغيير كلمة السر إلى بريدك." : "وصل طلبك إلى الإدارة، وسترسل لك رابط تغيير كلمة السر على واتساب.", "ok");
    }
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
    setWho();
    $("#settingsBtn").onclick = settingsModal;
    $("#msgBtn").onclick = () => messagesModal();
    refreshUnread(); clearInterval(window.__unreadT); window.__unreadT = setInterval(refreshUnread, 45000);
    if (profile.suspended) {
      $("#main").innerHTML = `<div class="card" style="max-width:640px;margin:30px auto;text-align:center"><h2>حسابك موقوف مؤقتًا</h2><p class="empty">${esc(profile.suspend_reason || "تواصل مع الإدارة لمعرفة السبب.")}</p><p>يمكنك مراسلة الإدارة لمراجعة الإيقاف.</p><button class="btn" id="askAdmin">💬 راسل الإدارة</button></div>`;
      $("#askAdmin").onclick = () => messagesModal("admin");
      return;
    }
    $("#whoRole").textContent = roleName(profile.role, profile.gender);
    $("#whoSec").textContent = secName(profile.gender);
    $("#whoSec").className = "badge " + profile.gender;
    const views = { student: viewStudent, teacher: viewTeacher, parent: viewParent, admin: viewAdmin };
    const want = new URLSearchParams(location.search).get("teacher");
    if (want) { localStorage.setItem("mahdarati-want-teacher", want); history.replaceState(null, "", "portal.html"); }
    try { await (views[profile.role] || viewStudent)(); announcements(); }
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
        <div class="card"><h3>لوح اليوم</h3>${openLawh.length ? openLawh.map(a => `<div class="lawh-card" style="margin-bottom:8px"><b>${esc(a.surah)}</b><span>الآيات ${a.ayah_from ?? ""}${a.ayah_to ? "–" + a.ayah_to : ""}</span>${a.note ? `<div>${esc(a.note)}</div>` : ""}<div style="margin-top:6px"><button class="btn soft sm" data-done="${a.id}">حفظته ✓</button>${a.surah_no ? ` <a class="btn sm" href="${mushafUrl(stu && stu.riwaya, a.surah_no, a.ayah_from, a.ayah_to, 1)}">📖 افتح في المصحف</a>` : ""}</div></div>`).join("") : `<p class="empty">لا يوجد لوح جديد من معلمك.</p>`}</div>
        <div class="card span2"><h3>📖 مصحفي <small class="badge">${RIW[stu && stu.riwaya] || RIW.warsh}</small></h3>
          ${prog && prog.bookmark && prog.bookmark.s ? `<p>وقفت عند: <b>${bmLine(prog.bookmark)}</b></p>` : `<p class="empty">افتح المصحف واضغط على أي آية ثم «وقفت هنا»، فيُحفظ موضعك هنا ويراه ${profile.gender === "f" ? "معلمتك" : "معلمك"}.</p>`}
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${prog && prog.bookmark && prog.bookmark.s ? `<a class="btn" href="mushaf.html?bm=1">أكمل من حيث وقفت</a>` : ""}
            <a class="btn soft" href="${mushafUrl(stu && stu.riwaya)}">افتح المصحف</a>
            <select id="mzH" aria-label="اختر الحزب" style="border:1px solid var(--line);border-radius:10px;padding:7px 8px">${Array.from({ length: 60 }, (_, i) => `<option value="${i + 1}">الحزب ${i + 1}</option>`).join("")}</select>
            <button class="btn soft sm" id="mzGo">افتح الحزب</button>
          </div></div>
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
      tc.innerHTML = `<h3>${profile.gender === "f" ? "معلمتي" : "معلمي"}</h3><div class="item"><div class="grow"><b><a href="teacher.html?id=${teacher.id}">${esc(teacher.full_name)}</a></b><small>${(tinfo && tinfo.riwayat || []).map(r => RIW[r]).join("، ")}</small><small>${(tinfo && tinfo.langs || []).map(l => LANGS[l] || l).join("، ")}</small></div></div><p style="margin-top:10px"><a class="btn soft sm" href="teacher.html?id=${teacher.id}">الملف الشخصي</a> <a class="btn gold sm" href="teacher.html?id=${teacher.id}#review">اكتب رأيك في ${profile.gender === "f" ? "معلمتك" : "معلمك"}</a> <button class="btn sm" data-msg="${teacher.id}">💬 راسل ${profile.gender === "f" ? "معلمتك" : "معلمك"}</button></p>${tinfo && tinfo.away_until && new Date(tinfo.away_until + "T23:59:59") >= new Date() ? `<div class="msg info" style="margin-top:10px">${profile.gender === "f" ? "معلمتك في إجازة" : "معلمك في إجازة"} حتى ${fmtD(tinfo.away_until)}${tinfo.away_note ? ": " + esc(tinfo.away_note) : ""}</div>` : ""}`;
    } else {
      const want = localStorage.getItem("mahdarati-want-teacher");
      const ts = (await q(sb.from("teachers").select("*").eq("status", "approved"))).sort((a, b) => (b.id === want) - (a.id === want) || (b.featured - a.featured));
      const ps = ts.length ? await q(sb.from("profiles").select("id,full_name").in("id", ts.map(t => t.id))) : [];
      const nm = Object.fromEntries(ps.map(p => [p.id, p.full_name]));
      tc.innerHTML = `<h3>اختر ${profile.gender === "f" ? "معلمتك" : "معلمك"}</h3>${ts.length ? `<ul class="list">${ts.map(t => `<li class="item ${t.id === want ? "hl" : ""}"><div class="grow"><b><a href="teacher.html?id=${t.id}">${esc(nm[t.id] || "")}</a>${t.ijaza_verified ? ' <span class="badge ok">إجازة موثقة</span>' : ""}${t.id === want ? ' <span class="badge warn">اخترته من الدليل</span>' : ""}</b>${t.headline ? `<small>${esc(t.headline)}</small>` : ""}<small>${(t.riwayat || []).map(r => RIW[r]).join("، ")} · ${(t.langs || []).map(l => LANGS[l] || l).join("، ")}${t.years ? ` · ${t.years} سنة خبرة` : ""}</small>${t.bio ? `<small>${esc(t.bio)}</small>` : ""}</div><a class="btn soft sm" href="teacher.html?id=${t.id}">الملف</a><button class="btn sm" data-pick="${t.id}">اختيار</button></li>`).join("")}</ul><p style="margin-top:8px"><a class="linkbtn" href="teachers.html">تصفح دليل المعلمين كاملًا</a></p>` : `<p class="empty">لا يوجد معلمون معتمدون في قسمك بعد. ستتواصل معك الإدارة.</p>`}`;
      $$("[data-pick]", tc).forEach(b => b.onclick = async () => {
        try { await q(sb.from("students").update({ teacher_id: b.dataset.pick }).eq("id", me.id)); localStorage.removeItem("mahdarati-want-teacher"); toast("تم اختيار المعلم"); viewStudent(); }
        catch (err) { toast(errText(err)); }
      });
    }

    // الحجز
    if (teacher && tinfo) renderBooking($("#bookBox"), tinfo, teacher);

    $("#mzGo").onclick = () => { location.href = mushafUrl(stu && stu.riwaya) + "&h=" + $("#mzH").value; };
    { const nxt = map.findIndex(v => v !== 2); if (nxt >= 0) $("#mzH").value = nxt + 1; }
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
    $$("[data-cancel]").forEach(b => b.onclick = () => cancelSession(sessions.find(s => s.id == b.dataset.cancel), viewStudent));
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
          if (t > now + 3600e3 && !busy.has(t) && !(tinfo.away_until && new Date(t).toISOString().slice(0, 10) <= tinfo.away_until)) opts.push(t);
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
      <label class="field">نوع المشكلة<select id="ik"><option value="behavior">سلوك غير لائق</option><option value="absence">غياب المعلم</option><option value="technical">مشكلة تقنية</option><option value="payment">الدفع</option><option value="change_teacher">طلب تغيير المعلم</option><option value="message">رسالة غير لائقة</option><option value="late_teacher">تأخر المعلم أو إلغاءاته المتكررة</option><option value="other">أخرى</option></select></label>
      <label class="field">التفاصيل<textarea id="id"></textarea></label><div id="im"></div>
      <div class="modal-actions"><button class="btn soft" data-close>إغلاق</button><button class="btn red" id="ib">أرسل البلاغ</button></div>`, (box, close) => {
      $("#ib", box).onclick = async () => {
        try { await q(sb.from("incidents").insert({ reporter_id: me.id, session_id: sessionId || null, kind: $("#ik", box).value, details: $("#id", box).value.trim() })); close(); toast("وصل بلاغك للإدارة"); }
        catch (err) { msg($("#im", box), errText(err)); }
      };
    });
  }

  // =====================================================================
  // الرسائل: محفوظة، شفافة لولي الأمر والإدارة، مع فحص وسائل التواصل الخارجية
  // =====================================================================
  const EXT_RE = /(\+?\d[\d\s().-]{7,}\d)|(https?:\/\/)|(www\.)|(wa\.me)|(t\.me)|([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})|(whats ?app)|(telegram)|(instagram)|(snapchat)|(facebook)|(واتس)|(تيليجرام|تلغرام|تليجرام)|(انستغرام|انستقرام)|(سناب)|(فيسبوك)|(ماسنجر)/i;
  const REL = {
    teacher: g => g === "f" ? "المعلمة" : "المعلم", student: g => g === "f" ? "طالبة" : "طالب", parent: () => "ولي أمر",
    child: g => g === "f" ? "ابنتك" : "ابنك", admin: () => "الإدارة", contact: () => "محادثة سابقة", watch: () => "👁 للاطلاع فقط"
  };
  async function refreshUnread() {
    try {
      const { count } = await sb.from("messages").select("id", { count: "exact", head: true }).eq("recipient_id", me.id).is("read_at", null);
      const b = $("#msgN"); if (b) { b.hidden = !count; b.textContent = count || ""; }
    } catch {}
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-msg],[data-watch]");
    if (!b || !me) return;
    if (b.dataset.watch) messagesModal(b.dataset.watch, null, true); else messagesModal(b.dataset.msg, b.dataset.mname);
  });
  function messagesModal(openId, openName, watch) {
    modal(`<div class="msg-head"><h3>الرسائل</h3><button class="btn soft sm" data-close>إغلاق</button></div>
      <p class="msg-note">🔒 الرسائل محفوظة ولا تُحذف. يطّلع عليها ولي أمر الطالب، وتراجعها الإدارة عند البلاغ أو الاشتباه، حمايةً للجميع. لا تشارك أرقام الهواتف أو روابط التواصل الخارجية؛ التواصل يبقى داخل المنصة.</p>
      <div class="msgs"><ul class="msg-list" id="mL"><li class="empty">جارٍ التحميل…</li></ul><div class="msg-thread" id="mT"><p class="empty" style="padding:16px">اختر محادثة من القائمة.</p></div></div>`, (box) => {
      box.classList.add("wide");
      let contacts = [], cur = null, lastSig = "";
      const key = c => c.relation === "watch" ? "w" + c.id : c.id;
      const drawList = () => {
        $("#mL", box).innerHTML = contacts.length ? contacts.map(c => `<li class="msg-c ${cur && key(cur) === key(c) ? "on" : ""}" data-k="${esc(key(c))}"><div><b>${esc(c.full_name)}</b> ${c.unread ? `<span class="nbadge">${c.unread}</span>` : ""}</div><small>${esc((REL[c.relation] || REL.contact)(c.gender))}</small>${c.last_body ? `<small class="last">${esc(c.last_body.slice(0, 60))}</small>` : ""}</li>`).join("")
          : `<li class="empty" style="padding:12px">لا توجد جهات تواصل بعد. تظهر هنا بعد اختيار المعلم أو ربط حساب ولي الأمر.</li>`;
        $$("[data-k]", box).forEach(li => li.onclick = () => { cur = contacts.find(c => key(c) === li.dataset.k); lastSig = ""; drawList(); openThread(); });
      };
      const loadContacts = async () => { try { contacts = (await q(sb.rpc("my_contacts"))) || []; } catch (err) { contacts = []; } };
      const openThread = () => {
        const ro = cur.relation === "watch";
        $("#mT", box).innerHTML = `<div class="msg-top"><b>${esc(cur.full_name)}</b> <small>${esc((REL[cur.relation] || REL.contact)(cur.gender))}</small></div><div class="msg-scroll" id="mS"><p class="empty">جارٍ التحميل…</p></div>
          ${ro ? `<p class="msg-note" style="margin:8px">هذه محادثة ابنك مع معلمه، تراها للاطلاع فقط.</p>` : `<form class="msg-form" id="mF"><textarea id="mI" maxlength="2000" placeholder="اكتب رسالتك…" rows="1"></textarea><button class="btn">إرسال</button></form>`}`;
        if (!ro) {
          const send = async () => {
            const body = $("#mI", box).value.trim(); if (!body) return;
            if (EXT_RE.test(body) && !confirm("رسالتك فيها رقم أو رابط أو وسيلة تواصل خارجية. ستصل، لكنها تُحال إلى الإدارة للمراجعة. هل تريد الإرسال؟")) return;
            $("#mF button", box).disabled = true;
            try { await q(sb.from("messages").insert({ sender_id: me.id, recipient_id: cur.id, body })); $("#mI", box).value = ""; await loadThread(true); loadContacts().then(drawList); }
            catch (err) { toast(errText(err)); }
            finally { const bt = $("#mF button", box); if (bt) bt.disabled = false; }
          };
          $("#mF", box).onsubmit = e => { e.preventDefault(); send(); };
          $("#mI", box).onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
        }
        loadThread(true);
      };
      const loadThread = async (force) => {
        if (!cur || !box.isConnected) return;
        const ro = cur.relation === "watch";
        const a = ro ? cur.id : me.id, b = ro ? cur.other_id : cur.id;
        let rows = [];
        try { rows = (await q(sb.from("messages").select("*").or(`and(sender_id.eq.${a},recipient_id.eq.${b}),and(sender_id.eq.${b},recipient_id.eq.${a})`).order("created_at").limit(500))) || []; } catch (err) { toast(errText(err)); return; }
        const sig = rows.map(m => m.id + ":" + (m.read_at ? 1 : 0) + (m.reported ? 1 : 0)).join(",");
        const sc = $("#mS", box); if (!sc) return;
        if (force || sig !== lastSig) {
          lastSig = sig;
          let day = "";
          sc.innerHTML = rows.length ? rows.map(m => {
            const mine = m.sender_id === a;
            const d = new Date(m.created_at).toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" });
            const sep = d !== day ? `<div class="msg-day">${(day = d)}</div>` : "";
            return `${sep}<div class="bub ${mine ? "mine" : ""}">${esc(m.body)}<small>${fmtT(m.created_at)}${mine && !ro ? (m.read_at ? " · ✓✓ قُرئت" : " · ✓ أُرسلت") : ""}${m.flagged ? " · ⚠ أُحيلت للمراجعة" : ""}${m.reported ? " · 🚩 مبلَّغ عنها" : ""}${!mine && !ro && !m.reported ? ` · <button class="linkbtn" data-rep="${m.id}">إبلاغ</button>` : ""}</small></div>`;
          }).join("") : `<p class="empty">لا توجد رسائل بعد. ابدأ المحادثة بالسلام.</p>`;
          sc.scrollTop = sc.scrollHeight;
          $$("[data-rep]", sc).forEach(x => x.onclick = async () => {
            if (!confirm("الإبلاغ عن هذه الرسالة؟ ستراجعها الإدارة.")) return;
            try { await q(sb.from("messages").update({ reported: true }).eq("id", x.dataset.rep)); toast("وصل البلاغ للإدارة"); loadThread(true); } catch (err) { toast(errText(err)); }
          });
        }
        if (!ro && rows.some(m => m.recipient_id === me.id && !m.read_at)) {
          await sb.from("messages").update({ read_at: new Date().toISOString() }).eq("recipient_id", me.id).eq("sender_id", cur.id).is("read_at", null);
          refreshUnread(); const c = contacts.find(x => key(x) === key(cur)); if (c && c.unread) { c.unread = 0; drawList(); }
        }
      };
      (async () => {
        await loadContacts();
        if (openId) {
          cur = openId === "admin" ? contacts.find(c => c.relation === "admin")
            : contacts.find(c => c.id === openId && (watch ? c.relation === "watch" : c.relation !== "watch"));
          if (!cur && openId !== "admin" && !watch) { cur = { id: openId, full_name: openName || "مستخدم", relation: "contact" }; contacts.unshift(cur); }
        }
        drawList(); if (cur) openThread();
      })();
      const timer = setInterval(async () => {
        if (!box.isConnected) { clearInterval(timer); refreshUnread(); return; }
        await loadContacts(); drawList(); loadThread(false);
      }, 8000);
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
        <div class="card span2"><h3>الحصص القادمة <button class="btn soft sm" id="newSess" ${studs.length ? "" : "disabled"}>+ حصة لطالب</button></h3><ul class="list">${upcoming.length ? upcoming.map(s => sessionItem(s, names[s.student_id], { cancel: true })).join("") : `<li class="empty">لا توجد حصص قادمة.</li>`}</ul>
          ${missedCandidates.length ? `<h4 style="margin-top:14px">حصص فات موعدها ولم تُعقد</h4><ul class="list">${missedCandidates.map(s => sessionItem(s, names[s.student_id], { extra: x => `<button class="btn soft sm" data-missed="${x.id}">غياب الطالب</button>` })).join("")}</ul>` : ""}</div>
        <div class="card span2" id="recsCard"><h3>تلاوات الطلاب بانتظار التصحيح</h3>${recs.length ? "" : `<p class="empty">لا توجد تلاوات جديدة.</p>`}<ul class="list" id="recsList"></ul></div>
        <div class="card span2"><h3>طلابي</h3>${studs.length ? `<ul class="list">${studs.map(s => `<li class="item"><div class="grow"><b>${esc(names[s.id] || "")}</b><small>${TRACK[s.track] || ""} · ${RIW[s.riwaya] || ""}</small></div><button class="btn soft sm" data-msg="${s.id}">💬 راسل</button><button class="btn sm" data-stu="${s.id}">ملف الطالب</button></li>`).join("")}</ul>` : `<p class="empty">${pending ? "سيظهر طلابك بعد اعتماد حسابك." : "لا يوجد طلاب بعد. سيظهرون عندما يختارك الطلاب أو توزعهم الإدارة."}</p>`}</div>
        <div class="card"><h3>ساعات التدريس (آخر 8 أسابيع)</h3>${weeklyHours(sessions)}</div>
        <div class="card" id="profCard"><h3>ملفي التعليمي <a class="btn soft sm" href="teacher.html?id=${me.id}" target="_blank">عرض ملفي العام</a></h3></div>
        <div class="card" id="docsCard"><h3>وثائق الإجازة والسند ${t.ijaza_verified ? '<span class="badge ok">موثقة من الإدارة ✓</span>' : '<span class="badge warn">بانتظار مراجعة الإدارة</span>'}</h3></div>
        <div class="card" id="revCard"><h3>تقييمات ملفي العام</h3></div>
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
    const myAv = await signed("avatars", profile.avatar_path);
    pc.insertAdjacentHTML("beforeend", `
      <div class="av-row"><span id="tAv">${avatarEl(profile.full_name, myAv, "lg")}</span><div><label class="btn soft sm">${profile.avatar_path ? "تغيير صورتي" : "رفع صورة شخصية"}<input type="file" accept="image/*" id="tAvF" hidden></label>
        <p class="empty" style="margin:6px 0 0">${profile.gender === "f" ? "صورتك تظهر لقسم النساء فقط، ولا يراها الرجال." : "صورة واضحة ولائقة تزيد ثقة الطلاب."}</p></div></div>
      <label class="field">عنوان قصير يظهر تحت اسمك<input id="ph" maxlength="90" placeholder="مثال: حافظ للقرآن بروايتي ورش وقالون، مجاز بالسند" value="${esc(t.headline || "")}"></label>
      <div class="field">الروايات التي أُدرّسها</div>${chipSet("riw", RIW, t.riwayat)}
      <div class="field">لغات الشرح</div>${chipSet("lng", LANGS, t.langs)}
      <div class="field">تخصصاتي</div>${chipSet("spc", SPECS, t.specialties)}
      <div class="field">الفئات التي أدرّسها</div>${chipSet("acc", ACCEPTS, t.accepts)}
      <div class="grid g2" style="gap:10px">
        <label class="field">سنوات التدريس<input type="number" min="0" id="py" value="${t.years ?? ""}"></label>
        <label class="field">أقصى عدد للطلاب<input type="number" min="1" id="pm" placeholder="بلا حد" value="${t.max_students ?? ""}"></label>
      </div>
      <div class="grid g2" style="gap:10px">
        <label class="field">في إجازة حتى (لا حجز قبله)<input type="date" id="paw" value="${t.away_until || ""}"></label>
        <label class="field">ملاحظة الإجازة (تظهر للطلاب)<input id="pan" maxlength="120" placeholder="مثال: سفر، أعود إن شاء الله" value="${esc(t.away_note || "")}"></label>
      </div>
      <label class="field">الإجازة (باختصار)<input id="pi" placeholder="مثال: مجاز برواية ورش عن الشيخ فلان" value="${esc(t.ijaza || "")}"></label>
      <label class="field">السند<textarea id="psn" placeholder="اكتب سلسلة السند إن أردت">${esc(t.sanad || "")}</textarea></label>
      <label class="field">السيرة التعليمية<textarea id="pb" rows="5" placeholder="أين حفظت القرآن، المحظرة، الشيوخ، خبرتك في التدريس، طريقتك مع الطلاب">${esc(t.bio || "")}</textarea></label>
      <label class="field">رابط فيديو تعريفي (اختياري)<input id="pv" dir="ltr" placeholder="https://youtube.com/..." value="${esc(t.video_url || "")}"></label>
      <div class="field">عينة من تلاوتك (ملف صوتي، اختياري)</div>
      <div class="rec-row"><label class="btn soft sm">اختيار ملف صوتي<input type="file" accept="audio/*" id="psF" hidden></label><span id="psS">${t.sample_path ? "✓ توجد عينة" : "لا توجد عينة"}</span></div>
      <button class="btn" id="pSave">حفظ الملف</button>`);
    $("#tAvF").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { await uploadAvatar(f); $("#tAv").innerHTML = avatarEl(profile.full_name, await signed("avatars", profile.avatar_path), "lg"); setWho(); toast("حُفظت صورتك"); }
      catch (err) { toast(errText(err)); }
    };
    $("#psF").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 8e6) { toast("الملف أكبر من 8 ميغابايت"); return; }
      try {
        const path = `${me.id}/sample-${Date.now()}.${(f.name.split(".").pop() || "mp3").slice(0, 5)}`;
        await q(sb.storage.from("avatars").upload(path, f, { contentType: f.type || "audio/mpeg" }));
        await q(sb.from("teachers").update({ sample_path: path }).eq("id", me.id));
        if (t.sample_path) sb.storage.from("avatars").remove([t.sample_path]);
        t.sample_path = path; $("#psS").textContent = "✓ رُفعت العينة"; toast("رُفعت عينة التلاوة");
      } catch (err) { toast(errText(err)); }
    };
    $("#pSave").onclick = async () => {
      const v = $("#pv").value.trim();
      if (v && !/^https:\/\//i.test(v)) { toast("رابط الفيديو يجب أن يبدأ بـ https://"); return; }
      try {
        await q(sb.from("teachers").update({
          headline: $("#ph").value.trim() || null, riwayat: chipVals("riw", pc), langs: chipVals("lng", pc), specialties: chipVals("spc", pc), accepts: chipVals("acc", pc),
          years: $("#py").value ? +$("#py").value : null, max_students: $("#pm").value ? +$("#pm").value : null,
          away_until: $("#paw").value || null, away_note: $("#pan").value.trim() || null,
          ijaza: $("#pi").value.trim() || null, sanad: $("#psn").value.trim() || null, bio: $("#pb").value.trim() || null, video_url: v || null
        }).eq("id", me.id));
        toast("حُفظ ملفك");
      } catch (err) { toast(errText(err)); }
    };

    // وثائق الإجازة: خاصة بالمعلم والإدارة
    const dc = $("#docsCard");
    const drawDocs = async () => {
      const docs = await q(sb.from("teacher_docs").select("*").eq("teacher_id", me.id).order("created_at", { ascending: false }));
      $("#docList", dc).innerHTML = docs.length ? docs.map(d => `<li class="item"><div class="grow"><b>${esc(d.title || DOCK[d.kind])}</b><small>${DOCK[d.kind]} · ${fmtD(d.created_at)}</small></div><button class="btn soft sm" data-dview="${esc(d.path)}">عرض</button><button class="btn soft sm" data-ddel="${d.id}">حذف</button></li>`).join("") : `<li class="empty">لم ترفع أي وثيقة بعد.</li>`;
      $$("[data-dview]", dc).forEach(b => b.onclick = async () => { const u = await signed("teacher-docs", b.dataset.dview); if (u) window.open(u, "_blank"); });
      $$("[data-ddel]", dc).forEach(b => b.onclick = async () => {
        if (!confirm("حذف هذه الوثيقة؟")) return;
        const d = docs.find(x => x.id == b.dataset.ddel);
        try { await q(sb.from("teacher_docs").delete().eq("id", d.id)); await sb.storage.from("teacher-docs").remove([d.path]); drawDocs(); } catch (err) { toast(errText(err)); }
      });
    };
    dc.insertAdjacentHTML("beforeend", `<p class="empty">ارفع صورة إجازتك أو سندك (صورة أو PDF). لا يراها إلا أنت والإدارة. بعد المراجعة تظهر علامة «إجازة موثقة» في ملفك العام.</p>
      <div class="grid g2" style="gap:8px"><select class="inp" id="dk">${Object.keys(DOCK).map(k => `<option value="${k}">${DOCK[k]}</option>`).join("")}</select><input class="inp" id="dt" placeholder="عنوان الوثيقة (اختياري)"></div>
      <div class="rec-row"><label class="btn sm">اختيار ملف ورفعه<input type="file" accept="image/*,application/pdf" id="dF" hidden></label><span id="dS"></span></div>
      <ul class="list" id="docList"></ul>`);
    $("#dF").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 10e6) { toast("الملف أكبر من 10 ميغابايت"); return; }
      $("#dS").textContent = "جارٍ الرفع…";
      try {
        const isImg = f.type.startsWith("image/");
        const body = isImg ? await resizeImage(f, 1800) : f;
        const path = `${me.id}/${Date.now()}.${isImg ? "jpg" : "pdf"}`;
        await q(sb.storage.from("teacher-docs").upload(path, body, { contentType: isImg ? "image/jpeg" : f.type }));
        await q(sb.from("teacher_docs").insert({ teacher_id: me.id, path, kind: $("#dk").value, title: $("#dt").value.trim() || null }));
        $("#dS").textContent = "✓ رُفعت"; $("#dt").value = ""; e.target.value = ""; drawDocs();
      } catch (err) { $("#dS").textContent = ""; toast(errText(err)); }
    };
    drawDocs();

    // مراجعة تقييمات الملف العام: نشر أو إخفاء أو حذف، والرد
    const rc = $("#revCard");
    const drawRevs = async () => {
      const revs = await q(sb.rpc("my_reviews"));
      const pend = revs.filter(r => r.status === "pending").length;
      rc.innerHTML = `<h3>تقييمات ملفي العام ${pend ? `<span class="badge warn">${pend} جديد</span>` : ""}</h3><p class="empty">لا يظهر أي تقييم للزوار إلا بعد أن تنشره. النجوم تُحسب في متوسطك ما لم تحذف التقييم.</p>
        <ul class="list">${revs.length ? revs.map(r => `<li class="item review-item"><div class="grow"><b>${"★".repeat(r.stars)}<span class="dim">${"★".repeat(5 - r.stars)}</span> ${esc(r.author)} ${r.verified ? '<span class="badge ok">طالب لديك</span>' : ""} <span class="badge ${r.status === "published" ? "ok" : r.status === "pending" ? "warn" : ""}">${REVST[r.status]}</span></b>
          ${r.comment ? `<div>${esc(r.comment)}</div>` : ""}<small>${fmtD(r.created_at)}</small>
          <div class="rec-row" style="margin-top:6px"><input class="inp" data-reply="${r.id}" placeholder="ردّك (يظهر تحت التقييم)" value="${esc(r.reply || "")}"><button class="btn soft sm" data-rsave="${r.id}">حفظ الرد</button></div></div>
          <div class="rev-actions">${r.status !== "published" ? `<button class="btn sm" data-rst="published" data-rid="${r.id}">نشر</button>` : ""}${r.status !== "hidden" ? `<button class="btn soft sm" data-rst="hidden" data-rid="${r.id}">إخفاء</button>` : ""}<button class="btn soft sm" data-rst="deleted" data-rid="${r.id}">حذف</button></div></li>`).join("") : `<li class="empty">لا توجد تقييمات بعد. شارك رابط ملفك مع طلابك.</li>`}</ul>`;
      $$("[data-rst]", rc).forEach(b => b.onclick = async () => {
        if (b.dataset.rst === "deleted" && !confirm("حذف هذا التقييم؟")) return;
        try { await q(sb.from("teacher_reviews").update({ status: b.dataset.rst }).eq("id", b.dataset.rid)); drawRevs(); } catch (err) { toast(errText(err)); }
      });
      $$("[data-rsave]", rc).forEach(b => b.onclick = async () => {
        try { await q(sb.from("teacher_reviews").update({ reply: $(`[data-reply="${b.dataset.rsave}"]`, rc).value.trim() || null }).eq("id", b.dataset.rsave)); toast("حُفظ الرد"); } catch (err) { toast(errText(err)); }
      });
    };
    drawRevs();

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
    $$("[data-cancel]").forEach(b => b.onclick = () => cancelSession(sessions.find(s => s.id == b.dataset.cancel), viewTeacher));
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
    modal(`<h3>${esc(name || "")}</h3>${prog && prog.bookmark && prog.bookmark.s ? `<p class="msg info">📖 وقف في المصحف عند: <b>${bmLine(prog.bookmark)}</b></p>` : ""}<div id="sfMap"></div><p class="empty">يمكنك تعديل الخريطة بعد كل اختبار.</p>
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
      const teacher = stu && stu.teacher_id ? await q(sb.from("profiles").select("id,full_name").eq("id", stu.teacher_id).maybeSingle()) : null;
      const map = normMap(prog && prog.hizb), mem = map.filter(v => v === 2).length, rev = map.filter(v => v === 1).length;
      const st = sessionStats(sessions);
      const upcoming = sessions.filter(s => ["scheduled", "live"].includes(s.status) && new Date(s.starts_at) > Date.now() - 30 * 60e3).reverse().slice(0, 3);
      const rated = new Set(myRatings.map(r => r.session_id));
      const toRate = sessions.filter(s => s.status === "completed" && !rated.has(s.id)).slice(0, 1);
      const sec = document.createElement("section"); sec.className = "card"; sec.style.marginBottom = "18px";
      sec.innerHTML = `<h3>${esc(p && p.full_name || "")} <span class="badge ${p && p.gender}">${secName(p && p.gender)}</span> <small class="badge">${TRACK[stu && stu.track] || ""}</small></h3>
        <p class="empty">${teacher ? `${p && p.gender === "f" ? "المعلمة" : "المعلم"}: ${esc(teacher.full_name)} <button class="btn soft sm" data-msg="${teacher.id}">💬 راسل ${p && p.gender === "f" ? "المعلمة" : "المعلم"}</button> <button class="btn soft sm" data-watch="${sid}">👁 محادثاتهما</button>` : "لم يُختر المعلم بعد"} <button class="btn soft sm" data-msg="${sid}">💬 راسل ${p && p.gender === "f" ? "ابنتك" : "ابنك"}</button></p>
        <div class="stats">
          <div class="stat"><b>${Math.round(mem / 60 * 100)}%</b><span>من القرآن</span></div>
          <div class="stat"><b>${mem}</b><span>حزبًا محفوظًا</span></div>
          <div class="stat"><b>${rev}</b><span>حزبًا يحتاج مراجعة</span></div>
          <div class="stat"><b>${st.totalH}</b><span>ساعة إجمالًا</span></div>
          <div class="stat"><b>${st.monthH}</b><span>ساعة هذا الشهر</span></div>
          <div class="stat"><b>${st.attendance == null ? "-" : st.attendance + "%"}</b><span>نسبة الحضور</span></div>
        </div>
        <div class="grid g2">
          <div><h4>أين وصل الآن</h4>${assigns[0] ? `<div class="lawh-card"><b>${esc(assigns[0].surah)}</b><span>الآيات ${assigns[0].ayah_from ?? ""}${assigns[0].ayah_to ? "–" + assigns[0].ayah_to : ""}</span></div>` : `<p class="empty">لا يوجد لوح حالي.</p>`}${prog && prog.bookmark && prog.bookmark.s ? `<p style="margin-top:8px">📖 آخر موضع في المصحف: <b>${bmLine(prog.bookmark)}</b></p>` : ""}
            <h4 style="margin-top:14px">الحصص القادمة</h4><ul class="list">${upcoming.length ? upcoming.map(s => `<li class="item"><div class="grow"><b>${fmtDT(s.starts_at)}</b></div></li>`).join("") : `<li class="empty">لا توجد.</li>`}</ul>
            ${toRate.length ? `<p style="margin-top:12px"><button class="btn gold sm" data-prate="${toRate[0].id}">قيّم آخر حصة</button></p>` : ""}</div>
          <div><h4>تطور الدرجات</h4>${lineChart(evals.filter(e => e.overall != null).map(e => ({ label: fmtD(e.created_at), v: +e.overall })))}</div>
          <div><h4>ساعات الحصص</h4>${weeklyHours(sessions)}</div>
          <div><h4>آخر ملاحظات المعلم</h4>${evals.slice(-2).reverse().map(evalBox).join("") || `<p class="empty">لا توجد بعد.</p>`}</div>
          <div class="span2"><h4>سجل الحصص والحضور</h4><ul class="list">${sessions.filter(s => new Date(s.starts_at) <= Date.now()).slice(0, 8).map(s => sessionItem(s, teacher && teacher.full_name)).join("") || `<li class="empty">لا توجد حصص بعد.</li>`}</ul></div>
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
      q(sb.from("sessions").select("id,teacher_id,student_id,status,starts_at,actual_minutes,cancelled_by,cancelled_at,teacher_joined_at").order("starts_at", { ascending: false }).limit(2000)),
      q(sb.from("teacher_ratings").select("teacher_id,stars")),
      q(sb.from("incidents").select("*").order("created_at", { ascending: false }))
    ]);
    const [reviews, anns, docs] = await Promise.all([
      q(sb.from("teacher_reviews").select("*").order("created_at", { ascending: false }).limit(200)),
      q(sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(30)),
      q(sb.from("teacher_docs").select("id,teacher_id"))
    ]);
    let regs = [], apps = [], flagged = [];
    try { flagged = await q(sb.rpc("flagged_messages")) || []; } catch {}
    let contacts = [];
    try { contacts = await q(sb.from("contact_messages").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(50)) || []; } catch {}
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
        ${openInc.length ? `<div class="card span2"><h3>البلاغات المفتوحة</h3><ul class="list">${openInc.map(i => `<li class="item"><div class="grow"><b>${esc(P[i.reporter_id] && P[i.reporter_id].full_name)} · ${esc(INC[i.kind] || i.kind)}</b><small>${fmtDT(i.created_at)}</small><div>${esc(i.details || "")}</div></div><button class="btn soft sm" data-close-inc="${i.id}">إغلاق</button></li>`).join("")}</ul></div>` : ""}
        ${flagged.length ? `<div class="card span2"><h3>رسائل تحتاج مراجعة (${flagged.length})</h3><p class="empty">رسائل فيها رقم هاتف أو رابط أو وسيلة تواصل خارجية، أو أبلغ عنها المستلم.</p><ul class="list">${flagged.slice(0, 30).map(m => `<li class="item"><div class="grow"><b>${esc(m.sender)} ← ${esc(m.recipient)}</b> ${m.reported ? '<span class="badge bad">مبلَّغ عنها</span>' : ""} ${m.flagged ? '<span class="badge warn">تواصل خارجي</span>' : ""}<small>${fmtDT(m.created_at)}</small><div>${esc(m.body)}</div></div></li>`).join("")}</ul></div>` : ""}
        ${contacts.length ? `<div class="card span2"><h3>رسائل «تواصل معنا» (${contacts.length})</h3><ul class="list">${contacts.map(c => `<li class="item"><div class="grow"><b>${esc(c.name)}</b> <span class="badge">${esc(CKIND[c.kind] || c.kind)}</span><small dir="ltr" style="text-align:end">${esc(c.contact)}</small><small>${fmtDT(c.created_at)}</small><div>${esc(c.body)}</div></div><button class="btn soft sm" data-cclose="${c.id}">تم الرد</button></li>`).join("")}</ul></div>` : ""}
        <div class="card span2"><h3>طلبات المعلمين بانتظار الموافقة</h3>${pendingT.length ? `<ul class="list">${pendingT.map(t => { const p = P[t.id] || {}; return `<li class="item"><div class="grow"><b>${esc(p.full_name)}</b> <span class="badge ${p.gender}">${secName(p.gender)}</span><small>${(t.riwayat || []).map(r => RIW[r]).join("، ")} · ${t.years ?? "-"} سنة · ${esc(t.ijaza || "")} · ${esc(p.phone || "")}</small></div><button class="btn soft sm" data-docs="${t.id}">الوثائق (${docs.filter(d => d.teacher_id === t.id).length})</button><a class="btn soft sm" href="teacher.html?id=${t.id}" target="_blank">الملف</a><button class="btn sm" data-appr="${t.id}">اعتماد</button><button class="btn soft sm" data-rej="${t.id}">رفض</button></li>`; }).join("")}</ul>` : `<p class="empty">لا توجد طلبات.</p>`}</div>
        <div class="card span2"><h3>الطلاب وتوزيعهم على المعلمين</h3><div class="table-wrap"><table class="t"><thead><tr><th>الاسم</th><th>القسم</th><th>المسار</th><th>الهاتف</th><th>المعلم</th><th>الحصص</th></tr></thead><tbody>
          ${students.filter(s => (P[s.id] || {}).role === "student").map(s => { const p = P[s.id] || {}; const opts = approved.filter(t => (P[t.id] || {}).gender === p.gender); return `<tr><td>${esc(p.full_name)}</td><td><span class="badge ${p.gender}">${secName(p.gender)}</span></td><td>${TRACK[s.track] || ""}</td><td dir="ltr">${esc(p.phone || "")}</td><td><select class="inp" data-assign="${s.id}" style="min-width:150px"><option value="">بدون معلم</option>${opts.map(t => `<option value="${t.id}" ${s.teacher_id === t.id ? "selected" : ""}>${esc(P[t.id].full_name)}</option>`).join("")}</select></td><td>${sessions.filter(x => x.student_id === s.id && x.status === "completed").length}</td></tr>`; }).join("") || `<tr><td colspan="6" class="empty">لا يوجد طلاب.</td></tr>`}
        </tbody></table></div></div>
        <div class="card span2"><h3>المعلمون المعتمدون وجودتهم</h3><div class="table-wrap"><table class="t"><thead><tr><th>الاسم</th><th>القسم</th><th>الطلاب</th><th>حصص تمت</th><th>ساعات</th><th>تقييم الحصص</th><th>إلغاءات / تأخر</th><th>تقييم الملف</th><th>موثّق</th><th>مميّز</th><th></th></tr></thead><tbody>
          ${approved.map(t => { const p = P[t.id] || {}; const ss = sessions.filter(x => x.teacher_id === t.id && x.status === "completed"); const r = tRate(t.id); return `<tr><td>${esc(p.full_name)}</td><td><span class="badge ${p.gender}">${secName(p.gender)}</span></td><td>${students.filter(s => s.teacher_id === t.id).length}</td><td>${ss.length}</td><td>${(ss.reduce((a, x) => a + (x.actual_minutes || 0), 0) / 60).toFixed(1)}</td><td>${r !== "-" && +r < 3.5 ? `<span class="badge bad">${r}</span>` : r}</td><td>${(() => { const c = sessions.filter(x => x.teacher_id === t.id && x.status === "cancelled" && x.cancelled_by === t.id).length; const l = sessions.filter(x => x.teacher_id === t.id && x.teacher_joined_at && new Date(x.teacher_joined_at) - new Date(x.starts_at) > 5 * 60e3).length; return `${c >= 3 ? `<span class="badge bad">${c}</span>` : c} / ${l >= 3 ? `<span class="badge bad">${l}</span>` : l}`; })()}</td><td>${(() => { const rv = reviews.filter(x => x.teacher_id === t.id && x.status !== "deleted"); return rv.length ? (rv.reduce((a, x) => a + x.stars, 0) / rv.length).toFixed(1) + ` (${rv.length})` : "-"; })()}</td><td><input type="checkbox" data-flag="ijaza_verified" data-tid="${t.id}" ${t.ijaza_verified ? "checked" : ""}></td><td><input type="checkbox" data-flag="featured" data-tid="${t.id}" ${t.featured ? "checked" : ""}></td><td style="white-space:nowrap"><button class="btn soft sm" data-docs="${t.id}">الوثائق</button> <a class="btn soft sm" href="teacher.html?id=${t.id}" target="_blank">الملف</a> <button class="btn soft sm" data-susp="${t.id}">إيقاف</button></td></tr>`; }).join("") || `<tr><td colspan="11" class="empty">لا يوجد.</td></tr>`}
        </tbody></table></div></div>
        <div class="card span2"><h3>تقييمات ملفات المعلمين</h3><p class="empty">المعلم ينشر التقييمات أو يخفيها. الإدارة ترى كل شيء، حتى المحذوف، وتستطيع استعادته.</p><div class="table-wrap"><table class="t"><thead><tr><th>المعلم</th><th>الكاتب</th><th>النجوم</th><th>التعليق</th><th>الحالة</th><th></th></tr></thead><tbody>
          ${reviews.map(r => `<tr><td>${esc((P[r.teacher_id] || {}).full_name)}</td><td>${esc((P[r.author_id] || {}).full_name)} ${r.verified ? '<span class="badge ok">طالب</span>' : ""}</td><td>${r.stars}★</td><td style="max-width:320px">${esc(r.comment || "")}${r.reply ? `<br><small>الرد: ${esc(r.reply)}</small>` : ""}</td><td><span class="badge ${r.status === "published" ? "ok" : r.status === "deleted" ? "bad" : "warn"}">${REVST[r.status]}</span></td><td style="white-space:nowrap">${r.status !== "published" ? `<button class="btn soft sm" data-rv="published" data-rid="${r.id}">نشر</button>` : ""} ${r.status !== "hidden" ? `<button class="btn soft sm" data-rv="hidden" data-rid="${r.id}">إخفاء</button>` : ""} <button class="btn soft sm" data-rvdel="${r.id}">حذف نهائي</button></td></tr>`).join("") || `<tr><td colspan="6" class="empty">لا توجد تقييمات.</td></tr>`}
        </tbody></table></div></div>
        <div class="card"><h3>إعلان جديد</h3>
          <label class="field">العنوان<input id="anT" maxlength="120"></label>
          <label class="field">النص<textarea id="anB"></textarea></label>
          <label class="field">يظهر لـ<select id="anA">${Object.keys(AUD).map(k => `<option value="${k}">${AUD[k]}</option>`).join("")}</select></label>
          <button class="btn" id="anS">نشر الإعلان</button>
          <ul class="list" style="margin-top:12px">${anns.map(a => `<li class="item"><div class="grow"><b>${esc(a.title)}</b><small>${AUD[a.audience]} · ${fmtD(a.created_at)}</small></div><button class="btn soft sm" data-andel="${a.id}">حذف</button></li>`).join("") || `<li class="empty">لا توجد إعلانات.</li>`}</ul></div>
        <div class="card"><h3>كل المستخدمين (${profiles.length})</h3><input class="inp" id="uQ" placeholder="ابحث بالاسم أو الهاتف أو البلد"><div class="table-wrap" style="max-height:420px;overflow-y:auto;margin-top:8px"><table class="t"><thead><tr><th>الاسم</th><th>الدور</th><th>القسم</th><th>الهاتف</th><th>البلد</th><th></th></tr></thead><tbody id="uB">
          ${profiles.map(p => `<tr data-u="${esc([p.full_name, p.phone, p.country].join(" ").toLowerCase())}"><td>${esc(p.full_name)}</td><td>${roleName(p.role, p.gender)}</td><td><span class="badge ${p.gender}">${secName(p.gender)}</span></td><td dir="ltr">${esc(p.phone || "")}</td><td>${esc(p.country || "")}</td><td style="white-space:nowrap">${p.id !== me.id ? `<button class="btn soft sm" data-msg="${p.id}" data-mname="${esc(p.full_name)}">💬</button> <button class="btn soft sm ${p.suspended ? "" : "red-t"}" data-ususp="${p.id}" data-on="${p.suspended ? 1 : 0}">${p.suspended ? "تفعيل" : "إيقاف"}</button>` : ""}${p.suspended ? ' <span class="badge bad">موقوف</span>' : ""}${p.is_demo ? ' <span class="badge">تجريبي</span>' : ""}</td></tr>`).join("")}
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
    $$("[data-docs]").forEach(b => b.onclick = () => docsModal(b.dataset.docs, P[b.dataset.docs], teachers.find(t => t.id === b.dataset.docs)));
    $$("[data-flag]").forEach(c => c.onchange = async () => {
      try { await q(sb.from("teachers").update({ [c.dataset.flag]: c.checked }).eq("id", c.dataset.tid)); toast("حُفظ"); } catch (err) { c.checked = !c.checked; toast(errText(err)); }
    });
    $$("[data-rv]").forEach(b => b.onclick = async () => { try { await q(sb.from("teacher_reviews").update({ status: b.dataset.rv }).eq("id", b.dataset.rid)); viewAdmin(); } catch (err) { toast(errText(err)); } });
    $$("[data-rvdel]").forEach(b => b.onclick = async () => { if (!confirm("حذف التقييم نهائيًا؟")) return; try { await q(sb.from("teacher_reviews").delete().eq("id", b.dataset.rvdel)); viewAdmin(); } catch (err) { toast(errText(err)); } });
    $("#anS").onclick = async () => {
      const title = $("#anT").value.trim(); if (!title) { toast("اكتب عنوان الإعلان"); return; }
      try { await q(sb.from("announcements").insert({ title, body: $("#anB").value.trim() || null, audience: $("#anA").value })); toast("نُشر الإعلان"); viewAdmin(); } catch (err) { toast(errText(err)); }
    };
    $$("[data-andel]").forEach(b => b.onclick = async () => { try { await q(sb.from("announcements").delete().eq("id", b.dataset.andel)); viewAdmin(); } catch (err) { toast(errText(err)); } });
    $("#uQ").oninput = e => { const v = e.target.value.trim().toLowerCase(); $$("#uB tr").forEach(tr => tr.hidden = v && !tr.dataset.u.includes(v)); };
    $$("[data-ususp]").forEach(b => b.onclick = async () => {
      const on = b.dataset.on === "1";
      let reason = null;
      if (!on) { reason = prompt("سبب الإيقاف (يراه صاحب الحساب):", "مخالفة شروط المنصة"); if (reason === null) return; }
      try { await q(sb.from("profiles").update({ suspended: !on, suspend_reason: on ? null : reason }).eq("id", b.dataset.ususp)); toast(on ? "فُعّل الحساب" : "أُوقف الحساب"); viewAdmin(); } catch (err) { toast(errText(err)); }
    });
    $$("[data-cclose]").forEach(b => b.onclick = async () => { try { await q(sb.from("contact_messages").update({ status: "closed" }).eq("id", b.dataset.cclose)); viewAdmin(); } catch (err) { toast(errText(err)); } });
    $$("[data-close-inc]").forEach(b => b.onclick = async () => { await q(sb.from("incidents").update({ status: "closed" }).eq("id", b.dataset.closeInc)); viewAdmin(); });
  }

  // وثائق معلم: مراجعة الإدارة وتوثيق الإجازة
  async function docsModal(tid, p, t) {
    const docs = await q(sb.from("teacher_docs").select("*").eq("teacher_id", tid).order("created_at", { ascending: false }));
    const urls = await Promise.all(docs.map(d => signed("teacher-docs", d.path)));
    modal(`<h3>وثائق ${esc(p && p.full_name)}</h3>
      ${t && t.ijaza ? `<p><b>الإجازة:</b> ${esc(t.ijaza)}</p>` : ""}${t && t.sanad ? `<p><b>السند:</b> ${esc(t.sanad)}</p>` : ""}
      <div class="docs-grid">${docs.length ? docs.map((d, i) => `<a class="doc" href="${esc(urls[i] || "#")}" target="_blank">${d.path.endsWith(".pdf") ? `<span class="doc-pdf">PDF</span>` : `<img src="${esc(urls[i] || "")}" alt="">`}<small>${esc(d.title || DOCK[d.kind])}</small></a>`).join("") : `<p class="empty">لم يرفع المعلم أي وثيقة.</p>`}</div>
      <label class="chip" style="margin-top:12px"><input type="checkbox" id="dvV" ${t && t.ijaza_verified ? "checked" : ""}>الإجازة موثقة (تظهر علامة في ملفه العام)</label>
      <label class="chip"><input type="checkbox" id="dvF" ${t && t.featured ? "checked" : ""}>معلم مميز (يظهر أولًا في الدليل)</label>
      <div class="modal-actions"><button class="btn soft" data-close>إغلاق</button><button class="btn" id="dvS">حفظ</button></div>`, (box, close) => {
      $("#dvS", box).onclick = async () => {
        try { await q(sb.from("teachers").update({ ijaza_verified: $("#dvV", box).checked, featured: $("#dvF", box).checked }).eq("id", tid)); close(); toast("حُفظ"); viewAdmin(); } catch (err) { toast(errText(err)); }
      };
    });
  }

  boot();
})();
