/* Writes a recipe as a PDF, right on the phone: one page with the shopping list on the left and the steps on the right.
   Nothing is sent anywhere for it. Pdf.recipe(dish, files, {lead, link, parts}) gives back the bytes of the file.
   files: the three fonts/pdf-*.ttf and icons/dinner.jpg as Uint8Array. The headings, lists and paragraphs are marked in the
   file, so a screen reader can read it in the right order. */
(function (root) {
"use strict";
/* how wide each letter is, from sign 32 to 255, in thousandths of the size. Made from the fonts with fontTools */
const WIDE = {
  text: "280,281,301,655,594,927,705,160,300,300,433,602,205,368,205,377,648,402,549,574,614,583,598,510,615,598,205,205,553,602,553,520,780,626,619,656,673,567,548,710,690,414,510,627,539,820,689,727,601,753,618,596,558,690,589,840,623,595,607,315,377,315,552,396,268,526,566,500,564,539,311,560,546,278,254,490,239,841,546,552,566,576,340,471,324,536,441,654,461,429,460,319,233,319,555,280,664,280,280,280,280,696,280,280,280,280,280,280,280,280,280,280,280,235,235,398,398,438,480,280,280,280,280,280,280,280,280,280,280,281,500,586,580,595,233,530,425,798,371,562,602,348,798,382,352,579,382,383,268,555,508,235,291,256,381,562,826,812,868,520,626,626,626,626,626,626,998,656,567,567,567,567,414,414,414,414,712,689,727,727,727,727,727,528,727,690,690,690,690,595,576,597,526,526,526,526,526,526,874,500,539,539,539,539,278,278,278,278,567,546,552,552,552,552,552,602,552,536,536,536,536,429,566,429",
  bold: "320,283,410,783,619,977,702,222,366,366,434,618,243,374,243,442,652,448,586,605,626,612,632,543,625,561,243,243,573,618,573,614,754,690,639,673,686,580,544,719,679,458,560,659,537,842,700,764,626,781,654,619,617,663,656,883,699,687,621,333,442,333,589,430,314,553,596,520,596,566,367,597,572,315,259,567,314,886,572,573,596,601,372,534,379,570,526,723,533,518,516,370,234,370,533,320,673,320,320,320,320,803,320,320,320,320,320,320,320,320,320,320,320,277,277,498,498,438,508,320,320,320,320,320,320,320,320,320,320,283,520,617,596,687,216,578,452,798,395,669,618,350,798,405,404,618,407,413,314,591,515,301,321,291,409,669,853,856,959,614,690,690,690,690,690,690,1016,673,580,580,580,580,458,458,458,458,773,700,764,764,764,764,764,539,763,663,663,663,663,687,615,621,553,553,553,553,553,553,883,520,566,566,566,566,301,301,301,301,589,572,573,573,573,573,573,594,573,570,570,570,570,518,596,518",
  title: "241,242,378,730,450,794,702,189,364,364,477,506,224,411,217,498,572,383,577,572,549,501,526,533,547,526,225,218,560,452,560,481,839,709,619,643,667,610,619,715,662,232,536,595,565,814,683,725,597,792,611,546,648,688,727,953,691,638,590,330,500,330,496,783,410,563,563,505,565,537,405,552,554,242,236,504,301,803,563,559,552,551,423,458,411,560,564,746,523,559,540,361,206,361,555,241,575,241,241,241,241,739,241,241,241,241,241,241,241,241,241,241,241,202,199,397,396,291,547,241,241,241,241,241,241,241,241,241,241,243,412,640,642,642,204,531,462,658,422,616,498,0,658,525,363,478,431,433,496,570,545,207,308,305,416,610,745,762,772,475,709,709,709,709,709,709,1088,643,610,610,610,610,232,232,232,232,748,683,725,725,725,725,725,474,740,688,688,688,688,638,602,587,563,563,563,563,563,563,859,496,537,537,537,537,225,225,225,225,569,563,559,559,559,559,559,467,559,560,560,560,560,559,549,559"
};
for (const k of Object.keys(WIDE)) WIDE[k] = WIDE[k].split(",").map(Number);
const FACE = {text: ["AtkinsonHyperlegible-Regular", 950, -290, 668, "-58 -192 960 867", 80], bold: ["AtkinsonHyperlegible-Bold", 950, -290, 668, "-70 -203 994 885", 130], title: ["Fredoka-SemiBold", 974, -236, 700, "-116 -232 1063 986", 120]};
/* the alphabet of the file (WinAnsi). What it doesn't know becomes a question mark */
const EXTRA = {"\u20ac": 128, "\u2026": 133, "\u2018": 145, "\u2019": 146, "\u201c": 147, "\u201d": 148, "\u2022": 149, "\u2013": 150, "\u00a0": 32};
const code = c => EXTRA[c] || (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63);
const latin = s => String.fromCharCode(...[...String(s)].map(code));
const str = s => "(" + latin(s).replace(/[\\()]/g, "\\$&") + ")";
const wide = (font, size, s) => [...latin(s)].reduce((w, c) => w + (WIDE[font][c.charCodeAt(0) - 32] || 0), 0) * size / 1000;
function wrap(font, size, s, max) {
  const out = [];
  for (const w of String(s).replace(/(\d) (?=(?:g|ml|°C|minutes?|spoons?|teaspoons?|litres?|centimetres?)\b|°C)/g, "$1\u00a0").split(/ +/)) { const l = out[out.length - 1], t = l === undefined ? w : l + " " + w; if (l !== undefined && wide(font, size, t) <= max) out[out.length - 1] = t; else out.push(w); }
  return out;
}
const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
const f = v => +v.toFixed(2);

function recipe(x, files, o) {
  const W = 595.28, H = 841.89, INK = "#1c1926", DIM = "#534e61", ROSE = "#a3264a", GOLD = "#f2c14e", LOW = 46;
  const pages = [], tree = [];                                         // tree: what a screen reader goes through
  const page = i => { while (pages.length <= i) pages.push({s: [], marks: [], links: []}); return pages[i]; };
  /* decoration is left out when it is read aloud, everything else has a place in the tree */
  const art = (p, s) => page(p).s.push("/Artifact BMC " + s + " EMC");
  const box = (p, x0, y, w, h, c) => art(p, rgb(c) + " rg " + f(x0) + " " + f(H - y - h) + " " + f(w) + " " + f(h) + " re f");
  function say(node, p, font, size, c, x0, y, lines, lead) {
    const P = page(p), id = P.marks.length; P.marks.push(node); node.kids.push([p, id]);
    P.s.push("/" + node.tag + " <</MCID " + id + ">> BDC BT /" + font + " " + size + " Tf " + rgb(c) + " rg " + f(lead) + " TL 1 0 0 1 " + f(x0) + " " + f(H - y) + " Tm " + lines.map((l, i) => (i ? "T* " : "") + str(i < lines.length - 1 ? l + " " : l) + " Tj").join(" ") + " ET EMC");
  }
  const node = (tag, up) => { const n = {tag, kids: [], up}; (up ? up.kids : tree).push(n); return n; };

  /* the head: his desk and the wall behind it, as in the app */
  const top = 150, desk = top * 376 / 420;
  box(0, 0, 0, W, desk + 1, "#2c5876"); box(0, 0, desk, W, 5, "#d0925f"); box(0, 0, top * 387 / 420, W, top - top * 387 / 420 + 0.6, "#a9683c");
  art(0, "q " + top + " 0 0 " + top + " " + f(W - top - 22) + " " + f(H - top) + " cm /Pic Do Q");
  let size = 27, lines; do { size--; lines = wrap("title", size, x.n, W - top - 22 - 40 - 12); } while (lines.length > 3 && size > 18);
  const y0 = 24 + size * 0.8 + (3 - lines.length) * size * 0.45;
  say(node("H1"), 0, "title", size, "#ffffff", 40, y0, lines, size * 1.12);
  say(node("P"), 0, "bold", 13, GOLD, 40, y0 + (lines.length - 1) * size * 1.12 + 21, [o.lead], 16);

  /* left: what to buy */
  const L = {p: 0, y: top + 38}, lx = 40, lw = 196;
  const room = (at, h, next) => { if (at.y + h > H - LOW) { at.p++; at.y = next; } };
  say(node("H2"), 0, "title", 20, ROSE, lx, L.y, ["What to buy"], 22); L.y += 8;
  for (const [k, name] of Object.entries(o.parts)) {
    if (!(x[k] || []).length) continue;
    room(L, 48, 60); L.y += 20;
    say(node("H3"), L.p, "bold", 11.5, DIM, lx, L.y, [name], 14); L.y += 6;
    const list = node("L");
    for (const t of x[k]) {
      const l = wrap("text", 13.5, t, lw - 22); room(L, l.length * 16.5 + 4, 60); L.y += 17;
      art(L.p, rgb(DIM) + " RG 1.1 w " + f(lx + 0.6) + " " + f(H - L.y - 1) + " 10.8 10.8 re S");
      say(node("LBody", node("LI", list)), L.p, "text", 13.5, INK, lx + 21, L.y, l, 16.5); L.y += (l.length - 1) * 16.5 + 4;
    }
  }
  const home = wrap("text", 13.5, [...x.home, "salt", "pepper"].join(", "), lw);
  room(L, 44 + home.length * 16.5, 60); L.y += 28;
  say(node("H3"), L.p, "bold", 11.5, DIM, lx, L.y, ["Probably at home already"], 14); L.y += 17;
  say(node("P"), L.p, "text", 13.5, INK, lx, L.y, home, 16.5);

  /* right: how it goes */
  const R = {p: 0, y: top + 38}, rx = 264, rw = W - rx - 34;
  say(node("H2"), 0, "title", 20, ROSE, rx, R.y, ["How it goes"], 22); R.y += 29;
  const steps = node("L");
  x.do.forEach((s, i) => {
    const l = wrap("text", 14, s, rw - 34); room(R, l.length * 18.8, 60);
    const cx = rx + 11, cy = H - R.y + 4.7, r = 11.5, k = r * 0.5523, no = String(i + 1);
    art(R.p, rgb(INK) + " rg " + f(cx + r) + " " + f(cy) + " m " + [[r, k, k, r, 0, r], [-k, r, -r, k, -r, 0], [-r, -k, -k, -r, 0, -r], [k, -r, r, -k, r, 0]].map(c => c.map((v, j) => f((j % 2 ? cy : cx) + v)).join(" ") + " c").join(" ") + " f");
    const li = node("LI", steps);
    say(node("Lbl", li), R.p, "bold", 13, "#ffffff", cx - wide("bold", 13, no) / 2, R.y, [no], 15);
    say(node("LBody", li), R.p, "text", 14, INK, rx + 34, R.y, l, 18.8); R.y += l.length * 18.8 + 11;
  });

  /* below */
  const end = Math.max(L.p, R.p), foot = H - 26;
  say(node("P"), end, "text", 10, DIM, 40, foot, ["A spoon is a tablespoon."], 12);
  if (o.link) {
    const t = "Open it on a phone, with boxes to tick", w = wide("bold", 10, t), x0 = W - 40 - w;
    say(node("P"), end, "bold", 10, ROSE, x0, foot, [t], 12); art(end, rgb(ROSE) + " rg " + f(x0) + " " + f(H - foot - 2.4) + " " + f(w) + " 0.8 re f");
    page(end).links.push([x0 - 4, H - foot - 6, x0 + w + 4, H - foot + 12, o.link]);
  }

  /* ── the file itself ── */
  const objs = [], add = body => { objs.push(body); return objs.length; }, ref = n => n + " 0 R";
  const stream = (dict, data) => ({dict: dict + " /Length " + data.length, data});
  const catalog = add(null), kids = add(null), rootNode = add(null), parents = add(null);
  const fonts = Object.keys(FACE).map(k => {
    const [name, up, down, cap, bbox, stem] = FACE[k], file = add(stream("/Length1 " + files[k].length, files[k]));
    const d = add("<</Type /FontDescriptor /FontName /BUBUTC+" + name + " /Flags 32 /FontBBox [" + bbox + "] /ItalicAngle 0 /Ascent " + up + " /Descent " + down + " /CapHeight " + cap + " /StemV " + stem + " /FontFile2 " + ref(file) + ">>");
    return "/" + k + " " + ref(add("<</Type /Font /Subtype /TrueType /BaseFont /BUBUTC+" + name + " /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [" + WIDE[k].join(" ") + "] /FontDescriptor " + ref(d) + ">>"));
  }).join(" ");
  const pic = add(stream("/Type /XObject /Subtype /Image /Width 420 /Height 420 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode", files.pic));
  const ids = pages.map((p, i) => {
    const c = add(stream("", p.s.join("\n"))), a = p.links.map(([x1, y1, x2, y2, u]) => ref(add("<</Type /Annot /Subtype /Link /Rect [" + [x1, y1, x2, y2].map(f).join(" ") + "] /Border [0 0 0] /Contents (Open the recipe) /A <</S /URI /URI " + str(u) + ">>>>")));
    return add("<</Type /Page /Parent " + ref(kids) + " /MediaBox [0 0 " + W + " " + H + "] /Resources <</Font <<" + fonts + ">> /XObject <</Pic " + ref(pic) + ">>>> /Contents " + ref(c) + " /StructParents " + i + " /Tabs /S" + (a.length ? " /Annots [" + a.join(" ") + "]" : "") + ">>");
  });
  const doc = add(null);
  const grow = (n, up) => { n.id = add(null); const k = n.kids.map(c => Array.isArray(c) ? "<</Type /MCR /Pg " + ref(ids[c[0]]) + " /MCID " + c[1] + ">>" : ref(grow(c, n.id))); objs[n.id - 1] = "<</Type /StructElem /S /" + n.tag + " /P " + ref(up) + " /K [" + k.join(" ") + "]>>"; return n.id; };
  objs[doc - 1] = "<</Type /StructElem /S /Document /P " + ref(rootNode) + " /K [" + tree.map(n => ref(grow(n, doc))).join(" ") + "]>>";
  objs[rootNode - 1] = "<</Type /StructTreeRoot /K " + ref(doc) + " /ParentTree " + ref(parents) + " /ParentTreeNextKey " + pages.length + ">>";
  objs[parents - 1] = "<</Nums [" + pages.map((p, i) => i + " [" + p.marks.map(n => ref(n.id)).join(" ") + "]").join(" ") + "]>>";
  objs[kids - 1] = "<</Type /Pages /Kids [" + ids.map(ref).join(" ") + "] /Count " + ids.length + ">>";
  objs[catalog - 1] = "<</Type /Catalog /Pages " + ref(kids) + " /Lang (en-GB) /MarkInfo <</Marked true>> /StructTreeRoot " + ref(rootNode) + " /ViewerPreferences <</DisplayDocTitle true>>>>";
  const info = add("<</Title " + str(x.n) + " /Subject " + str(o.lead) + " /Creator (Bubutchki Keeps Time)>>");

  const out = [], at = []; let len = 0;
  const put = d => { const b = typeof d === "string" ? Uint8Array.from(d, c => c.charCodeAt(0) & 255) : d; out.push(b); len += b.length; };
  put("%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n");
  objs.forEach((b, i) => { at.push(len); put((i + 1) + " 0 obj\n"); if (typeof b === "string") put(b); else { put("<<" + b.dict + ">>\nstream\n"); put(b.data); put("\nendstream"); } put("\nendobj\n"); });
  const xref = len;
  put("xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + at.map(a => String(a).padStart(10, "0") + " 00000 n \n").join("") + "trailer\n<</Size " + (objs.length + 1) + " /Root " + ref(catalog) + " /Info " + ref(info) + ">>\nstartxref\n" + xref + "\n%%EOF\n");
  const all = new Uint8Array(len); let i = 0; for (const b of out) { all.set(b, i); i += b.length; }
  return Object.assign(all, {pages: pages.length});
}
const FILES = {text: "fonts/pdf-text.ttf", bold: "fonts/pdf-bold.ttf", title: "fonts/pdf-title.ttf", pic: "icons/dinner.jpg"};
/* the same as a file with a name. The parts are loaded once and stay */
let parts = null;
const load = () => parts || (parts = Promise.all(Object.entries(FILES).map(async ([k, u]) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return [k, new Uint8Array(await r.arrayBuffer())]; })).then(Object.fromEntries).catch(e => { parts = null; throw e; }));
const called = x => x.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
async function file(x, o) { return new File([recipe(x, await load(), o)], called(x) + ".pdf", {type: "application/pdf"}); }
/* on a phone the window to send or keep it opens, on a computer it is saved. Gives back "sent", "saved", "stopped" or "again"
   (the phone wants one more tap, because the file wasn't ready in time) */
async function give(doc) {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({files: [doc]})) {
    try { await navigator.share({files: [doc]}); return "sent"; }
    catch (e) { if (e && e.name === "AbortError") return "stopped"; if (e && e.name === "NotAllowedError") return "again"; }
  }
  const u = URL.createObjectURL(doc), a = document.createElement("a");
  a.href = u; a.download = doc.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  return "saved";
}
const Pdf = {recipe, file, give, called, FILES, wide, wrap};
if (typeof module !== "undefined" && module.exports) module.exports = Pdf; else root.Pdf = Pdf;
})(typeof self !== "undefined" ? self : this);
