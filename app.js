"use strict";
/* רוט אלבומים – אתר להזמנת אלבום מהנייד.
   הכול רץ בטלפון: אין שרת. בסוף נוצר קובץ הזמנה (PDF) שהלקוח שולח לסטודיו. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const MAX_SIDE = 2000;          // התמונות מוקטנות לגודל הזה (הצד הארוך)
const THUMB_SIDE = 320;
const SHAPES = {
  square:   { label: "מרובע", ratio: 1,    maxW: 350 },
  portrait: { label: "לאורך", ratio: 0.75, maxW: 270 },
  panorama: { label: "פנורמי", ratio: 2,   maxW: 350 },
  landscape: { label: "לרוחב", ratio: 1.5,  maxW: 350 },
};
/* באלבום כל דף הוא פריסה שלמה של שני עמודים, ולכן יחס הדף הוא יחס הפריסה בתוכנה (מרובע 600×300, עומד 450×300, פנורמי 800×300) */
const ALBUM_RATIO = { square: 2, portrait: 1.5, panorama: 800 / 300 };
function shp(shape, pg) {
  shape = shape || st.shape;
  const b = SHAPES[shape];
  if (pg && pg.cover && pg.ratio) return { ...b, ratio: pg.ratio, maxW: 350 };   // דף הכריכה: היחס של הכריכה עצמה
  return st.product === "album" && ALBUM_RATIO[shape] ? { ...b, ratio: ALBUM_RATIO[shape], maxW: 350 } : b;
}
const AREA = "abcdefghijklmnopqrstuvwxyz";
/* גופנים שנטענים עם האתר (עובדים גם בלי אינטרנט). desk = השם בתוכנה במחשב */
const FONTS = {
  heebo:  { label: "היבו",      css: '"RA Heebo", sans-serif',        desk: "Heebo" },
  rubik:  { label: "רוביק",     css: '"RA Rubik", sans-serif',        desk: "Rubik" },
  frank:  { label: "פרנק ריהל", css: '"RA Frank", serif',             desk: "Frank Ruhl Libre" },
  david:  { label: "דוד",       css: '"RA David", serif',             desk: "David Libre" },
  amatic: { label: "אמטיק (כתב יד)", css: '"RA Amatic", cursive',     desk: "Amatic SC" },
  karan:  { label: "קרנטינה (כותרת)", css: '"RA Karantina", sans-serif', desk: "Karantina" },
  gveret: { label: "גברת לוין (כתב יד)", css: '"RA Gveret", cursive', desk: "Gveret Levin" },
  playpen:{ label: "פלייפן (כתב יד)", css: '"RA Playpen", cursive', desk: "Playpen Sans Hebrew" },
};
const TEXT_COLORS = ["#000000", "#ffffff", "#3f1440", "#561d52", "#c9a227", "#b3261e", "#1f5fbf", "#2e7d32"];
const BG_SOLID = ["#ffffff", "#f6f1f7", "#fbeff3", "#fff7e0", "#e8f3ec", "#e6eefa", "#2a1829", "#1d1d1f"];
const BG_GRAD = [["#fbeff3", "#f6f1f7"], ["#fff7e0", "#fbeff3"], ["#e6eefa", "#f6f1f7"], ["#e8f3ec", "#fff7e0"], ["#561d52", "#2a1829"], ["#c9a227", "#fff7e0"]];
const FRAME_BASIC = ["#ffffff", "#000000", "#c9a227", "#8b5a2b", "#561d52", "#d94f8c", "#1f5fbf"];
const swatches = list => list.map(col => '<button data-c="' + col + '" style="background:' + col + '" aria-label="צבע ' + col + '"></button>').join("");
const TEXTURES = [["נייר","t01"],["אבן","t02"],["ג'ינס","t09"],["חול","t11"],["גרניט","t12"]];     // שם בתוכנה (בעברית), קובץ
const texFile = name => { const t = TEXTURES.find(x => x[0] === name); return t ? t[1] : null; };
const bgCss = bg => !bg ? "" : bg.type === "gradient" ? "linear-gradient(180deg," + bg.color1 + "," + bg.color2 + ")" : bg.type === "texture" ? "" : bg.color || "";
function paintBg(el, bg) {      // רקע הדף: צבע, מעבר צבעים או טקסטורה (אפור כפול צבע, כמו בתוכנה)
  if (bg && bg.type === "cover") {               // תמונת הכריכה נמתחת על כל הדף. כריכה עם חלון שקוף (רויאל) מצוירת מעל התמונות, ראו cv-ovl
    el.style.background = bg.under ? "#fff" : "url(" + bg.src + ") " + (bg.fit ? bg.fit.o[0] * 100 + "% " + bg.fit.o[1] * 100 + "% / " + bg.fit.sx * 100 + "% " + bg.fit.sy * 100 + "%" : "center/100% 100%") + " no-repeat"; el.style.backgroundBlendMode = ""; return;
  }
  el.style.background = bgCss(bg);
  if (bg && bg.type === "texture" && texFile(bg.name)) {
    el.style.backgroundColor = bg.tint || "#ffffff";
    el.style.backgroundImage = "url(textures/" + texFile(bg.name) + ".png)";
    el.style.backgroundSize = "100% 100%"; el.style.backgroundBlendMode = "multiply";
  } else el.style.backgroundBlendMode = "";
}
let tsel = -1, tselPage = -1;
const FRAME_COLORS = ["#ffffff", "#f5ecd7", "#000000", "#6b6b6b", "#c9a227", "#b8b8b8", "#8b5a2b", "#561d52", "#d94f8c", "#b3261e", "#1f5fbf", "#2e7d32"];
const frW = w => (Number(w) || 6) * 0.0015;       // עובי המסגרת כשבר מרוחב הדף (הסליידר 1-20)
/* מסגרת של תמונה: pg.fr[i] (אם הוגדרה לתמונה הזו; false = בלי) אחרת pg.frame של הדף */
const frameOf = (pg, i) => (pg.fr && pg.fr[i] != null) ? pg.fr[i] : pg.frame;
function paintFrames(page, pg) {
  const w = page.getBoundingClientRect().width || 350;
  const slots = $$(".slot", page);
  slots.forEach((n, k) => {
    const i = n.dataset.i !== undefined ? Number(n.dataset.i) : k, f = n.classList.contains("empty") ? null : frameOf(pg, i);
    if (f) { n.dataset.fw = frW(f.w); n.style.setProperty("--fc", f.color); n.style.setProperty("--fw", w * (frW(f.w)) + "px"); }
    else { n.removeAttribute("data-fw"); n.style.removeProperty("--fc"); n.style.removeProperty("--fw"); }
    const rr = n.classList.contains("empty") ? undefined : radiusOf(pg, i);
    if (rr === undefined) { n.removeAttribute("data-rr"); n.style.borderRadius = ""; const c = n.querySelector(".fclip"); if (c) c.style.borderRadius = ""; }
    else n.dataset.rr = rr;
  });
  fitTexts(page);
}
/* פינות עגולות: באחוזים מהצלע הקצרה של התמונה (0 = ישר, 50 = עיגול). pg.rr[i] לתמונה אחת, pg.round לכל הדף. undefined = ברירת המחדל של העיצוב */
const radiusOf = (pg, i) => (pg.rr && pg.rr[i] != null) ? pg.rr[i] : pg.round;
function fitTexts(page) {
  const w = page.getBoundingClientRect().width || 350;
  $$(".slot[data-fw]", page).forEach(n => n.style.setProperty("--fw", (w * Number(n.dataset.fw)) + "px"));
  $$(".slot[data-rr]", page).forEach(n => {
    const r = n.getBoundingClientRect(), px = Number(n.dataset.rr) / 100 * Math.min(r.width, r.height);
    n.style.borderRadius = px + "px";
    const c = n.querySelector(".fclip"); if (c) c.style.borderRadius = px + "px";
  });
  $$(".ptext", page).forEach(n => { n.style.fontSize = (w * Number(n.dataset.size) / 100) + "px"; });
}
function drawTexts(page, pg, interactive) {
  paintFrames(page, pg);
  (pg.texts || []).forEach((t, i) => {
    const n = document.createElement("div");
    n.className = "ptext" + (interactive && i === tsel ? " sel" : "");
    n.dataset.size = t.size;
    n.style.cssText = "left:" + t.x * 100 + "%;top:" + t.y * 100 + "%;color:" + t.color + ";font-family:" + (FONTS[t.font] || FONTS.heebo).css +
      ";font-weight:" + (t.bold ? 700 : 400) + ";text-align:" + (t.align || "center");
    const tx = document.createElement("span"); tx.className = "ptx"; tx.textContent = t.t; n.appendChild(tx);
    if (interactive) {
      const x = document.createElement("i"); x.className = "fx"; x.setAttribute("aria-label", "הסרת הטקסט"); x.textContent = "×"; n.appendChild(x);
      const ed = document.createElement("i"); ed.className = "fe"; ed.setAttribute("aria-label", "עריכת הטקסט"); ed.textContent = "✎"; n.appendChild(ed);
    }
    page.appendChild(n);
  });
  fitTexts(page);
}
const st = {
  name: "", phone: "", product: "album", shape: "square", pPick: false, sPick: false,
  photos: [],          // {id, name, blob, thumb, selected}
  pages: [],           // [[photoId,...], ...]
  cur: 0, mode: "auto", outPages: 0, sheetSlot: 0,
  frame: "none", cap: "",
  sumLabel: "", sumDetail: "",
  orderNo: "", file: null, builtAt: null, token: 0,
};
let nextId = 1;

/* ---------- ניווט ---------- */
function show(id) {
  $$(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  const el = $("#" + id); if (el) el.scrollTop = 0;
}
$$("[data-back]").forEach(b => b.addEventListener("click", () => show(b.dataset.back)));

/* ---------- 1 · כניסה ---------- */
// אין פרטים אישיים באתר: ההזמנה נשלחת באתר החנות, שם הלקוח כבר מזוהה


/* ---------- כריכה (אלבום) ---------- */
/* st.cover = null (אבחר אחר כך) או {type, material, color, photo}. הנתונים מ-covers/covers.json:
   לכל צורה: סוגים > חומרים > צבעים, ולחלק מהכריכות חלון לתמונה (slot) */
let covData = null, covDraft = null;
const covLoad = () => covData ? Promise.resolve(covData) : fetch("covers/covers.json").then(r => r.json()).then(d => (covData = d));
const covTypes = () => (covData && covData.shapes[st.shape]) || [];
/* שאטו בדמוי עור משתמש בתמונת הכריכה של ורסאי, והחלון שלו יוצא קצת מהקצה השמאלי והתחתון שלה (כך גם בתוכנה).
   כדי שהעריכה תיראה הגיוני מגדילים את תמונת הכריכה מעט סביב הפינה הימנית-תחתונה. החלון עצמו, המידות וההדפסה לא משתנים */
const covFit = (t, m) => t && m && m.id === "דמוי עור" && (t.id === "שאטו" || t.id === "ורסאי") ? { sx: t.id === "ורסאי" ? 1.005 : 1.03, sy: 1.04, o: [0.94, 0.5] } : null;       // בוורסאי החלון צמוד לקצה השמאלי, לכן כמעט בלי הרחבה לרוחב
function covFind(c) {
  const t = c && covTypes().find(x => x.id === c.type);
  const m = t && t.materials.find(x => x.id === c.material);
  const col = m && m.colors.find(x => x.id === c.color);
  return { t, m, col };
}
const covPhoto = () => { const p = st.cover && st.cover.photo && photoById(st.cover.photo); return p && p.selected ? p : null; };
/* קטגוריות: דמוי עור, בדים (קטיפה ופשתן), בוק, ספר */
const COV_CATS = [["leather", "דמוי עור"], ["fabric", "בדים"], ["book", "בוק"], ["seph", "ספר"]];
const catOf = (t, m) => t.id === "בוק" ? "book" : t.id === "ספר" ? "seph" : m && m.id === "דמוי עור" ? "leather" : "fabric";
const typeCats = t => t.materials.length ? t.materials.map(m => catOf(t, m)) : [catOf(t, null)];
const matsIn = (t, cat) => t.materials.filter(m => !cat || catOf(t, m) === cat);
function covDefault(typeId, matId, cat) {     // כמו בתוכנה: הסוג, החומר הראשון והצבע "חום" (או הראשון)
  const t = covTypes().find(x => x.id === typeId) || covTypes()[0]; if (!t) return null;
  const ms = matsIn(t, cat), m = ms.find(x => x.id === matId) || ms[0] || t.materials[0];
  const col = m && (m.colors.find(x => x.id === "חום") || m.colors[0]);
  return { type: t.id, material: m ? m.id : "", color: col ? col.id : "" };
}
function covCompose(box, c, photoUrl, showSlot) {
  const { t, m, col } = covFind(c);
  const src = (col && col.img) || (t && t.thumb);
  if (!src) { box.textContent = ""; return; }
  const w = document.createElement("div"); w.className = "cv-comp";
  const img = new Image(); img.alt = ""; img.src = "covers/" + src; w.appendChild(img);
  if (m && m.slot && (photoUrl || showSlot)) {
    const sl = document.createElement("span"); const isDemo = !photoUrl; photoUrl = photoUrl || "covers/demo.jpg";      // בלי תמונה נבחרת: תמונת דוגמה, כדי לראות איך הכריכה תיראה
    sl.className = "cv-slot" + (col && col.under ? " under" : "") + " has" + (isDemo ? " demo" : "");
    const ins = isDemo ? (col && col.under ? 0.008 : 0.02) : 0, xl = isDemo && (t.id === "ורסאי" || t.id === "שאטו") ? -0.02 : 0;       // תמונת הדוגמה קצת פנימה, כדי שלא תבלוט מקצה הכריכה (בוורסאי עוד קצת מימין לקצה השמאלי)
    sl.style.cssText = "left:" + (m.slot[0] + ins + xl) * 100 + "%;top:" + (m.slot[1] + ins) * 100 + "%;width:" + (m.slot[2] - 2 * ins - xl) * 100 + "%;height:" + (m.slot[3] - 2 * ins) * 100 + "%";
    if (photoUrl) sl.style.backgroundImage = "url(" + photoUrl + ")";
    w.appendChild(sl);
  }
  // החלפה חלקה: הכריכה החדשה נטענת ברקע ורק אז מחליפה את הישנה (בלי הבהוב וקפיצת גובה)
  const tk = box._tk = (box._tk || 0) + 1;
  const swap = () => { if (box._tk !== tk) return; box.replaceChildren(w); box.style.minHeight = ""; };
  if (box.firstChild) box.style.minHeight = box.offsetHeight + "px"; else w.classList.add("first");
  if (img.decode) img.decode().then(swap, swap); else img.onload = img.onerror = swap;
}
const covLabel = c => { const { t } = covFind(c); return t ? t.name : ""; };
const covSub = c => [c.material, c.color].filter(Boolean).join(" · ");
function coverUi() {                           // מסך המוצר: שתי האפשרויות והסיכום
  const on = !!st.cover && st.product === "album";
  $("#cv-pick").classList.toggle("sel", on); $("#cv-later").classList.toggle("sel", !on);
  const sum = $("#cv-sum");
  if (!on) { sum.hidden = true; return; }
  covLoad().then(() => {
    if (!covFind(st.cover).t) { st.cover = null; coverUi(); return; }   // הכריכה לא קיימת בצורה הזו
    sum.hidden = false;
    covCompose($("#cv-sum-img"), st.cover, covPhoto() ? covPhoto().thumb : "", false);
    $("#cv-sum-name").textContent = "כריכה: " + covLabel(st.cover);
    $("#cv-sum-sub").textContent = covSub(st.cover);
  }).catch(() => {});
}
function covRender() {
  const c = covDraft, { t, m, col } = covFind(c);
  const cat = t ? catOf(t, m) : "leather";
  const cats = $("#cv-cats"); cats.textContent = "";
  COV_CATS.forEach(([id, label]) => {
    const first = covTypes().find(x => typeCats(x).includes(id)); if (!first) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "cv-cat" + (id === cat ? " sel" : ""); b.textContent = label;
    b.addEventListener("click", () => { covDraft = covDefault(first.id, null, id); covRender(); });
    cats.appendChild(b);
  });
  const types = $("#cv-types"); types.textContent = "";
  covTypes().filter(x => typeCats(x).includes(cat)).forEach(x => {
    const b = document.createElement("button"); b.type = "button"; b.className = "cv-type" + (x.id === c.type ? " sel" : "");
    if (x.thumb) { const im = new Image(); im.alt = ""; im.src = "covers/" + x.thumb; b.appendChild(im); }
    const sp = document.createElement("span"); sp.textContent = x.name; b.appendChild(sp);
    b.addEventListener("click", () => { covDraft = covDefault(x.id, null, cat); covRender(); });
    types.appendChild(b);
  });
  const mats = $("#cv-mats"); mats.textContent = "";
  const mlist = t ? matsIn(t, cat) : [];
  $("#cv-mat-wrap").hidden = mlist.length < 2;
  mlist.forEach(x => {
    const b = document.createElement("button"); b.type = "button"; b.className = "cv-mat" + (x.id === c.material ? " sel" : ""); b.textContent = x.id;
    b.addEventListener("click", () => { covDraft = covDefault(c.type, x.id, cat); covRender(); });
    mats.appendChild(b);
  });
  const cols = $("#cv-cols"); cols.textContent = "";
  $("#cv-col-wrap").hidden = !m || !m.colors.length;
  $("#cv-colname").textContent = col ? col.id : "";
  (m ? m.colors : []).forEach(x => {
    const b = document.createElement("button"); b.type = "button"; b.className = "cv-col" + (x.id === c.color ? " sel" : ""); b.style.background = x.hex; b.setAttribute("aria-label", x.id);
    b.addEventListener("click", () => { covDraft.color = x.id; covRender(); });
    cols.appendChild(b);
  });
  (m ? m.colors : []).forEach(x => { if (x.img) new Image().src = "covers/" + x.img; });   // טעינה מראש: מעבר מיידי בין צבעים
  const ph = st.cover && st.cover.photo && photoById(st.cover.photo);
  covCompose($("#cv-stage"), c, ph && ph.selected ? ph.thumb : "", true);
  $("#cv-photo-note").hidden = !(m && m.slot);
}
let covFrom = "s-product";
function openCoverView() {
  const f = covFind(st.cover); if (!f.t) return;
  covCompose($("#cvview-stage"), st.cover, covPhoto() ? covPhoto().thumb : "", true);
  $("#cvview-sub").textContent = covLabel(st.cover) + (covSub(st.cover) ? " · " + covSub(st.cover) : "");
  const pb = $("#cvview-photo"); pb.hidden = !(f.m && f.m.slot);
  pb.textContent = covPhoto() ? "החלפת תמונת הכריכה" : "בחירת תמונה לכריכה";
  $("#cvview-pop").hidden = false;
}
$("#cvview-x").addEventListener("click", () => { $("#cvview-pop").hidden = true; });
$("#cvview-photo").addEventListener("click", () => { $("#cvview-pop").hidden = true; coverPhotoPop(); });
$("#cvview-chg").addEventListener("click", () => { $("#cvview-pop").hidden = true; openCover("s-preview"); });
$("#cv-change").addEventListener("click", () => openCover("s-preview"));
async function openCover(from) {
  covFrom = typeof from === "string" ? from : "s-product";
  $("#s-cover .back").dataset.back = covFrom;
  try { await covLoad(); } catch (e) { return; }
  covDraft = st.cover ? { type: st.cover.type, material: st.cover.material, color: st.cover.color } : covDefault();
  if (!covDraft) return;
  show("s-cover"); covRender();
}
$("#cv-pick").addEventListener("click", () => openCover());
$("#cv-sum").addEventListener("click", () => openCover());
$("#cv-later").addEventListener("click", () => { st.cover = null; coverUi(); queueSave(); });
$("#cv-ok").addEventListener("click", () => {
  const old = st.cover, same = old && old.type === covDraft.type && old.material === covDraft.material;
  st.cover = Object.assign({}, covDraft, { photo: same ? old.photo : null, skipPhoto: same ? !!old.skipPhoto : false });
  show(covFrom); coverUi(); queueSave();
  if (covFrom === "s-preview") { syncCoverPage(); renderAll(); if (st.coverPg) enterCover(); coverPop(); }
});
function coverPhotoPop() {                     // בחירת התמונה לחלון הכריכה, מתוך התמונות שנבחרו לאלבום
  const grid = $("#cvph-grid"); grid.textContent = "";
  st.photos.filter(p => p.selected).forEach(p => {
    const b = document.createElement("button"); b.type = "button"; b.className = "cvph-ph" + (st.cover.photo === p.id ? " sel" : "");
    const im = new Image(); im.alt = ""; im.src = p.thumb; b.appendChild(im);
    b.addEventListener("click", () => { st.cover.photo = p.id; st.cover.skipPhoto = false; $("#cvph-pop").hidden = true; afterCoverPhoto(); });
    grid.appendChild(b);
  });
  $("#cvph-pop").hidden = false;
  grid.style.gridAutoRows = Math.floor((grid.clientWidth - 16) / 3) + "px";      // משבצות ריבועיות גם כשיש עשרות תמונות
  const on = grid.querySelector(".sel"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "center" });
}
$("#cvph-x").addEventListener("click", () => { $("#cvph-pop").hidden = true; });
$("#cvph-skip").addEventListener("click", () => { st.cover.photo = null; st.cover.skipPhoto = true; $("#cvph-pop").hidden = true; afterCoverPhoto(); });
const COVER_NOTE_HTML = $("#cover-note").innerHTML;
function renderCoverNote() {                   // מסך השליחה: הכריכה שנבחרה (או ההסבר הרגיל)
  const box = $("#cover-note"); box.hidden = st.product !== "album";
  if (box.hidden) return;
  if (!st.cover || !covFind(st.cover).t) { box.innerHTML = COVER_NOTE_HTML; return; }
  const { m } = covFind(st.cover);
  box.innerHTML = '<div class="cv-row"><span class="cv-mini"></span><span class="cv-sum-t"><b></b><small></small></span></div>' +
    (m && m.slot ? '<button class="secondary cv-ph-btn" type="button">' + (covPhoto() ? "החלפת תמונת הכריכה" : "בחירת תמונה לכריכה") + '</button>' : "");
  covCompose($(".cv-mini", box), st.cover, covPhoto() ? covPhoto().thumb : "", false);
  $("b", box).textContent = "הכריכה: " + covLabel(st.cover);
  $("small", box).textContent = covSub(st.cover);
  const bt = $(".cv-ph-btn", box); if (bt) bt.addEventListener("click", coverPhotoPop);
}

