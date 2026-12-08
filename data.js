// بيانات الموقع: السور، المعلمون (تجريبيون)، المميزات، المسارات، الدورات، الباقات

const SURAHS = "الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");

// عدد الآيات (العد الكوفي)، يُستخدم لضبط اختيار الآيات في اللوح
const AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

// معلمون تجريبيون لعرض التصميم فقط. المواعيد بتوقيت نواكشوط (غرينتش)
const TEACHERS = {
  m: [
    { ar: "أحمد ولد محمد", lat: "Ahmed Ould Mohamed", riw: ["warsh", "qalun"], tracks: ["kids", "youth", "reading"], langs: ["ar", "fr"], exp: 15, ijaza: ["warsh", "qalun"], slots: [16, 18, 20] },
    { ar: "سيدي محمد ولد عبد الله", lat: "Sidi Mohamed Ould Abdallah", riw: ["warsh", "hafs"], tracks: ["youth", "adults", "new"], langs: ["ar", "en"], exp: 11, ijaza: ["warsh", "hafs"], slots: [7, 13, 21] },
    { ar: "محمد الأمين ولد أحمد", lat: "Mohamed Lemine Ould Ahmed", riw: ["warsh"], tracks: ["kids", "reading"], langs: ["ar", "fr", "es"], exp: 8, ijaza: ["warsh"], slots: [9, 17, 19] }
  ],
  f: [
    { ar: "مريم بنت أحمد", lat: "Mariem Mint Ahmed", riw: ["warsh", "qalun"], tracks: ["kids", "youth", "adults"], langs: ["ar", "fr"], exp: 12, ijaza: ["warsh", "qalun"], slots: [10, 17, 19] },
    { ar: "خديجة بنت محمد", lat: "Khadija Mint Mohamed", riw: ["warsh", "hafs"], tracks: ["adults", "reading", "new"], langs: ["ar", "en"], exp: 9, ijaza: ["warsh", "hafs"], slots: [8, 14, 20] },
    { ar: "فاطمة بنت سيدي", lat: "Fatimetou Mint Sidi", riw: ["warsh"], tracks: ["kids", "reading"], langs: ["ar", "fr"], exp: 6, ijaza: ["warsh"], slots: [15, 18, 21] }
  ]
};

// أيقونات بسيطة (SVG مسارات)
const ICONS = {
  lawh: '<rect x="9" y="4" width="22" height="30" rx="4"/><path d="M14 12h12M14 17h12M14 22h8"/><path d="M20 34v4"/>',
  map: '<rect x="5" y="5" width="12" height="12" rx="2"/><rect x="23" y="5" width="12" height="12" rx="2"/><rect x="5" y="23" width="12" height="12" rx="2"/><rect x="23" y="23" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/>',
  shield: '<path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z"/><path d="M15 20l4 4 7-8"/>',
  clock: '<circle cx="20" cy="20" r="15"/><path d="M20 11v9l6 4"/>',
  family: '<circle cx="13" cy="12" r="5"/><circle cx="28" cy="14" r="4"/><path d="M4 34c1-7 5-11 9-11s8 4 9 11M22 34c1-5 3-8 6-8s6 3 7 8"/>',
  scroll: '<path d="M10 6h20v26a4 4 0 0 1-4 4H10"/><path d="M10 6a4 4 0 0 0-4 4v4h4M14 14h12M14 20h12M14 26h7"/>',
  globe: '<circle cx="20" cy="20" r="15"/><path d="M5 20h30M20 5c5 5 5 25 0 30M20 5c-5 5-5 25 0 30"/>',
  video: '<rect x="4" y="10" width="22" height="20" rx="3"/><path d="M26 17l10-6v18l-10-6z"/>',
  book: '<path d="M20 9c-4-3-9-3-14-2v24c5-1 10-1 14 2 4-3 9-3 14-2V7c-5-1-10-1-14 2z"/><path d="M20 9v24"/>',
  pen: '<path d="M8 32l4-1 18-18-3-3-18 18z"/><path d="M24 9l3 3"/>',
  light: '<path d="M20 5a10 10 0 0 0-6 18v5h12v-5a10 10 0 0 0-6-18z"/><path d="M15 33h10"/>',
  layers: '<path d="M20 6l15 8-15 8-15-8z"/><path d="M5 21l15 8 15-8M5 28l15 8 15-8"/>',
  sound: '<path d="M6 16v8h6l8 7V9l-8 7z"/><path d="M26 14c2 2 2 10 0 12M30 10c4 4 4 16 0 20"/>',
  heart: '<path d="M20 33S6 25 6 15a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 18-14 18z"/>',
  child: '<circle cx="20" cy="11" r="6"/><path d="M10 35c0-8 4-14 10-14s10 6 10 14"/>',
  youth: '<circle cx="20" cy="10" r="5"/><path d="M12 36l3-15h10l3 15M15 21l-5 6M25 21l5 6"/>',
  adult: '<circle cx="20" cy="11" r="6"/><path d="M8 36c1-9 6-14 12-14s11 5 12 14"/>',
  abc: '<path d="M8 30l6-18 6 18M10 24h8"/><path d="M24 12h5a4 4 0 0 1 0 8h-5zM24 20h6a5 5 0 0 1 0 10h-6z"/>',
  star: '<path d="M20 5l4 10 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1z"/>'
};

const FEATURES = [
  ["lawh", "f1"], ["map", "f2"], ["shield", "f3"], ["clock", "f4"],
  ["family", "f5"], ["scroll", "f6"], ["globe", "f7"], ["video", "f8"]
];

const TRACKS = [
  { id: "kids", icon: "child" }, { id: "youth", icon: "youth" }, { id: "adults", icon: "adult" },
  { id: "reading", icon: "abc" }, { id: "new", icon: "star" }
];

const COURSES = [
  { k: "c1", icon: "sound", lvl: "lvl_beg" }, { k: "c2", icon: "pen", lvl: "lvl_mid" },
  { k: "c3", icon: "book", lvl: "lvl_all" }, { k: "c4", icon: "layers", lvl: "lvl_mid" },
  { k: "c5", icon: "scroll", lvl: "lvl_adv" }, { k: "c6", icon: "heart", lvl: "lvl_all" }
];

const PLANS = [
  { k: "p1", price: 30 }, { k: "p2", price: 50, popular: true }, { k: "p3", price: 100 }
];
