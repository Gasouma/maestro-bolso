// Maestro de bolso: guarda a página para abrir rápido e sem rede; os dados do GitHub sempre vêm da rede.
const CACHE = "bolso-3ab1ed473e";
const CASCA = ["./", "index.html", "app.css", "app.js", "temas.css", "maestro-temas.js", "manifest.webmanifest", "icone-192.png", "icone-512.png", "icone-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
