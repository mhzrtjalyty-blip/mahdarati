// رأس وتذييل موحّدان لكل صفحات الموقع العامة، مع قائمة للجوال
(() => {
  const S = {
    ar: {
      brand: "محظرتي", home: "الرئيسية", teachers: "المعلمون", mushaf: "المصحف", how: "كيف نعمل", pricing: "الأسعار", about: "عن محظرتي", faq: "الأسئلة", contact: "تواصل معنا",
      account: "دخول / حسابي", menu: "القائمة", close: "إغلاق",
      c_platform: "المنصة", c_sections: "الأقسام", c_help: "المساعدة", c_legal: "قانوني",
      sec_m: "قسم الرجال والبنين", sec_f: "قسم النساء والفتيات", signup_s: "تسجيل طالب", signup_p: "تسجيل ولي أمر", signup_t: "انضم معلمًا",
      terms: "شروط الاستخدام", privacy: "سياسة الخصوصية", safety: "حماية الطلاب",
      tag: "تحفيظ القرآن الكريم مع معلمي المحاظر الموريتانية، بقسمين منفصلين للرجال والنساء.",
      rights: "جميع الحقوق محفوظة", top: "إلى الأعلى"
    },
    fr: {
      brand: "Mahdarati", home: "Accueil", teachers: "Enseignants", mushaf: "Moushaf", how: "Fonctionnement", pricing: "Tarifs", about: "À propos", faq: "FAQ", contact: "Contact",
      account: "Mon compte", menu: "Menu", close: "Fermer",
      c_platform: "Plateforme", c_sections: "Sections", c_help: "Aide", c_legal: "Légal",
      sec_m: "Section hommes", sec_f: "Section femmes", signup_s: "Inscription élève", signup_p: "Inscription parent", signup_t: "Devenir enseignant",
      terms: "Conditions d’utilisation", privacy: "Confidentialité", safety: "Protection des élèves",
      tag: "Mémorisation du Coran avec les enseignants des mahadras de Mauritanie, sections hommes et femmes séparées.",
      rights: "Tous droits réservés", top: "Haut"
    },
    en: {
      brand: "Mahdarati", home: "Home", teachers: "Teachers", mushaf: "Mushaf", how: "How it works", pricing: "Pricing", about: "About", faq: "FAQ", contact: "Contact",
      account: "My account", menu: "Menu", close: "Close",
      c_platform: "Platform", c_sections: "Sections", c_help: "Help", c_legal: "Legal",
      sec_m: "Men’s section", sec_f: "Women’s section", signup_s: "Student sign-up", signup_p: "Parent sign-up", signup_t: "Join as a teacher",
      terms: "Terms of use", privacy: "Privacy policy", safety: "Student safety",
      tag: "Quran memorization with teachers from Mauritania’s mahadras, with separate men’s and women’s sections.",
      rights: "All rights reserved", top: "Top"
    }
  };
  const NAV = [["index.html", "home"], ["teachers.html", "teachers"], ["mushaf.html", "mushaf"], ["how.html", "how"], ["pricing.html", "pricing"], ["about.html", "about"], ["faq.html", "faq"], ["contact.html", "contact"]];
  const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 4h12a3 3 0 0 1 3 3v3h3a2 2 0 0 1 2 2v22a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V12a2 2 0 0 1 2-2h3V7a3 3 0 0 1 3-3z" fill="currentColor" opacity=".18"/><path d="M14 4h12a3 3 0 0 1 3 3v3h3a2 2 0 0 1 2 2v22a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V12a2 2 0 0 1 2-2h3V7a3 3 0 0 1 3-3zM12 17h16M12 22h16M12 27h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="8" r="1.6" fill="currentColor"/></svg>`;

  // الصفحة الحالية (يدعم الروابط النظيفة بلا .html)
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  const isCur = href => href.replace(/\.html$/, "") === page;
  const hasLangs = document.body.hasAttribute("data-langs");
  const langOf = () => hasLangs ? (localStorage.getItem("mahdarati-lang") || "ar") : "ar";

  const head = document.getElementById("siteHead");
  const foot = document.getElementById("siteFoot");
  if (head) {
    head.className = "h-top";
    head.innerHTML = `<div class="wrap h-top-in">
        <a class="h-logo" href="index.html">${LOGO}<span data-s="brand"></span></a>
        <nav class="h-nav" aria-label="main">${NAV.slice(1).map(([h, k]) => `<a href="${h}" data-s="${k}" ${isCur(h) ? 'aria-current="page"' : ""}></a>`).join("")}</nav>
        ${hasLangs ? `<div class="langs"><button data-lang="ar">ع</button><button data-lang="fr">FR</button><button data-lang="en">EN</button></div>` : ""}
        <a class="btn gold sm h-acc" href="portal.html" data-s="account"></a>
        <button class="h-burger" type="button" aria-expanded="false" aria-controls="siteDrawer"><span></span><span></span><span></span><b class="sr" data-s="menu"></b></button>
      </div>
      <div class="h-drawer" id="siteDrawer" hidden>
        <nav>${NAV.map(([h, k]) => `<a href="${h}" data-s="${k}" ${isCur(h) ? 'aria-current="page"' : ""}></a>`).join("")}</nav>
        <a class="btn gold block" href="portal.html" data-s="account"></a>
      </div>`;
    const btn = head.querySelector(".h-burger"), dr = head.querySelector(".h-drawer");
    const set = open => { dr.hidden = !open; btn.setAttribute("aria-expanded", open); document.body.classList.toggle("drawer-open", open); };
    btn.addEventListener("click", () => set(dr.hidden));
    dr.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
    matchMedia("(min-width: 981px)").addEventListener("change", e => e.matches && set(false));
  }
  if (foot) {
    foot.className = "s-foot";
    foot.innerHTML = `<div class="wrap s-foot-grid">
        <div class="s-foot-brand"><a class="h-logo" href="index.html">${LOGO}<span data-s="brand"></span></a><p data-s="tag"></p></div>
        <div><h4 data-s="c_platform"></h4><a href="about.html" data-s="about"></a><a href="how.html" data-s="how"></a><a href="teachers.html" data-s="teachers"></a><a href="mushaf.html" data-s="mushaf"></a><a href="pricing.html" data-s="pricing"></a></div>
        <div><h4 data-s="c_sections"></h4><a href="teachers.html?g=m" data-s="sec_m"></a><a href="teachers.html?g=f" data-s="sec_f"></a><a href="portal.html?signup=student" data-s="signup_s"></a><a href="portal.html?signup=parent" data-s="signup_p"></a><a href="portal.html?signup=teacher" data-s="signup_t"></a></div>
        <div><h4 data-s="c_help"></h4><a href="faq.html" data-s="faq"></a><a href="contact.html" data-s="contact"></a><a href="safety.html" data-s="safety"></a></div>
        <div><h4 data-s="c_legal"></h4><a href="terms.html" data-s="terms"></a><a href="privacy.html" data-s="privacy"></a></div>
      </div>
      <div class="wrap s-foot-bar"><span>© ${new Date().getFullYear()} <span data-s="brand"></span> · <span data-s="rights"></span></span><a href="#" class="s-top" data-s="top"></a></div>`;
    foot.querySelector(".s-top").addEventListener("click", e => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); });
  }
  const paint = () => {
    const d = S[langOf()] || S.ar;
    document.querySelectorAll("[data-s]").forEach(el => { if (d[el.dataset.s]) el.textContent = d[el.dataset.s]; });
  };
  paint();
  // الصفحة الرئيسية تبدّل اللغة؛ نعيد رسم نصوص الرأس والتذييل بعدها
  document.addEventListener("click", e => { if (e.target.closest(".langs button")) setTimeout(paint, 0); });
  window.mahdaratiSitePaint = paint;
})();
