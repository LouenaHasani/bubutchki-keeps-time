/* Keeps Bubutchki Keeps Time working without internet.
   Change VERSION whenever you change a file, here and in app.js. Then phones load all files again in the background, and the
   app shows a small card with "Show it". Until then they stay with the old version as a whole, so old and new never mix. */
const VERSION = "bkt-2026-12-31b";
const FILES = [
  "./", "./index.html", "./styles.css", "./plan.js", "./words.js", "./dinners.js", "./pdf.js", "./feel.js", "./store.js", "./tell.js", "./app.js", "./recipe.html", "./recipe.js",
  "./manifest.webmanifest", "./purr.mp3",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png", "./icons/qr.svg", "./icons/dinner.jpg",
  "./fonts/atkinson-hyperlegible-latin-400-normal.woff2", "./fonts/atkinson-hyperlegible-latin-700-normal.woff2", "./fonts/fredoka-latin-600-normal.woff2",
  "./fonts/pdf-text.ttf", "./fonts/pdf-bold.ttf", "./fonts/pdf-title.ttf"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting()));
});
// only its own old copies: the other Bubutchki apps are on the same website and keep theirs there too
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("bkt-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* first the copy on the phone, so he opens at once, also in a tunnel. What is missing comes from the internet */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === "navigate" ? new URL(req.url).pathname.endsWith("/recipe.html") ? "./recipe.html" : "./index.html" : req;
  e.respondWith(caches.open(VERSION).then(c => c.match(key, {ignoreSearch: true})).then(hit => hit || fetch(req)));
});
