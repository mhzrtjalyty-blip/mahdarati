// سلوك الصفحات الداخلية: تبويبات «كيف نعمل» ونموذج التواصل
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  // التبويبات
  document.querySelectorAll(".tabs-pills").forEach(bar => bar.addEventListener("click", e => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    bar.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    document.querySelectorAll("[data-pane]").forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab);
  }));
  const want = new URLSearchParams(location.search).get("for");
  if (want) { const b = document.querySelector(`[data-tab="${want}"]`); if (b) b.click(); }

  // نموذج التواصل
  const f = $("#contactForm");
  if (!f) return;
  const out = $("#cMsg");
  const show = (t, k) => { out.innerHTML = `<div class="msg ${k}"></div>`; out.firstChild.textContent = t; };
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (d.website) return;                                   // حقل فخ للبرامج الآلية
    if (!d.name.trim() || !d.contact.trim() || d.body.trim().length < 5) { show("املأ الاسم ووسيلة الرد والرسالة.", "err"); return; }
    const last = +localStorage.getItem("mahdarati-contact-at") || 0;
    if (Date.now() - last < 60e3) { show("أرسلت رسالة قبل قليل. انتظر دقيقة ثم أعد المحاولة.", "err"); return; }
    const CFG = window.MAHDARATI_CONFIG || {};
    if (!window.supabase || !CFG.supabaseUrl) { show("تعذر الاتصال بالخادم. حاول لاحقًا.", "err"); return; }
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    const btn = f.querySelector("button"); btn.disabled = true;
    const { error } = await sb.from("contact_messages").insert({ name: d.name.trim(), contact: d.contact.trim(), kind: d.kind, body: d.body.trim() });
    btn.disabled = false;
    if (error) { show(/many|كثيرة/i.test(error.message) ? "رسائل كثيرة الآن. حاول بعد دقائق." : "تعذر الإرسال. حاول مرة أخرى.", "err"); return; }
    localStorage.setItem("mahdarati-contact-at", Date.now());
    f.reset(); show("وصلت رسالتك، جزاك الله خيرًا. سترد الإدارة عليك قريبًا.", "ok");
  });
})();
