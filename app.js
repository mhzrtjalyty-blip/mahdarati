// منطق الموقع: اللغات، التنقل، الأقسام، اللوح الرقمي، خريطة الحفظ، النماذج
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem("mahdarati_" + k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem("mahdarati_" + k, JSON.stringify(v)); } catch {} }
  };

  let lang = store.get("lang", "ar");
  let currentGender = null;
  const t = k => (I18N[lang] && I18N[lang][k]) ?? I18N.ar[k] ?? k;
  const locale = () => ({ ar: "ar-u-nu-latn", fr: "fr-FR", en: "en-GB" }[lang]);
  const isRtl = () => lang === "ar";
  const icon = name => `<svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[name]}</svg>`;
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  // ---------- اللغة ----------
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl() ? "rtl" : "ltr";
    document.title = lang === "ar" ? "محظرتي | تحفيظ القرآن مع شيوخ شنقيط" : "Mahdarati | " + t("hero_badge");
    $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$(".lang-switch button").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
    $$(".arrow").forEach(a => a.textContent = isRtl() ? "←" : "→");
    $$(".back-link").forEach(a => a.innerHTML = `${isRtl() ? "→" : "←"} <span>${t("sec_back")}</span>`);
    renderFeatures(); renderTracks("tracksGrid"); renderTracks("secTracksGrid");
    renderCourses(); renderPricing(); fillFormSelects(); renderLawhSummary(); renderSent();
    renderMap();
    if (currentGender) renderSection(currentGender);
  }
  $$(".lang-switch button").forEach(b => b.addEventListener("click", () => {
    lang = b.dataset.lang; store.set("lang", lang); applyLang();
  }));

  // ---------- أقسام ثابتة ----------
  function renderFeatures() {
    $("#featuresGrid").innerHTML = FEATURES.map(([ic, k]) => `
      <article class="feature"><div class="f-icon">${icon(ic)}</div>
      <h3>${t(k + "_t")}</h3><p>${t(k + "_d")}</p></article>`).join("");
  }
  function renderTracks(id) {
    const el = document.getElementById(id); if (!el) return;
    el.innerHTML = TRACKS.map(tr => `
      <article class="track"><div class="t-icon">${icon(tr.icon)}</div>
      <h3>${t("t_" + tr.id)}</h3><span class="t-age">${t("t_" + tr.id + "_age")}</span>
      <p>${t("t_" + tr.id + "_d")}</p></article>`).join("");
  }
  function renderCourses() {
    $("#coursesGrid").innerHTML = COURSES.map(c => `
      <article class="course"><div class="c-icon">${icon(c.icon)}</div>
      <div><h3>${t(c.k + "_t")}</h3><p>${t(c.k + "_d")}</p><span class="chip">${t(c.lvl)}</span></div></article>`).join("");
  }
  function renderPricing() {
    $("#pricingGrid").innerHTML = PLANS.map(p => `
      <article class="plan ${p.popular ? "popular" : ""}">
        ${p.popular ? `<span class="plan-badge">${t("popular")}</span>` : ""}
        <h3>${t(p.k)}</h3>
        <div class="price"><b>${p.price}</b><span>€ / ${t("per_month")}</span></div>
        <ul>${["a", "b", "c"].map(x => `<li>${t(p.k + "_" + x)}</li>`).join("")}</ul>
        <button class="btn ${p.popular ? "btn-gold" : "btn-primary"} btn-block" data-plan="${p.k}">${t("choose_plan")}</button>
      </article>`).join("");
    $$("#pricingGrid [data-plan]").forEach(b => b.addEventListener("click", () => {
      $("#regPlan").value = b.dataset.plan; location.hash = "#home/register";
    }));
  }
  const opts = (pairs, sel) => pairs.map(([v, l]) => `<option value="${v}" ${v === sel ? "selected" : ""}>${l}</option>`).join("");
  function fillFormSelects() {
    const keep = id => $(id).value;
    const tr = keep("#regTrack"), lv = keep("#regLevel"), rw = keep("#regRiwaya"), lg = keep("#regLang"), pl = keep("#regPlan");
    $("#regTrack").innerHTML = opts(TRACKS.map(x => [x.id, t("t_" + x.id)]), tr);
    $("#regLevel").innerHTML = opts([1, 2, 3, 4].map(n => ["l" + n, t("lvl" + n)]), lv);
    $("#regRiwaya").innerHTML = opts(["warsh", "qalun", "hafs"].map(r => [r, t("riw_" + r)]), rw);
    $("#regLang").innerHTML = opts(["ar", "fr", "en", "es"].map(l => [l, t("lang_" + l)]), lg || lang);
    $("#regPlan").innerHTML = opts(PLANS.map(p => [p.k, `${t(p.k)} (${p.price} €)`]), pl || "p2");
    if (!$("#regTz").value) $("#regTz").value = userTz;
  }

  // ---------- صفحة القسم ----------
  function renderSection(g) {
    currentGender = g;
    const hero = $("#secHero");
    hero.className = "section-hero " + (g === "m" ? "men" : "women");
    $("#secTitle").textContent = t(g === "m" ? "men_title" : "women_title");
    $("#secIntro").textContent = t(g === "m" ? "sec_men_intro" : "sec_women_intro");
    $("#secTeachersTitle").textContent = t(g === "m" ? "sec_teachers" : "sec_teachers_f");
    $("#tzName").textContent = userTz;
    const fr = $("#fRiwaya").value, ft = $("#fTrack").value, fl = $("#fLang").value;
    $("#fRiwaya").innerHTML = opts([["", t("all")], ...["warsh", "qalun", "hafs"].map(r => [r, t("riw_" + r)])], fr);
    $("#fTrack").innerHTML = opts([["", t("all")], ...TRACKS.map(x => [x.id, t("t_" + x.id)])], ft);
    $("#fLang").innerHTML = opts([["", t("all")], ...["ar", "fr", "en", "es"].map(l => [l, t("lang_" + l)])], fl);
    renderTeachers();
  }
  function slotLocal(h) {
    const d = new Date(); d.setUTCHours(h, 0, 0, 0);
    return d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
  }
  function renderTeachers() {
    const g = currentGender, fr = $("#fRiwaya").value, ft = $("#fTrack").value, fl = $("#fLang").value;
    const list = TEACHERS[g].filter(x => (!fr || x.riw.includes(fr)) && (!ft || x.tracks.includes(ft)) && (!fl || x.langs.includes(fl)));
    if (!list.length) { $("#teachersGrid").innerHTML = `<p class="empty">${t("no_teachers")}</p>`; return; }
    $("#teachersGrid").innerHTML = list.map(x => {
      const name = lang === "ar" ? x.ar : x.lat;
      const initials = (lang === "ar" ? x.ar.split(" ")[0] : x.lat.split(" ")[0]).slice(0, 1);
      return `<article class="teacher ${g === "m" ? "men" : "women"}">
        <div class="t-top"><div class="avatar">${initials}</div>
          <div><h3>${name}</h3><span class="muted">${t("exp")}: ${x.exp} ${t("years")}</span></div></div>
        <div class="t-row"><b>${t("sanad")}:</b> ${x.ijaza.map(r => t("riw_" + r)).join(lang === "ar" ? "، " : ", ")}</div>
        <div class="chips">${x.tracks.map(k => `<span class="chip">${t("t_" + k)}</span>`).join("")}</div>
        <div class="chips">${x.langs.map(k => `<span class="chip chip-lang">${t("lang_" + k)}</span>`).join("")}</div>
        <div class="slots"><small>${t("slots")}</small><div>${x.slots.map(h => `<span class="slot" dir="ltr">${slotLocal(h)}</span>`).join("")}</div></div>
        <a href="#home/register" class="btn btn-primary btn-block" data-book="${g}">${t("book")}</a>
      </article>`;
    }).join("");
    $$("[data-book]").forEach(a => a.addEventListener("click", () => setGender(a.dataset.book)));
  }
  ["#fRiwaya", "#fTrack", "#fLang"].forEach(s => $(s).addEventListener("change", renderTeachers));
  $("#secCtaBtn").addEventListener("click", () => setGender(currentGender));
  function setGender(g) {
    const r = $(`#regForm input[name=gender][value=${g}]`); if (r) r.checked = true;
  }

  // ---------- التنقل ----------
  function route() {
    const h = location.hash.replace("#", "") || "home";
    const [view, anchor] = h.split("/");
    const isSec = view === "men" || view === "women";
    $("#view-home").hidden = isSec;
    $("#view-section").hidden = !isSec;
    if (isSec) { $("#fRiwaya").value = ""; renderSection(view === "men" ? "m" : "f"); window.scrollTo(0, 0); }
    else {
      currentGender = null;
      const target = anchor && document.getElementById(anchor);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
      else if (!anchor) window.scrollTo(0, 0);
    }
    $$(".main-nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + h || (isSec && a.getAttribute("href") === "#" + view)));
    $("#mainNav").classList.remove("open");
  }
  window.addEventListener("hashchange", route);
  $("#menuToggle").addEventListener("click", () => $("#mainNav").classList.toggle("open"));

  // ---------- اللوح الرقمي ----------
  const surahSel = $("#surahSelect"), fromIn = $("#ayahFrom"), toIn = $("#ayahTo");
  surahSel.innerHTML = SURAHS.map((s, i) => `<option value="${i}">${i + 1}. ${s}</option>`).join("");
  surahSel.value = 96; // سورة القدر
  function clampAyahs() {
    const max = AYAHS[+surahSel.value];
    fromIn.max = toIn.max = max;
    let a = Math.max(1, Math.min(+fromIn.value || 1, max));
    let b = Math.max(a, Math.min(+toIn.value || a, max));
    fromIn.value = a; toIn.value = b;
  }
  function renderLawhSummary() {
    clampAyahs();
    $("#lawhSummary").textContent = `${SURAHS[+surahSel.value]} · ${t("ayah_range")} ${fromIn.value}–${toIn.value}`;
  }
  surahSel.addEventListener("change", () => { fromIn.value = 1; toIn.value = Math.min(5, AYAHS[+surahSel.value]); renderLawhSummary(); });
  [fromIn, toIn].forEach(i => i.addEventListener("change", renderLawhSummary));

  let recorder = null, chunks = [], timer = null, startAt = 0, lastBlob = null;
  const sent = [];
  const recBtn = $("#recBtn");
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  recBtn.addEventListener("click", async () => {
    if (recorder && recorder.state === "recording") { recorder.stop(); return; }
    $("#micError").hidden = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream); chunks = [];
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach(tr => tr.stop());
        clearInterval(timer); recBtn.classList.remove("recording");
        $("#recLabel").dataset.i18n = "lawh_record"; $("#recLabel").textContent = t("lawh_record");
        lastBlob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const p = $("#recPreview"); p.src = URL.createObjectURL(lastBlob); p.hidden = false;
        $("#recActions").hidden = false;
      };
      recorder.start(); startAt = Date.now();
      recBtn.classList.add("recording");
      $("#recLabel").dataset.i18n = "lawh_stop"; $("#recLabel").textContent = t("lawh_stop");
      $("#recPreview").hidden = true; $("#recActions").hidden = true;
      timer = setInterval(() => $("#recTimer").textContent = fmt(Math.floor((Date.now() - startAt) / 1000)), 250);
    } catch (e) { $("#micError").hidden = false; }
  });
  $("#againBtn").addEventListener("click", () => { $("#recPreview").hidden = true; $("#recActions").hidden = true; $("#recTimer").textContent = "00:00"; });
  $("#sendBtn").addEventListener("click", () => {
    if (!lastBlob) return;
    sent.unshift({ surah: +surahSel.value, from: fromIn.value, to: toIn.value, url: URL.createObjectURL(lastBlob), at: new Date(), dur: $("#recTimer").textContent });
    lastBlob = null; $("#recPreview").hidden = true; $("#recActions").hidden = true; $("#recTimer").textContent = "00:00";
    renderSent();
  });
  function renderSent() {
    const ul = $("#sentList");
    if (!sent.length) { ul.innerHTML = `<li class="empty">${t("lawh_empty")}</li>`; return; }
    ul.innerHTML = sent.map(s => `<li>
      <div class="sent-head"><b>${SURAHS[s.surah]} · ${s.from}–${s.to}</b><span dir="ltr">${s.dur}</span></div>
      <audio controls src="${s.url}"></audio>
      <span class="status"><span class="pulse"></span>${t("lawh_wait")}</span></li>`).join("");
  }

  // ---------- خريطة الحفظ ----------
  let mapState = store.get("map", Array(60).fill(0));
  function renderMap() {
    const grid = $("#hizbGrid");
    let html = "";
    for (let j = 0; j < 30; j++) {
      html += `<div class="juz"><span class="juz-n">${t("juz")} ${j + 1}</span><div class="juz-h">`;
      for (let k = 0; k < 2; k++) {
        const i = j * 2 + k;
        html += `<button class="hz s${mapState[i]}" data-i="${i}" title="${t("hizb")} ${i + 1}: ${t("map_s" + mapState[i])}">${i + 1}</button>`;
      }
      html += `</div></div>`;
    }
    grid.innerHTML = html;
    const done = mapState.filter(v => v === 2).length;
    const pct = Math.round(done / 60 * 100);
    $("#mapPercent").textContent = pct + "%";
    $("#mapCount").textContent = done;
    const c = 2 * Math.PI * 52;
    $("#ringFg").style.strokeDasharray = c;
    $("#ringFg").style.strokeDashoffset = c * (1 - done / 60);
  }
  $("#hizbGrid").addEventListener("click", e => {
    const b = e.target.closest(".hz"); if (!b) return;
    const i = +b.dataset.i; mapState[i] = (mapState[i] + 1) % 3; store.set("map", mapState); renderMap();
  });
  $("#mapReset").addEventListener("click", () => { mapState = Array(60).fill(0); store.set("map", mapState); renderMap(); });

  // ---------- النماذج ----------
  // الإرسال إلى قاعدة البيانات (Supabase) عند تعبئة config.js
  const CFG = window.MAHDARATI_CONFIG || {};
  const dbReady = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  if (dbReady) $$(".demo-note.dark").forEach(n => n.hidden = true);
  async function sendToDb(table, data) {
    const { gender, name, contact, ...details } = data;
    const res = await fetch(`${CFG.supabaseUrl.replace(/\/$/, "")}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: CFG.supabaseAnonKey,
        Authorization: `Bearer ${CFG.supabaseAnonKey}`,
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ gender, name, contact, details })
    });
    if (!res.ok) throw new Error("db " + res.status);
  }

  function handleForm(formSel, errSel, okSel, key, table, makeMsg) {
    const form = $(formSel);
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const fd = new FormData(form);
      const missing = !fd.get("gender") || !String(fd.get("name") || "").trim() || !String(fd.get("contact") || "").trim();
      $(errSel).dataset.i18n = "required"; $(errSel).textContent = t("required");
      $(errSel).hidden = !missing;
      if (missing) return;
      const data = {};
      for (const [k, v] of fd.entries()) data[k] = data[k] ? [].concat(data[k], v) : v;
      data.submittedAt = new Date().toISOString();
      data.uiLang = lang;
      const btn = form.querySelector("button[type=submit]");
      if (dbReady) {
        btn.disabled = true;
        try { await sendToDb(table, data); }
        catch (err) {
          btn.disabled = false;
          $(errSel).dataset.i18n = "send_fail"; $(errSel).textContent = t("send_fail"); $(errSel).hidden = false;
          return;
        }
      }
      const all = store.get(key, []); all.push(data); store.set(key, all);
      form.hidden = true;
      const ok = $(okSel);
      ok.innerHTML = `<div class="ok-icon">✓</div><p>${makeMsg(data)}</p>`;
      ok.hidden = false;
      ok.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
  handleForm("#regForm", "#regError", "#regSuccess", "registrations", "student_registrations",
    d => t("reg_ok").replace("{section}", t(d.gender === "m" ? "men_title" : "women_title")));
  handleForm("#teacherForm", "#tfError", "#tfSuccess", "teachers", "teacher_applications", () => t("tf_ok"));

  // ---------- البدء ----------
  applyLang();
  route();
})();
