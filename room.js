// الحصة المباشرة: صوت وصورة بين المعلم والطالب (WebRTC) + لوح مشترك + محادثة
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CFG = window.MAHDARATI_CONFIG || {};
  const ICE = { iceServers: CFG.iceServers || [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
  const arDigits = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

  function stop(html) { $("#top").hidden = true; $("#room").hidden = true; const m = $("#msgView"); m.hidden = false; m.innerHTML = html + `<p style="margin-top:16px"><a class="btn" href="portal.html">العودة إلى حسابي</a></p>`; }
  function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }

  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) { stop(`<p class="msg err">لم يُربط الموقع بقاعدة البيانات بعد.</p>`); return; }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  window.__sb = sb;
  const sid = new URLSearchParams(location.search).get("s");

  let me, session, isTeacher, myName = "", otherName = "";
  let pc = null, localStream = null, channel = null, pendingIce = [], connected = false, ended = false;
  let lawh = null;            // {surah, from, to}
  let marks = {};             // "ayah:word" -> 1|2|3
  let focusKey = null, markMode = "1", unread = 0;

  async function init() {
    const { data: { session: auth } } = await sb.auth.getSession();
    if (!auth) { location.href = "portal.html"; return; }
    me = auth.user;
    if (!sid) { stop(`<p class="msg err">رابط الحصة غير صحيح.</p>`); return; }
    const { data: s, error } = await sb.from("sessions").select("*").eq("id", sid).maybeSingle();
    if (error || !s) { stop(`<p class="msg err">لم نجد هذه الحصة، أو لا يحق لك دخولها.</p>`); return; }
    session = s;
    if (me.id !== s.teacher_id && me.id !== s.student_id) { stop(`<p class="msg err">هذه الحصة خاصة بالمعلم والطالب فقط.</p>`); return; }
    if (["cancelled", "completed", "missed"].includes(s.status)) { stop(`<p class="msg info">${s.status === "completed" ? "انتهت هذه الحصة." : "هذه الحصة ملغاة."}</p>`); return; }
    const opens = new Date(s.starts_at) - 10 * 60e3;
    if (Date.now() < opens) { stop(`<p class="msg info">تفتح الحصة قبل موعدها بعشر دقائق: ${new Date(s.starts_at).toLocaleString("ar-u-nu-latn", { weekday: "long", hour: "2-digit", minute: "2-digit" })}</p>`); return; }
    isTeacher = me.id === s.teacher_id;
    document.body.classList.toggle("teacher", isTeacher);

    const { data: ps } = await sb.from("profiles").select("id,full_name,gender").in("id", [s.teacher_id, s.student_id]);
    const P = Object.fromEntries((ps || []).map(p => [p.id, p]));
    myName = (P[me.id] || {}).full_name || "";
    otherName = (P[isTeacher ? s.student_id : s.teacher_id] || {}).full_name || "";
    document.body.classList.toggle("sec-f", (P[me.id] || {}).gender === "f");
    $("#title").textContent = isTeacher ? `حصة مع ${otherName}` : `حصة مع ${otherName}`;
    $("#sub").textContent = `${s.duration_min} دقيقة · ${isTeacher ? "أنت المعلم" : "أنت الطالب"}`;
    $("#endB").textContent = isTeacher ? "إنهاء الحصة" : "خروج";
    $("#top").hidden = false; $("#room").hidden = false;
    $("#lawhPick").hidden = !isTeacher; $("#markTools").hidden = !isTeacher;
    // رواية الطالب: النص في اللوح يظهر بروايته (ورش/قالون/حفص)
    try { const { data: st } = await sb.from("students").select("riwaya").eq("id", s.student_id).maybeSingle(); if (st && RIWN[st.riwaya]) riwK = st.riwaya; } catch {}
    $("#mushaf").classList.add("q-" + riwK); quran().catch(() => {});
    if (isTeacher) {
      $("#ls").innerHTML = SURAHS.map((n, i) => `<option value="${i + 1}">${i + 1}. ${n}</option>`).join("");
      const { data: a } = await sb.from("assignments").select("*").eq("user_id", s.student_id).eq("done", false).order("created_at", { ascending: false }).limit(1);
      if (a && a[0] && a[0].surah_no) { $("#ls").value = a[0].surah_no; $("#lf").value = a[0].ayah_from || 1; $("#lt").value = a[0].ayah_to || (a[0].ayah_from || 1) + 9; }
      const saved = JSON.parse(localStorage.getItem("mahdarati-marks-" + sid) || "null");
      if (saved && saved.lawh) { marks = saved.marks || {}; showLawh(saved.lawh, false); }
    }

    await sb.rpc("start_session", { p_id: +sid });
    sb.rpc("mark_joined", { p_id: +sid }).then(() => {}, () => {});
    startTimer(s.started_at ? new Date(s.started_at) : new Date());
    await getMedia();
    joinChannel();
  }

  // ---------- الوسائط ----------
  async function getMedia() {
    try { localStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: 640, height: 480 } }); }
    catch {
      try { localStream = await navigator.mediaDevices.getUserMedia({ audio: true }); toast("الكاميرا غير متاحة. الحصة بالصوت فقط."); }
      catch { localStream = new MediaStream(); toast("لم نصل إلى الميكروفون. اسمح للمتصفح باستخدامه ثم أعد تحميل الصفحة."); }
    }
    $("#localV").srcObject = localStream;
    if (!localStream.getVideoTracks().length) { $("#localV").hidden = true; $("#camB").classList.add("off"); }
    if (!localStream.getAudioTracks().length) $("#micB").classList.add("off");
  }
  $("#micB").onclick = () => { const t = localStream && localStream.getAudioTracks()[0]; if (!t) return; t.enabled = !t.enabled; $("#micB").classList.toggle("off", !t.enabled); };
  $("#camB").onclick = () => { const t = localStream && localStream.getVideoTracks()[0]; if (!t) return; t.enabled = !t.enabled; $("#camB").classList.toggle("off", !t.enabled); $("#localV").style.opacity = t.enabled ? 1 : .2; };
  // صوت فقط: نتوقف عن إرسال الفيديو لتخفيف الاتصال الضعيف
  let audioOnly = false;
  $("#audB").onclick = async () => {
    audioOnly = !audioOnly; $("#audB").classList.toggle("off", audioOnly);
    const sender = pc && pc.getSenders().find(s => s.track ? s.track.kind === "video" : s._video);
    if (audioOnly) {
      localStream.getVideoTracks().forEach(t => { t.stop(); localStream.removeTrack(t); });
      if (sender) { sender._video = true; await sender.replaceTrack(null); }
      $("#localV").hidden = true;
    } else {
      try {
        const v = (await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })).getVideoTracks()[0];
        localStream.addTrack(v); $("#localV").srcObject = localStream; $("#localV").hidden = false;
        if (sender) await sender.replaceTrack(v); else if (isTeacher) startCall();
      } catch { toast("تعذر تشغيل الكاميرا"); }
    }
    send({ type: "audioOnly", on: audioOnly });
  };

  // ---------- قناة الإشارات ----------
  function joinChannel() {
    channel = sb.channel("room-" + session.room_key, { config: { broadcast: { self: false } } });
    channel.on("broadcast", { event: "sig" }, ({ payload }) => onSignal(payload).catch(e => console.error(e)));
    channel.subscribe(st => {
      if (st === "SUBSCRIBED") send({ type: isTeacher ? "hello" : "ready" });
      if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") setConn("تعذر الاتصال بالخادم", "bad");
    });
    // إن لم يتصل الطرفان نعيد الإعلان كل 5 ثوانٍ
    setInterval(() => { if (!connected && !ended && !(pc && pc.connectionState === "connecting")) send({ type: isTeacher ? "hello" : "ready" }); }, 8000);
  }
  function send(p) { if (channel) channel.send({ type: "broadcast", event: "sig", payload: { ...p, from: me.id } }); }

  async function onSignal(p) {
    if (p.from === me.id) return;
    switch (p.type) {
      case "hello": if (!isTeacher) send({ type: "ready" }); break;
      case "ready": if (isTeacher) { await startCall(); syncState(); } break;
      case "offer": if (!isTeacher) await onOffer(p.sdp); break;
      case "answer": if (isTeacher && pc) { await pc.setRemoteDescription(p.sdp); flushIce(); } break;
      case "ice":
        if (pc && pc.remoteDescription) { try { await pc.addIceCandidate(p.candidate); } catch {} }
        else pendingIce.push(p.candidate);
        break;
      case "lawh": if (!isTeacher) { marks = p.marks || {}; focusKey = null; showLawh(p.lawh, false); } break;
      case "mark": if (!isTeacher) { p.m ? marks[p.key] = p.m : delete marks[p.key]; paintMarks(); } break;
      case "focus": focusKey = p.key; paintMarks(); { const el = document.querySelector(`.w[data-k="${p.key}"]`); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); } break;
      case "chat": addChat(p.name, p.text, false); break;
      case "audioOnly": if (p.on) toast(`${otherName} انتقل إلى الصوت فقط`); break;
      case "end": if (!isTeacher) { ended = true; cleanup(); location.href = `portal.html?rate=${sid}`; } break;
      case "bye": setConn("خرج الطرف الآخر", "bad"); showPh(true); connected = false; break;
    }
  }
  function syncState() { if (lawh) send({ type: "lawh", lawh, marks }); }

  function newPc() {
    if (pc) { pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = null; pc.close(); }
    pendingIce = [];
    pc = new RTCPeerConnection(ICE);
    localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
    // نضمن خانات استقبال الصوت والصورة حتى لو لم تتوفر لدينا كاميرا
    if (!localStream.getVideoTracks().length) pc.addTransceiver("video", { direction: isTeacher ? "recvonly" : "sendrecv" });
    if (!localStream.getAudioTracks().length) pc.addTransceiver("audio", { direction: "recvonly" });
    pc.onicecandidate = e => { if (e.candidate) send({ type: "ice", candidate: e.candidate.toJSON() }); };
    pc.ontrack = e => { const v = $("#remoteV"); if (v.srcObject !== e.streams[0]) v.srcObject = e.streams[0] || new MediaStream([e.track]); };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === "connected") { connected = true; setConn("متصل", "ok"); showPh(false); }
      if (s === "connecting") setConn("جارٍ الاتصال…");
      if (s === "disconnected") setConn("الاتصال ضعيف…", "bad");
      if (s === "failed") {
        connected = false; setConn("انقطع الاتصال، نعيد المحاولة", "bad"); showPh(true, "انقطع الاتصال", "نحاول إعادة الاتصال تلقائيًا…");
        setTimeout(() => { if (!ended) isTeacher ? startCall() : send({ type: "ready" }); }, 2000);
      }
    };
    return pc;
  }
  async function startCall() {
    newPc();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    send({ type: "offer", sdp: pc.localDescription.toJSON() });
  }
  async function onOffer(sdp) {
    newPc();
    await pc.setRemoteDescription(sdp);
    flushIce();
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    send({ type: "answer", sdp: pc.localDescription.toJSON() });
  }
  async function flushIce() { const l = pendingIce; pendingIce = []; for (const c of l) { try { await pc.addIceCandidate(c); } catch {} } }
  function setConn(t, k = "") { const c = $("#conn"); c.textContent = t; c.className = "conn " + k; }
  function showPh(on, t, s) { $("#ph").hidden = !on; if (t) $("#phT").textContent = t; if (s) $("#phS").textContent = s; }

  // ---------- المؤقت ----------
  function startTimer(t0) {
    const total = session.duration_min * 60;
    setInterval(() => {
      const sec = Math.max(0, Math.floor((Date.now() - t0) / 1000));
      const el = $("#timer");
      el.textContent = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
      el.style.background = sec > total ? "rgba(192,57,43,.5)" : sec > total - 300 ? "rgba(184,135,59,.5)" : "";
    }, 1000);
  }

  // ---------- اللوح المشترك ----------
  // نص المصحف من بيانات مجمع الملك فهد المستضافة على الموقع (mushaf/<الرواية>.json)
  const RIWN = { warsh: "ورش", qalun: "قالون", hafs: "حفص" };
  let riwK = "warsh", qd = null;
  async function quran() {
    if (qd && qd.k === riwK) return qd;
    const [r] = await Promise.all([fetch(`mushaf/${riwK}.json`), window.QShape ? QShape.ready(riwK) : false]);
    if (!r.ok) throw new Error("bad");
    return (qd = await r.json());
  }
  async function fetchAyahs(surah, from, to) {
    const d = await quran(), ay = d.a[surah - 1] || [];
    return ay.slice(from - 1, Math.min(to, ay.length)).map((x, i) => ({ n: from + i, text: x[0].replace(/[\s\u00a0]*[٠-٩]+\s*$/, "") }));
  }
  async function showLawh(l, broadcast) {
    lawh = l;
    const box = $("#mushaf");
    box.innerHTML = `<p class="empty">جارٍ تحميل الآيات…</p>`;
    let ayahs;
    try { ayahs = await fetchAyahs(l.surah, l.from, l.to); }
    catch { box.innerHTML = `<p class="msg err">تعذر تحميل نص الآيات. تابعوا من المصحف الورقي.</p>`; return; }
    if (!ayahs.length) { box.innerHTML = `<p class="msg err">لا توجد هذه الآيات في رواية ${RIWN[riwK]}.</p>`; return; }
    let h = `<div style="text-align:center;color:var(--gold);font-size:.8em;font-family:var(--font)">سورة ${esc(SURAHS[l.surah - 1] || "")} · ${arDigits(l.from)}–${arDigits(Math.min(l.to, ayahs[ayahs.length - 1].n))} · رواية ${RIWN[riwK]}</div>`;
    ayahs.forEach(a => {
      // علامة الحزب/الثمن ۞ تبقى ظاهرة كما في المصحف، ولا تُحسب كلمة
      const hz = /^۞/.test(a.text.trim());
      const words = a.text.trim().replace(/^۞[\s\u00a0]*/, "").split(/\s+/);
      const QW = t => (window.QShape && QShape.on(riwK) ? QShape.word(riwK, t) : esc(t));
      if (hz) h += `<span class="an" aria-label="علامة حزب">${QW("۞")}</span> `;
      if (a.n === 1 && l.surah !== 9 && !(l.surah === 1 && riwK === "hafs")) h += `<div style="text-align:center">${window.QShape && QShape.on(riwK) ? QShape.text(riwK, qd.bas) : esc(qd.bas)}</div>`;
      const ws = words.map((w, i) => `<span class="w" data-k="${a.n}:${i}" data-w="${esc(w)}">${QW(w)}</span>`);
      const last = ws.pop() || "";
      h += (ws.length ? ws.join(" ") + " " : "") + `<span class="qnb">${last}<span class="an">${QW(String.fromCharCode(0xFC00 + a.n - 1))}</span></span> `;
    });
    box.innerHTML = h;
    paintMarks();
    if (broadcast) { send({ type: "lawh", lawh: l, marks }); saveMarks(); }
  }
  function paintMarks() {
    $$("#mushaf .w").forEach(el => { el.classList.remove("m1", "m2", "m3", "focus"); const m = marks[el.dataset.k]; if (m) el.classList.add("m" + m); if (el.dataset.k === focusKey) el.classList.add("focus"); });
    const c = { 1: 0, 2: 0, 3: 0 }; Object.values(marks).forEach(m => c[m]++);
    $("#markCount").textContent = Object.keys(marks).length ? `المجموع: حفظ ${c[1]} · تجويد ${c[2]} · تردد ${c[3]}` : "";
  }
  function saveMarks() {
    if (!isTeacher || !lawh) return;
    const words = Object.entries(marks).map(([k, m]) => { const el = document.querySelector(`.w[data-k="${k}"]`); return { k, m, w: el ? (el.dataset.w || el.textContent) : "" }; });
    localStorage.setItem("mahdarati-marks-" + sid, JSON.stringify({ lawh, marks, words }));
  }
  if ($("#lgo")) $("#lgo").onclick = () => {
    const surah = +$("#ls").value, cnt = (qd && qd.k === riwK && qd.a[surah - 1] ? qd.a[surah - 1].length : (typeof AYAHS !== "undefined" && AYAHS[surah - 1])) || 286;
    let from = Math.max(1, Math.min(cnt, +$("#lf").value || 1)), to = Math.max(from, Math.min(cnt, +$("#lt").value || from));
    if (to - from > 40) to = from + 40;
    $("#lf").value = from; $("#lt").value = to;
    marks = {}; focusKey = null; showLawh({ surah, from, to }, true);
  };
  $("#markTools").addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (!b) return; markMode = b.dataset.m; $$("#markTools button").forEach(x => x.classList.toggle("on", x === b)); });
  $("#mushaf").addEventListener("click", e => {
    if (!isTeacher) return;
    const w = e.target.closest(".w"); if (!w) return;
    const k = w.dataset.k;
    if (markMode === "f") { focusKey = focusKey === k ? null : k; paintMarks(); send({ type: "focus", key: focusKey }); return; }
    const m = +markMode;
    if (!m || marks[k] === m) delete marks[k]; else marks[k] = m;
    paintMarks(); send({ type: "mark", key: k, m: marks[k] || 0 }); saveMarks();
  });

  // ---------- المحادثة والتبويبات ----------
  $$(".panel-tabs button").forEach(b => b.onclick = () => {
    $$(".panel-tabs button").forEach(x => x.classList.toggle("on", x === b));
    $("#tab-lawh").hidden = b.dataset.tab !== "lawh"; $("#tab-chat").hidden = b.dataset.tab !== "chat";
    if (b.dataset.tab === "chat") { unread = 0; $("#unread").textContent = ""; }
  });
  function addChat(name, text, mine) {
    const d = document.createElement("div"); d.className = "bubble" + (mine ? " mine" : "");
    d.innerHTML = `<small>${esc(name)}</small>${esc(text)}`;
    $("#log").appendChild(d); $("#log").scrollTop = 1e9;
    if (!mine && $("#tab-chat").hidden) { unread++; $("#unread").textContent = `(${unread})`; }
  }
  $("#chatF").onsubmit = e => {
    e.preventDefault(); const t = $("#chatI").value.trim(); if (!t) return;
    send({ type: "chat", text: t.slice(0, 1000), name: myName }); addChat(myName, t, true); $("#chatI").value = "";
  };

  // ---------- الإنهاء ----------
  function cleanup() {
    try { send({ type: "bye" }); } catch {}
    if (pc) pc.close();
    if (localStream) localStream.getTracks().forEach(t => t.stop());
  }
  $("#endB").onclick = async () => {
    if (isTeacher) {
      if (!confirm("إنهاء الحصة الآن؟ ستنتقل بعدها إلى تقييم الطالب.")) return;
      ended = true; saveMarks();
      const { error } = await sb.rpc("finish_session", { p_id: +sid });
      if (error) { toast("تعذر إنهاء الحصة: " + error.message); ended = false; return; }
      send({ type: "end" });
      setTimeout(() => { cleanup(); location.href = `portal.html?eval=${sid}`; }, 400);
    } else {
      if (!confirm("الخروج من الحصة؟ يمكنك الدخول مجددًا ما دامت الحصة جارية.")) return;
      ended = true; cleanup(); location.href = "portal.html";
    }
  };
  window.addEventListener("beforeunload", () => { if (!ended) try { send({ type: "bye" }); } catch {} });

  init().catch(e => { console.error(e); stop(`<p class="msg err">${esc(e.message || e)}</p>`); });
})();
