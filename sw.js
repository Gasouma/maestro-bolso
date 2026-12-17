// Maestro de bolso: busca sempre a versão mais nova e guarda uma cópia para abrir sem internet.
const CACHE = "bolso-c43988e866";
const CASCA = ["./", "index.html", "app.css", "app.js", "temas.css", "maestro-temas.js", "maestro-efeitos.js", "efeitos.js", "efeitos.css", "manifest.webmanifest", "icone-192.png", "icone-512.png", "icone-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // rede primeiro (sempre a versão mais nova); sem internet, a cópia guardada
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const projeto = e.notification.data?.projeto;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cs => {
    const c = cs[0];
    if (c) { c.postMessage({projeto}); return c.focus(); }
    return self.clients.openWindow("./" + (projeto ? "?p=" + encodeURIComponent(projeto) : ""));
  }));
});