/* ---------- הכריכה כדף ראשון שאפשר לערוך ----------
   st.coverPg = דף חופשי (כמו שאר הדפים) ברקע תמונת הכריכה. בזמן עריכת הכריכה st.pages = [st.coverPg] וה-st.stash שומר את הדפים הרגילים,
   כך שכל כלי העריכה פועלים עליה כמו על כל דף */
st.coverPg = null; st.isCover = false; st.stash = null;
const coverNow = () => st.isCover ? st.pages[0] : st.coverPg;
const realPages = () => st.isCover ? st.stash.pages : st.pages;
const allPages = () => { const c = coverNow(); return realPages().concat(c ? [c] : []); };
function fillBox(slot, id, R) {                 // תמונה שממלאת את חלון הכריכה בדיוק, חתוכה במרכז
  const [x, y, w, h] = slot, ar = arOf(id), A = w * R / h;
  const b = { x, y, w, h, cl: 0, ct: 0, cr: 0, cb: 0, lock: true };
  if (ar > A) { const sw = A / ar; b.cl = b.cr = (1 - sw) / 2; } else { const sh = ar / A; b.ct = b.cb = (1 - sh) / 2; }
  return b;
}
function syncCoverPage() {                      // יוצר או מעדכן את דף הכריכה לפי הבחירה (סוג, חומר, צבע, תמונה)
  const f = st.product === "album" && st.cover ? covFind(st.cover) : null;
  if (!f || !f.t) { if (st.isCover) leaveCover(false); st.coverPg = null; return; }
  const key = f.t.id + "|" + (f.m ? f.m.id : "");
  let pg = coverNow();
  const cr = (f.m && f.m.cr) || f.t.cr || 1;
  if (!pg || pg.key !== key) { pg = freePage(); pg.cover = true; pg.key = key; if (st.isCover) st.pages[0] = pg; }
  pg.ratio = cr; pg.slot = f.m && f.m.slot || null; pg.sp = (f.m && f.m.sp) || f.t.sp || 0; pg.bl = f.t.bl || null; pg.view = !!((f.m && f.m.view) || f.t.view);
  const src = (f.m && f.m.id === "כריכת תמונה") || f.t.id === "ספר" ? null : (f.col && f.col.img) || f.t.thumb;
  pg.bg = src ? { type: "cover", src: "covers/" + src, under: !!(f.col && f.col.under), fit: covFit(f.t, f.m) } : null;
  // תמונות שבוטלו בגלריה יוצאות מהכריכה
  for (let i = pg.ids.length - 1; i >= 0; i--) {
    const p = pg.ids[i] && photoById(pg.ids[i]);
    if (pg.ids[i] && !(p && p.selected)) { pg.ids.splice(i, 1); pg.crops.splice(i, 1); pg.free.splice(i, 1); }
  }
  let i = pg.free.findIndex(b => b && b.lock);
  const want = pg.slot ? covPhoto() : null;
  if (want) {
    if (i < 0) { pg.ids.push(want.id); pg.crops.push(null); pg.free.push(fillBox(pg.slot, want.id, cr)); }
    else if (pg.ids[i] !== want.id) { pg.ids[i] = want.id; pg.crops[i] = null; pg.free[i] = fillBox(pg.slot, want.id, cr); }
    else if (pg.free[i].x !== pg.slot[0] || pg.free[i].w !== pg.slot[2]) pg.free[i] = fillBox(pg.slot, want.id, cr);
  } else if (i >= 0) { pg.ids.splice(i, 1); pg.crops.splice(i, 1); pg.free.splice(i, 1); }
  pg.n = pg.ids.length;
  if (st.isCover) st.pages[0] = pg; else st.coverPg = pg;
}
function enterCover() {
  if (st.isCover || !st.coverPg) return;
  closeSheet(); $("#adjust").hidden = true;
  st.stash = { pages: st.pages, cur: st.cur };
  st.pages = [st.coverPg]; st.cur = 0; st.isCover = true; fsel = -1;
  histReset(); renderAll();
}
function leaveCover(render) {
  if (!st.isCover) return;
  st.coverPg = st.pages[0];
  st.pages = st.stash.pages; st.cur = Math.max(0, Math.min(st.stash.cur, st.pages.length - 1)); st.stash = null; st.isCover = false; fsel = -1;
  histReset(); if (render !== false) renderAll();
}
function afterCoverPhoto() {                    // נבחרה תמונה לחלון הכריכה
  syncCoverPage();
  if (st.isCover) { fsel = -1; renderAll(); } else if ($("#s-preview").classList.contains("active")) renderAll();
  coverUi(); renderCoverNote(); queueSave();
}

/* ---------- 2 · מוצר ---------- */
/* המסך נחשף בשלבים: קודם מוצר, אחריו צורה, ובאלבום גם כריכה. st.pPick / st.sPick = כבר נבחר */
function syncShapeChips() {
  $$("[data-shape]").forEach(x => x.classList.toggle("sel", !!st.sPick && x.dataset.shape === st.shape));
}
$$("[data-shape]").forEach(b => b.addEventListener("click", () => {
  st.shape = b.dataset.shape; st.sPick = true; applyProduct(); coverUi();
  if (st.product === "album") $("#cover-hint").scrollIntoView({ block: "nearest", behavior: "smooth" });
}));
function applyProduct() {
  $$("[data-product]").forEach(x => x.classList.toggle("sel", !!st.pPick && x.dataset.product === st.product));
  const col = st.product === "collage";
  const showSh = !!st.pPick, showCv = showSh && !!st.sPick && st.product === "album";
  const reveal = (el, on) => { const was = el.hidden; el.hidden = !on; if (on && was) { el.classList.remove("reveal"); void el.offsetWidth; el.classList.add("reveal"); } };
  reveal($("#shape-title"), showSh); reveal($("#shapes"), showSh); reveal($("#cover-hint"), showCv);
  $("#shape-title").textContent = col ? "צורת התמונה" : "צורת האלבום";
  $$(".only-single").forEach(x => { x.hidden = !col; });
  const ok = col ? ["square", "portrait", "panorama", "landscape"] : ["square", "panorama"];      // אלבום עומד ("לאורך") מוסתר כרגע
  if (!ok.includes(st.shape)) { st.shape = "square"; st.sPick = false; }
  $$("#s-product .shape[data-shape=portrait]").forEach(x => { x.hidden = !col; });
  $("#go-photos").disabled = !(st.pPick && st.sPick);
  syncShapeChips(); coverUi();
}
$$("[data-product]").forEach(b => b.addEventListener("click", () => {
  if (st.product !== b.dataset.product) { st.pages = []; st.mode = ""; st.sPick = false; }
  st.product = b.dataset.product; st.pPick = true; applyProduct();
}));
applyProduct();
$("#go-photos").addEventListener("click", () => show("s-photos"));

/* ---------- 3 · תמונות ---------- */
const grid = $("#grid");

const limit = () => st.product === "collage" ? 26 : Infinity;

function renderGrid() {
  grid.innerHTML = "";
  st.photos.forEach(addThumb);
}
function enforceLimits() {
  let n = 0, changed = false;
  st.photos.forEach(p => {
    if (p.selected && ++n > limit()) { p.selected = false; changed = true; }
  });
  if (changed) renderGrid();
  updatePhotosUi();
}

function updatePhotosUi() {
  const sel = st.photos.filter(p => p.selected).length;
  $("#count-pill").textContent = sel + " נבחרו";
  $("#go-preview").disabled = sel === 0;
  $("#go-manual").disabled = sel === 0;
  document.querySelector("#s-photos h2").textContent = st.product === "collage" ? "בחרו תמונות לדף" : "בחרו תמונות";
  $("#empty").style.display = st.photos.length ? "none" : "";
  $("#sel-all").textContent = sel === st.photos.length && sel > 0 ? "ביטול הסימון" : "סימון הכול";
  $("#photos-sub").textContent = st.photos.length ? "לחצו על תמונה כדי לסמן או לבטל" : "לחצו על ״הוספת תמונות״ כדי לבחור מהגלריה";
}

function addThumb(p) {
  const b = document.createElement("button");
  b.className = "ph" + (p.selected ? " on" : "");
  b.setAttribute("aria-label", "תמונה " + p.id);
  b.innerHTML = '<img alt=""><span class="mark"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  b.firstChild.src = p.thumb;
  b.addEventListener("click", () => {
    if (!p.selected) {
      const n = st.photos.filter(x => x.selected).length;
      if (n >= limit()) { alert("אפשר לבחור עד " + limit() + " תמונות."); return; }
    }
    p.selected = !p.selected;
    b.classList.toggle("on", p.selected);
    updatePhotosUi();
  });
  grid.appendChild(b);
}

$("#add-photos").addEventListener("click", () => $("#file").click());
$("#tray-add").addEventListener("click", () => $("#file").click());
$("#sel-all").addEventListener("click", () => {
  const all = st.photos.every(p => p.selected);
  st.photos.forEach(p => p.selected = !all);
  $$(".ph", grid).forEach((b, i) => b.classList.toggle("on", st.photos[i].selected));
  updatePhotosUi();
});

async function decode(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) {}
  }
  return await new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); res(im); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("decode")); };
    im.src = url;
  });
}
const toBlob = (cv, q) => new Promise(r => cv.toBlob(r, "image/jpeg", q));

async function shrink(src, side, q) {
  const w = src.width, h = src.height, k = Math.min(1, side / Math.max(w, h));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const cx = cv.getContext("2d");
  cx.imageSmoothingQuality = "high";
  cx.drawImage(src, 0, 0, cv.width, cv.height);
  const blob = await toBlob(cv, q);
  cv.width = cv.height = 1;       // לשחרר זיכרון
  return blob;
}

$("#file").addEventListener("change", async e => {
  const files = [...e.target.files].filter(f => f.type.startsWith("image/") || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name));
  e.target.value = "";
  if (!files.length) return;
  const seen = new Set(st.photos.map(p => p.key));
  const busy = $("#busy");
  busy.hidden = false;
  let done = 0, failed = 0;
  for (const f of files) {
    const key = f.name + "|" + f.size + "|" + f.lastModified;
    $("#busy-n").textContent = (++done) + " מתוך " + files.length;
    if (seen.has(key)) continue;
    try {
      const src = await decode(f);
      const ar = src.width / src.height;          // לפני src.close(), אחרי הסגירה הגודל הוא 0
      const blob = await shrink(src, MAX_SIDE, 0.88);
      const thumbBlob = await shrink(src, THUMB_SIDE, 0.8);
      const thumb = URL.createObjectURL(thumbBlob);
      if (src.close) src.close();
      const p = { id: nextId++, key, name: f.name, blob, thumb, thumbBlob, selected: true, ar };
      st.photos.push(p); seen.add(key);
      addThumb(p);
    } catch (err) { failed++; }
    await new Promise(r => setTimeout(r, 0));
  }
  busy.hidden = true;
  enforceLimits();
  if ($("#s-preview").classList.contains("active")) { renderTray(); renderPage(); toast("התמונות נוספו למגש. גררו או לחצו עליהן כדי להוסיף לדף"); }
  if (failed) alert(failed + " תמונות לא הצלחנו לקרוא ודילגנו עליהן.");
});

/* ---------- 4 · עיצוב ותצוגה ---------- */
/* st.pages = [{n: כמה משבצות, ids: [photoId | null, ...]}] */
const emptyPage = n => ({ n, ids: Array(n).fill(null), crops: Array(n).fill(null), smart: true });
const pool = () => st.photos.filter(p => p.selected);

function collagePage() {
  const ids = pool().map(p => p.id).slice(0, 26);
  st.pages = [{ n: ids.length, ids, crops: Array(ids.length).fill(null), smart: true }];
  st.cur = 0; st.mode = "auto";
}
function autoDesign() {
  if (st.product === "collage") return collagePage();
  const ids = pool().map(p => p.id);
  const ratio = shp().ratio, n = ids.length, MAXG = 4, PAGE_COST = 0.1;
  // תכנון דינמי: מחלקים את התמונות (לפי הסדר) לדפים של 1 עד 4 תמונות, כך שכל דף יתמלא כמה שיותר
  const f = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0);
  f[0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let g = 1; g <= Math.min(MAXG, j); g++) {
      const c = f[j - g] + smartBest(ids.slice(j - g, j).map(arOf), ratio).cost + PAGE_COST;
      if (c < f[j]) { f[j] = c; from[j] = g; }
    }
  }
  const pages = [];
  for (let j = n; j > 0; j -= from[j]) pages.unshift(ids.slice(j - from[j], j));
  st.pages = pages.map(a => ({ n: a.length, ids: a.slice(), crops: Array(a.length).fill(null), smart: true }));
  st.cur = 0; st.mode = "auto";
}

const freePage = () => { const p = emptyPage(0); p.free = []; p.smart = false; p.manualFree = true; return p; };
/* דף שנפתח במצב ידני חוזר לסידור אוטומטי כשמכבים את המצב הידני */
function toAuto(pg) {
  pg.free = null; pg.manualFree = false; pg.smart = true; pg.v = 0;
  pg.ids = pg.ids.filter(Boolean); pg.n = pg.ids.length; pg.crops = pg.ids.map(() => null);
}
function startManual() {
  st.manual = true; hand = null;
  if (st.product === "collage" && st.pages.length > 1) st.pages = [st.pages[0]];
  // אם כבר התחילו לסדר ידנית: ממשיכים מאותו מקום, בלי תמונות שבוטל הסימון שלהן
  if (st.mode === "manual" && st.pages.length) {
    const ok = new Set(pool().map(p => p.id));
    st.pages.forEach(pg => { pg.ids = pg.ids.map((id, i) => { if (ok.has(id)) return id; pg.crops[i] = null; return null; }); });
    st.cur = Math.min(st.cur, st.pages.length - 1);
  } else {
    st.pages = [freePage()];      // דף ריק לגמרי: התמונות חופשיות, מוסיפים מהמגש וגוררים
    st.cur = 0; st.mode = "manual";
  }
}

/* פריסות לכל מספר תמונות. v = איזו פריסה (0 היא ברירת המחדל) */
function layoutList(n, shape) {
  if (n <= 0) return [{ cols: "1fr", rows: "1fr", areas: ['"a"'] }];
  const rr = shp(shape).ratio, tall = rr < 0.95, wide = rr >= 1.9;
  if (n === 1) return [{ cols: "1fr", rows: "1fr", areas: ['"a"'] }];
  if (n === 2) {
    const side = { cols: "1fr 1fr", rows: "1fr", areas: ['"a b"'] };
    const stack = { cols: "1fr", rows: "1fr 1fr", areas: ['"a"', '"b"'] };
    const big = { cols: "1.6fr 1fr", rows: "1fr", areas: ['"a b"'] };
    const bigT = { cols: "1fr", rows: "1.6fr 1fr", areas: ['"a"', '"b"'] };
    return tall ? [stack, side, bigT] : [side, stack, big];
  }
  if (n === 3) {
    const row = wide || !tall ? { cols: "1fr 1fr 1fr", rows: "1fr", areas: ['"a b c"'] } : { cols: "1fr", rows: "1fr 1fr 1fr", areas: ['"a"', '"b"', '"c"'] };
    return [
      tall ? { cols: "1fr 1fr", rows: "1.4fr 1fr", areas: ['"a a"', '"b c"'] } : { cols: "1.2fr 1fr", rows: "1fr 1fr", areas: ['"a b"', '"a c"'] },
      tall ? { cols: "1fr 1fr", rows: "1fr 1.4fr", areas: ['"a b"', '"c c"'] } : { cols: "1fr 1.2fr", rows: "1fr 1fr", areas: ['"b a"', '"c a"'] },
      { cols: "1fr 1fr", rows: "1.3fr 1fr", areas: ['"a a"', '"b c"'] },
      row,
    ];
  }
  if (n > 4) return autoLayouts(n, shape);
  return [
    wide ? { cols: "1fr 1fr 1fr 1fr", rows: "1fr", areas: ['"a b c d"'] } : { cols: "1fr 1fr", rows: "1fr 1fr", areas: ['"a b"', '"c d"'] },
    { cols: "1.5fr 1fr", rows: "1fr 1fr 1fr", areas: ['"a b"', '"a c"', '"a d"'] },
    { cols: "1fr 1fr 1fr", rows: "1.3fr 1fr", areas: ['"a a a"', '"b c d"'] },
    { cols: "1fr 1fr 1fr", rows: "1fr 1fr", areas: ['"a b b"', '"a c d"'] },
  ].slice(0, wide ? 3 : 4);
}
/* פריסות לכל כמות תמונות: מחלקים לשורות, ובכל שורה התמונות ממלאות את כל הרוחב */
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function rowsLayout(counts, heroFirst) {
  const L = counts.reduce((a, c) => a / gcd(a, c) * c, 1);
  let k = 0;
  const areas = counts.map(c => '"' + Array.from({ length: c }, () => { const a = AREA[k++]; return Array(L / c).fill(a).join(" "); }).join(" ") + '"');
  return { cols: "1fr ".repeat(L).trim(), rows: counts.map((c, i) => heroFirst && i === 0 ? "1.5fr" : "1fr").join(" "), areas };
}
function splitRows(n, R) {      // n תמונות ב-R שורות, כמה שיותר שווה (השורות הגדולות קודם)
  const base = Math.floor(n / R), extra = n % R;
  return Array.from({ length: R }, (_, i) => base + (i < extra ? 1 : 0));
}
function autoLayouts(n, shape) {
  const ratio = shp(shape).ratio;
  const R0 = Math.max(1, Math.min(n, Math.round(Math.sqrt(n / ratio))));
  const wideP = ratio >= 1.9;
  const R = wideP ? R0 : Math.max(R0, Math.ceil(n / 4));
  const out = [], seen = new Set();
  const add = (counts, hero) => {
    const key = counts.join(",") + (hero ? "h" : "");
    if (!seen.has(key) && counts.every(c => c > 0) && (wideP || Math.max(...counts) <= 4)) { seen.add(key); out.push(rowsLayout(counts, hero)); }
  };
  add(splitRows(n, R));
  if (R + 1 <= n) add(splitRows(n, R + 1));
  if (R > 1) add(splitRows(n, R - 1));
  if (n > 2) add([1, ...splitRows(n - 1, Math.max(1, R))], true);
  if (!out.length) out.push(rowsLayout(splitRows(n, R)));
  return out;
}
function layoutFor(n, shape, v = 0) {
  const l = layoutList(n, shape);
  return l[v] || l[0];
}

const photoById = id => st.photos.find(p => p.id === id);
const pageHasPhotos = pg => pg.ids.some(Boolean);
const usedIds = () => new Set(st.pages.flatMap(pg => pg.ids.filter(Boolean)));

