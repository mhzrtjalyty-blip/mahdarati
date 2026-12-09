// المصحف الشريف: ورش وقالون وحفص من بيانات مجمع الملك فهد، مع الفهرس والبحث وعلامة «وقفت هنا»
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const RIW = { warsh: "ورش عن نافع", qalun: "قالون عن نافع", hafs: "حفص عن عاصم" };
  const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = "mahdarati-mushaf", LBM = "mahdarati-bm";
  const st = Object.assign({ r: "", p: 1, size: 0, night: false }, safeJSON(localStorage.getItem(LS)));
  let bm = safeJSON(localStorage.getItem(LBM));
  function safeJSON(s) { try { return JSON.parse(s) || {}; } catch { return {}; } }
  const U = new URLSearchParams(location.search);
  const int = (k, lo, hi) => { const v = parseInt(U.get(k), 10); return Number.isFinite(v) && v >= lo && v <= hi ? v : null; };

  const cache = {};
  let D = null, PAGES = [], cur = 1, hl = null, sel = null, student = null, sb = null;

  // ---------- تحميل البيانات ----------
  async function load(r) {
    if (!cache[r]) {
      const res = await fetch(`mushaf/${r}.json`);
      if (!res.ok) throw new Error("load");
      const d = await res.json();
      d.pages = [];
      d.a.forEach((ay, si) => ay.forEach((x, ai) => { (d.pages[x[1]] ||= []).push([si + 1, ai + 1]); }));
      d.norm = d.a.map((ay, si) => ay.map((x, ai) => norm(d.em ? d.em[si][ai] : x[0])));
      cache[r] = d;
    }
    return cache[r];
  }
  function norm(t) {
    return t.replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣐-ࣿـ ‏۞٠-٩0-9]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/[ىےۦ]/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  }
  const hizbOf = (s, a) => { let h = 1; D.hz.forEach(([hs, ha], i) => { if (s > hs || (s === hs && a >= ha)) h = i + 1; }); return h; };
  const pageOf = (s, a) => { const x = D.a[s - 1] && D.a[s - 1][a - 1]; return x ? x[1] : 1; };
  const mark = n => String.fromCharCode(0xFC00 + n - 1);
  // رسم النص: بمحرك HarfBuzz إن أمكن (موضع الحركات صحيح على كل جهاز)، وإلا بالخط العادي
  const QS = window.QShape;
  const Q = t => (QS && QS.on(D.k) ? QS.text(D.k, t) : esc(t));
  // الآية مع رقمها: آخر كلمة والرقم لا يفترقان في سطرين
  function ayaHtml(s, a) {
    const t = ayaText(s, a), m = `<span class="m-am">${Q(mark(a))}</span>`;
    if (!(QS && QS.on(D.k))) return `${esc(t)}\u00a0${m}`;
    const i = t.lastIndexOf(" ");
    return `${i > 0 ? Q(t.slice(0, i)) + " " : ""}<span class="qnb">${Q(t.slice(i + 1))}\u00a0${m}</span>`;
  }
  const ayaText = (s, a) => D.a[s - 1][a - 1][0].replace(/[\s ]*[٠-٩]+\s*$/, "");

  // ---------- العرض ----------
  function render(p, focus) {
    p = Math.max(1, Math.min(604, p | 0)); cur = p; st.p = p; save();
    const list = D.pages[p] || [];
    const box = $("#mPage");
    if (!list.length) { box.innerHTML = `<p class="m-loading">لا توجد آيات في هذه الصفحة.</p>`; return; }
    const [s0, a0] = list[0];
    const suras = [...new Set(list.map(x => x[0]))];
    let h = `<div class="m-head"><span>${suras.map(s => "سورة " + esc(D.names[s - 1])).join(" · ")}</span><span>الجزء ${AR(D.a[s0 - 1][a0 - 1][2])} · الحزب ${AR(hizbOf(s0, a0))}${hizbOf(...list[list.length - 1]) !== hizbOf(s0, a0) ? "–" + AR(hizbOf(...list[list.length - 1])) : ""}</span></div><div class="m-text q-${D.k}">`;
    list.forEach(([s, a]) => {
      if (a === 1) {
        h += `</div><div class="m-sura">سورة ${esc(D.names[s - 1])}</div>`;
        if (s !== 9 && !(s === 1 && D.k === "hafs")) h += `<div class="m-bas q-${D.k}">${Q(D.bas)}</div>`;
        h += `<div class="m-text q-${D.k}">`;
      }
      const on = hl && hl.s === s && a >= hl.a && a <= hl.to;
      const isBm = bm && bm.r === D.k && bm.s === s && bm.a === a;
      h += `<span class="m-aya${on ? " hl" : ""}${isBm ? " bm" : ""}" data-s="${s}" data-a="${a}" tabindex="0">${QS && QS.on(D.k) ? `<span class="sr">${esc(ayaText(s, a))}</span>` : ""}${ayaHtml(s, a)}</span> `;
    });
    box.innerHTML = h + `</div>`;
    $("#mPgInfo").textContent = `صفحة ${AR(p)} من ${AR(604)}`;
    $("#mPrev").disabled = p <= 1; $("#mNext").disabled = p >= 604;
    $("#mPg").value = p;
    const f = focus && box.querySelector(`.m-aya[data-s="${focus[0]}"][data-a="${focus[1]}"]`);
    if (f) { f.classList.add("flash"); setTimeout(() => f.scrollIntoView({ block: "center", behavior: "smooth" }), 60); }
    markIndex();
  }
  const goAya = (s, a) => render(pageOf(s, a), [s, a]);

  // ---------- الفهرس ----------
  let tab = "s";
  function drawIndex() {
    let h = "";
    if (tab === "s") h = D.names.map((n, i) => `<button data-go="s" data-v="${i + 1}"><span class="n">${AR(i + 1)}</span><span class="t">${esc(n)}</span><small>${AR(D.a[i].length)} آية · ص${AR(D.a[i][0][1])}</small></button>`).join("");
    if (tab === "j") for (let j = 1; j <= 30; j++) { const [s, a] = D.hz[(j - 1) * 2]; h += `<button data-go="h" data-v="${(j - 1) * 2 + 1}"><span class="n">${AR(j)}</span><span class="t">الجزء ${AR(j)}</span><small>${esc(D.names[s - 1])} ${AR(a)} · ص${AR(pageOf(s, a))}</small></button>`; }
    if (tab === "h") D.hz.forEach(([s, a], i) => { h += `<button data-go="h" data-v="${i + 1}"><span class="n">${AR(i + 1)}</span><span class="t">الحزب ${AR(i + 1)}</span><small>${esc(D.names[s - 1])} ${AR(a)} · ص${AR(pageOf(s, a))}</small></button>`; });
    $("#mList").innerHTML = h; markIndex();
  }
  function markIndex() {
    if ($("#mPanel").hidden || !D.pages[cur]) return;
    const [s, a] = D.pages[cur][0];
    const v = tab === "s" ? s : tab === "j" ? (Math.floor((hizbOf(s, a) - 1) / 2) * 2 + 1) : hizbOf(s, a);
    $$("#mList button").forEach(b => b.classList.toggle("cur", +b.dataset.v === v));
  }
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function panel(open) {
    $("#mPanel").hidden = !open; $("#mScrim").hidden = !open; $("#mIdx").setAttribute("aria-expanded", open);
    if (open) { drawIndex(); const c = $("#mList .cur"); if (c) c.scrollIntoView({ block: "center" }); }
  }
  $("#mIdx").onclick = () => panel($("#mPanel").hidden);
  $("#mClose").onclick = $("#mScrim").onclick = () => panel(false);
  $$(".m-tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; $$(".m-tabs button").forEach(x => x.classList.toggle("on", x === b)); drawIndex(); });
  $("#mList").addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    const v = +b.dataset.v;
    if (b.dataset.go === "s") goAya(v, 1); else { const [s, a] = D.hz[v - 1]; goAya(s, a); }
    if (matchMedia("(max-width: 900px)").matches) panel(false);
  });
  $("#mPgGo").onclick = () => { render(+$("#mPg").value || 1); };
  $("#mPg").addEventListener("keydown", e => { if (e.key === "Enter") render(+$("#mPg").value || 1); });

  // ---------- التنقل ----------
  $("#mNext").onclick = () => { render(cur + 1); scrollTop(); };
  $("#mPrev").onclick = () => { render(cur - 1); scrollTop(); };
  const scrollTop = () => $("#mPage").scrollIntoView({ block: "start" });
  document.addEventListener("keydown", e => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowLeft") $("#mNext").click();
    if (e.key === "ArrowRight") $("#mPrev").click();
    if (e.key === "Escape") { panel(false); pop(null); }
  });
  let tx = null;
  $("#mPage").addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
  $("#mPage").addEventListener("touchend", e => {
    if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 70 && !getSelection().toString()) (dx > 0 ? $("#mNext") : $("#mPrev")).click();
  });

  // ---------- الإعدادات ----------
  function applyLook() {
    document.body.classList.toggle("night", !!st.night);
    $("#mNight").setAttribute("aria-pressed", !!st.night);
    if (st.size) document.body.style.setProperty("--m-size", st.size + "px"); else document.body.style.removeProperty("--m-size");
  }
  const baseSize = () => parseFloat(getComputedStyle(document.body).getPropertyValue("--m-size")) || 27;
  $("#mBig").onclick = () => { st.size = Math.min(48, baseSize() + 2); applyLook(); save(); };
  $("#mSmall").onclick = () => { st.size = Math.max(16, baseSize() - 2); applyLook(); save(); };
  $("#mNight").onclick = () => { st.night = !st.night; applyLook(); save(); };
  function save() { localStorage.setItem(LS, JSON.stringify(st)); }

  $("#mRiw").onchange = async () => {
    const [s, a] = D.pages[cur] ? D.pages[cur][0] : [1, 1];
    await setRiw($("#mRiw").value);
    // الترقيم قد يختلف قليلًا بين الروايات، فنذهب إلى أقرب آية في السورة نفسها
    goAya(s, Math.min(a, D.a[s - 1].length));
  };
  async function setRiw(r) {
    if (!RIW[r]) r = "warsh";
    $("#mPage").innerHTML = `<p class="m-loading">جارٍ تحميل رواية ${RIW[r]}…</p>`;
    try { [D] = await Promise.all([load(r), QS ? QS.ready(r) : false]); }
    catch { $("#mPage").innerHTML = `<p class="msg err">تعذر تحميل المصحف. تحقق من الاتصال ثم أعد المحاولة.</p>`; throw new Error("load"); }
    st.r = r; save(); $("#mRiw").value = r;
    bmButton();
    if (!$("#mPanel").hidden) drawIndex();
  }

  // ---------- البحث ----------
  $("#mSearchF").addEventListener("submit", e => { e.preventDefault(); search($("#mQ").value); });
  function search(q) {
    const box = $("#mRes");
    const nq = norm(q || "");
    if (nq.length < 2) { box.hidden = true; return; }
    const out = [];
    D.norm.forEach((ay, si) => ay.forEach((t, ai) => { if (out.length < 60 && t.includes(nq)) out.push([si + 1, ai + 1]); }));
    let total = 0; D.norm.forEach(ay => ay.forEach(t => { if (t.includes(nq)) total++; }));
    box.hidden = false;
    box.innerHTML = `<h3><span>نتائج «${esc(q)}»: ${AR(total)}${total > out.length ? ` (أول ${AR(out.length)})` : ""}</span><button class="btn soft sm" id="mResX">إغلاق</button></h3>` +
      (out.length ? out.map(([s, a]) => `<button class="r" data-s="${s}" data-a="${a}"><small>${esc(D.names[s - 1])} ${AR(a)} · ص${AR(pageOf(s, a))}</small><span class="rq q-${D.k}">${Q(ayaText(s, a))}</span></button>`).join("") : `<p class="empty">لا توجد نتائج. جرّب كلمة أقصر أو بلا تشكيل.</p>`);
    $("#mResX").onclick = () => { box.hidden = true; };
  }
  $("#mRes").addEventListener("click", e => { const b = e.target.closest(".r"); if (!b) return; $("#mRes").hidden = true; hl = { s: +b.dataset.s, a: +b.dataset.a, to: +b.dataset.a }; goAya(hl.s, hl.a); });

  // ---------- الآية: وقفت هنا / نسخ ----------
  function pop(el) {
    sel = el ? { s: +el.dataset.s, a: +el.dataset.a } : null;
    $("#mPop").hidden = !el;
    if (el) $("#mPopT").textContent = `سورة ${D.names[sel.s - 1]} · الآية ${AR(sel.a)} · ${RIW[D.k]}`;
  }
  $("#mPage").addEventListener("click", e => { const el = e.target.closest(".m-aya"); if (el && !getSelection().toString()) pop(el); });
  $("#mPage").addEventListener("keydown", e => { if (e.key === "Enter") { const el = e.target.closest(".m-aya"); if (el) pop(el); } });
  $("#mPopX").onclick = () => pop(null);
  $("#mCopy").onclick = async () => {
    const t = `${ayaText(sel.s, sel.a)} [${D.names[sel.s - 1]}: ${sel.a}، ${RIW[D.k]}]`;
    try { await navigator.clipboard.writeText(t); toastMsg("نُسخت الآية"); } catch { toastMsg("تعذر النسخ"); }
    pop(null);
  };
  $("#mBm").onclick = async () => {
    bm = { r: D.k, s: sel.s, a: sel.a, p: pageOf(sel.s, sel.a), at: new Date().toISOString() };
    localStorage.setItem(LBM, JSON.stringify(bm));
    pop(null); render(cur); bmButton();
    let saved = false;
    if (student && sb) {
      const { error } = await sb.from("student_progress").upsert({ user_id: student.id, bookmark: bm, updated_at: new Date().toISOString() });
      saved = !error;
    }
    toastMsg(saved ? "حُفظ موضعك في حسابك ✓ سيراه معلمك" : "حُفظ موضعك على هذا الجهاز ✓");
  };
  function bmButton() { const b = $("#mGoBm"); b.hidden = !(bm && bm.s); }
  $("#mGoBm").onclick = async () => { if (!bm || !bm.s) return; if (bm.r && bm.r !== D.k) await setRiw(bm.r); goAya(bm.s, Math.min(bm.a, D.a[bm.s - 1].length)); };

  function toastMsg(t) {
    const old = $("#mToast"); if (old) old.remove();
    const el = document.createElement("div"); el.id = "mToast"; el.className = "toast"; el.setAttribute("role", "status");
    el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
  }

  // ---------- حساب الطالب ----------
  async function account() {
    const CFG = window.MAHDARATI_CONFIG;
    if (!window.supabase || !CFG) return;
    try {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const uid = session.user.id;
      const { data: prof } = await sb.from("profiles").select("role").eq("id", uid).maybeSingle();
      if (!prof || prof.role !== "student") return;
      const [{ data: stu }, { data: prog }] = await Promise.all([
        sb.from("students").select("riwaya").eq("id", uid).maybeSingle(),
        sb.from("student_progress").select("bookmark").eq("user_id", uid).maybeSingle()
      ]);
      student = { id: uid, riwaya: stu && stu.riwaya };
      if (prog && prog.bookmark && prog.bookmark.s) {
        const remote = prog.bookmark;
        if (!bm || !bm.at || (remote.at || "") > bm.at) { bm = remote; localStorage.setItem(LBM, JSON.stringify(bm)); }
      }
    } catch { /* المصحف يعمل دون حساب */ }
  }

  // ---------- البدء ----------
  (async () => {
    applyLook();
    await account();
    const r = RIW[U.get("r")] ? U.get("r") : (student && RIW[student.riwaya] ? student.riwaya : (RIW[st.r] ? st.r : "warsh"));
    try { await setRiw(r); } catch { return; }
    const s = int("s", 1, 114);
    if (s) {
      const n = D.a[s - 1].length;
      const a = Math.min(int("a", 1, 286) || 1, n), to = Math.max(a, Math.min(int("to", 1, 286) || a, n));
      if (U.has("a")) hl = { s, a, to };
      if (U.get("lawh")) {
        const note = $("#mNote"); note.hidden = false;
        note.innerHTML = `<b>لوح اليوم:</b> سورة ${esc(D.names[s - 1])} من الآية ${AR(a)} إلى ${AR(to)} — برواية ${RIW[D.k]}. الآيات مظللة بالأخضر.`;
      }
      goAya(s, a);
    } else if (int("h", 1, 60)) { const [hs, ha] = D.hz[int("h", 1, 60) - 1]; goAya(hs, ha); }
    else if (int("j", 1, 30)) { const [hs, ha] = D.hz[(int("j", 1, 30) - 1) * 2]; goAya(hs, ha); }
    else if (int("p", 1, 604)) render(int("p", 1, 604));
    else if (U.has("bm") && bm && bm.s) $("#mGoBm").click();
    else render(st.p || 1);
    if (U.get("q")) { $("#mQ").value = U.get("q"); search(U.get("q")); }
  })();
})();
