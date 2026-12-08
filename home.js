// الصفحة الرئيسية المختصرة: ثلاث لغات، ومعلمون حقيقيون من قاعدة البيانات
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // روابط الموقع القديم
  const old = { "#men": "teachers.html?g=m", "#women": "teachers.html?g=f", "#home/register": "portal.html", "#home/join": "portal.html", "#home/pricing": "#pricing" };
  if (old[location.hash]) { location.replace(old[location.hash]); return; }

  const T = {
    ar: {
      brand: "محظرتي", nav_teachers: "المعلمون", nav_pricing: "الأسعار", nav_account: "دخول / حسابي", join: "انضم كمعلم",
      badge: "منصة شنقيطية لتحفيظ القرآن عن بعد",
      title: "احفظ كتاب الله مع شيوخ شنقيط، أينما كنت",
      sub: "حصص مباشرة بالصوت والصورة مع معلمين مجازين، بتوقيت بلدك، ولكل الأعمار.",
      sec_m: "قسم الرجال والبنين", sec_m_d: "معلمون فقط", sec_f: "قسم النساء والفتيات", sec_f_d: "معلمات فقط",
      trust: "الحصة الأولى مجانية · ورش وقالون وحفص · شرح بالعربية والفرنسية والإنجليزية",
      how_t: "كيف تبدأ؟",
      s1: "أنشئ حسابك", s1_d: "برقم هاتفك، في دقيقة.",
      s2: "اختر معلمك", s2_d: "من ملفه وإجازته وتقييماته ومواعيده.",
      s3: "احفظ وتابع", s3_d: "حصص مباشرة، وتقييم بعد كل حصة، وولي الأمر يتابع.",
      feat_t: "ما الذي يميز محظرتي؟",
      f1: "حصة مباشرة ولوح مشترك", f1_d: "يعلّم المعلم الأخطاء على الآيات أمامك أثناء التسميع.",
      f2: "تقييم بعد كل حصة", f2_d: "درجة واضحة، ونصائح، ولوح الحصة القادمة.",
      f3: "متابعة ولي الأمر", f3_d: "كم حفظ، وأين وصل، والساعات والحضور.",
      f4: "خريطة الحفظ", f4_d: "الأحزاب الستون: المحفوظ وما يحتاج مراجعة.",
      f5: "أرسل تلاوتك", f5_d: "سجّل بين الحصص، ويصححها معلمك.",
      f6: "معلمون موثّقون", f6_d: "إجازات تراجعها الإدارة، وتقييمات حقيقية.",
      teach_t: "من معلمينا", teach_all: "كل المعلمين ←", years: "سنة خبرة", verified: "إجازة موثقة",
      price_t: "الأسعار", price_sub: "شهريًا. الحصة الأولى مجانية.", per: "€ / شهر", popular: "الأكثر طلبًا", choose: "ابدأ",
      p1: "حلقة جماعية", p1_d: "3 حصص أسبوعيًا · 4 إلى 6 طلاب",
      p2: "فردي", p2_d: "حصتان فرديتان أسبوعيًا · تقرير للوالدين",
      p3: "مكثف", p3_d: "5 حصص فردية أسبوعيًا · مسار الإجازة",
      cta_t: "ابدأ اليوم، والحصة الأولى مجانية", cta_btn: "أنشئ حسابك الآن",
      foot: "تحفيظ القرآن مع معلمي المحاظر الموريتانية"
    },
    fr: {
      brand: "Mahdarati", nav_teachers: "Enseignants", nav_pricing: "Tarifs", nav_account: "Mon compte", join: "Devenir enseignant",
      badge: "Mémorisation du Coran en ligne, tradition de Chinguetti",
      title: "Mémorisez le Coran avec les maîtres de Chinguetti, où que vous soyez",
      sub: "Cours en direct, audio et vidéo, avec des enseignants titulaires d’ijaza, à votre heure locale et pour tous les âges.",
      sec_m: "Section hommes et garçons", sec_m_d: "Enseignants hommes", sec_f: "Section femmes et filles", sec_f_d: "Enseignantes femmes",
      trust: "Premier cours gratuit · Warsh, Qalun et Hafs · Explications en arabe, français et anglais",
      how_t: "Comment commencer ?",
      s1: "Créez votre compte", s1_d: "Avec votre numéro de téléphone, en une minute.",
      s2: "Choisissez votre enseignant", s2_d: "Selon son profil, son ijaza, ses avis et ses horaires.",
      s3: "Mémorisez et suivez", s3_d: "Cours en direct, évaluation après chaque cours, suivi des parents.",
      feat_t: "Ce qui distingue Mahdarati",
      f1: "Cours en direct et lawh partagé", f1_d: "L’enseignant marque les erreurs sur les versets pendant la récitation.",
      f2: "Évaluation après chaque cours", f2_d: "Une note claire, des conseils et le prochain lawh.",
      f3: "Suivi des parents", f3_d: "Progression, heures et assiduité.",
      f4: "Carte de mémorisation", f4_d: "Les 60 hizb : acquis et à réviser.",
      f5: "Envoyez votre récitation", f5_d: "Enregistrez entre les cours, l’enseignant corrige.",
      f6: "Enseignants vérifiés", f6_d: "Ijazas vérifiées par l’administration, avis réels.",
      teach_t: "Nos enseignants", teach_all: "Tous les enseignants →", years: "ans d’expérience", verified: "Ijaza vérifiée",
      price_t: "Tarifs", price_sub: "Par mois. Premier cours gratuit.", per: "€ / mois", popular: "Le plus demandé", choose: "Commencer",
      p1: "Cercle de groupe", p1_d: "3 cours par semaine · 4 à 6 élèves",
      p2: "Individuel", p2_d: "2 cours individuels par semaine · rapport aux parents",
      p3: "Intensif", p3_d: "5 cours individuels par semaine · parcours ijaza",
      cta_t: "Commencez aujourd’hui, le premier cours est gratuit", cta_btn: "Créer mon compte",
      foot: "Mémorisation du Coran avec les enseignants des mahadras de Mauritanie"
    },
    en: {
      brand: "Mahdarati", nav_teachers: "Teachers", nav_pricing: "Pricing", nav_account: "My account", join: "Teach with us",
      badge: "Online Quran memorization in the Shinqiti tradition",
      title: "Memorize the Quran with the scholars of Shinqit, wherever you are",
      sub: "Live audio and video lessons with certified (ijaza) teachers, in your time zone, for all ages.",
      sec_m: "Men and boys", sec_m_d: "Male teachers", sec_f: "Women and girls", sec_f_d: "Female teachers",
      trust: "First lesson free · Warsh, Qalun and Hafs · Taught in Arabic, French and English",
      how_t: "How to start",
      s1: "Create your account", s1_d: "With your phone number, in one minute.",
      s2: "Choose your teacher", s2_d: "By profile, ijaza, reviews and schedule.",
      s3: "Memorize and track", s3_d: "Live lessons, an evaluation after each one, and parent follow-up.",
      feat_t: "What makes Mahdarati different",
      f1: "Live lesson with a shared lawh", f1_d: "The teacher marks mistakes on the verses as you recite.",
      f2: "Evaluation after every lesson", f2_d: "A clear grade, tips and the next lawh.",
      f3: "Parent follow-up", f3_d: "Progress, hours and attendance.",
      f4: "Memorization map", f4_d: "All 60 hizb: memorized and needing review.",
      f5: "Send your recitation", f5_d: "Record between lessons; your teacher corrects it.",
      f6: "Verified teachers", f6_d: "Ijazas checked by the team, real reviews.",
      teach_t: "Our teachers", teach_all: "All teachers →", years: "years of experience", verified: "Verified ijaza",
      price_t: "Pricing", price_sub: "Monthly. First lesson free.", per: "€ / month", popular: "Most popular", choose: "Start",
      p1: "Group circle", p1_d: "3 lessons a week · 4 to 6 students",
      p2: "One-to-one", p2_d: "2 private lessons a week · parent report",
      p3: "Intensive", p3_d: "5 private lessons a week · ijaza track",
      cta_t: "Start today, your first lesson is free", cta_btn: "Create my account",
      foot: "Quran memorization with teachers from Mauritania’s mahadras"
    }
  };
  const ICON = {
    f1: '<rect x="4" y="10" width="22" height="20" rx="3"/><path d="M26 17l10-6v18l-10-6z"/>',
    f2: '<path d="M20 5l4 10 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1z"/>',
    f3: '<circle cx="13" cy="12" r="5"/><circle cx="28" cy="14" r="4"/><path d="M4 34c1-7 5-11 9-11s8 4 9 11M22 34c1-5 3-8 6-8s6 3 7 8"/>',
    f4: '<rect x="5" y="5" width="12" height="12" rx="2"/><rect x="23" y="5" width="12" height="12" rx="2"/><rect x="5" y="23" width="12" height="12" rx="2"/><rect x="23" y="23" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/>',
    f5: '<path d="M6 16v8h6l8 7V9l-8 7z"/><path d="M26 14c2 2 2 10 0 12M30 10c4 4 4 16 0 20"/>',
    f6: '<path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z"/><path d="M15 20l4 4 7-8"/>'
  };
  const PLANS = [{ k: "p1", price: 30 }, { k: "p2", price: 50, popular: true }, { k: "p3", price: 100 }];
  const RIW = { ar: { warsh: "ورش", qalun: "قالون", hafs: "حفص" }, fr: { warsh: "Warsh", qalun: "Qalun", hafs: "Hafs" }, en: { warsh: "Warsh", qalun: "Qalun", hafs: "Hafs" } };

  let lang = localStorage.getItem("mahdarati-lang") || (navigator.language || "ar").slice(0, 2);
  if (!T[lang]) lang = "ar";
  let teachers = null;
  const t = k => T[lang][k] ?? T.ar[k] ?? k;

  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = lang === "ar" ? "محظرتي | تحفيظ القرآن مع شيوخ شنقيط" : `Mahdarati | ${t("badge")}`;
    $$("[data-t]").forEach(el => el.textContent = t(el.dataset.t));
    $$(".langs button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    $("#feats").innerHTML = ["f1", "f2", "f3", "f4", "f5", "f6"].map(k => `<div class="h-feat"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><b>${t(k)}</b><span>${t(k + "_d")}</span></div>`).join("");
    $("#plans").innerHTML = PLANS.map(p => `<div class="h-plan ${p.popular ? "pop" : ""}">${p.popular ? `<span class="ribbon">${t("popular")}</span>` : ""}<b>${t(p.k)}</b><div class="h-price">${p.price}<small> ${t("per")}</small></div><span>${t(p.k + "_d")}</span><a class="btn ${p.popular ? "" : "soft"}" href="portal.html">${t("choose")}</a></div>`).join("");
    drawTeachers();
  }
  function drawTeachers() {
    if (!teachers || !teachers.length) return;
    $("#teachersBlock").hidden = false;
    $("#tlist").innerHTML = teachers.slice(0, 4).map(x => `<a class="tcard" href="teacher.html?id=${x.id}">
      <div class="top">${x.url ? `<img class="av lg" src="${esc(x.url)}" alt="">` : `<span class="av lg ${x.gender === "f" ? "fv" : ""}">${esc((x.full_name || "?")[0])}</span>`}
      <div><b>${esc(x.full_name)}</b><br><small>${(x.riwayat || []).map(r => RIW[lang][r] || r).join(" · ")}${x.years ? ` · ${x.years} ${t("years")}` : ""}</small>
      ${x.reviews ? `<br><span class="stars-static">${"★".repeat(Math.round(x.rating))}</span> <small>${x.rating} (${x.reviews})</small>` : ""}</div></div>
      ${x.ijaza_verified ? `<span class="badge ok">${t("verified")} ✓</span>` : ""}</a>`).join("");
  }
  $$(".langs button").forEach(b => b.onclick = () => { lang = b.dataset.lang; localStorage.setItem("mahdarati-lang", lang); render(); });
  render();

  // معلمون حقيقيون: الرجال والنساء معًا، المميزون أولًا (صور المعلمات لا تظهر هنا)
  const CFG = window.MAHDARATI_CONFIG || {};
  if (CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase) {
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    sb.rpc("public_teachers", { p_gender: null }).then(async ({ data }) => {
      if (!data || !data.length) return;
      const m = data.filter(x => x.gender === "m"), f = data.filter(x => x.gender === "f");
      const pick = []; while (pick.length < 4 && (m.length || f.length)) { if (m.length) pick.push(m.shift()); if (f.length && pick.length < 4) pick.push(f.shift()); }
      const paths = pick.map(x => x.avatar_path).filter(Boolean);
      let urls = {};
      if (paths.length) { const r = await sb.storage.from("avatars").createSignedUrls(paths, 3600); urls = Object.fromEntries((r.data || []).filter(d => d.signedUrl).map(d => [d.path, d.signedUrl])); }
      teachers = pick.map(x => ({ ...x, url: x.gender === "m" ? urls[x.avatar_path] : null }));
      drawTeachers();
    }).catch(() => {});
  }
})();