/* "לפי צורת התמונות": מחלקים את התמונות לשורות לפי היחס של כל תמונה, כך שכל משבצת בצורת התמונה שלה ושום דבר לא נחתך */
const arOf = id => (id && photoById(id) && photoById(id).ar) || 1;
function smartBest(ars, pageRatio) {
  const n = ars.length;
  if (n <= 1) return { rows: [n], dir: "row", cost: n ? Math.abs(Math.log((1 / ars[0]) * pageRatio)) : 0 };
  const groupsOf = cuts => {         // cuts: באילו מקומות מתחילה קבוצה חדשה
    const g = []; let cur = 0;
    for (let i = 0; i < n; i++) { cur++; if (i === n - 1 || (cuts >> i) & 1) { g.push(cur); cur = 0; } }
    return g;
  };
  // dir "row": שורות זו מעל זו (גובה כולל H). dir "col": עמודות זו ליד זו (רוחב כולל = סכום יחסי העמודות)
  const cost = (g, dir) => {
    let k = 0, tot = 0, amin = Infinity, amax = 0;
    g.forEach(c => {
      let sum = 0, inv = 0;
      for (let j = 0; j < c; j++) { sum += ars[k + j]; inv += 1 / ars[k + j]; }
      const span = dir === "row" ? 1 / sum : 1 / inv;                 // גובה השורה / רוחב העמודה
      for (let j = 0; j < c; j++) {                                   // שטח כל תמונה (באותו קנה מידה)
        const a = dir === "row" ? ars[k + j] * span * span : span * span / ars[k + j];
        amin = Math.min(amin, a); amax = Math.max(amax, a);
      }
      k += c;
      tot += span;
    });
    const m = dir === "row" ? tot * pageRatio : tot / pageRatio;      // 1 = ממלא את הדף בדיוק
    // איזון: לא רוצים תמונה ענקית לצד תמונות זעירות
    return Math.abs(Math.log(m)) + 0.03 * g.length + 0.18 * Math.log(amax / amin);
  };
  if (n > 12) {
    const g = splitRows(n, Math.max(1, Math.round(Math.sqrt(n / pageRatio))));
    return { rows: g, dir: "row", cost: cost(g, "row") };
  }
  let best = null, bc = Infinity, bd = "row";
  for (let m = 0; m < (1 << (n - 1)); m++) {
    const g = groupsOf(m);
    for (const dir of ["row", "col"]) {
      const c = cost(g, dir);
      if (c < bc) { bc = c; best = g; bd = dir; }
    }
  }
  return { rows: best, dir: bd, cost: bc };
}
const smartRows = (ars, pageRatio) => smartBest(ars, pageRatio).rows;

/* מיקום תמונה בתוך מסגרת: z = זום (1 ומעלה), fx/fy = איזה חלק מהתמונה נראה (0 עד 1, 0.5 = מרכז) */
const DEF_CROP = { z: 1, fx: .5, fy: .5, fit: false };
const SMART_CROP = { z: 1, fx: .5, fy: .5, fit: true, auto: true };
const cropOf = (pg, i) => (pg.crops && pg.crops[i]) || (pg.smart ? SMART_CROP : DEF_CROP);
/* גאומטריה של תמונה בתוך משבצת: אותה חישוב כמו fitImg, בלי DOM. מחזיר מיקום וגודל התמונה ביחס למשבצת */
function imgGeom(ar, bw, bh, c) {
  const nw = ar, nh = 1;
  const cover = Math.max(bw / nw, bh / nh), contain = Math.min(bw / nw, bh / nh);
  const whole = c.auto ? cover / contain > 1.3 : c.fit;
  const k = (whole ? contain : cover) * c.z, W = nw * k, H = nh * k;
  return { W, H, L: (bw - W) * c.fx, T: (bh - H) * c.fy };
}
/* לכל תמונה בדף: האזור הנראה שלה בדף (ביחס לדף, 0-1) ואיזה חלק מהמקור נראה בו (ביחס לתמונה, 0-1).
   כך העורך בבית משחזר בדיוק מה שהלקוחה ראתה, כולל זום, הזזה וחיתוך מהצדדים */
function pageGeometry(pg) {
  if (pg.free) {
    ensureFree(pg);
    const f = v => +v.toFixed(5);
    return { ratio: pg.ratio || shp().ratio, slots: pg.ids.map((id, i) => id && pg.free[i] ? { x: f(pg.free[i].x), y: f(pg.free[i].y), w: f(pg.free[i].w), h: f(pg.free[i].h), src: [+pg.free[i].cl.toFixed(5), +pg.free[i].ct.toFixed(5), +(1 - pg.free[i].cr).toFixed(5), +(1 - pg.free[i].cb).toFixed(5)] } : null) };
  }
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-9999px;top:0;width:400px;visibility:hidden;pointer-events:none";
  const el = document.createElement("div"); el.className = "page"; host.appendChild(el);
  document.body.appendChild(host);
  drawPage(el, pg, false, 1);
  el.style.maxWidth = "400px"; el.style.width = "400px";
  const pr = el.getBoundingClientRect(), out = [];
  const slots = [...el.querySelectorAll(".slot")];
  pg.ids.forEach((id, i) => {
    if (!id || !slots[i]) { out.push(null); return; }
    const r = slots[i].getBoundingClientRect(), bw = r.width, bh = r.height;
    const c = cropOf(pg, i), g = imgGeom(arOf(id), bw, bh, c);
    const x0 = Math.max(0, g.L, (c.cl || 0) * bw), y0 = Math.max(0, g.T, (c.ct || 0) * bh);
    const x1 = Math.min(bw, g.L + g.W, bw - (c.cr || 0) * bw), y1 = Math.min(bh, g.T + g.H, bh - (c.cb || 0) * bh);
    if (x1 - x0 < 1 || y1 - y0 < 1) { out.push(null); return; }
    const f = v => +v.toFixed(5);
    out.push({
      x: f((r.left - pr.left + x0) / pr.width), y: f((r.top - pr.top + y0) / pr.height),
      w: f((x1 - x0) / pr.width), h: f((y1 - y0) / pr.height),
      src: [f((x0 - g.L) / g.W), f((y0 - g.T) / g.H), f((x1 - g.L) / g.W), f((y1 - g.T) / g.H)],
    });
  });
  host.remove();
  return { ratio: pr.width / pr.height, slots: out };
}
/* הטקסטים של דף: מיקום וגודל ביחס לדף (0-1), כדי שהעורך בבית ישחזר אותם */
function pageTexts(pg) {
  if (!(pg.texts || []).length) return [];
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-9999px;top:0;width:400px;visibility:hidden;pointer-events:none";
  const el = document.createElement("div"); el.className = "page"; host.appendChild(el);
  document.body.appendChild(host);
  drawPage(el, pg, false, 1);
  el.style.maxWidth = "400px"; el.style.width = "400px"; fitTexts(el);
  const pr = el.getBoundingClientRect(), out = [];
  $$(".ptext", el).forEach((n, i) => {
    const t = pg.texts[i], r = n.getBoundingClientRect(), f = v => +v.toFixed(5);
    out.push({ t: t.t, x: f((r.left - pr.left) / pr.width), y: f((r.top - pr.top) / pr.height), w: f(r.width / pr.width), h: f(r.height / pr.height),
      size: t.size, color: t.color, font: (FONTS[t.font] || FONTS.heebo).desk, bold: !!t.bold, align: t.align || "center" });
  });
  host.remove();
  return out;
}
function fitImg(img, bw, bh, c) {
  const nw = img.naturalWidth, nh = img.naturalHeight;
  if (!nw || !nh || !bw || !bh) return;
  // fit = כל התמונה נראית בתוך המסגרת (בלי חיתוך), אחרת התמונה ממלאת את המסגרת
  const cover = Math.max(bw / nw, bh / nh), contain = Math.min(bw / nw, bh / nh);
  // auto: אם ההבדל בין המשבצת לתמונה קטן (עד כ-15%) ממלאים את המשבצת, כדי שלא יישארו רווחים לבנים. אחרת מציגים את כל התמונה
  const whole = c.auto ? cover / contain > 1.3 : c.fit;
  const base = whole ? contain : cover;
  const k = base * c.z, W = nw * k, H = nh * k;
  img.style.cssText = "position:absolute;max-width:none;object-fit:fill;width:" + W + "px;height:" + H +
    "px;left:" + (bw - W) * c.fx + "px;top:" + (bh - H) * c.fy + "px";
  // חיתוך מצד: ct/cb/cl/cr = כמה מהמסגרת (באחוזים) נחתך מכל צד, בלי לשנות את גודל התמונה
  const L = (bw - W) * c.fx, T = (bh - H) * c.fy;
  const cut = [(c.ct || 0) * bh - T, W - (bw - (c.cr || 0) * bw - L), H - (bh - (c.cb || 0) * bh - T), (c.cl || 0) * bw - L].map(v => Math.max(0, v));
  if (cut.some(v => v > 0.5)) img.style.clipPath = "inset(" + cut.map(v => v + "px").join(" ") + ")";
}
function placeImg(img, box, c) {
  const go = () => { const r = box.getBoundingClientRect(); fitImg(img, r.width, r.height, c); };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
}
const bigScreen = () => window.innerWidth >= 700;

/* מצייר דף אחד לתוך אלמנט. interactive = אפשר ללחוץ על משבצת */
/* דף ריק שלא נגעו בו: רק אז מציגים את הסבר "דף ריק". ברגע שיש רקע, טקסט או מסגרת ההסבר נעלם */
const pagePristine = pg => !pg.bg && !(pg.texts || []).length && !pg.frame && pg.round === undefined && !(pg.fr || []).some(Boolean);
const dropEmptyHint = pg => { if (!pagePristine(pg)) $$("#page .page-empty").forEach(e => e.remove()); };
function drawPage(page, pg, interactive, scale) {
  const sp = shp(null, pg);
  const L = layoutFor(pg.n, st.shape, pg.v || 0);
  page.style.maxWidth = Math.round(sp.maxW * scale) + "px";
  page.style.aspectRatio = String(sp.ratio);
  page.style.setProperty("--ar", String(sp.ratio));
  paintBg(page, pg.bg);
  if (pg.free) { drawFree(page, pg, interactive); drawTexts(page, pg, interactive); return; }
  page.classList.remove("freepage");
  const smart = !!pg.smart && pg.n > 0;
  const ars = pg.ids.map(arOf);
  const plan = smart ? smartBest(ars, sp.ratio) : null;
  const counts = plan ? plan.rows : null, byCols = !!plan && plan.dir === "col";
  page.style.display = smart ? "flex" : "";
  page.style.flexDirection = smart ? (byCols ? "row" : "column") : "";
  page.style.gridTemplateColumns = smart ? "" : L.cols;
  page.style.gridTemplateRows = smart ? "" : L.rows;
  page.style.gridTemplateAreas = smart ? "" : L.areas.join(" ");
  page.innerHTML = "";
  page.classList.toggle("tight", smart);
  let rowEl = null, rowLeft = 0, rowIdx = 0, k = 0;
  const todo = [];
  if (pg.n === 0 && pagePristine(pg)) {
    const e = document.createElement("div");
    e.className = "page-empty"; e.style.gridArea = "a";
    e.innerHTML = '<span class="pe-t">' + (interactive ? (st.manual ? "דף ריק<br><small>מצב ידני: הוסיפו משבצות עם + למטה,<br>ואז בחרו תמונה במגש ומשבצת בדף.</small>" : "דף ריק<br><small>גררו לכאן תמונות מהמגש, או לחצו על תמונה כדי להוסיף אותה.<br>הדף יסתדר לבד.</small>") : "דף ריק") + "</span>";
    page.appendChild(e);
  }
  pg.ids.forEach((id, i) => {
    const b = document.createElement(interactive ? "button" : "div");
    b.className = "slot" + (id ? "" : " empty");
    if (smart) {
      if (rowLeft === 0) {
        rowLeft = counts[rowIdx++];
        rowEl = document.createElement("div"); rowEl.className = "srow";
        let sum = 0, inv = 0; for (let j = 0; j < rowLeft; j++) { sum += ars[k + j]; inv += 1 / ars[k + j]; }
        // ×100: flex-grow שסכומו קטן מ-1 לא ממלא את כל המקום
        rowEl.style.flex = ((byCols ? 100 / inv : 100 / sum)) + " 1 0";
        rowEl.style.flexDirection = byCols ? "column" : "row";
        page.appendChild(rowEl);
      }
      b.style.flex = (byCols ? 100 / ars[i] : ars[i] * 100) + " 1 0"; rowLeft--; k++;
    } else b.style.gridArea = AREA[i];
    if (interactive) b.setAttribute("aria-label", id ? "החלפה, התאמה או הסרה של תמונה " + (i + 1) : "הוספת תמונה " + (i + 1));
    (smart ? rowEl : page).appendChild(b);
    if (id) {
      const im = document.createElement("img"); im.alt = ""; im.src = photoById(id).thumb;
      b.appendChild(im);
      todo.push([im, b, cropOf(pg, i)]);        // המיקום מחושב אחרי שכל הדף נבנה
      b.classList.toggle("fit", !!cropOf(pg, i).fit && !pg.smart);
    } else if (interactive) {
      b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
    }
    if (interactive) b.addEventListener("click", () => slotTap(i));
  });
  todo.forEach(([im, b, c]) => placeImg(im, b, c));
  drawTexts(page, pg, interactive);
}

