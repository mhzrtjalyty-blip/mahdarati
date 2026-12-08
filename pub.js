// الصفحات العامة: دليل المعلمين (teachers.html) وملف المعلم (teacher.html)
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CFG = window.MAHDARATI_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) { $("#configView").hidden = false; return; }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  window.__sb = sb;

  const RIW = { warsh: "ورش عن نافع", qalun: "قالون عن نافع", hafs: "حفص عن عاصم" };
  const LANGS = { ar: "العربية", fr: "الفرنسية", en: "الإنجليزية", es: "الإسبانية" };
  const SPECS = { hifz: "تحفيظ القرآن", tajwid: "التجويد", muraja: "المراجعة والتثبيت", noorania: "القاعدة النورانية", mutoon: "المتون", tafsir: "التفسير", qiraat: "القراءات", ijaza: "الإجازة بالسند" };
  const ACCEPTS = { kids: "الأطفال", youth: "الشباب", adults: "الكبار", beginners: "المبتدئون", new: "المسلمون الجدد", special: "ذوو الاحتياجات الخاصة" };
  const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const LOC = "ar-u-nu-latn";
  const stars = (v, n = 5) => { const r = Math.round(+v || 0); return `<span class="stars-static">${"★".repeat(r)}<span class="dim">${"★".repeat(n - r)}</span></span>`; };
  const initial = n => esc((String(n || "?").trim()[0]) || "?");
  const av = (name, url, cls = "") => url ? `<img class="av ${cls}" src="${esc(url)}" alt="">` : `<span class="av ${cls}">${initial(name)}</span>`;
  const chips = (arr, map) => (arr || []).filter(k => map[k]).map(k => `<span class="chip">${map[k]}</span>`).join("");
  const teacherWord = g => g === "f" ? "المعلمة" : "المعلم";
  function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }
  function errText(e) {
    const m = (e && e.message) || String(e);
    if (/duplicate key|teacher_reviews_teacher_id_author_id/i.test(m)) return "لقد قيّمت هذا المعلم من قبل، ويمكنك تعديل تقييمك.";
    return m;
  }

  let me = null, myProfile = null;
  async function who() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    me = session.user;
    const { data } = await sb.from("profiles").select("id,role,gender,full_name").eq("id", me.id).maybeSingle();
    myProfile = data;
    if (myProfile) document.querySelectorAll(".h-acc, .h-drawer .btn").forEach(a => a.textContent = "حسابي");
  }
  async function signedMany(paths) {
    const list = paths.filter(Boolean);
    if (!list.length) return {};
    const { data } = await sb.storage.from("avatars").createSignedUrls(list, 3600);
    return Object.fromEntries((data || []).filter(d => d.signedUrl).map(d => [d.path, d.signedUrl]));
  }

  // عدد الطلاب من الحد الأقصى الذي حدده المعلم
  function capHtml(t) {
    const full = t.max_students && t.students >= t.max_students;
    return `<div class="cap"><div class="cap-row"><span>الطلاب</span><b>${t.students}${t.max_students ? ` / ${t.max_students}` : ""}</b></div>${t.max_students ? `<div class="cap-bar"><i style="width:${Math.min(100, t.students / t.max_students * 100)}%"></i></div>` : ""}<div class="cap-row" style="margin-top:4px"><span></span><span class="badge ${full ? "bad" : "ok"}">${full ? "مكتمل" : "مقاعد متاحة"}</span></div></div>`;
  }

  // ===================== الدليل =====================
  async function listPage() {
    const fill = (id, map) => $(id).insertAdjacentHTML("beforeend", Object.keys(map).map(k => `<option value="${k}">${map[k]}</option>`).join(""));
    fill("#fr", RIW); fill("#fl", LANGS); fill("#fs", SPECS);
    let g = new URLSearchParams(location.search).get("g") || (myProfile && myProfile.gender) || "m";
    const cache = {};
    const load = async () => {
      document.body.classList.toggle("sec-f", g === "f");
      $$(".seg button").forEach(b => b.classList.toggle("on", b.dataset.g === g));
      if (!cache[g]) {
        $("#list").innerHTML = `<p class="empty">جارٍ التحميل…</p>`;
        const { data, error } = await sb.rpc("public_teachers", { p_gender: g });
        if (error) { $("#list").innerHTML = `<p class="msg err">${esc(error.message)}</p>`; return; }
        const urls = await signedMany(data.map(t => t.avatar_path));
        cache[g] = data.map(t => ({ ...t, url: urls[t.avatar_path] }));
      }
      draw();
    };
    const draw = () => {
      const qv = $("#fq").value.trim().toLowerCase(), r = $("#fr").value, l = $("#fl").value, sp = $("#fs").value;
      const rows = cache[g].filter(t => (!qv || `${t.full_name} ${t.country || ""} ${t.headline || ""}`.toLowerCase().includes(qv))
        && (!r || (t.riwayat || []).includes(r)) && (!l || (t.langs || []).includes(l)) && (!sp || (t.specialties || []).includes(sp)));
      $("#count").textContent = `${rows.length} ${g === "f" ? "معلمة" : "معلم"}`;
      $("#list").innerHTML = rows.length ? rows.map(t => `<a class="tcard" href="teacher.html?id=${t.id}">
          ${t.featured ? `<span class="ribbon">مميز</span>` : ""}
          <div class="top">${av(t.full_name, t.url, "lg")}<div><b>${esc(t.full_name)}</b>${t.ijaza_verified ? ` <span class="badge ok">إجازة موثقة ✓</span>` : ""}<br><small>${esc(t.country || "")}${t.years ? ` · ${t.years} سنة خبرة` : ""}</small><br>${t.reviews ? `${stars(t.rating)} <small>${t.rating} (${t.reviews})</small>` : `<small>لا توجد تقييمات بعد</small>`}</div></div>
          ${t.headline ? `<div>${esc(t.headline)}</div>` : ""}
          <div class="chips" style="margin:0">${chips(t.riwayat, RIW)}${chips(t.langs, LANGS)}</div>
          ${(t.specialties || []).length ? `<small>${t.specialties.filter(k => SPECS[k]).map(k => SPECS[k]).join(" · ")}</small>` : ""}
          ${capHtml(t)}
        </a>`).join("") : `<p class="empty">لا يوجد ${g === "f" ? "معلمات" : "معلمون"} بهذه المواصفات بعد.</p>`;
    };
    $$(".seg button").forEach(b => b.onclick = () => { g = b.dataset.g; load(); });
    ["#fq", "#fr", "#fl", "#fs"].forEach(id => $(id).addEventListener("input", () => cache[g] && draw()));
    load();
  }

  // ===================== ملف المعلم =====================
  function availHtml(slots) {
    if (!slots || !slots.length) return `<p class="empty">لم تُحدد المواعيد بعد.</p>`;
    const base = new Date(); base.setUTCHours(0, 0, 0, 0); base.setUTCDate(base.getUTCDate() - base.getUTCDay());
    const byDay = Array.from({ length: 7 }, () => []);
    slots.forEach(s => { const d = new Date(+base + s.dow * 864e5 + s.hour * 3600e3); byDay[d.getDay()].push(d.getHours()); });
    return `<div class="avail">${byDay.map((hs, i) => `<div><b>${DAYS[i]}</b>${hs.sort((a, b) => a - b).map(h => `<span>${String(h).padStart(2, "0")}:00</span>`).join("") || `<small class="empty">—</small>`}</div>`).join("")}</div>
      <p class="empty" style="margin-top:8px">الأوقات بتوقيتك: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</p>`;
  }

  function demoBanner(on) {
    if (!on || document.getElementById("demoBar")) return;
    const b = document.createElement("div");
    b.id = "demoBar";
    b.textContent = "عرض تجريبي: المعلمون والطلاب والتقييمات الظاهرة الآن أمثلة توضيحية وليست حسابات حقيقية.";
    b.style.cssText = "position:relative;z-index:100;background:#b8860b;color:#fff;text-align:center;font:600 13.5px/1.5 inherit;padding:7px 12px";
    document.body.prepend(b);
  }
  sb.rpc("public_stats").then(({ data }) => demoBanner(data && data.demo)).catch(() => {});

  async function profilePage() {
    const id = new URLSearchParams(location.search).get("id");
    const { data: t, error } = id ? await sb.rpc("public_teacher", { p_id: id }) : { data: null };
    if (error || !t) { $("#hero").innerHTML = `<p class="msg err">لم نجد هذا الملف، أو أنه غير منشور بعد.</p><p><a class="btn" href="teachers.html">كل المعلمين</a></p>`; return; }
    document.title = `${t.full_name} | محظرتي`;
    document.body.classList.toggle("sec-f", t.gender === "f");
    $("#crumb").textContent = `${t.gender === "f" ? "قسم النساء" : "قسم الرجال"} · ${teacherWord(t.gender)}`;
    const urls = await signedMany([t.avatar_path]);
    let sample = null;
    if (t.sample_path) { const { data } = await sb.storage.from("avatars").createSignedUrl(t.sample_path, 3600); sample = data && data.signedUrl; }
    const isMe = me && me.id === t.id;
    const since = new Date(t.since).toLocaleDateString(LOC, { month: "long", year: "numeric" });

    $("#hero").innerHTML = `${av(t.full_name, urls[t.avatar_path], "xl")}
      <div class="grow"><h1>${esc(t.full_name)}</h1>${t.headline ? `<p class="sub">${esc(t.headline)}</p>` : ""}
        <div class="chips" style="margin:0">${t.ijaza_verified ? `<span class="badge ok">إجازة موثقة من الإدارة ✓</span>` : ""}${t.featured ? `<span class="badge warn">معلم مميز</span>` : ""}<span class="badge ${t.gender}">${t.gender === "f" ? "قسم النساء" : "قسم الرجال"}</span>${t.country ? `<span class="badge">${esc(t.country)}</span>` : ""}</div>
        <p style="margin:10px 0 0">${t.reviews ? `${stars(t.rating)} <b>${t.rating}</b> <small>(${t.reviews} تقييم)</small>` : `<small class="empty">لا توجد تقييمات بعد</small>`}</p></div>
      <div>${isMe ? `<a class="btn soft" href="portal.html">تعديل ملفي</a>` : `<a class="btn" href="portal.html?teacher=${t.id}">ابدأ الحفظ مع ${teacherWord(t.gender)}</a>`}</div>`;

    sb.rpc("teacher_away", { p_id: t.id }).then(({ data: aw }) => {
      if (aw && aw.away_until) $("#hero").insertAdjacentHTML("afterend", `<p class="msg info" style="margin:12px 0">${t.gender === "f" ? "المعلمة في إجازة" : "المعلم في إجازة"} حتى ${new Date(aw.away_until).toLocaleDateString(LOC, { day: "numeric", month: "long" })}${aw.away_note ? ": " + esc(aw.away_note) : ""}. يمكنك الحجز بعد عودته.</p>`);
    }).catch(() => {});
    $("#body").innerHTML = `
      <div class="stats">
        <div class="stat"><b>${t.years ?? "-"}</b><span>سنوات التدريس</span></div>
        <div class="stat"><b>${t.students}${t.max_students ? ` / ${t.max_students}` : ""}</b><span>${t.max_students ? (t.gender === "f" ? "طالبة من الحد الأقصى" : "طالبًا من الحد الأقصى") : (t.gender === "f" ? "طالبة حالية" : "طالبًا حاليًا")}</span></div>
        <div class="stat"><b>${t.hours}</b><span>ساعة تدريس في المنصة</span></div>
        <div class="stat"><b>${t.rating ?? "-"}</b><span>متوسط التقييم</span></div>
        <div class="stat"><b style="font-size:18px">${since}</b><span>في المنصة منذ</span></div>
      </div>
      <div class="grid g2">
        <div class="card span2"><h3>السيرة التعليمية</h3>${t.bio ? `<p style="white-space:pre-line;margin:0">${esc(t.bio)}</p>` : `<p class="empty">لم تُكتب بعد.</p>`}</div>
        <div class="card"><h3>الإجازة والسند</h3>${t.ijaza ? `<p><b>الإجازة:</b> ${esc(t.ijaza)}</p>` : ""}${t.sanad ? `<p style="white-space:pre-line"><b>السند:</b> ${esc(t.sanad)}</p>` : ""}${!t.ijaza && !t.sanad ? `<p class="empty">لم تُذكر بعد.</p>` : ""}
          ${t.ijaza_verified ? `<p class="msg ok">راجعت الإدارة وثيقة الإجازة.</p>` : ""}</div>
        <div class="card"><h3>ما يقدّمه</h3>
          <div class="field">الروايات</div><div class="chips">${chips(t.riwayat, RIW) || "—"}</div>
          <div class="field">لغات الشرح</div><div class="chips">${chips(t.langs, LANGS) || "—"}</div>
          ${(t.specialties || []).length ? `<div class="field">التخصصات</div><div class="chips">${chips(t.specialties, SPECS)}</div>` : ""}
          ${(t.accepts || []).length ? `<div class="field">الفئات</div><div class="chips">${chips(t.accepts, ACCEPTS)}</div>` : ""}</div>
        ${sample || t.video_url ? `<div class="card span2"><h3>استمع وتعرّف</h3>${sample ? `<p><b>عينة من التلاوة</b></p><audio controls preload="none" src="${esc(sample)}"></audio>` : ""}${t.video_url && /^https:\/\//i.test(t.video_url) ? `<p style="margin-top:12px"><a class="btn soft" href="${esc(t.video_url)}" target="_blank" rel="noopener nofollow">▶ مشاهدة الفيديو التعريفي</a></p>` : ""}</div>` : ""}
        <div class="card span2"><h3>المواعيد المتاحة أسبوعيًا</h3>${availHtml(t.slots)}${t.max_students && t.students >= t.max_students ? `<p class="msg info">اكتمل عدد الطلاب حاليًا.</p>` : ""}</div>
        <div class="card span2" id="review"><h3>التقييمات</h3><div id="revForm"></div><div id="revList"><p class="empty">جارٍ التحميل…</p></div></div>
      </div>`;

    // قائمة التقييمات المنشورة
    const { data: revs } = await sb.rpc("public_reviews", { p_teacher: t.id });
    $("#revList").innerHTML = (revs || []).length ? revs.map(r => `<div class="review"><div>${stars(r.stars)} <b>${esc(r.author)}</b> ${r.verified ? `<span class="badge ok">${t.gender === "f" ? "طالبة لديها" : "طالب لديه"}</span>` : ""} <small class="empty">${new Date(r.created_at).toLocaleDateString(LOC, { day: "numeric", month: "short", year: "numeric" })}</small></div>
      ${r.comment ? `<p style="margin:6px 0 0;white-space:pre-line">${esc(r.comment)}</p>` : ""}${r.reply ? `<div class="reply"><b>رد ${teacherWord(t.gender)}:</b> ${esc(r.reply)}</div>` : ""}</div>`).join("") : `<p class="empty">لا توجد تقييمات منشورة بعد.</p>`;

    // نموذج التقييم
    const box = $("#revForm");
    if (isMe) { box.innerHTML = `<p class="msg info">تراجع التقييمات وتنشرها من <a href="portal.html">لوحتك</a>.</p>`; }
    else if (!me) { box.innerHTML = `<p class="msg info">لكتابة تقييم: <a href="portal.html">ادخل إلى حسابك أو أنشئ حسابًا</a>. التقييمات تظهر بعد مراجعة ${teacherWord(t.gender)}.</p>`; }
    else if (myProfile && myProfile.gender !== t.gender && myProfile.role !== "admin") { box.innerHTML = `<p class="empty">يقيّم ${t.gender === "f" ? "المعلماتِ طالباتُ قسم النساء" : "المعلمين طلابُ قسم الرجال"} وأولياء أمورهم.</p>`; }
    else {
      const { data: mine } = await sb.from("teacher_reviews").select("*").eq("teacher_id", t.id).eq("author_id", me.id).maybeSingle();
      let st = mine ? mine.stars : 0;
      const STN = { pending: "تقييمك بانتظار مراجعة صاحب الملف.", published: "تقييمك منشور.", hidden: "أخفى صاحب الملف تقييمك عن الزوار، لكنه يُحسب في المتوسط.", deleted: "حُذف تقييمك." };
      box.innerHTML = `<div class="card" style="background:var(--sand);margin-bottom:12px"><h4>${mine ? "تقييمك" : `قيّم ${teacherWord(t.gender)}`}</h4>
        ${mine ? `<p class="empty">${STN[mine.status]}</p>` : ""}
        ${mine && mine.status === "deleted" ? "" : `<div class="stars" id="rs">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${n <= st ? "on" : ""}">★</button>`).join("")}</div>
        <label class="field">تعليقك (يظهر للجميع بعد المراجعة)<textarea id="rc" maxlength="1500">${esc(mine && mine.comment || "")}</textarea></label>
        <button class="btn" id="rb">${mine ? "تحديث التقييم" : "إرسال التقييم"}</button>`}</div>`;
      const rs = $("#rs");
      if (rs) {
        rs.onclick = e => { const b = e.target.closest("[data-n]"); if (!b) return; st = +b.dataset.n; $$("#rs button").forEach(x => x.classList.toggle("on", +x.dataset.n <= st)); };
        $("#rb").onclick = async () => {
          if (!st) { toast("اختر عدد النجوم"); return; }
          const comment = $("#rc").value.trim() || null;
          const { error } = mine
            ? await sb.from("teacher_reviews").update({ stars: st, comment }).eq("id", mine.id)
            : await sb.from("teacher_reviews").insert({ teacher_id: t.id, author_id: me.id, stars: st, comment });
          if (error) { toast(errText(error)); return; }
          toast("شكرًا لك. سيظهر تقييمك بعد المراجعة"); profilePage();
        };
      }
    }
    if (location.hash === "#review") setTimeout(() => $("#review").scrollIntoView({ behavior: "smooth" }), 300);
  }

  who().then(() => document.body.dataset.page === "list" ? listPage() : profilePage())
    .catch(e => { console.error(e); toast(e.message || String(e)); });
})();
