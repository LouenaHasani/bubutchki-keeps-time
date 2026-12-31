/* The page with one recipe: what to buy, what is probably there, how it goes. Everything can be ticked off, and the ticks
   stay on this phone. Without a recipe in the link it shows the list of all of them */
(() => {
"use strict";
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const KEY = "bubutchki-recipe", list = (l, f) => l.map(f).join("");
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
const which = () => { let id = ""; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {} return Dinners.LIST.find(x => x.id === id) || null; };
let timer = null, lock = null, pdf = null;
function toast(t) { const el = $("toast"); el.innerHTML = "<span>" + esc(t) + "</span>"; el.classList.add("on"); clearTimeout(timer); timer = setTimeout(() => el.classList.remove("on"), 5000); }
const box = (x, k, t) => '<label class="tick"><input type="checkbox" value="' + esc(k + t) + '"' + ((load()[x.id] || []).includes(k + t) ? " checked" : "") + "><span>" + esc(t) + "</span></label>";

function draw() {
  const x = which();
  pdf = null;
  document.title = x ? x.n : "What's for dinner";
  $("title").textContent = x ? x.n : "What's for dinner";
  $("lead").textContent = x ? "For two, in " + x.m + " minutes" : "Everything for two, in half an hour or less";
  if (!x) {
    $("view").innerHTML = '<div class="wrap">' + list(Object.entries(Dinners.KINDS), ([k, t]) => '<h2 class="sec">' + esc(t) + '</h2><ul class="items">' + list(Dinners.LIST.filter(y => y.k === k), y => '<li class="item"><h3><a href="#' + y.id + '">' + esc(y.n) + '</a></h3><p class="hint">' + y.m + " minutes. " + esc(y.s) + "</p></li>") + "</ul>") + "</div>";
    return;
  }
  $("view").innerHTML = '<div class="wrap"><section class="card"><h2>What to buy</h2>' + list(Object.entries(Dinners.PARTS).filter(([k]) => x[k].length), ([k, t]) => "<h3>" + esc(t) + "</h3>" + list(x[k], y => box(x, "", y))) + '</section><section class="card"><h2>Probably at home already</h2>' + list([...x.home, "salt", "pepper"], y => box(x, "h:", y)) + '</section><section class="card key"><h2>How it goes</h2><ol class="cook">' + list(x.do, (s, i) => '<li><label class="tick"><input type="checkbox" value="s:' + i + '"' + ((load()[x.id] || []).includes("s:" + i) ? " checked" : "") + "><i></i><span>" + esc(s) + "</span></label></li>") + '</ol><p class="hint" style="margin-top:14px">A spoon is a tablespoon.</p>' + ("wakeLock" in navigator ? '<button type="button" class="swit" role="switch" aria-checked="false" id="light">Keep the screen on while I cook<i></i></button>' : "") + '</section><div class="acts"><button type="button" class="btn soft" id="pdf">Save it as a PDF</button><button type="button" class="btn soft" id="copy">Copy the shopping list</button><button type="button" class="btn soft" id="clear">Take out all the ticks</button></div></div>';
  Pdf.file(x, {lead: "Dinner for two, " + x.m + " minutes", link: location.href, parts: Dinners.PARTS}).then(f => { pdf = f; }).catch(() => {});
}
async function awake(on) {
  try { if (on && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } else if (!on && lock) await lock.release(); } catch (e) { return false; }
  return true;
}
document.addEventListener("change", e => {
  const x = which(), v = e.target.value; if (!x || e.target.type !== "checkbox") return;
  const all = load(), l = new Set(all[x.id] || []); if (e.target.checked) l.add(v); else l.delete(v); all[x.id] = [...l]; keep(all);
});
document.addEventListener("click", async e => {
  const b = e.target.closest("button"), x = which(); if (!b || !x) return;
  if (b.id === "light") { const on = b.getAttribute("aria-checked") !== "true", ok = await awake(on); b.setAttribute("aria-checked", String(on && ok)); if (on && !ok) toast("This phone doesn't allow it right now."); }
  if (b.id === "clear") { const all = load(); delete all[x.id]; keep(all); draw(); $("title").focus(); window.scrollTo(0, 0); }
  if (b.id === "copy") { try { await navigator.clipboard.writeText(x.n + "\n\n" + Object.keys(Dinners.PARTS).flatMap(k => x[k]).map(t => "- " + t).join("\n")); toast("Copied."); } catch (err) { toast("Copying doesn't work here."); } }
  if (b.id === "pdf") { if (!pdf) return toast("One moment, then tap again."); const r = await Pdf.give(pdf); toast({sent: "Done.", saved: "The document is saved.", again: "Tap once more."}[r] || "Fine, not now."); }
});
document.addEventListener("visibilitychange", () => { const b = $("light"); if (!document.hidden && b && b.getAttribute("aria-checked") === "true") awake(true); });
addEventListener("hashchange", () => { draw(); window.scrollTo(0, 0); $("title").focus({preventScroll: true}); });
draw();
})();