if (window.ResizeObserver) { const ro = new ResizeObserver(es => es.forEach(en => fitTexts(en.target))); ro.observe($("#page"));  }
/* ---------- סרגל הכלים התחתון: לוח אחד פתוח בכל פעם ---------- */
let pn = "photos";
const PN_PANELS = { photos: "#pn-photos", layout: "#pn-layout", bg: "#bgpanel", frame: "#frpanel" };
function applyPn() {
  Object.entries(PN_PANELS).forEach(([k, sel]) => { $(sel).hidden = pn !== k; });
  $$("#dock button[data-pn]").forEach(b => b.classList.toggle("on", b.dataset.pn === pn));
  if (pn) { $("#tpanel").hidden = true; }
}
function setPn(n) { pn = pn === n ? null : n; if (pn && window.closeFreePanel) window.closeFreePanel(); applyPn(); const p = pn && $(PN_PANELS[pn]); if (p && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
function closePn() { pn = null; applyPn(); }
$$("#dock button[data-pn]").forEach(b => b.addEventListener("click", () => setPn(b.dataset.pn)));

function renderPage() {
  const pg = st.pages[st.cur], cov = !!pg.cover;
  $("#s-preview").classList.toggle("covmode", cov); $("#s-preview").classList.toggle("covview", cov && !!pg.view);
  $("#cv-change").hidden = !cov;
  if (cov && (pn === "layout" || pn === "bg")) pn = "photos";
  if (tselPage !== st.cur) { tsel = -1; tselPage = st.cur; }
  $("#tpanel").hidden = true;
  if (!pg.free) fsel = -1;
  $("#fpanel").hidden = true;
  adj.box = null; $("#adjust").hidden = true;
  drawPage($("#page"), pg, true, bigScreen() ? 1.7 : 1);
  renderVariants(pg);
  renderFitAll(pg);
  applyPn(); if (window.bgUi) window.bgUi();
  $("#layouts").hidden = (pg.n === 0 && !st.manual) || !!pg.free;
  if (pg.free) { $("#variants-row").hidden = true; $("#fit-all").hidden = true; }
   $("#to-auto").hidden = !pg.free;
  $("#pager-t").textContent = cov ? "הכריכה" : "דף " + (st.cur + 1) + " מתוך " + st.pages.length;
  const atFirst = cov || (st.cur === 0 && !st.coverPg), atLast = cov ? !realPages().length : st.cur === st.pages.length - 1;
  $("#prev").disabled = atFirst; $("#next").disabled = atLast;
  $("#ls-prev").disabled = atFirst; $("#ls-next").disabled = atLast;
  $("#prev").style.opacity = atFirst ? .35 : 1;
  $("#next").style.opacity = atLast ? .35 : 1;
  $("#move-prev").disabled = atLast; $("#move-next").disabled = atFirst;   // הכפתורים מסומנים בחצים: ימינה = לכיוון דף 1, שמאלה = לכיוון הסוף
  $("#del-page").disabled = st.pages.length < 2;
  $("#cnt-n").textContent = pg.n;
  $("#cnt-minus").disabled = pg.n <= 0; $("#cnt-plus").disabled = pg.n >= MAX_SLOTS;
  const free = pool().length - usedIds().size;
  if (cov) $("#swap-hint").textContent = pg.view ? "כריכה זו מעוצבת בתוכנה. אפשר להחליף את סוג הכריכה והצבע." : "לחצו על התמונה בחלון כדי לשנות אותה, והוסיפו טקסט או תמונות מהמגש.";
  else
  $("#swap-hint").textContent = pg.free ? (free > 0 ? free + " תמונות עוד לא בדף. לחצו על תמונה במגש כדי להוסיף אותה." : "כל התמונות בדף.") : free > 0
    ? free + " תמונות שבחרתם עוד לא נמצאות באף דף. גררו אותן מהמגש אל הדף."
    : "לחצו על תמונה כדי להזיז אותה, לשנות את גודלה או לחתוך.";
}

function renderStrip() {
  const s = $("#strip"); s.innerHTML = "";
  s.style.setProperty("--r", String(shp().ratio));
  const cp = coverNow();
  if (cp) {                                   // הדף הראשון הוא הכריכה שנבחרה
    const cb = document.createElement("button"); cb.className = "cvtile" + (st.isCover ? " cur" : ""); cb.setAttribute("aria-label", "הכריכה");
    const th = document.createElement("span"); th.className = "th"; th.style.aspectRatio = String(cp.ratio); cb.appendChild(th); s.appendChild(cb);
    const mini = document.createElement("div"); mini.className = "page mini"; th.appendChild(mini);
    drawPage(mini, cp, false, 1); mini.style.maxWidth = "none";
    const num = document.createElement("span"); num.className = "num"; num.textContent = "כריכה"; cb.appendChild(num);
    cb.addEventListener("click", () => { if (!st.isCover) enterCover(); });
  }
  realPages().forEach((pg, i) => {
    const b = document.createElement("button");
    b.className = (!st.isCover && i === st.cur ? "cur " : "") + (pageHasPhotos(pg) ? "" : "blank");
    b.setAttribute("aria-label", "דף " + (i + 1));
    const th = document.createElement("span"); th.className = "th";
    b.appendChild(th); s.appendChild(b);     // קודם מחברים ל-DOM, אחרת אין מידות ותמונה שכבר נטענה לא מסתדרת
    if (pageHasPhotos(pg) || (pg.texts || []).length || pg.bg) {
      const mini = document.createElement("div"); mini.className = "page mini";
      th.appendChild(mini);
      drawPage(mini, pg, false, 1);
      mini.style.maxWidth = "none";
    }
    const num = document.createElement("span"); num.className = "num"; num.textContent = i + 1;
    b.appendChild(num);
    b.addEventListener("click", () => { leaveCover(false); st.cur = i; renderAll(); });
  });
  const add = document.createElement("button");
  add.className = "add"; add.setAttribute("aria-label", "הוספת דף");
  add.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  add.addEventListener("click", () => {
    leaveCover(false);
    st.pages.push(st.manual ? freePage() : emptyPage(0)); st.pages[st.pages.length - 1].smart = !st.manual;
    st.cur = st.pages.length - 1; renderAll();
  });
  s.appendChild(add);
  const cur = $(".cur", s); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center" });
}

function collageUi() {
  const col = st.product === "collage";
  $("#strip").hidden = col; $("#s-preview .pager").hidden = col; $("#s-preview .ghost-row").hidden = col;
  $("#s-preview h2").textContent = col ? "ככה התמונה נראית" : "ככה האלבום נראה";
  $("#page").dataset.cframe = col ? st.frame : "none";
  const cv = $("#ccap-view"); cv.textContent = st.cap; cv.hidden = !(col && st.cap);
}
function renderAll() { renderPage(); renderStrip(); renderTray(); collageUi(); }

/* מספר המשבצות בדף. תמונות שנשארות בדף ממשיכות לפי הסדר */
function setCount(n) {
  const pg = st.pages[st.cur];
  n = Math.max(st.manual ? 0 : 1, Math.min(MAX_SLOTS, n));
  const keep = pg.ids.filter(Boolean);
  pg.n = n; pg.v = 0; pg.smart = !st.manual; pg.ids = Array(n).fill(null); pg.crops = Array(n).fill(null);
  keep.slice(0, n).forEach((id, i) => { pg.ids[i] = id; });
  renderAll();
}
$("#cnt-minus").addEventListener("click", () => setCount(st.pages[st.cur].n - 1));
$("#cnt-plus").addEventListener("click", () => setCount(st.pages[st.cur].n + 1));

/* בורר תמונה למשבצת */
function openSheet(slot) {
  const pg = st.pages[st.cur], cur = pg.ids[slot];
  const where = {};
  st.pages.forEach((p, pi) => p.ids.forEach(id => { if (id) where[id] = pi + 1; }));
  const g = $("#sheet-grid"); g.innerHTML = "";
  pool().forEach(p => {
    const b = document.createElement("button");
    b.className = "ph" + (p.id === cur ? " on" : "");
    b.innerHTML = '<img alt="">' + (where[p.id] ? '<span class="badge">דף ' + where[p.id] + '</span>' : "");
    b.firstChild.src = p.thumb;
    b.addEventListener("click", () => assign(slot, p.id));
    g.appendChild(b);
  });
  st.sheetSlot = slot;
  // משבצת עם תמונה: רואים רק אותה ופעולות עליה. "החלפת תמונה" פותח את כל התמונות
  setSheetMode(cur ? "one" : "pick", cur);
  $("#sheet").hidden = false;
}
function setSheetMode(mode, id) {
  const one = mode === "one";
  $("#sheet-box").classList.toggle("one", one);
  $("#sheet-title").textContent = one ? "התמונה בדף" : "בחרו תמונה";
  if (one) $("#sheet-one").src = photoById(id).thumb;
  $("#sheet-replace").hidden = !one;
  $("#sheet-adjust").hidden = !one;
  $("#sheet-rotate").hidden = !one;
  $("#sheet-remove").hidden = !one;
}
$("#sheet-replace").addEventListener("click", () => setSheetMode("pick"));
function closeSheet() { $("#sheet").hidden = true; }
function assign(slot, id) {
  const pg = st.pages[st.cur], old = pg.ids[slot];
  // אם התמונה כבר במשבצת אחרת באותו דף: מחליפים ביניהן. בדף אחר היא נשארת
  [pg].forEach(p => p.ids.forEach((x, i) => { if (x === id) { p.ids[i] = old || null; p.crops[i] = null; if (p.free) p.free[i] = null; } }));
  pg.ids[slot] = id; pg.crops[slot] = null;
  if (pg.free) {
    const b = pg.free[slot];
    if (b && b.lock) { pg.free[slot] = fillBox(pg.slot, id, pg.ratio); if (st.cover) st.cover.photo = id; }
    else if (b) {
      const R = fR(), ar = arOf(id), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      let w = Math.min(b.w, 0.95), hh = w * R / ar;
      if (hh > 0.95) { hh = 0.95; w = hh * ar / R; }
      pg.free[slot] = { x: Math.max(0, Math.min(1 - w, cx - w / 2)), y: Math.max(0, Math.min(1 - hh, cy - hh / 2)), w, h: hh, cl: 0, ct: 0, cr: 0, cb: 0 };
    }
  }
  closeSheet(); renderAll();
}
$("#sheet-close").addEventListener("click", closeSheet);
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
$("#sheet-remove").addEventListener("click", () => {
  st.pages[st.cur].ids[st.sheetSlot] = null; st.pages[st.cur].crops[st.sheetSlot] = null; closeSheet(); renderAll();
});

function coverPop() {
  if (st.product !== "album") return;
  const f = st.cover && covFind(st.cover);
  if (f && f.t) {                              // נבחרה כריכה: אם יש בה חלון ואין עוד תמונה, מבקשים לבחור
    if (f.m && f.m.slot && !covPhoto() && !st.cover.skipPhoto) coverPhotoPop();
    return;
  }
  $("#cover-pop").hidden = false;
}
["#cover-pop-ok", "#cover-pop-x"].forEach(q => $(q).addEventListener("click", () => { $("#cover-pop").hidden = true; }));
$("#cover-pop").addEventListener("click", e => { if (e.target.id === "cover-pop") $("#cover-pop").hidden = true; });
$("#go-preview").addEventListener("click", () => { st.isCover = false; st.stash = null; autoDesign(); syncCoverPage(); show("s-preview"); renderAll(); histReset(); if (st.coverPg) enterCover(); coverPop(); });

$("#go-manual").addEventListener("click", () => { st.isCover = false; st.stash = null; startManual(); syncCoverPage(); show("s-preview"); renderAll(); histReset(); if (st.coverPg) enterCover(); coverPop(); });
$("#prev").addEventListener("click", () => {
  if (st.isCover) return;
  if (st.cur > 0) { st.cur--; renderAll(); } else if (st.coverPg) enterCover();
});
$("#next").addEventListener("click", () => {
  if (st.isCover) { leaveCover(false); st.cur = 0; renderAll(); return; }
  if (st.cur < st.pages.length - 1) { st.cur++; renderAll(); }
});
$("#ls-prev").addEventListener("click", () => $("#prev").click());      // חצים לרוחב: אותו מעבר בין דפים
$("#ls-next").addEventListener("click", () => $("#next").click());
function movePage(d) {
  const j = st.cur + d;
  if (j < 0 || j >= st.pages.length) return;
  const t = st.pages[st.cur]; st.pages[st.cur] = st.pages[j]; st.pages[j] = t;
  st.cur = j; renderAll();
}
$("#move-prev").addEventListener("click", () => movePage(1));
$("#move-next").addEventListener("click", () => movePage(-1));
$("#del-page").addEventListener("click", () => {
  if (st.pages.length < 2) return;
  if (pageHasPhotos(st.pages[st.cur]) && !confirm("למחוק את הדף? התמונות יחזרו לרשימה ואפשר להכניס אותן לדף אחר.")) return;
  st.pages.splice(st.cur, 1);
  st.cur = Math.min(st.cur, st.pages.length - 1); renderAll();
});

/* ---------- ZIP (ללא דחיסה) ---------- */
const CRC_T = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

async function makeZip(files, onProgress) {
  const enc = new TextEncoder();
  const d = new Date();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [], central = [];
  let offset = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i], name = enc.encode(f.name);
    const data = new Uint8Array(await f.blob.arrayBuffer());
    const crc = crc32(data), size = data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(8, 0, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
    lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, name, f.blob);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true);
    ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true);
    ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(ch.buffer, name);
    offset += 30 + name.length + size;
    if (onProgress) onProgress(i + 1, files.length);
    await new Promise(r => setTimeout(r, 0));
  }
  const cdSize = central.reduce((s, x) => s + (x.byteLength !== undefined ? x.byteLength : x.length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
}

/* ---------- קובץ הזמנה כ-PDF: דף שער, ואחריו דף לכל תמונה; order.json מוטמע כקובץ מצורף ---------- */
function jpegInfo(u8) {
  let i = 2;
  while (i + 9 < u8.length) {
    if (u8[i] !== 0xFF) { i++; continue; }
    const m = u8[i + 1];
    if (m === 0xFF) { i++; continue; }
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC)
      return { h: (u8[i + 5] << 8) | u8[i + 6], w: (u8[i + 7] << 8) | u8[i + 8], n: u8[i + 9] };
    i += 2 + ((u8[i + 2] << 8) | u8[i + 3]);
  }
  throw new Error("jpeg");
}
async function makePdf(orderBlob, photoBlobs, onProgress) {
  const enc = new TextEncoder();
  const parts = [], offs = [];
  let pos = 0;
  const put = x => { parts.push(x); pos += typeof x === "string" ? 0 : (x.size !== undefined ? x.size : x.length); };
  const txt = str => { const b = enc.encode(str); parts.push(b); pos += b.length; };
  const begin = n => { offs[n] = pos; txt(n + " 0 obj\n"); };
  const nP = photoBlobs.length;
  // מספור: 1 קטלוג, 2 דפים, 3 קובץ מוטמע, 4 filespec, 5 שער, 6 תוכן השער, 7 גופן; אחר כך לכל תמונה 3 אובייקטים
  const imgBase = 8;
  const total = imgBase + nP * 3;
  txt("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
  begin(1); txt("<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(order.json) 4 0 R] >> >> >>\nendobj\n");
  const kids = [5]; for (let k = 0; k < nP; k++) kids.push(imgBase + k * 3);
  begin(2); txt("<< /Type /Pages /Count " + kids.length + " /Kids [" + kids.map(x => x + " 0 R").join(" ") + "] >>\nendobj\n");
  begin(3); txt("<< /Type /EmbeddedFile /Subtype /application#2Fjson /Length " + orderBlob.size + " >>\nstream\n"); put(orderBlob); txt("\nendstream\nendobj\n");
  begin(4); txt("<< /Type /Filespec /F (order.json) /UF (order.json) /AFRelationship /Data /EF << /F 3 0 R >> >>\nendobj\n");
  begin(5); txt("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n");
  const cover = "BT /F1 22 Tf 50 760 Td (Rot Albums - phone order file) Tj ET\n" +
    "BT /F1 14 Tf 50 720 Td (NOT FOR PRINTING.) Tj ET\n" +
    "BT /F1 14 Tf 50 696 Td (Open this file in the Rot Albums software:) Tj ET\n" +
    "BT /F1 14 Tf 50 676 Td (\"From phone\" button, then choose this file.) Tj ET\n";
  begin(6); txt("<< /Length " + cover.length + " >>\nstream\n" + cover + "endstream\nendobj\n");
  begin(7); txt("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  for (let k = 0; k < nP; k++) {
    const u8 = new Uint8Array(await photoBlobs[k].arrayBuffer());
    const { w, h, n } = jpegInfo(u8);
    const cs = n === 1 ? "/DeviceGray" : n === 4 ? "/DeviceCMYK" : "/DeviceRGB";
    const o = imgBase + k * 3;
    begin(o); txt("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w + " " + h + "] /Contents " + (o + 1) + " 0 R /Resources << /XObject << /Im0 " + (o + 2) + " 0 R >> >> >>\nendobj\n");
    const c = "q " + w + " 0 0 " + h + " 0 0 cm /Im0 Do Q\n";
    begin(o + 1); txt("<< /Length " + c.length + " >>\nstream\n" + c + "endstream\nendobj\n");
    begin(o + 2); txt("<< /Type /XObject /Subtype /Image /Width " + w + " /Height " + h + " /ColorSpace " + cs + (n === 4 ? " /Decode [1 0 1 0 1 0 1 0]" : "") + " /BitsPerComponent 8 /Filter /DCTDecode /Length " + u8.length + " >>\nstream\n");
    put(u8); txt("\nendstream\nendobj\n");
    if (onProgress) onProgress(k + 1, nP);
    await new Promise(r => setTimeout(r, 0));
  }
  const xref = pos;
  let x = "xref\n0 " + total + "\n0000000000 65535 f \n";
  for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, "0") + " 00000 n \n";
  x += "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  txt(x);
  return new Blob(parts, { type: "application/pdf" });
}

/* ---------- 5 · שליחה ---------- */
const mb = n => (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + "MB";
const pad = n => String(n).padStart(2, "0");

function makeOrderNo() {
  const d = new Date();
  return "RA-" + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) +
         "-" + String(Math.floor(1000 + Math.random() * 9000));
}

function setProgress(pct, a, b) {
  $("#fill").style.width = pct + "%";
  $("#prog-pct").textContent = Math.round(pct) + "%";
  $("#track").setAttribute("aria-valuenow", Math.round(pct));
  $("#prog-a").textContent = a || ""; $("#prog-b").textContent = b || "";
}

async function buildOrder() {
  leaveCover(false);
  const token = ++st.token;
  st.file = null;
  let pagesOut = [], extra = {};
  {
    const full = st.pages.filter(pageHasPhotos);
    pagesOut = full.map(pg => pg.ids.slice());
    extra.layouts = full.map(pg => { if (pg.smart) return { slots: pg.n, smart: true, rows: smartRows(pg.ids.map(arOf), shp().ratio), direction: smartBest(pg.ids.map(arOf), shp().ratio).dir, aspects: pg.ids.map(id => +arOf(id).toFixed(3)) }; const L = layoutFor(pg.n, st.shape, pg.v || 0); return { slots: pg.n, variant: pg.v || 0, columns: L.cols, rows: L.rows, areas: L.areas }; });
    extra.geometry = full.map(pageGeometry);
    extra.texts = full.map(pageTexts);
    extra.frames = full.map(pg => pg.ids.map((id, i) => { const f = id && frameOf(pg, i); return f ? { color: f.color, w: frW(f.w) } : null; }));
    extra.radii = full.map(pg => pg.ids.map((id, i) => id ? +((radiusOf(pg, i) || 0) / 100).toFixed(3) : 0));   // עיגול פינות: חלק מהצלע הקצרה של התמונה
    extra.backgrounds = full.map(pg => pg.bg ? (pg.bg.type === "texture" ? { type: "texture", name: pg.bg.name, tint: pg.bg.tint || "#ffffff" } : pg.bg.type === "gradient" ? { type: "gradient", color1: pg.bg.color1, color2: pg.bg.color2, angle: 90 } : { type: "color", color: pg.bg.color }) : null);
    extra.cropsInfo = full.map(pg => pg.ids.map((id, i) => id && pg.crops[i] ? { zoom: +pg.crops[i].z.toFixed(3), x: +pg.crops[i].fx.toFixed(3), y: +pg.crops[i].fy.toFixed(3), fit: !!pg.crops[i].fit, cut: [pg.crops[i].ct || 0, pg.crops[i].cb || 0, pg.crops[i].cl || 0, pg.crops[i].cr || 0].map(v => +v.toFixed(3)) } : null));
    st.sumLabel = "אלבום " + shp().label;
    if (st.product === "collage") { extra.collage = { text: st.cap.trim(), frame: st.frame }; st.sumLabel = "תמונה " + shp().label; }
  }
  const used = [];
  pagesOut.forEach(ids => ids.forEach(id => { if (id && !used.includes(id)) used.push(id); }));
  const nPages = pagesOut.length;
  st.outPages = nPages;
  st.sumDetail = st.product === "collage" ? used.length + " תמונות"
    : nPages + " דפים · " + used.length + " תמונות";
  st.orderNo = makeOrderNo(); st.builtAt = new Date();
  const cv = st.product === "album" && st.cover && covFind(st.cover).t ? st.cover : null, cpg = cv && st.coverPg;
  if (cpg) cpg.ids.forEach(id => { if (id && !used.includes(id)) used.push(id); });          // תמונות הכריכה נשלחות גם אם אינן בדפים
  renderCoverNote();

  $("#sum-product").textContent = st.sumLabel;
  $("#sum-detail").textContent = st.sumDetail;
  $("#send-sub").textContent = "מכינים את קובץ ההזמנה…";
  $("#prog-t").textContent = "מכינים את הקובץ";
  $("#share-btn").hidden = true; $("#save-btn").hidden = true;
  $("#send-hint").style.display = "";
  setProgress(0, "", "");

  const names = {};
  used.forEach((id, i) => names[id] = "photos/" + String(i + 1).padStart(4, "0") + ".jpg");
  const order = {
    format: "rot-albums-order", version: 1,
    orderNo: st.orderNo,
    createdAt: st.builtAt.toISOString(),
    customer: { name: "", phone: "" },
    product: st.product, shape: st.shape,
    pages: pagesOut.map(ids => ids.map(id => id ? names[id] : null)),
    photos: used.map(id => ({ file: names[id], original: photoById(id).name })),
    ...extra,
  };
  if (cv) {
    order.cover = { type: cv.type, material: cv.material, color: cv.color, photo: null };
    if (cpg) {
      const si = cpg.free.findIndex(b => b && b.lock);
      order.cover.photo = si >= 0 && cpg.ids[si] ? names[cpg.ids[si]] : null;
      order.cover.slotIndex = si;
      order.cover.ratio = cpg.ratio;
      order.cover.files = cpg.ids.map(id => id ? names[id] : null);
      order.cover.geometry = pageGeometry(cpg);
      order.cover.texts = pageTexts(cpg);
      order.cover.frames = cpg.ids.map((id, i) => { const fr = id && frameOf(cpg, i); return fr ? { color: fr.color, w: frW(fr.w) } : null; });
      order.cover.radii = cpg.ids.map((id, i) => id ? +((radiusOf(cpg, i) || 0) / 100).toFixed(3) : 0);
    }
  }
  if (order.cropsInfo) { order.crops = order.cropsInfo; delete order.cropsInfo; order.cropNote = "cut=[למעלה,למטה,שמאל,ימין]: חלק המסגרת (0-0.9) שנחתך מכל צד. fit=false: התמונה ממלאת את המסגרת (עם חיתוך), zoom>=1 מגדיל. fit=true: כל התמונה בתוך המסגרת בלי חיתוך, zoom>=1 מגדיל. x,y=0..1: מיקום (0.5=מרכז)"; }
  const orderBlob = new Blob([JSON.stringify(order, null, 2)], { type: "application/json" });
  const total = orderBlob.size + used.reduce((sum, id) => sum + photoById(id).blob.size, 0);
  $("#prog-b").textContent = "כ־" + mb(total);
  const zip = await makePdf(orderBlob, used.map(id => photoById(id).blob), (i, n) => {
    if (token === st.token) setProgress(i / n * 100, i + " מתוך " + n + " תמונות", "כ־" + mb(total));
  });
  if (token !== st.token) return;

  st.file = new File([zip], "RotAlbums-" + st.orderNo + ".pdf", { type: "application/pdf" });
  setProgress(100, used.length + " תמונות", mb(st.file.size));
  $("#prog-t").textContent = "הקובץ מוכן";
  $("#send-sub").textContent = "לחצו על ״שיתוף״ ובחרו וואטסאפ או מייל, ופתחו אותו במחשב.";
  const canShare = !!navigator.share;   // מנסים לשתף גם אם canShare אומר לא; אם נכשל, נופלים לשמירה
  $("#share-btn").hidden = !canShare;
  $("#save-btn").hidden = false;         // שמירה זמינה תמיד, גם כשיש שיתוף
  $("#save-btn").classList.toggle("primary", !canShare); $("#save-btn").classList.toggle("secondary", canShare);
  if (canShare) $("#send-sub").textContent = "לחצו על ״שיתוף״ ובחרו וואטסאפ או מייל, או על ״שמירה״ לשמירת הקובץ בטלפון.";
  if (!canShare) {
    $("#send-sub").textContent = "המכשיר לא תומך בשיתוף ישיר. שמרו את הקובץ ושלחו אותו בוואטסאפ או במייל.";
    $("#save-btn").classList.add("primary"); $("#save-btn").classList.remove("secondary");
  }
}

