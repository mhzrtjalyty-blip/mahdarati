// الصفحة الرئيسية: ثلاث لغات، أرقام حية، معلمون وتقييمات حقيقية من قاعدة البيانات
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const old = { "#men": "teachers.html?g=m", "#women": "teachers.html?g=f", "#home/register": "portal.html", "#home/join": "portal.html?signup=teacher", "#home/pricing": "#pricing" };
  if (old[location.hash]) { location.replace(old[location.hash]); return; }

  const T = {
    ar: {
      brand: "محظرتي", nav_teachers: "المعلمون", nav_features: "المميزات", nav_faq: "أسئلة", nav_pricing: "الأسعار", nav_account: "دخول / حسابي",
      badge: "من المحاظر الموريتانية إلى العالم",
      title1: "احفظ كتاب الله مع شيوخ شنقيط", title2: "أينما كنت",
      sub: "حصص مباشرة بالصوت والصورة مع معلمين مجازين بالسند، على طريقة اللوح المحظري، وبتوقيت بلدك.",
      sec_m: "قسم الرجال والبنين", sec_m_d: "يدرّسهم معلمون", sec_f: "قسم النساء والفتيات", sec_f_d: "تدرّسهن معلمات",
      trust1: "الحصة الأولى مجانية", trust2: "ورش · قالون · حفص", trust3: "عربي · Français · English",
      art_cap: "اللوح المحظري: ﴿ٱقْرَأْ بِٱسْمِ رَبِّكَ﴾",
      st_users: "مسجل في المنصة", st_teachers: "معلم ومعلمة", st_students: "طالب وطالبة", st_parents: "ولي أمر يتابع", st_hours: "ساعة تحفيظ", st_hizb: "حزبًا محفوظًا",
      id_badge: "منذ قرون", id_badge_d: "يحفظ أبناء شنقيط القرآن على اللوح", id_k: "هويتنا", id_t: "روح المحظرة الشنقيطية، في بيتك",
      id_p: "منذ قرون يحفظ أبناء شنقيط القرآن على اللوح الخشبي: يكتب الطالب لوحه بالدواة والقلم، ويسمّعه على شيخه حتى يتقنه، ثم يمحوه ليكتب ما بعده. أخذنا هذا المنهج كما هو، وقرّبناه لمن يعيش بعيدًا.",
      pl1: "اللوح", pl1_d: "مقدار محدد كل يوم، يُتقن قبل الانتقال.",
      pl2: "التلقي مشافهة", pl2_d: "تسمّع على شيخك مباشرة، فيصحح لك كل حرف.",
      pl3: "السند المتصل", pl3_d: "معلمون مجازون، وإجازات تراجعها الإدارة.",
      how_t: "كيف تبدأ؟",
      s1: "أنشئ حسابك", s1_d: "برقم هاتفك، في دقيقة.",
      s2: "اختر معلمك", s2_d: "من ملفه وإجازته وتقييماته ومواعيده.",
      s3: "احجز حصتك", s3_d: "الحصة الأولى مجانية، وبتوقيت بلدك.",
      s4: "احفظ وتابع", s4_d: "تقييم بعد كل حصة، وولي الأمر يرى التقدم.",
      live_k: "الحصة المباشرة", live_t: "كأنك جالس أمام شيخك في المحظرة",
      live1: "صوت وصورة داخل الموقع، دون تنزيل أي برنامج.", live2: "لوح مشترك يعرض الآيات، ويعلّم المعلم الأخطاء عليها أمامك.", live3: "وضع «صوت فقط» عندما يضعف الإنترنت.", live4: "بعد الحصة: درجة ونصائح ولوح الحصة القادمة.",
      mk1: "خطأ حفظ", mk2: "خطأ تجويد", mk3: "تردد",
      feat_t: "كل ما يحتاجه الحافظ",
      f1: "تقييم بعد كل حصة", f1_d: "الحفظ والتجويد والمخارج والطلاقة، بدرجة من 10.",
      f2: "متابعة ولي الأمر", f2_d: "كم حفظ ابنك، وأين وصل، وساعاته وحضوره.",
      f3: "خريطة الحفظ", f3_d: "الأحزاب الستون: المحفوظ وما يحتاج مراجعة.",
      f4: "أرسل تلاوتك", f4_d: "سجّل بين الحصص، ويصححها معلمك.",
      f5: "معلمون موثّقون", f5_d: "إجازات مراجَعة، وتقييمات حقيقية منشورة.",
      f6: "قسمان منفصلان", f6_d: "معلمون للرجال، ومعلمات للنساء، دون أي اختلاط.",
      f7: "بتوقيت بلدك", f7_d: "المواعيد تظهر بتوقيتك أينما كنت.",
      f8: "للأطفال والكبار", f8_d: "مسارات للأطفال والمبتدئين والمسلمين الجدد.",
      teach_k: "ملفات عامة", teach_t: "تعرّف على معلمينا", teach_all: "كل المعلمين والمعلمات",
      years: "سنة خبرة", verified: "إجازة موثقة", seats: "الطلاب", open: "مقاعد متاحة", full: "مكتمل", no_rev: "لا توجد تقييمات بعد", students_n: "طلاب",
      teach_empty: "يُعتمد المعلمون حاليًا بعد اختبار التلاوة ومراجعة الإجازة. ستظهر ملفاتهم هنا قريبًا.",
      rev_t: "ماذا يقول طلابنا", rev_sum: (r, n) => `متوسط التقييم ${r} من 5، من ${n} تقييمًا منشورًا`, student_of: "طالب لدى",
      par_k: "لولي الأمر", par_t: "اطمئن على حفظ ابنك، يومًا بيوم",
      par_p: "بكود واحد من حساب ابنك يرتبط حسابك به. ترى نسبة ما حفظ، واللوح الذي يحفظه الآن، وساعات الحصص ونسبة الحضور، وملاحظات المعلم بعد كل حصة. وتستطيع تقييم المعلم.",
      pr1: "الأحزاب المحفوظة", pr2: "ساعات هذا الشهر", pr3: "نسبة الحضور", pr4: "متوسط الدرجات",
      faq_t: "أسئلة شائعة",
      faq: [
        ["هل الحصة الأولى مجانية؟", "نعم. تحجز الحصة الأولى مع المعلم الذي تختاره دون أي دفع، ثم تقرر."],
        ["هل المعلمون مجازون؟", "يرفع كل معلم وثيقة إجازته، وتراجعها الإدارة. بعد المراجعة تظهر علامة «إجازة موثقة» في ملفه العام."],
        ["كيف تحترمون الفصل بين الرجال والنساء؟", "القسمان منفصلان تمامًا: الطالبة لا ترى إلا المعلمات، والطالب لا يرى إلا المعلمين، وصور المعلمات لا تظهر للرجال."],
        ["ماذا أحتاج لحضور الحصة؟", "هاتف أو حاسوب متصل بالإنترنت. الحصة تعمل داخل الموقع دون تنزيل أي برنامج."],
        ["هل يناسب الأطفال والمبتدئين؟", "نعم. هناك مسار للأطفال، ومسار للقراءة من الصفر، ومسار للمسلمين الجدد، ويختار المعلم الفئات التي يدرّسها."],
        ["كيف أدفع الاشتراك؟", "بعد الحصة التجريبية تتواصل معك الإدارة على واتساب لترتيب الاشتراك المناسب."]
      ],
      price_k: "الاشتراكات", price_t: "أسعار واضحة", price_sub: "بالأوقية الموريتانية الجديدة (MRU)، شهريًا. الحصة الأولى مجانية في كل الباقات.",
      cur: "أوقية / شهر", popular: "الأكثر طلبًا", choose: "ابدأ بحصة مجانية",
      p1: "حلقة جماعية", p1_l: ["3 حصص أسبوعيًا", "مجموعة من 4 إلى 6", "خريطة الحفظ"],
      p2: "فردي", p2_l: ["حصتان فرديتان أسبوعيًا", "اللوح الرقمي وتصحيح التلاوات", "تقرير لولي الأمر"],
      p3: "مكثف", p3_l: ["5 حصص فردية أسبوعيًا", "تصحيح يومي للوح", "مسار الإجازة بالسند"],
      cta_t: "ابدأ رحلتك مع كتاب الله اليوم", cta_p: "أنشئ حسابك برقم هاتفك في دقيقة، والحصة الأولى مجانية.",
      cta_student: "أنا طالب", cta_parent: "أنا ولي أمر", cta_teacher: "أنا معلم",
      foot: "تحفيظ القرآن مع معلمي المحاظر الموريتانية"
    },
    fr: {
      brand: "Mahdarati", nav_teachers: "Enseignants", nav_features: "Atouts", nav_faq: "FAQ", nav_pricing: "Tarifs", nav_account: "Mon compte",
      badge: "Des mahadras de Mauritanie au monde entier",
      title1: "Mémorisez le Coran avec les maîtres de Chinguetti,", title2: "où que vous soyez",
      sub: "Cours en direct, audio et vidéo, avec des enseignants titulaires d’ijaza, selon la méthode du lawh, à votre heure locale.",
      sec_m: "Section hommes et garçons", sec_m_d: "Enseignants hommes", sec_f: "Section femmes et filles", sec_f_d: "Enseignantes femmes",
      trust1: "Premier cours gratuit", trust2: "Warsh · Qalun · Hafs", trust3: "عربي · Français · English",
      art_cap: "Le lawh de la mahadra : « Lis, au nom de ton Seigneur »",
      st_users: "inscrits", st_teachers: "enseignants", st_students: "élèves", st_parents: "parents qui suivent", st_hours: "heures de cours", st_hizb: "hizb mémorisés",
      id_badge: "Depuis des siècles", id_badge_d: "les enfants de Chinguetti apprennent le Coran sur la planchette", id_k: "Notre identité", id_t: "L’esprit de la mahadra, chez vous",
      id_p: "Depuis des siècles, les enfants de Chinguetti mémorisent le Coran sur une planche de bois : l’élève écrit son lawh à l’encre, le récite à son maître jusqu’à le maîtriser, puis l’efface pour écrire la suite. Nous avons gardé cette méthode, et l’avons rapprochée de ceux qui vivent loin.",
      pl1: "Le lawh", pl1_d: "Une portion fixe chaque jour, maîtrisée avant d’avancer.",
      pl2: "La transmission orale", pl2_d: "Vous récitez à votre maître, qui corrige chaque lettre.",
      pl3: "La chaîne (sanad)", pl3_d: "Des enseignants titulaires d’ijaza, vérifiée par l’équipe.",
      how_t: "Comment commencer ?",
      s1: "Créez votre compte", s1_d: "Avec votre numéro, en une minute.",
      s2: "Choisissez votre enseignant", s2_d: "Profil, ijaza, avis et horaires.",
      s3: "Réservez", s3_d: "Premier cours gratuit, à votre heure.",
      s4: "Mémorisez et suivez", s4_d: "Une évaluation après chaque cours, les parents suivent.",
      live_k: "Le cours en direct", live_t: "Comme assis devant votre maître",
      live1: "Audio et vidéo dans le site, sans rien installer.", live2: "Un lawh partagé : l’enseignant marque les erreurs sur les versets.", live3: "Mode « audio seul » si la connexion faiblit.", live4: "Après le cours : note, conseils et prochain lawh.",
      mk1: "Mémorisation", mk2: "Tajwid", mk3: "Hésitation",
      feat_t: "Tout ce qu’il faut pour mémoriser",
      f1: "Évaluation après chaque cours", f1_d: "Mémorisation, tajwid, articulation, fluidité : une note sur 10.",
      f2: "Suivi des parents", f2_d: "Progression, lawh en cours, heures et assiduité.",
      f3: "Carte de mémorisation", f3_d: "Les 60 hizb : acquis et à réviser.",
      f4: "Envoyez votre récitation", f4_d: "Enregistrez entre les cours, l’enseignant corrige.",
      f5: "Enseignants vérifiés", f5_d: "Ijazas vérifiées, avis réels publiés.",
      f6: "Deux sections séparées", f6_d: "Enseignants pour les hommes, enseignantes pour les femmes.",
      f7: "À votre heure", f7_d: "Les horaires s’affichent dans votre fuseau.",
      f8: "Enfants et adultes", f8_d: "Parcours enfants, débutants et nouveaux musulmans.",
      teach_k: "Profils publics", teach_t: "Découvrez nos enseignants", teach_all: "Tous les enseignants",
      years: "ans d’expérience", verified: "Ijaza vérifiée", seats: "Élèves", open: "Places disponibles", full: "Complet", no_rev: "Pas encore d’avis", students_n: "élèves",
      teach_empty: "Les enseignants sont validés après un test de récitation et la vérification de l’ijaza. Leurs profils apparaîtront ici bientôt.",
      rev_t: "Ce que disent nos élèves", rev_sum: (r, n) => `Note moyenne ${r} / 5, sur ${n} avis publiés`, student_of: "Élève de",
      par_k: "Pour les parents", par_t: "Suivez la mémorisation de votre enfant, jour après jour",
      par_p: "Avec un code depuis le compte de votre enfant, votre compte y est relié : pourcentage mémorisé, lawh en cours, heures, assiduité et remarques de l’enseignant après chaque cours.",
      pr1: "Hizb mémorisés", pr2: "Heures ce mois", pr3: "Assiduité", pr4: "Note moyenne",
      faq_t: "Questions fréquentes",
      faq: [
        ["Le premier cours est-il gratuit ?", "Oui. Vous réservez le premier cours avec l’enseignant choisi, sans paiement."],
        ["Les enseignants ont-ils une ijaza ?", "Chaque enseignant dépose son ijaza, vérifiée par l’équipe. Une mention « Ijaza vérifiée » apparaît ensuite sur son profil."],
        ["Comment la séparation hommes/femmes est-elle respectée ?", "Deux sections totalement séparées : les élèves femmes ne voient que des enseignantes, et les photos des enseignantes ne sont pas visibles par les hommes."],
        ["De quoi ai-je besoin ?", "Un téléphone ou un ordinateur connecté. Le cours fonctionne dans le site, sans application."],
        ["Est-ce adapté aux enfants et débutants ?", "Oui : parcours enfants, lecture depuis zéro et nouveaux musulmans."],
        ["Comment payer ?", "Après le cours d’essai, l’équipe vous contacte sur WhatsApp pour organiser l’abonnement."]
      ],
      price_k: "Abonnements", price_t: "Des tarifs clairs", price_sub: "En ouguiya mauritanienne (MRU), par mois. Premier cours gratuit dans toutes les formules.",
      cur: "MRU / mois", popular: "Le plus demandé", choose: "Commencer gratuitement",
      p1: "Cercle de groupe", p1_l: ["3 cours par semaine", "Groupe de 4 à 6", "Carte de mémorisation"],
      p2: "Individuel", p2_l: ["2 cours individuels par semaine", "Lawh numérique et corrections", "Rapport aux parents"],
      p3: "Intensif", p3_l: ["5 cours individuels par semaine", "Correction quotidienne", "Parcours vers l’ijaza"],
      cta_t: "Commencez aujourd’hui votre chemin avec le Coran", cta_p: "Créez votre compte avec votre numéro en une minute. Le premier cours est gratuit.",
      cta_student: "Je suis élève", cta_parent: "Je suis parent", cta_teacher: "Je suis enseignant",
      foot: "Mémorisation du Coran avec les enseignants des mahadras de Mauritanie"
    },
    en: {
      brand: "Mahdarati", nav_teachers: "Teachers", nav_features: "Features", nav_faq: "FAQ", nav_pricing: "Pricing", nav_account: "My account",
      badge: "From Mauritania’s mahadras to the world",
      title1: "Memorize the Quran with the scholars of Shinqit,", title2: "wherever you are",
      sub: "Live audio and video lessons with ijaza-certified teachers, using the traditional lawh method, in your time zone.",
      sec_m: "Men and boys", sec_m_d: "Taught by men", sec_f: "Women and girls", sec_f_d: "Taught by women",
      trust1: "First lesson free", trust2: "Warsh · Qalun · Hafs", trust3: "عربي · Français · English",
      art_cap: "The mahadra lawh: “Read, in the name of your Lord”",
      st_users: "registered", st_teachers: "teachers", st_students: "students", st_parents: "parents following", st_hours: "teaching hours", st_hizb: "hizb memorized",
      id_badge: "For centuries", id_badge_d: "Chinguetti’s children have memorized the Quran on the wooden board", id_k: "Our roots", id_t: "The spirit of the Shinqiti mahadra, at home",
      id_p: "For centuries, children in Shinqit have memorized the Quran on a wooden board: the student writes the lawh in ink, recites it to the teacher until it is perfect, then washes it to write the next part. We kept this method and brought it closer to those who live far away.",
      pl1: "The lawh", pl1_d: "A set portion each day, mastered before moving on.",
      pl2: "Oral transmission", pl2_d: "You recite to your teacher, who corrects every letter.",
      pl3: "Unbroken chain (sanad)", pl3_d: "Ijaza-certified teachers, verified by our team.",
      how_t: "How to start",
      s1: "Create your account", s1_d: "With your phone number, in a minute.",
      s2: "Choose your teacher", s2_d: "Profile, ijaza, reviews and schedule.",
      s3: "Book a lesson", s3_d: "The first one is free, in your time zone.",
      s4: "Memorize and track", s4_d: "An evaluation after every lesson; parents follow along.",
      live_k: "Live lessons", live_t: "As if sitting before your teacher",
      live1: "Audio and video in the browser, nothing to install.", live2: "A shared lawh: the teacher marks mistakes on the verses as you recite.", live3: "“Audio only” mode on weak connections.", live4: "After the lesson: a grade, tips and the next lawh.",
      mk1: "Memorization", mk2: "Tajwid", mk3: "Hesitation",
      feat_t: "Everything a memorizer needs",
      f1: "Evaluation after every lesson", f1_d: "Memorization, tajwid, articulation, fluency: a grade out of 10.",
      f2: "Parent follow-up", f2_d: "Progress, current lawh, hours and attendance.",
      f3: "Memorization map", f3_d: "All 60 hizb: memorized and to review.",
      f4: "Send your recitation", f4_d: "Record between lessons; your teacher corrects it.",
      f5: "Verified teachers", f5_d: "Checked ijazas and real published reviews.",
      f6: "Two separate sections", f6_d: "Men teach men, women teach women.",
      f7: "In your time zone", f7_d: "Schedules shown in your local time.",
      f8: "Children and adults", f8_d: "Tracks for kids, beginners and new Muslims.",
      teach_k: "Public profiles", teach_t: "Meet our teachers", teach_all: "All teachers",
      years: "years of experience", verified: "Verified ijaza", seats: "Students", open: "Places available", full: "Full", no_rev: "No reviews yet", students_n: "students",
      teach_empty: "Teachers are approved after a recitation test and ijaza check. Their profiles will appear here soon.",
      rev_t: "What our students say", rev_sum: (r, n) => `Average rating ${r} / 5 from ${n} published reviews`, student_of: "Student of",
      par_k: "For parents", par_t: "Follow your child’s memorization, day by day",
      par_p: "With one code from your child’s account, yours is linked: percentage memorized, current lawh, lesson hours, attendance and the teacher’s notes after every lesson.",
      pr1: "Hizb memorized", pr2: "Hours this month", pr3: "Attendance", pr4: "Average grade",
      faq_t: "Frequently asked questions",
      faq: [
        ["Is the first lesson free?", "Yes. You book the first lesson with the teacher you choose, without paying."],
        ["Do teachers hold an ijaza?", "Each teacher uploads their ijaza and our team checks it. A “Verified ijaza” badge then appears on their profile."],
        ["How is the separation of men and women respected?", "Two fully separate sections: female students only see female teachers, and female teachers’ photos are never shown to men."],
        ["What do I need?", "A phone or computer with internet. Lessons run in the browser, no app needed."],
        ["Is it suitable for children and beginners?", "Yes: tracks for children, reading from scratch and new Muslims."],
        ["How do I pay?", "After the trial lesson, our team contacts you on WhatsApp to arrange your subscription."]
      ],
      price_k: "Plans", price_t: "Clear pricing", price_sub: "In Mauritanian ouguiya (MRU), per month. First lesson free on every plan.",
      cur: "MRU / month", popular: "Most popular", choose: "Start with a free lesson",
      p1: "Group circle", p1_l: ["3 lessons a week", "Groups of 4 to 6", "Memorization map"],
      p2: "One-to-one", p2_l: ["2 private lessons a week", "Digital lawh and corrections", "Parent report"],
      p3: "Intensive", p3_l: ["5 private lessons a week", "Daily lawh correction", "Ijaza track"],
      cta_t: "Begin your journey with the Quran today", cta_p: "Create your account with your phone number in a minute. The first lesson is free.",
      cta_student: "I’m a student", cta_parent: "I’m a parent", cta_teacher: "I’m a teacher",
      foot: "Quran memorization with teachers from Mauritania’s mahadras"
    }
  };
  const ICON = {
    f1: '<path d="M20 5l4 10 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1z"/>',
    f2: '<circle cx="13" cy="12" r="5"/><circle cx="28" cy="14" r="4"/><path d="M4 34c1-7 5-11 9-11s8 4 9 11M22 34c1-5 3-8 6-8s6 3 7 8"/>',
    f3: '<rect x="5" y="5" width="12" height="12" rx="2"/><rect x="23" y="5" width="12" height="12" rx="2"/><rect x="5" y="23" width="12" height="12" rx="2"/><rect x="23" y="23" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/>',
    f4: '<path d="M6 16v8h6l8 7V9l-8 7z"/><path d="M26 14c2 2 2 10 0 12M30 10c4 4 4 16 0 20"/>',
    f5: '<path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z"/><path d="M15 20l4 4 7-8"/>',
    f6: '<path d="M20 5v30"/><circle cx="11" cy="14" r="4"/><path d="M5 30c0-6 3-9 6-9s6 3 6 9"/><circle cx="29" cy="14" r="4"/><path d="M23 30c0-6 3-9 6-9s6 3 6 9"/>',
    f7: '<circle cx="20" cy="20" r="15"/><path d="M20 11v9l6 4"/>',
    f8: '<circle cx="14" cy="12" r="5"/><path d="M5 34c1-8 5-12 9-12s8 4 9 12"/><circle cx="29" cy="18" r="3.5"/><path d="M23 34c0-6 3-9 6-9s6 3 6 9"/>'
  };
  const PLANS = [{ k: "p1", price: 1200 }, { k: "p2", price: 2000, popular: true }, { k: "p3", price: 4000 }];
  const RIW = { ar: { warsh: "ورش", qalun: "قالون", hafs: "حفص" }, fr: { warsh: "Warsh", qalun: "Qalun", hafs: "Hafs" }, en: { warsh: "Warsh", qalun: "Qalun", hafs: "Hafs" } };

  let lang = localStorage.getItem("mahdarati-lang") || "ar";
  if (!T[lang]) lang = "ar";
  let stats = null, teachers = null, reviews = null, tg = "m";
  const t = k => T[lang][k] ?? T.ar[k] ?? k;
  const num = n => Number(n || 0).toLocaleString(lang === "ar" ? "ar-u-nu-latn" : lang);
  const stars = r => { const v = Math.round(+r || 0); return `<span class="stars-static">${"★".repeat(v)}<span class="dim">${"★".repeat(5 - v)}</span></span>`; };

  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = lang === "ar" ? "محظرتي | تحفيظ القرآن مع شيوخ شنقيط" : `Mahdarati | ${t("badge")}`;
    $$("[data-t]").forEach(el => { const v = t(el.dataset.t); if (typeof v === "string") el.textContent = v; });
    $$(".langs button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    $("#feats").innerHTML = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"].map(k => `<div class="h-feat"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><b>${t(k)}</b><span>${t(k + "_d")}</span></div>`).join("");
    $("#faqList").innerHTML = t("faq").map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
    $("#plans").innerHTML = PLANS.map(p => `<div class="h-plan ${p.popular ? "pop" : ""}">${p.popular ? `<span class="ribbon">${t("popular")}</span>` : ""}
      <b>${t(p.k)}</b><div class="h-price">${num(p.price)}<small> ${t("cur")}</small></div>
      <ul>${t(p.k + "_l").map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <a class="btn ${p.popular ? "gold" : "soft"}" href="portal.html?signup=student">${t("choose")}</a></div>`).join("");
    drawStats(); drawTeachers(); drawReviews();
  }
  function demoBanner(on) {
    if (!on || document.getElementById("demoBar")) return;
    const b = document.createElement("div");
    b.id = "demoBar";
    b.textContent = "عرض تجريبي: المعلمون والطلاب والتقييمات الظاهرة الآن أمثلة توضيحية وليست حسابات حقيقية.";
    b.style.cssText = "position:relative;z-index:100;background:#b8860b;color:#fff;text-align:center;font:600 13.5px/1.5 inherit;padding:7px 12px";
    document.body.prepend(b);
  }

  function drawStats() {
    if (!stats) return;
    $("#stats").hidden = false;
    $$("#stats [data-k]").forEach(el => {
      const target = +stats[el.dataset.k] || 0, t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 1200); el.textContent = num(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function drawTeachers() {
    $$(".h-tabs button").forEach(b => b.classList.toggle("on", b.dataset.g === tg));
    if (!teachers) { $("#tlist").innerHTML = ""; return; }
    const list = teachers.filter(x => x.gender === tg).slice(0, 6);
    if (!list.length) { $("#tlist").innerHTML = `<p class="h-empty">${t("teach_empty")}</p>`; return; }
    $("#tlist").innerHTML = list.map(x => {
      const full = x.max_students && x.students >= x.max_students;
      const cap = x.max_students
        ? `<div class="cap"><div class="cap-row"><span>${t("seats")}</span><b>${num(x.students)} / ${num(x.max_students)}</b></div><div class="cap-bar"><i style="width:${Math.min(100, x.students / x.max_students * 100)}%"></i></div></div>`
        : `<div class="cap"><div class="cap-row"><span>${t("seats")}</span><b>${num(x.students)}</b></div></div>`;
      return `<a class="tcard" href="teacher.html?id=${x.id}">
        ${x.featured ? `<span class="ribbon">★</span>` : ""}
        <div class="top">${x.url ? `<img class="av lg" src="${esc(x.url)}" alt="">` : `<span class="av lg ${x.gender === "f" ? "fv" : ""}">${esc((x.full_name || "?")[0])}</span>`}
        <div><b>${esc(x.full_name)}</b>${x.country ? `<br><small>${esc(x.country)}</small>` : ""}
        <br>${x.reviews ? `${stars(x.rating)} <small>${x.rating} (${num(x.reviews)})</small>` : `<small>${t("no_rev")}</small>`}</div></div>
        ${x.headline ? `<div class="tc-head">${esc(x.headline)}</div>` : ""}
        <div class="chips" style="margin:0">${(x.riwayat || []).map(r => `<span class="chip">${RIW[lang][r] || r}</span>`).join("")}${x.years ? `<span class="chip">${num(x.years)} ${t("years")}</span>` : ""}</div>
        ${cap}
        <div class="tc-foot">${x.ijaza_verified ? `<span class="badge ok">${t("verified")} ✓</span>` : "<span></span>"}<span class="badge ${full ? "bad" : "ok"}">${full ? t("full") : t("open")}</span></div>
      </a>`;
    }).join("");
  }
  function drawReviews() {
    if (!reviews || !reviews.length) return;
    $("#reviewsBlock").hidden = false;
    $("#revSummary").textContent = stats && stats.rating ? T[lang].rev_sum(num(stats.rating), num(stats.reviews)) : "";
    $("#reviews").innerHTML = reviews.map(r => `<figure class="h-review">${stars(r.stars)}<blockquote>${esc(r.comment)}</blockquote>
      <figcaption><b>${esc(r.author)}</b>${r.verified ? " ✓" : ""} · <a href="teacher.html?id=${r.teacher_id}">${t("student_of")} ${esc(r.teacher)}</a></figcaption></figure>`).join("");
  }

  $$(".langs button").forEach(b => b.onclick = () => { lang = b.dataset.lang; localStorage.setItem("mahdarati-lang", lang); render(); });
  $$(".h-tabs button").forEach(b => b.onclick = () => { tg = b.dataset.g; drawTeachers(); });
  render();

  const CFG = window.MAHDARATI_CONFIG || {};
  if (CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase) {
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    sb.rpc("public_stats").then(({ data }) => { if (data) { stats = data; demoBanner(data.demo); drawStats(); drawReviews(); } }).catch(() => {});
    sb.rpc("public_latest_reviews", { p_limit: 6 }).then(({ data }) => { reviews = data || []; drawReviews(); }).catch(() => {});
    sb.rpc("public_teachers", { p_gender: null }).then(async ({ data, error }) => {
      if (error) return;
      // صور المعلمين الرجال فقط في الصفحة العامة
      const paths = (data || []).filter(x => x.gender === "m" && x.avatar_path).map(x => x.avatar_path);
      let urls = {};
      if (paths.length) { const r = await sb.storage.from("avatars").createSignedUrls(paths, 3600); urls = Object.fromEntries((r.data || []).filter(d => d.signedUrl).map(d => [d.path, d.signedUrl])); }
      teachers = (data || []).map(x => ({ ...x, url: x.gender === "m" ? urls[x.avatar_path] : null }));
      if (!teachers.some(x => x.gender === tg) && teachers.length) tg = teachers[0].gender;
      drawTeachers();
    }).catch(() => {});
  }
})();
