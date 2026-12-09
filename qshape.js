// رسم نص المصحف بمحرك HarfBuzz (المحرك نفسه في Chrome وAndroid) وخطوط مجمع الملك فهد الأصلية
// الغرض: تظهر الحركات والعلامات في موضعها الصحيح على كل جهاز، دون الاعتماد على محرك الكتابة في الجوال.
// كل كلمة تُرسم SVG، والنص الأصلي يبقى كما هو دون أي تغيير. وإن تعذر المحرك نرجع إلى الخط العادي.
window.QShape = (() => {
  const FONTS = { warsh: "mushaf/fonts/warsh10.ttf", qalun: "mushaf/fonts/qaloon10.ttf", hafs: "mushaf/fonts/hafs18.ttf" };
  const fonts = {};
  let hbP = null, defs = null, failed = false;
  const supported = typeof WebAssembly === "object" && typeof FinalizationRegistry === "function" && !/[?&]qtext=1/.test(location.search);

  function hb() {
    if (!hbP) hbP = import(new URL("mushaf/hb/index.mjs", document.baseURI).href);
    return hbP;
  }
  function defsEl() {
    if (defs && defs.isConnected) return defs;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden");
    defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    svg.appendChild(defs); document.body.appendChild(svg);
    return defs;
  }

  // تحميل الخط والمحرك لرواية معيّنة. يعيد true إن صار الرسم بالمحرك ممكنًا
  async function ready(r) {
    if (!supported || failed || !FONTS[r]) return false;
    if (fonts[r]) return true;
    try {
      const [H, buf] = await Promise.all([hb(), fetch(FONTS[r]).then(x => { if (!x.ok) throw new Error("font"); return x.arrayBuffer(); })]);
      const face = new H.Face(new H.Blob(buf));
      const font = new H.Font(face);
      const ext = font.hExtents();
      fonts[r] = { H, font, upem: face.upem, asc: ext.ascender, desc: -ext.descender, paths: new Set(), cache: new Map() };
      return true;
    } catch (e) { failed = true; return false; }
  }
  const on = r => !!fonts[r];

  function glyph(r, f, gid) {
    const id = `qg-${r}-${gid}`;
    if (!f.paths.has(gid)) {
      f.paths.add(gid);
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("id", id);
      p.setAttribute("transform", "scale(1 -1)");
      p.setAttribute("d", f.font.glyphToPath(gid));
      defsEl().appendChild(p);
    }
    return id;
  }

  // كلمة واحدة -> SVG بحجم 1em، خط الأساس مضبوط مع النص المجاور
  function word(r, text) {
    const f = fonts[r];
    if (!f) return null;
    if (f.cache.has(text)) return f.cache.get(text);
    const buf = new f.H.Buffer();
    buf.addText(text);
    buf.guessSegmentProperties();
    f.H.shape(f.font, buf);
    const infos = buf.getGlyphInfos(), pos = buf.getGlyphPositions();
    let x = 0, top = f.asc, bot = f.desc, uses = "";
    infos.forEach((g, i) => {
      const p = pos[i];
      uses += `<use href="#${glyph(r, f, g.codepoint)}" x="${x + p.xOffset}" y="${-p.yOffset}"/>`;
      x += p.xAdvance;
    });
    const w = Math.max(x, 1), u = f.upem;
    const svg = `<svg class="qw" viewBox="0 ${-top} ${w} ${top + bot}" style="width:${(w / u).toFixed(4)}em;height:${((top + bot) / u).toFixed(4)}em;vertical-align:${(-bot / u).toFixed(4)}em" aria-hidden="true" focusable="false">${uses}</svg>`;
    if (f.cache.size > 20000) f.cache.clear();
    f.cache.set(text, svg);
    return svg;
  }

  // نص كامل: الكلمات تفصلها المسافات كما هي في الأصل (العادية وغير القابلة للكسر)
  function text(r, t) {
    if (!fonts[r]) return null;
    // ما بين الكلمات من مسافة غير قابلة للكسر (مثل ۞ وما بعدها) يبقى في سطر واحد
    return t.split(/( +)/).map(chunk => {
      if (!chunk || /^ +$/.test(chunk)) return chunk;
      const parts = chunk.split(/(\u00a0+)/).map(p => /^\u00a0+$/.test(p) ? p : p ? word(r, p) : "").join("");
      return /\u00a0/.test(chunk) ? `<span class="qnb">${parts}</span>` : parts;
    }).join("");
  }

  return { ready, on, word, text, supported };
})();