async function shareFile() {
  if (!st.file) return false;
  try {
    await navigator.share({
      files: [st.file],
      title: "הזמנה " + st.orderNo,
      text: "הזמנה " + st.orderNo,
    });
    return true;
  } catch (e) {
    if (e && e.name === "AbortError") return false;   // המשתמש ביטל
    const why = (e && (e.name + ": " + (e.message || ""))) || "?";
    alert("השיתוף נכשל (" + why + "). הקובץ יישמר בטלפון.");
    saveFile();
    return true;
  }
}
function saveFile() {
  if (!st.file) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(st.file); a.download = st.file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

$("#go-send").addEventListener("click", () => {
  const nUsed = usedIds().size;
  if (nUsed === 0) { alert("עוד לא הכנסתם תמונות לדפים."); return; }
  const free = pool().length - nUsed;
  if (free > 0 && !confirm(free + " תמונות שבחרתם לא נמצאות באף דף ולא יישלחו. להמשיך?")) return;
  show("s-send"); buildOrder();
});
$("#cancel-send").addEventListener("click", () => {
  st.token++;
  show("s-preview");
});
$("#share-btn").addEventListener("click", async () => { if (await shareFile()) goDone(); });
$("#save-btn").addEventListener("click", () => { saveFile(); goDone(); });

/* ---------- 6 · סיום ---------- */
function goDone() {
  const d = st.builtAt || new Date();
  $("#done-product").textContent = st.sumLabel + " · " + st.sumDetail;
  $("#done-date").textContent = d.toLocaleDateString("he-IL") + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  const can = !!(navigator.share && st.file);
  $("#again-share").textContent = can ? "שיתוף שוב" : "שמירה שוב";
  $("#again-save").hidden = !can;
  show("s-done");
}
$("#again-save").addEventListener("click", saveFile);
$("#again-share").addEventListener("click", () => {
  if (navigator.share && st.file) shareFile(); else saveFile();
});
$("#save-now").addEventListener("click", async () => { clearTimeout(saveT); await saveDraft(); toast("העיצוב נשמר ב״העיצובים שלי״"); });
$("#go-home").addEventListener("click", async () => {
  await saveDraft();
  resetAll(); show("s-welcome");
  toast("העיצוב נשמר ב״העיצובים שלי״");
});

updatePhotosUi();
show("s-welcome");

/* ---------- עיצובים שמורים בטלפון (IndexedDB): כמה פרויקטים, אחד בכל פעם ----------
   כל שינוי נשמר לבד לפרויקט הנוכחי. ב"העיצובים שלי" אפשר לפתוח, לשנות שם ולמחוק. */
const PRODUCT_NAME = { album: "אלבום", collage: "תמונה" };
let dbP = null;
const idb = () => dbP || (dbP = new Promise((res, rej) => {
  const r = indexedDB.open("ra-projects", 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore("projects", { keyPath: "pid" });
    r.result.createObjectStore("photos", { keyPath: ["pid", "id"] });
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const txDone = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });
let savedIds = new Set(), saveT = 0, curScreen = "s-welcome", draftOff = false;
const defaultName = () => (PRODUCT_NAME[st.product] || "עיצוב") + " " + new Date().toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });

function queueSave() { clearTimeout(saveT); saveT = setTimeout(saveDraft, 700); }
async function saveDraft() {
  if (draftOff || (!st.photos.length && !st.pages.length)) return;
  try {
    const db = await idb();
    if (!st.pid) { st.pid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); savedIds = new Set(); }
    const pid = st.pid;
    if (!st.pnameCustom) st.pname = defaultName();
    const tx = db.transaction(["projects", "photos"], "readwrite"), ph = tx.objectStore("photos");
    st.photos.forEach(p => {
      if (!savedIds.has(p.id) && p.thumbBlob) {
        ph.put({ pid, id: p.id, key: p.key, name: p.name, blob: p.blob, thumbBlob: p.thumbBlob, ar: p.ar });
        savedIds.add(p.id);
      }
    });
    const live = new Set(st.photos.map(p => p.id));
    [...savedIds].forEach(id => { if (!live.has(id)) { ph.delete([pid, id]); savedIds.delete(id); } });
    const first = st.photos[0];
    tx.objectStore("projects").put({
      pid, name: st.pname, nameCustom: !!st.pnameCustom, product: st.product, savedAt: Date.now(), screen: curScreen,
      nextId, count: st.photos.length, sent: !!st.sent, cover: first ? first.thumbBlob : null,
      state: {
        product: st.product, shape: st.shape, pages: realPages(), cur: st.isCover ? st.stash.cur : st.cur, mode: st.mode, manual: st.manual,
        frame: st.frame, cap: st.cap, cover: st.cover || null, coverPg: coverNow() || null,
        ids: st.photos.map(p => p.id), selected: st.photos.filter(p => p.selected).map(p => p.id),
      },
    });
    await txDone(tx);
  } catch (e) { /* בלי שמירה האתר ממשיך לעבוד כרגיל */ }
}
async function listProjects() {
  try {
    const db = await idb();
    const all = await reqP(db.transaction("projects").objectStore("projects").getAll());
    return all.sort((x, y) => y.savedAt - x.savedAt);
  } catch (e) { return []; }
}
async function deleteProject(pid) {
  try {
    const db = await idb(), tx = db.transaction(["projects", "photos"], "readwrite");
    tx.objectStore("projects").delete(pid);
    tx.objectStore("photos").delete(IDBKeyRange.bound([pid, 0], [pid, Infinity]));
    await txDone(tx);
  } catch (e) {}
}
async function renameProject(pid, name) {
  try {
    const db = await idb(), tx = db.transaction("projects", "readwrite"), store = tx.objectStore("projects");
    const p = await reqP(store.get(pid)); if (!p) return;
    p.name = name; p.nameCustom = true; store.put(p); await txDone(tx);
  } catch (e) {}
}
function resetAll() {
  clearTimeout(saveT);
  st.photos.forEach(p => URL.revokeObjectURL(p.thumb));
  st.photos = []; st.pages = []; st.file = null; st.cur = 0; st.mode = "auto"; st.manual = false; st.token++;
  st.pid = null; st.pname = ""; st.pnameCustom = false; st.sent = false; savedIds = new Set(); nextId = 1;
  st.cap = ""; st.frame = "none"; st.cover = null; st.coverPg = null; st.isCover = false; st.stash = null; histReset();
  $("[data-product=album]").click(); $("[data-shape=square]").click(); st.pPick = st.sPick = false; applyProduct();
  grid.innerHTML = ""; updatePhotosUi();
}
async function openProject(pid) {
  try {
    const db = await idb(), tx = db.transaction(["projects", "photos"]);
    const p = await reqP(tx.objectStore("projects").get(pid));
    if (!p) return;
    const rows = await reqP(tx.objectStore("photos").getAll(IDBKeyRange.bound([pid, 0], [pid, Infinity])));
    await saveDraft();
    resetAll();
    restoreProject(p, rows);
  } catch (e) { toast("לא הצלחנו לפתוח את העיצוב"); }
}
function restoreProject(p, rows) {
  const S = p.state, by = {}, sel = new Set(S.selected || []);
  rows.forEach(r => { by[r.id] = r; });
  st.photos = (S.ids || []).map(id => by[id]).filter(Boolean).map(r => ({
    id: r.id, key: r.key, name: r.name, blob: r.blob, thumbBlob: r.thumbBlob, ar: r.ar,
    thumb: URL.createObjectURL(r.thumbBlob), selected: sel.has(r.id),
  }));
  savedIds = new Set(st.photos.map(x => x.id));
  nextId = Math.max(p.nextId || 1, ...st.photos.map(x => x.id + 1), 1);
  ["product", "shape", "pages", "cur", "mode", "manual", "frame", "cap", "cover", "coverPg"].forEach(k => { if (S[k] !== undefined) st[k] = S[k]; });
  st.isCover = false; st.stash = null; if (!S.coverPg) st.coverPg = null;
  st.pid = p.pid; st.pname = p.name; st.pnameCustom = !!p.nameCustom; st.sent = !!p.sent;
  if (st.product !== "album") st.product = "collage";   // עיצובים ישנים של לוח שנה / תמונה בודדת נפתחים כתמונה
  $$("[data-product]").forEach(b => b.classList.toggle("sel", b.dataset.product === st.product));
  $$("#shapes .shape").forEach(b => b.classList.toggle("sel", b.dataset.shape === st.shape));
  st.pPick = st.sPick = true; applyProduct(); renderGrid(); updatePhotosUi(); coverUi();
  let scr = p.screen;
  if (["s-welcome", "s-send", "s-done", "s-projects"].includes(scr))
    scr = st.pages.length ? "s-preview" : "s-photos";
  if (scr === "s-single" || scr === "s-calendar") scr = st.pages.length ? "s-preview" : "s-photos";
  if (scr === "s-preview" && !st.pages.length) scr = "s-photos";
  if (scr === "s-preview") renderAll();
  show(scr); histReset();
}
(function hookDraft() {
  const _show = show; show = id => {
    if (id !== "s-preview" && st.isCover) leaveCover(false);
    _show(id);
    if (id !== "s-projects") curScreen = id;
    if (id === "s-done") st.sent = true;
    if (id === "s-welcome") refreshProjectsBtn();
    if (id === "s-projects") renderProjects();
    queueSave();
  };
  const _all = renderAll; renderAll = () => { _all(); queueSave(); };
  const _ui = updatePhotosUi; updatePhotosUi = () => { _ui(); queueSave(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveDraft(); });
})();

async function refreshProjectsBtn() {
  const n = (await listProjects()).length, b = $("#go-projects");
  b.hidden = n === 0; b.textContent = "📁 העיצובים שלי (" + n + ")";
}
async function renderProjects() {
  const box = $("#plist"); box.innerHTML = "";
  await saveDraft();
  const list = await listProjects();
  if (!list.length) { box.innerHTML = '<p class="hint">עוד אין עיצובים שמורים.</p>'; return; }
  list.forEach(p => {
    const row = document.createElement("div"); row.className = "pcard" + (p.pid === st.pid ? " cur" : "");
    const th = document.createElement("button"); th.className = "pthumb"; th.setAttribute("aria-label", "פתיחת " + p.name);
    if (p.cover) { const im = document.createElement("img"); im.alt = ""; im.src = URL.createObjectURL(p.cover); th.appendChild(im); }
    const info = document.createElement("button"); info.className = "pinfo";
    const when = new Date(p.savedAt).toLocaleDateString("he-IL", { day: "numeric", month: "long" });
    info.innerHTML = "<b></b><small></small>"; info.firstChild.textContent = p.name;
    info.lastChild.textContent = (PRODUCT_NAME[p.product] || "") + " · " + p.count + " תמונות · " + when + (p.sent ? " · נשלח" : "");
    const ren = document.createElement("button"); ren.className = "pact"; ren.textContent = "✎"; ren.setAttribute("aria-label", "שינוי שם");
    const del = document.createElement("button"); del.className = "pact"; del.textContent = "🗑"; del.setAttribute("aria-label", "מחיקה");
    th.addEventListener("click", () => openProject(p.pid)); info.addEventListener("click", () => openProject(p.pid));
    ren.addEventListener("click", async () => {
      const n = prompt("שם העיצוב", p.name); if (!n || !n.trim()) return;
      if (p.pid === st.pid) { st.pname = n.trim(); st.pnameCustom = true; }
      await renameProject(p.pid, n.trim()); renderProjects();
    });
    del.addEventListener("click", async () => {
      if (!confirm("למחוק את \"" + p.name + "\"? התמונות המקוריות נשארות בגלריה.")) return;
      if (p.pid === st.pid) resetAll();
      await deleteProject(p.pid); renderProjects(); refreshProjectsBtn();
    });
    row.append(th, info, ren, del); box.appendChild(row);
  });
}
async function newProject() {
  await saveDraft();
  if (st.pid || st.photos.length) { resetAll(); toast("העיצוב הקודם נשמר ב״העיצובים שלי״"); }
  show("s-product");
}
$("#go-projects").addEventListener("click", () => show("s-projects"));
$("#proj-new").addEventListener("click", newProject);
$("#go-start").addEventListener("click", newProject);
(async function migrateOldDraft() {
  try {
    const old = await new Promise((res, rej) => { const r = indexedDB.open("ra-draft"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    if (old.objectStoreNames.contains("meta") && old.objectStoreNames.contains("photos")) {
      const tx = old.transaction(["meta", "photos"]);
      const meta = await reqP(tx.objectStore("meta").get("draft")), rows = await reqP(tx.objectStore("photos").getAll());
      if (meta && meta.state && (meta.state.ids || []).length) {
        const pid = "old" + Date.now().toString(36), db = await idb(), t2 = db.transaction(["projects", "photos"], "readwrite");
        rows.forEach(r => t2.objectStore("photos").put({ ...r, pid }));
        const first = rows.find(r => r.id === meta.state.ids[0]);
        t2.objectStore("projects").put({ pid, name: (PRODUCT_NAME[meta.state.product] || "עיצוב") + " (שמור קודם)", nameCustom: true, product: meta.state.product,
          savedAt: meta.savedAt, screen: meta.screen, nextId: meta.nextId, count: meta.state.ids.length, sent: false, cover: first ? first.thumbBlob : null, state: meta.state });
        await txDone(t2);
      }
    }
    old.close(); indexedDB.deleteDatabase("ra-draft");
  } catch (e) {}
  refreshProjectsBtn();
})();

/* ---------- התקנה כאפליקציה ---------- */
(function installUi() {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let ev = null;
  const btn = $("#install-btn"), help = $("#install-help");
  btn.hidden = false;                               // תמיד מוצג: אם הדפדפן לא מציע התקנה אוטומטית, מראים הוראות
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); ev = e; });
  btn.addEventListener("click", async () => {
    if (ev) { ev.prompt(); await ev.userChoice.catch(() => {}); ev = null; return; }
    help.innerHTML = ios
      ? "באייפון (ב־Safari): לוחצים על כפתור השיתוף <b>⎙</b> ואז <b>״הוספה למסך הבית״</b>."
      : "באנדרואיד (ב־Chrome): לוחצים על התפריט <b>⋮</b> ואז <b>״התקנת אפליקציה״</b> או <b>״הוספה למסך הבית״</b>.";
    help.hidden = !help.hidden;
  });
  window.addEventListener("appinstalled", () => { btn.hidden = true; help.hidden = true; });
})();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

/* ---------- התאמת תמונה: זום והזזה ---------- */
const adj = { pg: null, i: 0, c: null, ptrs: new Map(), d0: 0, z0: 1, box: null, img: null, noTap: 0, moved: false, dragging: false };
function adjLive() { return adj.box && adj.box.isConnected; }
function openAdjust() {
  const pg = st.pages[st.cur], i = st.sheetSlot, id = pg.ids[i];
  if (!id) return;
  const box = $$("#page .slot")[i]; if (!box) return;
  closeSheet();
  $$("#page .slot.editing").forEach(x => { x.classList.remove("editing"); $$(".hdl", x).forEach(e => e.remove()); });
  adj.pg = pg; adj.i = i; adj.c = { ...cropOf(pg, i) }; adj.box = box; adj.img = $("img", box); adj.ptrs.clear();
  box.classList.add("editing");
  ["t", "b", "l", "r"].forEach(side => { const e = document.createElement("i"); e.className = "hdl"; e.dataset.side = side; box.appendChild(e); bindHandle(e); });
  bindSlot(box);
  $("#adj-zoom").value = adj.c.z;
  syncFitBtn(); placeHandles();
  if (pn === "photos" || pn === "layout") closePn();
  const p = $("#adjust"); p.hidden = false;
  if (p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function adjCommit() {
  const c = adj.c;
  const edge = ["ct", "cb", "cl", "cr"].some(k => c[k] > 0), same = c.z === 1 && c.fx === .5 && c.fy === .5 && !c.fit && !edge;
  adj.pg.crops[adj.i] = same || (c.auto && c.z === 1 && c.fx === .5 && c.fy === .5 && !edge) ? null : { z: c.z, fx: c.fx, fy: c.fy, fit: !!c.fit, ct: c.ct || 0, cb: c.cb || 0, cl: c.cl || 0, cr: c.cr || 0 };
}
function syncFitBtn() {
  $("#adj-fit").textContent = adj.c.fit ? "מילוי המסגרת (עם חיתוך)" : "כל התמונה, בלי חיתוך";
  if (adjLive()) adj.box.classList.toggle("fit", !!adj.c.fit && !adj.pg.smart);
}
$("#adj-fit").addEventListener("click", () => { adj.c.auto = false; adj.c.fit = !adj.c.fit; adj.c.z = 1; adj.c.fx = adj.c.fy = .5; syncFitBtn(); adjRefresh(); });
function adjRefresh() {
  if (!adjLive()) return;
  const r = adj.box.getBoundingClientRect();
  fitImg(adj.img, r.width, r.height, adj.c);
  $("#adj-zoom").value = adj.c.z; placeHandles(); adjCommit();
}
function adjPan(dx, dy) {
  if (!adjLive()) return;
  const r = adj.box.getBoundingClientRect(), img = adj.img;
  const W = parseFloat(img.style.width), H = parseFloat(img.style.height);
  if (W > r.width) adj.c.fx = Math.min(1, Math.max(0, adj.c.fx - dx / (W - r.width)));
  if (H > r.height) adj.c.fy = Math.min(1, Math.max(0, adj.c.fy - dy / (H - r.height)));
  adjRefresh();
}
function adjZoom(z) { adj.c.z = Math.min(4, Math.max(0.3, z)); adjRefresh(); }
function bindSlot(box) {
  box.addEventListener("pointerdown", e => {
    if (!box.classList.contains("editing") || e.target.classList.contains("hdl")) return;
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    adj.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); adj.moved = false;
    if (adj.ptrs.size === 2) { const [a, b] = [...adj.ptrs.values()]; adj.d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; adj.z0 = adj.c.z; }
  });
  box.addEventListener("pointermove", e => {
    const p = adj.ptrs.get(e.pointerId); if (!p || !adjLive() || adj.dragging) return;
    if (adj.ptrs.size === 2) {
      adj.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...adj.ptrs.values()];
      adjZoom(adj.z0 * Math.hypot(a.x - b.x, a.y - b.y) / adj.d0); adj.moved = true;
    } else {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) adj.moved = true;
      adj.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      adjPan(dx, dy);
    }
  });
  ["pointerup", "pointercancel"].forEach(t => box.addEventListener(t, e => { adj.ptrs.delete(e.pointerId); if (adj.moved) adj.noTap = Date.now() + 350; }));
  box.addEventListener("wheel", e => { if (!box.classList.contains("editing")) return; e.preventDefault(); adjZoom(adj.c.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
}
$("#adj-in").addEventListener("click", () => adjZoom(adj.c.z * 1.15));
$("#adj-out").addEventListener("click", () => adjZoom(adj.c.z / 1.15));
$("#adj-zoom").addEventListener("input", e => adjZoom(Number(e.target.value)));
$("#adj-reset").addEventListener("click", () => { adj.c = { ...(adj.pg.smart ? SMART_CROP : DEF_CROP) }; syncFitBtn(); adjRefresh(); });
$("#adj-done").addEventListener("click", () => { adjCommit(); $("#adjust").hidden = true; renderAll(); });
$("#sheet-adjust").addEventListener("click", openAdjust);

/* ---------- תצוגת ספר במסך מלא: ספר פתוח, שני דפים (הדף הראשון מימין, כמו בתוכנה) ---------- */
let bk = 0;                                   // הדף המוצג (כל דף = פריסה שלמה של שני עמודים)
const bkItems = () => { const c = coverNow(); return (c ? [c] : []).concat(realPages()); };
const spreadCount = () => Math.max(1, bkItems().length);
let bkDim = { W: 0, H: 0 };
/* חצי הפריסה: חלון חתוך שבתוכו הדף המלא (side "l" = החצי השמאלי, "r" = הימני) */
function renderHalf(el, pg, side, face) {
  const keep = face ? " face" + (el.classList.contains("backface") ? " backface" : "") : "";
  el.innerHTML = ""; el.className = "half" + keep;
  el.style.width = bkDim.W / 2 + "px"; el.style.height = bkDim.H + "px";
  const inner = document.createElement("div"); inner.className = "page bk";
  inner.style.cssText = "position:absolute;top:0;left:" + (side === "r" ? -bkDim.W / 2 : 0) + "px;width:" + bkDim.W + "px;height:" + bkDim.H + "px";
  el.appendChild(inner);
  // scale כך שרוחב המקסימום של הדף שווה לרוחב האמיתי: תמונות שכבר נטענו נמדדות מיד, ואסור שהמדידה תיחתך ב-350px
  drawPage(inner, pg, false, Math.max(1, bkDim.W / shp().maxW));
  inner.style.maxWidth = "none"; inner.style.width = bkDim.W + "px"; inner.style.height = bkDim.H + "px"; inner.style.aspectRatio = "auto";
  fitTexts(inner);
}
function bookSize(pg) {
  const stage = $("#book-stage"), r = shp(null, pg).ratio;
  const aw = stage.clientWidth, ah = stage.clientHeight - 8;
  let W = Math.min(aw, ah * r); if (!(W > 0)) W = aw;
  const H = W / r;
  bkDim = { W, H };
  const sp = $("#spread"); sp.style.width = W + "px"; sp.style.height = H + "px";
  sp.style.setProperty("--f", String(W / shp().maxW));
}
function renderBook() {
  const items = bkItems(), pg = items[bk], hasCov = !!coverNow();
  bookSize(pg);
  if (pg.cover) {                              // הכריכה מוצגת לבדה, בגודל שלה
    const el = $("#bk-r"); el.innerHTML = ""; el.className = "half"; $("#bk-l").style.display = "none";
    el.style.width = bkDim.W + "px"; el.style.height = bkDim.H + "px"; el.style.right = "0"; el.style.borderRadius = "8px";
    $("#spread").querySelector(".spine").style.display = "none";
    const inner = document.createElement("div"); inner.className = "page bk"; inner.style.cssText = "position:absolute;top:0;left:0";
    el.appendChild(inner); drawPage(inner, pg, false, Math.max(1, bkDim.W / 350));
    inner.style.maxWidth = "none"; inner.style.width = bkDim.W + "px"; inner.style.height = bkDim.H + "px"; inner.style.aspectRatio = "auto"; fitTexts(inner);
  } else {
    $("#bk-l").style.display = ""; $("#bk-r").style.borderRadius = "";
    $("#spread").querySelector(".spine").style.display = "";
    renderHalf($("#bk-r"), pg, "r");
    renderHalf($("#bk-l"), pg, "l");
  }
  $("#book-t").textContent = pg.cover ? "הכריכה" : "דף " + (bk + 1 - (hasCov ? 1 : 0)) + " מתוך " + realPages().length;
  $("#book-prev").style.opacity = bk === 0 ? .35 : 1;
  $("#book-next").style.opacity = bk >= spreadCount() - 1 ? .35 : 1;
}
let flipping = false;
function bookGo(d) {
  const j = bk + d; if (j < 0 || j >= spreadCount() || flipping) return;
  const its = bkItems();
  if (its[bk].cover || its[j].cover) { bk = j; renderBook(); return; }       // מהכריכה לדף הראשון ובחזרה: בלי הפיכת דף
  const sp = $("#spread"), R = $("#bk-r"), L = $("#bk-l"), W = bkDim.W, H = bkDim.H;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { bk = j; renderBook(); return; }
  flipping = true;
  const leaf = document.createElement("div"); leaf.className = "leaf";
  leaf.style.cssText = "width:" + W / 2 + "px;height:" + H + "px;" + (d > 0 ? "left:0;transform-origin:100% 50%" : "right:0;transform-origin:0% 50%");
  const front = (d > 0 ? L : R).cloneNode(true); front.removeAttribute("id");
  front.className = "half face"; front.style.cssText += ";width:100%;height:100%";
  const back = document.createElement("div"); back.className = "backface";
  leaf.appendChild(front); leaf.appendChild(back); sp.appendChild(leaf);
  if (d > 0) { renderHalf(back, its[j], "r", true); renderHalf(L, its[j], "l"); }   // הגב = החצי הימני של הדף הבא, מתחת נחשף החצי השמאלי שלו
  else { renderHalf(back, its[j], "l", true); renderHalf(R, its[j], "r"); }
  const shadeF = document.createElement("i"), shadeB = document.createElement("i");
  shadeF.className = shadeB.className = "shade"; front.appendChild(shadeF); back.appendChild(shadeB);
  const P = "perspective(1800px) rotateY(", dur = 700, sgn = d > 0 ? 1 : -1;
  const anim = leaf.animate([{ transform: P + "0deg)" }, { transform: P + (sgn * 180) + "deg)" }], { duration: dur, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
  shadeF.animate([{ opacity: 0 }, { opacity: .45, offset: .5 }, { opacity: .45 }], { duration: dur, fill: "forwards" });
  shadeB.animate([{ opacity: .45 }, { opacity: .45, offset: .5 }, { opacity: 0 }], { duration: dur, fill: "forwards" });
  let done = false;
  const end = () => { if (done) return; done = true; try { anim.cancel(); } catch (e) {} leaf.remove(); bk = j; renderBook(); flipping = false; };
  anim.onfinish = end; setTimeout(end, dur + 250);   // גיבוי אם הדפדפן מאט אנימציות
}
$("#open-book").addEventListener("click", () => { bk = st.isCover ? 0 : st.cur + (st.coverPg ? 1 : 0); $("#book").hidden = false; renderBook(); });
$("#book-close").addEventListener("click", () => {
  $("#book").hidden = true;
  const its = bkItems();
  if (its[bk] && its[bk].cover) { if (!st.isCover) enterCover(); renderAll(); return; }
  const off = coverNow() ? 1 : 0; leaveCover(false); st.cur = Math.max(0, bk - off); renderAll();
});
$("#book-prev").addEventListener("click", () => bookGo(-1));
$("#book-next").addEventListener("click", () => bookGo(1));
let bx = null;
$("#book-stage").addEventListener("pointerdown", e => { bx = e.clientX; });
$("#book-stage").addEventListener("pointerup", e => {
  if (bx === null) return; const dx = e.clientX - bx; bx = null;
  if (Math.abs(dx) > 50) bookGo(dx > 0 ? 1 : -1);              // גוררים את הדף השמאלי ימינה = הדפים הבאים (ספר עברי)
  else if (Math.abs(dx) < 10) { const t = e.target.closest && e.target.closest(".bk"); if (t) bookGo(t.id === "bk-l" ? 1 : t.id === "bk-r" ? -1 : 0); }
});
document.addEventListener("keydown", e => {
  if ($("#book").hidden) return;
  if (e.key === "ArrowLeft") bookGo(1); else if (e.key === "ArrowRight") bookGo(-1); else if (e.key === "Escape") $("#book-close").click();
});
// מכשיר מסובב לרוחב בעריכה: רק הדף נשאר (ניתן לעריכה). נגיעה ברקע שליד הדף מציגה / מסתירה את הכלים
if (window.matchMedia) {
  const land = matchMedia("(orientation: landscape) and (max-height: 600px)");
  const redraw = () => setTimeout(() => { if ($("#s-preview").classList.contains("active") && st.pages.length) renderPage(); }, 60);
  const onTurn = () => { document.body.classList.remove("chrome", "more"); if (land.matches) closePn(); else if (!pn) { pn = "photos"; applyPn(); } redraw(); };
  if (land.matches) closePn();
  $("#dock-more").addEventListener("click", () => document.body.classList.toggle("more"));
  $("#s-preview > header.top").addEventListener("click", e => { if (e.target.closest("button")) document.body.classList.remove("more"); });
  (land.addEventListener ? land.addEventListener("change", onTurn) : land.addListener(onTurn));
  // נגיעה כפולה ברקע (לא על תמונה או טקסט) מציגה / מסתירה את הכלים
  let lastTap = { t: 0, x: 0, y: 0 };
  $("#s-preview").addEventListener("pointerup", e => {
    if (!land.matches) return;
    const t = e.target;
    if (t.closest(".slot, .ptext, .adjust, button, header, nav, .pager, .strip, .tray, input, select, textarea, .ccap-view")) { lastTap.t = 0; return; }
    const now = Date.now();
    if (now - lastTap.t < 380 && Math.abs(e.clientX - lastTap.x) < 30 && Math.abs(e.clientY - lastTap.y) < 30) {
      lastTap.t = 0; document.body.classList.toggle("chrome"); redraw();
    } else lastTap = { t: now, x: e.clientX, y: e.clientY };
  });
}
let lastW = window.innerWidth;
window.addEventListener("resize", () => { if (window.innerWidth === lastW) return; lastW = window.innerWidth; if (!$("#book").hidden) renderBook(); if ($("#s-preview").classList.contains("active") && st.pages.length) renderPage(); });

/* ---------- גרירת תמונות מהמגש אל הדף, והדף מסתדר לבד ---------- */
const MAX_SLOTS = 26;           // מספר האותיות בשמות האזורים ברשת. בפועל הדף צפוף הרבה לפני זה
const pick = new Set();          // תמונות שסומנו במגש (בחירה מרובה)
let hand = null;                 // תמונה שנבחרה במגש במצב ידני, ממתינה למשבצת
st.manual = false;
function addMany(pi, ids, slot) {
  // כמה תמונות יחד נכנסות לפי הסדר שלהן, בלי קשר למשבצת שנגררו עליה
  ids.forEach((id, k) => addToPage(k === 0 ? pi : st.cur, id, ids.length === 1 ? slot : undefined));
}
function trayIds(id) {      // מה נגרר: כל המסומנות אם התמונה ביניהן, אחרת רק היא
  return pick.size > 1 && pick.has(id) ? pool().map(p => p.id).filter(x => pick.has(x)) : [id];
}
function updatePickUi() {
  $$("#mode-seg button").forEach(b => b.classList.toggle("on", (b.dataset.m === "manual") === !!st.manual));
  const b = $("#add-sel"); b.hidden = pick.size === 0 || st.manual;
  b.textContent = "הוספת " + pick.size + " תמונות לדף";
}
function locate(id) {
  for (let p = 0; p < st.pages.length; p++) { const i = st.pages[p].ids.indexOf(id); if (i >= 0) return { p, i }; }
  return null;
}
/* מוסיף תמונה לדף pi. slot = משבצת מסוימת (אם נגררו עליה), אחרת הדף מתרחב או נפתח דף חדש */
function addToPage(pi, id, slot) {
  const pg = st.pages[pi];
  // אותה תמונה יכולה להופיע בכמה דפים: מחפשים אותה רק בדף הזה, ובדפים אחרים היא נשארת
  const i0 = pg.ids.indexOf(id), old = i0 >= 0 ? { p: pi, i: i0 } : null;
  if (old && old.p === pi && (slot === undefined || slot === old.i)) { st.cur = pi; return; }
  if (pg.free && !st.manual && !pg.cover) { toAuto(pg); toast("הדף סודר מחדש אוטומטית כי המצב הידני כבוי"); }
  if (pg.free) {
    if (old) { st.pages[old.p].ids[old.i] = null; st.pages[old.p].crops[old.i] = null; if (st.pages[old.p].free) st.pages[old.p].free[old.i] = null; }
    pg.ids.push(id); pg.crops.push(null); pg.free.push(null); pg.n = pg.ids.length;
    st.cur = pi; fsel = -1; return;
  }
  if (st.manual && slot === undefined && pg.ids.indexOf(null) < 0) {
    toast(pg.n ? "אין משבצת פנויה בדף. הוסיפו משבצת עם + או בחרו דף אחר" : "בדף אין משבצות. הוסיפו משבצת עם +");
    return;
  }
  if (old) { st.pages[old.p].ids[old.i] = null; st.pages[old.p].crops[old.i] = null; }
  if (slot !== undefined && slot < pg.n) {
    const other = pg.ids[slot];
    pg.ids[slot] = id; pg.crops[slot] = null;
    if (other && old) { st.pages[old.p].ids[old.i] = other; }      // החלפה בין שתי תמונות
    st.cur = pi; return;
  }
  let free = pg.ids.indexOf(null);
  if (free < 0 && !st.manual && pg.n < MAX_SLOTS) { pg.n++; pg.v = 0; pg.smart = true; pg.ids.push(null); pg.crops.push(null); free = pg.n - 1; }
  if (free >= 0) { pg.ids[free] = id; pg.crops[free] = null; st.cur = pi; return; }
  const np = emptyPage(1); np.ids[0] = id;          // הדף מלא: דף חדש אחריו
  st.pages.splice(pi + 1, 0, np); st.cur = pi + 1;
}

function renderTray() {
  const t = $("#tray"); if (!t) return;
  const where = {};
  st.pages.forEach((p, pi) => p.ids.forEach(id => { if (id) where[id] = pi + 1; }));
  [...pick].forEach(id => { if (!pool().some(p => p.id === id)) pick.delete(id); });
  t.innerHTML = "";
  const list = pool();
  list.forEach(p => {
    const b = document.createElement("button");
    b.className = "ph" + (where[p.id] ? " used" : "") + (pick.has(p.id) || hand === p.id ? " pick" : "");
    b.dataset.id = p.id;
    b.setAttribute("aria-label", "תמונה. גררו אל הדף או לחצו להוספה");
    b.innerHTML = '<img alt="" draggable="false">' + (where[p.id] ? '<span class="badge">דף ' + where[p.id] + '</span>' : "");
    b.firstChild.src = p.thumb;
    t.appendChild(b);
  });
  updatePickUi();
}

(function setupDrag() {
  const tray = $("#tray");
  let d = null;
  const clearDrop = () => $$(".drop").forEach(x => x.classList.remove("drop"));
  function target(x, y) {
    const el = document.elementFromPoint(x, y); if (!el) return null;
    const slot = el.closest("#page .slot");
    if (slot) return { pi: st.cur, slot: $$("#page .slot").indexOf(slot), el: slot };
    const pgEl = el.closest("#page");
    if (pgEl) return { pi: st.cur, el: pgEl };
    const sb = el.closest("#strip button:not(.add)");
    if (sb) return { pi: [...$("#strip").children].indexOf(sb), el: sb };
    return null;
  }
  function begin(e) {
    d.on = true;
    d.ids = trayIds(d.id);
    const g = document.createElement("div");
    g.className = "drag-ghost" + (d.ids.length > 1 ? " many" : "");
    g.style.backgroundImage = 'url("' + photoById(d.id).thumb + '")';
    if (d.ids.length > 1) g.dataset.n = d.ids.length;
    document.body.appendChild(g);
    d.ghost = g; move(e);
    if (navigator.vibrate) navigator.vibrate(15);
  }
  function move(e) {
    d.ghost.style.left = e.clientX + "px"; d.ghost.style.top = e.clientY + "px";
    clearDrop();
    const t = target(e.clientX, e.clientY); if (t) t.el.classList.add("drop");
  }
  function end(e, drop) {
    if (!d) return;
    clearTimeout(d.timer);
    if (d.on) {
      const t = drop ? target(e.clientX, e.clientY) : null;
      d.ghost.remove(); clearDrop();
      if (t) { addMany(t.pi, d.ids, t.slot); pick.clear(); renderAll(); }
    } else if (drop && !d.moved) {
      if (st.manual && st.pages[st.cur].free) {        // דף חופשי: התמונה נכנסת מיד
        if (!st.pages[st.cur].ids.includes(d.id)) { addToPage(st.cur, d.id); renderAll(); }
        else toast("התמונה כבר בדף. גררו אותה בדף כדי להזיז");
      } else if (st.manual) {                                 // מצב ידני: בוחרים תמונה ואז משבצת
        hand = hand === d.id ? null : d.id;
        renderTray();
      } else if (d.ctrl) {                             // Ctrl או Shift: סימון כמה תמונות
        if (pick.has(d.id)) pick.delete(d.id); else pick.add(d.id);
        renderTray();
      } else { addToPage(st.cur, d.id); renderAll(); } // לחיצה קצרה: מוסיפים לדף הנוכחי
    }
    d = null;
  }
  tray.addEventListener("pointerdown", e => {
    const b = e.target.closest(".ph"); if (!b || d) return;
    d = { id: Number(b.dataset.id), ctrl: e.ctrlKey || e.metaKey || e.shiftKey, x: e.clientX, y: e.clientY, pt: e.pointerType, on: false, moved: false, pid: e.pointerId };
    if (e.pointerType !== "mouse") d.timer = setTimeout(() => { if (d && !d.moved) begin(e); }, 280);
  });
  window.addEventListener("pointermove", e => {
    if (!d || e.pointerId !== d.pid) return;
    if (!d.on) {
      const far = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (d.pt === "mouse") { if (far > 6) { d.moved = true; begin(e); } }
      else if (far > 8) {
        clearTimeout(d.timer);
        // תנועה בעיקר אנכית = גרירה אל הדף (מתחילה מיד, בלי החזקה). תנועה אופקית = גלילה של המגש
        if (Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x) * 1.1) { d.moved = true; begin(e); }
        else d.moved = true;
      }
      return;
    }
    move(e);
  });
  window.addEventListener("pointerup", e => { if (d && e.pointerId === d.pid) end(e, true); });
  window.addEventListener("pointercancel", e => { if (d && e.pointerId === d.pid) end(e, false); });
  document.addEventListener("touchmove", e => { if (d && d.on) e.preventDefault(); }, { passive: false });
  $("#mode-seg").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const want = b.dataset.m === "manual";
    if (want === !!st.manual) return;
    st.manual = want; hand = null; pick.clear(); fsel = -1;
    if (!st.manual) st.pages.forEach(pg => { if (pg.free && pg.manualFree) toAuto(pg); });
    // במצב ידני הדפים לא מסתדרים לבד: הפריסה הנוכחית נשארת קבועה
    if (st.manual) st.pages.forEach(pg => { pg.smart = false; });
    renderAll();
    toast(st.manual ? "ידני: מוסיפים תמונה מהמגש וגוררים אותה בחופשיות בדף" : "אוטומטי: הדף מסתדר לבד כשמוסיפים תמונות");
  });
  $("#add-sel").addEventListener("click", () => {
    const ids = pool().map(p => p.id).filter(x => pick.has(x));
    if (!ids.length) return;
    addMany(st.cur, ids); pick.clear(); renderAll();
  });
  tray.addEventListener("contextmenu", e => e.preventDefault());
})();

/* ---------- הזזת תמונה בתוך הדף: גוררים תמונה למשבצת אחרת והן מתחלפות ----------
   עכבר: גרירה רגילה. מגע: לחיצה ארוכה ואז גרירה (גרירה רגילה גוללת את המסך).
   תמונה שנמצאת בעריכה: גרירה מזיזה אותה בתוך המשבצת, ולחיצה ארוכה מעבירה אותה למשבצת אחרת. */
(function pageMove() {
  const page = $("#page");
  let g = null;
  const slots = () => $$("#page .slot");
  const clear = () => $$("#page .drop").forEach(x => x.classList.remove("drop"));
  function begin(x, y) {
    g.on = true; adj.dragging = true; adj.ptrs.clear();
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    ghost.style.backgroundImage = 'url("' + photoById(g.id).thumb + '")';
    document.body.appendChild(ghost); g.ghost = ghost; place(x, y);
    g.slot.classList.add("lifted");
    if (navigator.vibrate) navigator.vibrate(15);
  }
  function over(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest("#page .slot"); }
  function place(x, y) {
    g.ghost.style.left = x + "px"; g.ghost.style.top = y + "px";
    clear(); const t = over(x, y); if (t && t !== g.slot) t.classList.add("drop");
  }
  function finish(x, y, drop) {
    clearTimeout(g.timer);
    if (g.on) {
      const t = drop ? over(x, y) : null;
      g.ghost.remove(); clear(); g.slot.classList.remove("lifted");
      adj.noTap = Date.now() + 400; adj.dragging = false;
      if (t && t !== g.slot) {
        const j = slots().indexOf(t), pg = st.pages[st.cur], i = g.i;
        if (j >= 0 && j < pg.n) {
          [pg.ids[i], pg.ids[j]] = [pg.ids[j], pg.ids[i]];
          [pg.crops[i], pg.crops[j]] = [pg.crops[j], pg.crops[i]];
          renderAll();
        }
      }
    }
    g = null;
  }
  page.addEventListener("pointerdown", e => {
    const slot = e.target.closest(".slot");
    if (!slot || slot.classList.contains("empty") || e.target.classList.contains("hdl") || g) return;
    const i = slots().indexOf(slot), pg = st.pages[st.cur];
    if (pg.free || i < 0 || !pg.ids[i]) return;
    g = { i, id: pg.ids[i], x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, far: false, slot, editing: slot.classList.contains("editing"), mouse: e.pointerType === "mouse" };
    g.timer = setTimeout(() => { if (g && !g.on) begin(g.x, g.y); }, 380);
  });
  window.addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.pid) return;
    if (g.on) { place(e.clientX, e.clientY); return; }
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) {
      if (g.mouse && !g.editing) begin(e.clientX, e.clientY);       // עכבר: גרירה מיד
      else { clearTimeout(g.timer); g.far = true; }                 // הזזה לפני שעברה החזקה: גלילה או הזזה בתוך המשבצת
    }
  });
  window.addEventListener("pointerup", e => { if (g && e.pointerId === g.pid) finish(e.clientX, e.clientY, true); });
  window.addEventListener("pointercancel", e => { if (g && e.pointerId === g.pid) finish(e.clientX, e.clientY, false); });
  document.addEventListener("touchmove", e => { if (g && g.on) e.preventDefault(); }, { passive: false });
  page.addEventListener("contextmenu", e => e.preventDefault());
})();

/* ---------- הזזה חופשית: כל תמונה היא אובייקט על הדף ----------
   pg.free[i] = {x, y, w, h, cl, ct, cr, cb}: מלבן התמונה הנראה (שבריות מהדף) וכמה נחתך מכל צד (שבריות מהתמונה).
   פינות = שינוי גודל. אמצע צד = חיתוך. הסדר במערך הוא סדר השכבות. */
let fsel = -1;
const fR = () => { const p = st.pages[st.cur]; return (p && p.ratio) || shp().ratio; };
function fFull(b, ar) { const fw = b.w / (1 - b.cl - b.cr); return { fw, fh: fw * fR() / ar }; }
function freeBox(pg, i, k) {
  const R = fR(), ar = arOf(pg.ids[i]);
  const w = Math.min(0.9, 0.46 + 0.05 * (k % 4), 0.9 * ar / R), hh = w * R / ar;
  return { x: Math.min(1 - w, 0.06 + 0.06 * (k % 5)), y: Math.min(1 - hh, 0.06 + 0.07 * (k % 5)), w, h: hh, cl: 0, ct: 0, cr: 0, cb: 0 };
}
function ensureFree(pg) {
  if (!pg.free) pg.free = [];
  pg.free.length = pg.ids.length;
  let k = 0;
  pg.ids.forEach((id, i) => {
    if (!id) pg.free[i] = null;
    else if (!pg.free[i]) pg.free[i] = freeBox(pg, i, k);
    else { const b = pg.free[i]; b.cl = b.cl || 0; b.ct = b.ct || 0; b.cr = b.cr || 0; b.cb = b.cb || 0; }
    k++;
  });
}
function enterFree() {
  const pg = st.pages[st.cur], geo = pageGeometry(pg);
  pg.free = pg.ids.map((id, i) => {
    const sl = geo.slots[i]; if (!id || !sl) return null;
    return { x: sl.x, y: sl.y, w: sl.w, h: sl.h, cl: sl.src[0], ct: sl.src[1], cr: 1 - sl.src[2], cb: 1 - sl.src[3] };
  });
  pg.smart = false; pg.crops = pg.crops.map(() => null); fsel = -1;
  renderAll();
}
function exitFree() {
  const pg = st.pages[st.cur];
  pg.free = null; pg.smart = !st.manual; pg.v = 0;
  pg.ids = pg.ids.filter(Boolean); pg.n = pg.ids.length; pg.crops = pg.ids.map(() => null); fsel = -1;
  renderAll();
}
function applyFreeEl(el, b) {
  el.style.left = b.x * 100 + "%"; el.style.top = b.y * 100 + "%"; el.style.width = b.w * 100 + "%"; el.style.height = b.h * 100 + "%";
  const im = el.firstChild.firstChild, kx = 1 - b.cl - b.cr, ky = 1 - b.ct - b.cb;
  im.style.left = -b.cl / kx * 100 + "%"; im.style.top = -b.ct / ky * 100 + "%"; im.style.width = 100 / kx + "%"; im.style.height = 100 / ky + "%";
}
function drawFree(page, pg, interactive) {
  ensureFree(pg);
  page.style.display = "block"; page.style.flexDirection = ""; page.style.gridTemplateColumns = ""; page.style.gridTemplateRows = ""; page.style.gridTemplateAreas = "";
  page.classList.remove("tight"); page.classList.add("freepage");
  page.innerHTML = "";
  pg.ids.forEach((id, i) => {
    const b = pg.free[i]; if (!id || !b) return;
    const el = document.createElement("div");
    el.className = "slot free" + (b.lock ? " lock" : "") + (interactive && i === fsel ? " sel" : "");
    el.dataset.i = i; el.style.position = "absolute";
    const clip = document.createElement("div"); clip.className = "fclip";
    const im = document.createElement("img"); im.alt = ""; im.src = photoById(id).thumb;
    clip.appendChild(im); el.appendChild(clip);
    applyFreeEl(el, b);
    if (interactive) {
      if (!b.lock) {                       // חלון הכריכה קבוע: אפשר להזיז ולהגדיל את התמונה בתוכו, לא את החלון
        ["tl", "tr", "bl", "br"].forEach(k => { const e = document.createElement("i"); e.className = "fh"; e.dataset.c = k; el.appendChild(e); });
        ["t", "b", "l", "r"].forEach(k => { const e = document.createElement("i"); e.className = "fs"; e.dataset.s = k; el.appendChild(e); });
        const x = document.createElement("i"); x.className = "fx"; x.setAttribute("aria-label", "הסרת התמונה"); x.textContent = "×"; el.appendChild(x);
      }
      const ed = document.createElement("i"); ed.className = "fe"; ed.setAttribute("aria-label", "עריכת התמונה"); ed.textContent = "✎"; el.appendChild(ed);
    }
    page.appendChild(el);
  });
  if (pg.cover) {
    if (pg.slot && !pg.free.some(b => b && b.lock) && interactive) {       // חלון ריק: לחיצה פותחת בחירת תמונה
      const eb = document.createElement("button"); eb.type = "button"; eb.className = "cv-empty-slot";
      eb.style.cssText = "left:" + pg.slot[0] * 100 + "%;top:" + pg.slot[1] * 100 + "%;width:" + pg.slot[2] * 100 + "%;height:" + pg.slot[3] * 100 + "%";
      eb.textContent = "+ תמונה"; eb.addEventListener("click", coverPhotoPop); page.appendChild(eb);
    }
    if (interactive && pg.sp) {                  // קווי עזר: חזית (שמאל), שדרה (אמצע), אחורה (ימין). לא נשלחים ולא מודפסים
      const gd = document.createElement("div"); gd.className = "cv-guide";
      const sp = pg.sp * 100, L = 50 - sp / 2;
      let h = '<i class="sb" style="left:' + L + '%;width:' + sp + '%"></i><i class="sl" style="left:' + L + '%"></i><i class="sl" style="left:' + (L + sp) + '%"></i>' +
        '';
      if (pg.bl) h += '<i class="bz" style="left:0;top:0;bottom:0;width:' + pg.bl[0] * 100 + '%"></i><i class="bz" style="right:0;top:0;bottom:0;width:' + pg.bl[0] * 100 + '%"></i>' +
        '<i class="bz" style="left:' + pg.bl[0] * 100 + '%;right:' + pg.bl[0] * 100 + '%;top:0;height:' + pg.bl[1] * 100 + '%"></i><i class="bz" style="left:' + pg.bl[0] * 100 + '%;right:' + pg.bl[0] * 100 + '%;bottom:0;height:' + pg.bl[1] * 100 + '%"></i>';
      gd.innerHTML = h; page.appendChild(gd);
    }
    if (pg.bg && pg.bg.under) { const ov = document.createElement("div"); ov.className = "cv-ovl"; ov.style.backgroundImage = "url(" + pg.bg.src + ")"; page.appendChild(ov); }
    return;
  }
  if (!pg.ids.some(Boolean) && pagePristine(pg)) page.innerHTML = '<div class="page-empty" style="position:absolute;inset:0"><span class="pe-t">דף ריק<br><small>לחצו על תמונה במגש למטה כדי להוסיף אותה לדף.<br>אחר כך גררו אותה והגדילו או הקטינו.</small></span></div>';
}
(function freeGestures() {
  const page = $("#page"), ptrs = new Map();
  let g = null;
  const pgNow = () => st.pages[st.cur];
  const elOf = i => $$(".slot.free", page).find(e => Number(e.dataset.i) === i);
  const MIN = 0.07;
  function put(i, b) { const pg = pgNow(); pg.free[i] = b; const el = elOf(i); if (el) applyFreeEl(el, b); }
  /* מקטין או מגדיל את כל התמונה הנראית ב-k, סביב נקודה קבועה (ax, ay הם שבר מהמלבן הנראה) */
  function scaleAbout(b0, k, ax, ay) {
    const kmax = Math.min(ax < 1 ? (1 - b0.x) / (b0.w * (1 - ax)) : Infinity, ax > 0 ? (b0.x + b0.w) / (b0.w * ax) : Infinity,
      ay < 1 ? (1 - b0.y) / (b0.h * (1 - ay)) : Infinity, ay > 0 ? (b0.y + b0.h) / (b0.h * ay) : Infinity);
    k = Math.max(MIN / Math.min(b0.w, b0.h), Math.min(k, kmax));
    const w = b0.w * k, hh = b0.h * k;
    return { ...b0, x: b0.x + b0.w * ax - w * ax, y: b0.y + b0.h * ay - hh * ay, w, h: hh };
  }
  function reindex() {
    const pg = pgNow(), nodes = $$(".slot.free", page); let n = 0;
    pg.ids.forEach((id, i) => { if (id && pg.free[i]) { if (nodes[n]) nodes[n].dataset.i = i; n++; } });
  }
  function select(i) {
    const pg = pgNow();
    $$(".slot.free", page).forEach(e => e.classList.remove("sel"));
    if (i < 0) { fsel = -1; return; }
    const el = elOf(i);
    [pg.ids, pg.crops, pg.free].forEach(a => a.push(a.splice(i, 1)[0]));
    page.appendChild(el); reindex();
    fsel = pg.ids.length - 1; el.classList.add("sel");
  }
  window.freeSelect = select;
  page.addEventListener("pointerdown", e => {
    const pg = pgNow(); if (!pg.free) return;
    const el = e.target.closest(".slot.free");
    if (!el) { select(-1); return; }
    let i = Number(el.dataset.i);
    if (i !== fsel) { select(i); i = fsel; }
    if (e.target.classList.contains("fx") || e.target.classList.contains("fe")) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pr = page.getBoundingClientRect(), b = { ...pg.free[i] }, T = e.target;
    if (b.lock) { if (ptrs.size > 1) return; g = { i, mode: "pan", x: e.clientX, y: e.clientY, b0: b, pr }; try { T.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); return; }
    if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; g = { i, mode: "pinch", d0: Math.hypot(p.x - q.x, p.y - q.y) || 1, b0: b, pr }; }
    else if (T.classList.contains("fh")) g = { i, mode: "corner", c: T.dataset.c, x: e.clientX, y: e.clientY, b0: b, pr };
    else if (T.classList.contains("fs")) g = { i, mode: "side", s: T.dataset.s, x: e.clientX, y: e.clientY, b0: b, pr };
    else g = { i, mode: !$("#fpanel").hidden ? "pan" : "move", x: e.clientX, y: e.clientY, b0: b, pr };
    try { T.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  window.addEventListener("pointermove", e => {
    if (!g || !ptrs.has(e.pointerId)) return;
    const pg = pgNow(); if (!pg.free || !pg.free[g.i]) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b0 = g.b0, i = g.i, dx = (e.clientX - g.x) / g.pr.width, dy = (e.clientY - g.y) / g.pr.height;
    if (g.mode === "pinch" && ptrs.size >= 2) {
      const [p, q] = [...ptrs.values()];
      put(i, scaleAbout(b0, Math.hypot(p.x - q.x, p.y - q.y) / g.d0, 0.5, 0.5));
    } else if (g.mode === "pan") {
      const sw = 1 - b0.cl - b0.cr, sh = 1 - b0.ct - b0.cb;
      const x0 = Math.max(0, Math.min(1 - sw, b0.cl - dx / b0.w * sw)), y0 = Math.max(0, Math.min(1 - sh, b0.ct - dy / b0.h * sh));
      put(i, { ...b0, cl: x0, cr: 1 - x0 - sw, ct: y0, cb: 1 - y0 - sh });
    } else if (g.mode === "move") {
      put(i, { ...b0, x: Math.max(0, Math.min(1 - b0.w, b0.x + dx)), y: Math.max(0, Math.min(1 - b0.h, b0.y + dy)) });
    } else if (g.mode === "corner") {
      const right = g.c[1] === "r", bottom = g.c[0] === "b";
      const kx = (b0.w + (right ? dx : -dx)) / b0.w, ky = (b0.h + (bottom ? dy : -dy)) / b0.h;
      const k = Math.abs(kx - 1) > Math.abs(ky - 1) ? kx : ky;
      put(i, scaleAbout(b0, k, right ? 0 : 1, bottom ? 0 : 1));
    } else if (g.mode === "side") {
      const ar = arOf(pg.ids[i]), F = fFull(b0, ar), b = { ...b0 };
      if (g.s === "l") { b.cl = Math.max(0, Math.min(0.93 - b0.cr, b0.cl + dx / F.fw, b0.cl + 1 / F.fw - 0)); b.cl = Math.max(b.cl, b0.cl - b0.x / F.fw); b.x = b0.x + (b.cl - b0.cl) * F.fw; }
      if (g.s === "r") { b.cr = Math.max(0, Math.min(0.93 - b0.cl, b0.cr - dx / F.fw)); b.cr = Math.max(b.cr, 1 - b0.cl - (1 - b0.x) / F.fw); }
      if (g.s === "t") { b.ct = Math.max(0, Math.min(0.93 - b0.cb, b0.ct + dy / F.fh)); b.ct = Math.max(b.ct, b0.ct - b0.y / F.fh); b.y = b0.y + (b.ct - b0.ct) * F.fh; }
      if (g.s === "b") { b.cb = Math.max(0, Math.min(0.93 - b0.ct, b0.cb - dy / F.fh)); b.cb = Math.max(b.cb, 1 - b0.ct - (1 - b0.y) / F.fh); }
      b.w = F.fw * (1 - b.cl - b.cr); b.h = F.fh * (1 - b.ct - b.cb);
      put(i, b);
    }
  });
  const up = e => {
    if (!ptrs.delete(e.pointerId)) return;
    if (g && ptrs.size === 1 && g.mode === "pinch") { const p = [...ptrs.values()][0], pg = pgNow(); g = { i: g.i, mode: "move", x: p.x, y: p.y, b0: { ...pg.free[g.i] }, pr: page.getBoundingClientRect() }; }
    else if (!ptrs.size) { g = null; queueSave(); }
  };
  window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  page.addEventListener("wheel", e => {
    const pg = pgNow(); if (!pg.free || fsel < 0 || !pg.free[fsel] || pg.free[fsel].lock) return;
    e.preventDefault(); put(fsel, scaleAbout(pg.free[fsel], e.deltaY < 0 ? 1.08 : 1 / 1.08, 0.5, 0.5)); queueSave();
  }, { passive: false });
  page.addEventListener("click", e => {
    if (!e.target.classList.contains("fx") || !e.target.parentNode.classList.contains("slot")) return;
    const pg = pgNow(), i = Number(e.target.parentNode.dataset.i);
    pg.ids.splice(i, 1); pg.crops.splice(i, 1); pg.free.splice(i, 1); pg.n = pg.ids.length; fsel = -1; renderAll();
  });
  $("#to-auto").addEventListener("click", () => { toAuto(pgNow()); fsel = -1; renderAll(); toast("הדף סודר לפי תבנית"); });

  /* חלון עריכה של התמונה הנבחרת, בתוך הדף. לא נוגע בפריסה */
  const panel = $("#fpanel");
  const closePanel = () => { panel.hidden = true; };
  window.closeFreePanel = closePanel;
  /* זום: המסגרת נשארת, והתמונה בתוכה מתקרבת סביב מרכז החלק הנראה. הסרגל מ-1 (כל התמונה) עד פי 4 */
  const srcW = b => 1 - b.cl - b.cr, srcH = b => 1 - b.ct - b.cb;
  function zoomRange(b) { return Math.max(1, srcH(b) / srcW(b)); }
  function syncPanel() {
    const pg = pgNow(), b = pg.free && pg.free[fsel]; if (!b) return;
    const lo = zoomRange(b), z = $("#fp-size");
    z.min = lo; z.max = lo * 4; z.value = 1 / srcW(b);
  }
  function zoomTo(v) {
    const pg = pgNow(), b = pg.free && pg.free[fsel]; if (!b) return;
    const lo = zoomRange(b); v = Math.max(lo, Math.min(lo * 4, v));
    const a = srcH(b) / srcW(b), cx = (b.cl + 1 - b.cr) / 2, cy = (b.ct + 1 - b.cb) / 2;
    const w = 1 / v, hh = w * a;
    const x0 = Math.max(0, Math.min(1 - w, cx - w / 2)), y0 = Math.max(0, Math.min(1 - hh, cy - hh / 2));
    put(fsel, { ...b, cl: x0, cr: 1 - x0 - w, ct: y0, cb: 1 - y0 - hh });
    $("#fp-size").value = v; queueSave();
  }
  page.addEventListener("click", e => {
    if (!e.target.classList.contains("fe") || !e.target.parentNode.classList.contains("slot")) return;
    closePn(); syncPanel(); panel.hidden = false;      // במצב עריכת תמונה לא מציגים לוח אחר (תמונות, רקע, מסגרת)
    if (panel.scrollIntoView) panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  $("#fp-size").addEventListener("input", e => zoomTo(Number(e.target.value)));
  $("#fp-in").addEventListener("click", () => { const b = pgNow().free[fsel]; if (b) zoomTo(1 / srcW(b) * 1.15); });
  $("#fp-out").addEventListener("click", () => { const b = pgNow().free[fsel]; if (b) zoomTo(1 / srcW(b) / 1.15); });
  $("#fp-done").addEventListener("click", closePanel);
  $("#fp-replace").addEventListener("click", () => { if (fsel < 0) return; openSheet(fsel); setSheetMode("pick"); });
  const fpXform = kind => async () => { const id = fsel >= 0 && pgNow().ids[fsel]; if (!id) return; await transformPhoto(id, kind); syncPanel(); panel.hidden = false; };
  $("#fp-rotate").addEventListener("click", fpXform("rot"));
  $("#fp-flip").addEventListener("click", fpXform("flip"));
  $("#fp-reset").addEventListener("click", () => {
    const pg = pgNow(), b = pg.free && pg.free[fsel]; if (!b) return;
    if (b.lock) { pg.free[fsel] = fillBox(pg.slot, pg.ids[fsel], pg.ratio); renderAll(); syncPanel(); panel.hidden = false; queueSave(); return; }
    const F = fFull(b, arOf(pg.ids[fsel])), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let w = Math.min(F.fw, 1), hh = w * fR() / arOf(pg.ids[fsel]);
    if (hh > 1) { hh = 1; w = hh * arOf(pg.ids[fsel]) / fR(); }
    put(fsel, { x: Math.max(0, Math.min(1 - w, cx - w / 2)), y: Math.max(0, Math.min(1 - hh, cy - hh / 2)), w, h: hh, cl: 0, ct: 0, cr: 0, cb: 0 });
    syncPanel(); queueSave();
  });
})();

/* בורר צבע משלנו: סליידר גוון אחד עם תצוגה מקדימה (לבן, שחור ואפורים יש בצבעים הבסיסיים). אפשר לראות מה בוחרים ישר בדף.
   הבורר המובנה של הדפדפן קשה לשימוש בטלפון */
const hslHex = (h, s, l) => { s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }, x = v => Math.round(v * 255).toString(16).padStart(2, "0"); return "#" + x(f(0)) + x(f(8)) + x(f(4)); };
function colorPicker(wheel, onPick) {
  const box = document.createElement("div"); box.className = "cpick"; box.hidden = true;
  box.innerHTML =
    '<label>גוון<input type="range" class="cp-h" min="0" max="360" value="45"></label>' +
    '<input type="hidden" class="cp-s" value="75"><input type="hidden" class="cp-l" value="58">';
  wheel.parentNode.insertAdjacentElement("afterend", box);
  const H = $(".cp-h", box), S = $(".cp-s", box), L = $(".cp-l", box);
  const pick = () => { onPick(hslHex(+H.value, +S.value, +L.value)); };
  H.addEventListener("input", pick);
  const toggle = () => { box.hidden = !box.hidden; if (!box.hidden) { onPick(hslHex(+H.value, +S.value, +L.value)); } };
  wheel.addEventListener("click", toggle);
  wheel.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
}

/* ---------- טקסט ורקע לדף ---------- */
(function textAndBg() {
  const page = $("#page"), pgNow = () => st.pages[st.cur];
  const nodes = () => $$(".ptext", page);
  const cur = () => { const t = pgNow().texts; return t && t[tsel] ? t[tsel] : null; };
  function select(i) { tsel = i; nodes().forEach((n, k) => n.classList.toggle("sel", k === i)); }
  function paint() {                       // מעדכן את הטקסט הנבחר בדף בלי לצייר מחדש
    const t = cur(), n = nodes()[tsel]; if (!t || !n) return;
    n.dataset.size = t.size; n.style.color = t.color; n.style.fontFamily = (FONTS[t.font] || FONTS.heebo).css;
    n.style.fontWeight = t.bold ? 700 : 400; n.style.textAlign = t.align || "center";
    $(".ptx", n).textContent = t.t; fitTexts(page); queueSave();
  }
  function openPanel() {
    const t = cur(); if (!t) return;
    closePn();
    $("#tp-text").value = t.t; $("#tp-font").value = t.font; $("#tp-size").value = t.size;
    $$("#tp-colors button").forEach(b => b.classList.toggle("sel", b.dataset.c === t.color));
    $("#tp-bold").classList.toggle("on", !!t.bold);
    $$("#tp-align button").forEach(b => b.classList.toggle("on", b.dataset.a === (t.align || "center")));
    $("#tpanel").hidden = false;
    if ($("#tpanel").scrollIntoView) $("#tpanel").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  // בניית הלוחות
  $("#tp-font").innerHTML = Object.entries(FONTS).map(([k, f]) => '<option value="' + k + '">' + f.label + "</option>").join("");
  $("#tp-colors").innerHTML = TEXT_COLORS.map(col => '<button data-c="' + col + '" style="background:' + col + '" aria-label="צבע"></button>').join("");
  $("#bg-solid").innerHTML = swatches(BG_SOLID) + '<span class="wheel" id="bg-wheel" role="button" tabindex="0" aria-label="צבע אחר"></span>';
  $("#bg-grad").innerHTML = BG_GRAD.map(g => '<button data-a="' + g[0] + '" data-b="' + g[1] + '" style="background:linear-gradient(180deg,' + g[0] + "," + g[1] + ')" aria-label="מעבר צבעים"></button>').join("");
  $("#text-btn").addEventListener("click", () => {
    const pg = pgNow(); if (!pg.texts) pg.texts = [];
    pg.texts.push({ t: "הטקסט שלכם", x: 0.12, y: 0.08 + 0.1 * (pg.texts.length % 5), size: 8, color: "#3f1440", font: "heebo", bold: false, align: "center" });
    tsel = pg.texts.length - 1; renderAll(); openPanel();
    setTimeout(() => { const el = $("#tp-text"); el.focus(); el.select(); }, 350);
  });
  $("#tp-text").addEventListener("input", e => { const t = cur(); if (t) { t.t = e.target.value || " "; paint(); } });
  $("#tp-font").addEventListener("change", e => { const t = cur(); if (t) { t.font = e.target.value; paint(); } });
  $("#tp-size").addEventListener("input", e => { const t = cur(); if (t) { t.size = Number(e.target.value); paint(); } });
  $("#tp-in").addEventListener("click", () => { const t = cur(); if (t) { t.size = Math.min(30, t.size * 1.12); $("#tp-size").value = t.size; paint(); } });
  $("#tp-out").addEventListener("click", () => { const t = cur(); if (t) { t.size = Math.max(2, t.size / 1.12); $("#tp-size").value = t.size; paint(); } });
  $("#tp-colors").addEventListener("click", e => {
    const b = e.target.closest("button"), t = cur(); if (!b || !t) return;
    t.color = b.dataset.c; $$("#tp-colors button").forEach(x => x.classList.toggle("sel", x === b)); paint();
  });
  $("#tp-bold").addEventListener("click", () => { const t = cur(); if (!t) return; t.bold = !t.bold; $("#tp-bold").classList.toggle("on", t.bold); paint(); });
  $("#tp-align").addEventListener("click", e => {
    const b = e.target.closest("button"), t = cur(); if (!b || !t) return;
    t.align = b.dataset.a; $$("#tp-align button").forEach(x => x.classList.toggle("on", x === b)); paint();
  });
  $("#tp-done").addEventListener("click", () => { $("#tpanel").hidden = true; select(-1); });
  // בחירה, גרירה, מחיקה ועריכה של טקסט בדף
  let g = null;
  page.addEventListener("pointerdown", e => {
    const n = e.target.closest(".ptext");
    if (!n) { if (tsel >= 0) { select(-1); $("#tpanel").hidden = true; } return; }
    const i = nodes().indexOf(n); select(i);
    if (e.target.classList.contains("fx") || e.target.classList.contains("fe")) return;
    const t = pgNow().texts[i], pr = page.getBoundingClientRect();
    g = { i, x: e.clientX, y: e.clientY, x0: t.x, y0: t.y, pr, wf: n.offsetWidth / pr.width, hf: n.offsetHeight / pr.height, pid: e.pointerId };
    try { n.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  window.addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.pid) return;
    const t = pgNow().texts[g.i]; if (!t) return;
    t.x = Math.max(0, Math.min(1 - g.wf, g.x0 + (e.clientX - g.x) / g.pr.width));
    t.y = Math.max(0, Math.min(1 - g.hf, g.y0 + (e.clientY - g.y) / g.pr.height));
    const n = nodes()[g.i]; if (n) { n.style.left = t.x * 100 + "%"; n.style.top = t.y * 100 + "%"; }
  });
  const up = e => { if (g && e.pointerId === g.pid) { g = null; queueSave(); } };
  window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  page.addEventListener("click", e => {
    if (e.target.classList.contains("fx") && e.target.parentNode.classList.contains("ptext")) {
      const i = nodes().indexOf(e.target.parentNode); pgNow().texts.splice(i, 1); tsel = -1; renderAll();
    } else if (e.target.classList.contains("fe") && e.target.parentNode.classList.contains("ptext")) {
      select(nodes().indexOf(e.target.parentNode)); openPanel();
    }
  });
  // רקע
  const setBg = bg => { const pg = pgNow(); pg.bg = bg; paintBg(page, bg); dropEmptyHint(pg); bgUi(); renderStrip(); queueSave(); };
  const bgUi = window.bgUi = () => {
    const bg = pgNow() && pgNow().bg, isT = !!(bg && bg.type === "texture");
    $$("#bg-tex button").forEach(b => b.classList.toggle("sel", isT && b.dataset.n === bg.name));
    const bc = !bg ? "#ffffff" : bg.type === "color" ? String(bg.color).toLowerCase() : "";
    $$("#bg-solid button").forEach(b => b.classList.toggle("sel", b.dataset.c === bc));
    $("#tint-hint").hidden = $("#bg-tint").hidden = !isT;
    $$("#bg-tint button").forEach(b => b.classList.toggle("sel", isT && b.dataset.c === (bg.tint || "#ffffff")));
  };
  $("#bg-tex").innerHTML = TEXTURES.map(t => '<button data-n="' + t[0] + '" style="background-image:url(textures/' + t[1] + '.png)" aria-label="' + t[0] + '"></button>').join("");
  $("#bg-tint").innerHTML = BG_SOLID.map(col => '<button data-c="' + col + '" style="background:' + col + '" aria-label="צבע"></button>').join("");
  $("#bg-tex").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const o = pgNow().bg; setBg({ type: "texture", name: b.dataset.n, tint: (o && o.type === "texture" && o.tint) || "#ffffff" }); });
  $("#bg-tint").addEventListener("click", e => { const b = e.target.closest("button"), o = pgNow().bg; if (b && o && o.type === "texture") setBg({ ...o, tint: b.dataset.c }); });
  // טפטפת: דגימת צבע מנקודה בתמונה שבדף
  $("#bg-solid").appendChild($("#bg-pipette"));
  let pip = false, pipSwallow = false;
  const pipEnd = () => { pip = false; $("#bg-pipette").classList.remove("on"); page.classList.remove("pipetting"); };
  $("#bg-pipette").addEventListener("click", () => {
    if (pip) { pipEnd(); return; }
    if (!pgNow().ids.some(Boolean)) { toast("אין תמונה בדף לדגום ממנה"); return; }
    pip = true; $("#bg-pipette").classList.add("on"); page.classList.add("pipetting"); toast("לחצו על נקודה בתמונה בדף");
  });
  function pipSample(x, y) {
    const hit = n => { const r = n.getBoundingClientRect(), p = (n.parentNode && n.parentNode.getBoundingClientRect) ? n.parentNode.getBoundingClientRect() : r;   // התמונה מנותקת בחיתוך: נחשבת רק החלק הנראה בתוך המסגרת שלה
      return x >= Math.max(r.left, p.left) && x <= Math.min(r.right, p.right) && y >= Math.max(r.top, p.top) && y <= Math.min(r.bottom, p.bottom); };
    const im = [...page.querySelectorAll("img")].reverse().find(n => !n.closest(".cv-ovl") && hit(n));
    if (!im || !im.naturalWidth) return null;
    const r = im.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
    const R = 3, c = document.createElement("canvas"); c.width = c.height = R * 2 + 1;
    const cx = Math.round(fx * im.naturalWidth), cy = Math.round(fy * im.naturalHeight);
    const k = Math.max(1, Math.round(im.naturalWidth / 120));          // ממוצע על חלון קטן, כדי לא לדגום גרגר בודד
    c.getContext("2d").drawImage(im, cx - R * k, cy - R * k, (R * 2 + 1) * k, (R * 2 + 1) * k, 0, 0, R * 2 + 1, R * 2 + 1);
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let r0 = 0, g0 = 0, b0 = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r0 += d[i]; g0 += d[i + 1]; b0 += d[i + 2]; n++; }
    return "#" + [r0, g0, b0].map(v => Math.round(v / n).toString(16).padStart(2, "0")).join("");
  }
  page.addEventListener("pointerdown", e => {
    if (!pip) return;
    e.stopPropagation(); e.preventDefault();
    const col = pipSample(e.clientX, e.clientY);
    if (!col) { toast("לחצו על נקודה בתוך תמונה"); return; }
    pipEnd(); pipSwallow = true; setTimeout(() => { pipSwallow = false; }, 400); setBg({ type: "color", color: col });
  }, true);
  page.addEventListener("click", e => { if (pip || pipSwallow) { e.stopPropagation(); e.preventDefault(); pipSwallow = false; } }, true);
  $("#bg-solid").addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.id !== "bg-pipette") setBg(b.dataset.c === "#ffffff" ? null : { type: "color", color: b.dataset.c }); });
  $("#bg-grad").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setBg({ type: "gradient", color1: b.dataset.a, color2: b.dataset.b }); });
  $("#fr-colors").innerHTML = '<button data-c="" class="none" aria-label="בלי מסגרת">✕</button>' + swatches(FRAME_BASIC) + '<span class="wheel" id="fr-wheel" role="button" tabindex="0" aria-label="צבע אחר"></span>';
  let frScope = "page";
  const selIdx = () => { const pg = pgNow(); if (pg.free) return fsel; return adjLive() && adj.pg === pg && !$("#adjust").hidden ? adj.i : -1; };
  const frCur = () => { const pg = pgNow(), i = frScope === "one" ? selIdx() : -1; return i >= 0 ? frameOf(pg, i) : pg.frame; };
  const rrCur = () => { const pg = pgNow(), i = frScope === "one" ? selIdx() : -1; return (i >= 0 ? radiusOf(pg, i) : pg.round) || 0; };
  const frUi = () => { const f = frCur(); $("#fr-r").value = rrCur();
    $$("#fr-scope button").forEach(x => x.classList.toggle("on", x.dataset.s === frScope));
    $$("#fr-colors button").forEach(x => x.classList.toggle("sel", (x.dataset.c || "") === (f ? f.color : "")));
    if (f) $("#fr-w").value = f.w; };
  const setFrame = f => {
    const pg = pgNow();
    if (frScope === "one") {
      const i = selIdx(); if (i < 0) { toast("לחצו קודם על תמונה בדף"); return; }
      if (!pg.fr) pg.fr = []; pg.fr[i] = f || false;
    } else if (frScope === "all") {
      st.pages.forEach(p => { p.frame = f; p.fr = null; });
    } else { pg.frame = f; pg.fr = null; }
    st.pages.forEach(p => { if (p === pg) paintFrames($("#page"), pg); }); dropEmptyHint(pg);
    if (frScope === "all") renderStripSafe();
    frUi(); queueSave();
  };
  const renderStripSafe = () => { try { renderStrip(); } catch (_) {} };
  $("#fr-scope").addEventListener("click", e => {
    const x = e.target.closest("button"); if (!x) return;
    if (x.dataset.s === "one" && selIdx() < 0) { toast("לחצו קודם על תמונה בדף"); return; }
    frScope = x.dataset.s; frUi();
  });
  $("#fr-colors").addEventListener("click", e => {
    const x = e.target.closest("button"); if (!x) return;
    setFrame(x.dataset.c ? { color: x.dataset.c, w: (frCur() || {}).w || 6 } : null);
  });
  $("#fr-r").addEventListener("input", e => {
    const v = Number(e.target.value), pg = pgNow();
    if (frScope === "one") {
      const i = selIdx(); if (i < 0) { toast("לחצו קודם על תמונה בדף"); return; }
      if (!pg.rr) pg.rr = []; pg.rr[i] = v;
    } else if (frScope === "all") st.pages.forEach(p => { p.round = v; p.rr = null; });
    else { pg.round = v; pg.rr = null; }
    paintFrames($("#page"), pg); dropEmptyHint(pg); if (frScope === "all") renderStripSafe(); queueSave();
  });
  $("#fr-w").addEventListener("input", e => { const f = frCur(); setFrame({ color: f ? f.color : "#ffffff", w: Number(e.target.value) }); });
  colorPicker($("#bg-wheel"), hex => setBg({ type: "color", color: hex }));
  colorPicker($("#fr-wheel"), hex => setFrame({ color: hex, w: (frCur() || {}).w || 6 }));
  $("#fr-btn").addEventListener("click", () => { frScope = selIdx() >= 0 ? "one" : "page"; frUi(); });
  $("#bg-all").addEventListener("click", () => {
    const bg = pgNow().bg ? JSON.parse(JSON.stringify(pgNow().bg)) : null;
    st.pages.forEach(p => { p.bg = bg ? { ...bg } : null; }); renderAll(); toast("הרקע הוחל על כל הדפים");
  });
  $("#bg-done").addEventListener("click", closePn);
  $("#fr-done").addEventListener("click", closePn);
})();

/* ---------- בחירת פריסה לדף ---------- */
function renderVariants(pg) {
  const box = $("#variants"); box.innerHTML = "";
  const list = layoutList(pg.n, st.shape);
  $("#variants-row").hidden = pg.n === 0;
  const a = document.createElement("button");
  a.className = "var auto" + (pg.smart ? " sel" : "");
  a.setAttribute("aria-label", "לפי צורת התמונות, בלי חיתוך");
  a.innerHTML = "<small>לפי צורת התמונות</small>";
  a.addEventListener("click", () => { pg.smart = true; pg.v = 0; pg.crops = Array(pg.n).fill(null); renderAll(); });
  box.appendChild(a);
  list.forEach((L, v) => {
    const b = document.createElement("button");
    b.className = "var" + (!pg.smart && v === (pg.v || 0) ? " sel" : "");
    b.setAttribute("aria-label", "פריסה " + (v + 1));
    const m = document.createElement("span");
    m.style.gridTemplateColumns = L.cols; m.style.gridTemplateRows = L.rows; m.style.gridTemplateAreas = L.areas.join(" ");
    m.style.aspectRatio = String(shp().ratio);
    for (let i = 0; i < pg.n; i++) { const c = document.createElement("i"); c.style.gridArea = AREA[i]; m.appendChild(c); }
    b.appendChild(m);
    b.addEventListener("click", () => { pg.smart = false; pg.v = v; pg.crops = Array(pg.n).fill(null); renderAll(); });
    box.appendChild(b);
  });
}

/* ---------- כל התמונות בדף בשלמות, בלי חיתוך ---------- */
function allFit(pg) {
  const filled = pg.ids.map((id, i) => id ? i : -1).filter(i => i >= 0);
  return filled.length > 0 && filled.every(i => pg.crops[i] && pg.crops[i].fit);
}
function renderFitAll(pg) {
  const b = $("#fit-all");
  b.hidden = !pg.ids.some(Boolean) || !!pg.smart;
  b.textContent = allFit(pg) ? "מילוי המסגרות (עם חיתוך)" : "כל התמונות בשלמות, בלי חיתוך";
}
$("#fit-all").addEventListener("click", () => {
  const pg = st.pages[st.cur], on = !allFit(pg);
  pg.ids.forEach((id, i) => { pg.crops[i] = id && on ? { z: 1, fx: .5, fy: .5, fit: true } : null; });
  renderAll();
});

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

/* לחיצה על משבצת: ידני + תמונה שנבחרה = מניחים אותה כאן. תמונה בדף = פותחים עריכה. משבצת ריקה = בוחרים תמונה */
function slotTap(i) {
  const pg = st.pages[st.cur];
  if (st.manual && hand) { addToPage(st.cur, hand, i); hand = null; renderAll(); return; }
  if (Date.now() < adj.noTap) return;
  st.sheetSlot = i;
  if (pg.ids[i]) {            // עריכת תמונה היא תמיד חופשית: הדף עובר למצב חופשי והתמונה נבחרת
    closePn(); enterFree(); window.freeSelect(i);
  } else openSheet(i);
}
$("#adj-replace").addEventListener("click", () => {
  const i = adj.i; $("#adjust").hidden = true;
  openSheet(i); setSheetMode("pick");
});
$("#adj-remove").addEventListener("click", () => {
  adj.pg.ids[adj.i] = null; adj.pg.crops[adj.i] = null;
  $("#adjust").hidden = true; renderAll();
});

/* ---------- ידיות בארבעת הצדדים: גוררים צד פנימה והתמונה נחתכת רק מהצד הזה. שאר הצדדים והגודל לא משתנים */
function placeHandles() {
  const c = adj.c;
  (adjLive() ? $$(".hdl", adj.box) : []).forEach(el => {
    const k = el.dataset.side;
    if (k === "t") el.style.top = (c.ct || 0) * 100 + "%";
    if (k === "b") el.style.bottom = (c.cb || 0) * 100 + "%";
    if (k === "l") el.style.left = (c.cl || 0) * 100 + "%";
    if (k === "r") el.style.right = (c.cr || 0) * 100 + "%";
  });
}
function bindHandle(el) {
  const KEY = { t: "ct", b: "cb", l: "cl", r: "cr" };
  const OPP = { t: "cb", b: "ct", l: "cr", r: "cl" };
  let h = null;
  el.addEventListener("pointerdown", e => {
    e.stopPropagation(); e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const box = adj.box.getBoundingClientRect();
    h = { side: el.dataset.side, id: e.pointerId, x: e.clientX, y: e.clientY, bw: box.width, bh: box.height, v: adj.c[KEY[el.dataset.side]] || 0 };
  });
  el.addEventListener("pointermove", e => {
    if (!h || e.pointerId !== h.id) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    const d = h.side === "t" ? dy / h.bh : h.side === "b" ? -dy / h.bh : h.side === "l" ? dx / h.bw : -dx / h.bw;
    const k = KEY[h.side], max = 0.9 - (adj.c[OPP[h.side]] || 0);
    adj.c[k] = Math.min(max, Math.max(0, h.v + d)); adj.c.auto = false;
    adjRefresh(); adj.noTap = Date.now() + 350;
  });
  ["pointerup", "pointercancel"].forEach(t => el.addEventListener(t, () => { h = null; adj.noTap = Date.now() + 350; }));
}



/* ---------- סיבוב והיפוך תמונה (חלק מעריכת התמונה). הסיבוב 90° עם כיוון השעון, ההיפוך שיקוף שמאל־ימין ---------- */
async function xformBlob(blob, k, flip, q) {
  if (!k && !flip) return blob;
  const src = await decode(blob);
  try {
    const w = src.width, h = src.height, sc = Math.min(1, Math.sqrt(16e6 / (w * h)));   // מגבלת קנבס בטלפונים
    const sw = Math.max(1, Math.round(w * sc)), sh = Math.max(1, Math.round(h * sc));
    const cv = document.createElement("canvas");
    cv.width = k % 2 ? sh : sw; cv.height = k % 2 ? sw : sh;
    const cx = cv.getContext("2d");
    cx.imageSmoothingQuality = "high";
    cx.translate(cv.width / 2, cv.height / 2); cx.rotate(k * Math.PI / 2);
    if (flip) cx.scale(-1, 1);
    cx.drawImage(src, -sw / 2, -sh / 2, sw, sh);
    const out = await toBlob(cv, q);
    cv.width = cv.height = 1;
    return out;
  } finally { if (src.close) src.close(); }
}
/* k = רבעי סיבוב, flip = משוקפת. תמיד מחושב מהמקור, כך אפשר לבטל בלי לאבד איכות */
async function setXform(p, k, flip) {
  if (!p.blob0) { p.blob0 = p.blob; p.thumbBlob0 = p.thumbBlob; p.ar0 = p.ar; p.rot = 0; p.flip = false; }
  p.blob = await xformBlob(p.blob0, k, flip, 0.9);
  p.thumbBlob = await xformBlob(p.thumbBlob0, k, flip, 0.82);
  URL.revokeObjectURL(p.thumb); p.thumb = URL.createObjectURL(p.thumbBlob);
  p.ar = k % 2 ? 1 / p.ar0 : p.ar0; p.rot = k; p.flip = !!flip;
  savedIds.delete(p.id);            // יישמר מחדש בשמירה הבאה
}
const xCode = p => (p.rot || 0) + (p.flip ? 4 : 0);
/* kind: "rot" או "flip". מחיל על התמונה בכל הדפים שבהם היא מופיעה, ומתאים את המשבצות */
async function transformPhoto(id, kind) {
  const p = photoById(id); if (!p) return;
  busyOn(true);
  try {
    let k = p.rot || 0, f = !!p.flip;
    if (kind === "rot") k = (k + 1) % 4; else { f = !f; k = (4 - k) % 4; }     // שיקוף של התצוגה = שיקוף המקור וסיבוב הפוך
    await setXform(p, k, f);
  } catch (e) { busyOn(false); toast("הפעולה נכשלה"); return; }
  busyOn(false);
  allPages().forEach(pg => pg.ids.forEach((x, i) => {
    if (x !== id) return;
    pg.crops[i] = null;
    if (pg.free && pg.free[i] && pg.free[i].lock) { pg.free[i] = fillBox(pg.slot, id, pg.ratio); return; }
    if (pg.free && pg.free[i]) {
      const b = pg.free[i];
      if (kind === "flip") { pg.free[i] = { ...b, cl: b.cr, cr: b.cl }; return; }
      const R = pg.ratio || fR(), ar = arOf(id), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      let w = Math.min(b.h / R, 0.95), hh = w * R / ar;           // הגובה הישן (בפיקסלים) הופך לרוחב החדש. R = רוחב הדף לחלק לגובהו
      if (hh > 0.95) { hh = 0.95; w = hh * ar / R; }
      pg.free[i] = { x: Math.max(0, Math.min(1 - w, cx - w / 2)), y: Math.max(0, Math.min(1 - hh, cy - hh / 2)), w, h: hh, cl: 0, ct: 0, cr: 0, cb: 0 };
    }
  }));
  renderGrid(); renderAll();
}
const busyOn = on => { const b = $("#busy"); if (b) { $("#busy-n").textContent = ""; b.hidden = !on; } };
$("#sheet-rotate").addEventListener("click", async () => {
  const id = st.pages[st.cur].ids[st.sheetSlot]; if (!id) return;
  await transformPhoto(id, "rot");
  $("#sheet-one").src = photoById(id).thumb;
});
$("#adj-rotate").addEventListener("click", async () => {
  if (!adjLive()) return;
  const i = adj.i, id = adj.pg.ids[i]; if (!id) return;
  $("#adjust").hidden = true; adj.box = null;
  await transformPhoto(id, "rot");
  st.sheetSlot = i; openAdjust();
});

/* ---------- ביטול הפעולה האחרונה ---------- */
const hist = { stack: [], head: null };
const histKey = () => JSON.stringify({ p: st.pages, m: !!st.manual, r: Object.fromEntries(st.photos.filter(x => xCode(x)).map(x => [x.id, xCode(x)])) });
function histReset() { hist.stack = []; hist.head = st.pages.length ? { k: histKey(), c: st.cur } : null; }
function histCheck() {
  if (!st.pages.length) return;
  const k = histKey();
  if (!hist.head) { hist.head = { k, c: st.cur }; return; }
  if (k !== hist.head.k) { hist.stack.push(hist.head); if (hist.stack.length > 60) hist.stack.shift(); hist.head = { k, c: st.cur }; }
  else hist.head.c = st.cur;
}
// לפני כל נגיעה במסך העריכה: משווים למצב הקודם, וכך כל שינוי נשמר כצעד אחד לביטול
document.addEventListener("pointerdown", () => { if ($("#s-preview").classList.contains("active")) histCheck(); }, true);
async function undoLast() {
  histCheck();
  const prev = hist.stack.pop();
  if (!prev) { toast("אין מה לבטל"); return; }
  const o = JSON.parse(prev.k);
  st.pages = o.p; st.manual = !!o.m; st.cur = Math.max(0, Math.min(prev.c, o.p.length - 1));
  for (const p of st.photos) { const want = o.r[p.id] || 0; if (xCode(p) !== want) { try { await setXform(p, want % 4, want >= 4); } catch (e) {} } }
  hist.head = { k: histKey(), c: st.cur };
  closeSheet(); $("#adjust").hidden = true; fsel = -1; tsel = -1;
  renderGrid(); renderAll(); updatePickUi();
  toast("הפעולה האחרונה בוטלה");
}
$("#undo-btn").addEventListener("click", undoLast);

/* מספר גרסה קטן במסך הפתיחה, כדי שאפשר יהיה לוודא איזו גרסה נטענה בטלפון */
function showVer() {
  if (!window.caches) return;
  caches.keys().then(ks => {
    const k = ks.filter(x => /^ra-mobile-\d+$/.test(x)).sort((a, b) => parseInt(b.slice(10)) - parseInt(a.slice(10)))[0];
    if (k) $("#ver").textContent = "גרסה " + k.slice(10);
  });
}
showVer();
if (navigator.serviceWorker) navigator.serviceWorker.ready.then(() => setTimeout(showVer, 800));
