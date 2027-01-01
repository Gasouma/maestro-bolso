// Maestro de bolso: busca sempre a versão mais nova e guarda uma cópia para abrir sem internet.
const CACHE = "bolso-42264189f0";
const CASCA = ["./", "index.html", "app.css", "app.js", "temas.css", "maestro-temas.js", "maestro-efeitos.js", "efeitos.js", "efeitos.css", "voz-leve.js", "manifest.webmanifest", "icone-192.png", "icone-512.png", "icone-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA.map(f => new Request(f, {cache: "reload"}))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith("maestro-voz-leve")).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.endsWith("/versao.json")) return;   // conferir a versão nunca usa a cópia guardada
  // rede primeiro (sempre a versão mais nova); sem internet, a cópia guardada.
  // "no-cache": confere com o servidor em vez de usar a cópia de até 10 min que o GitHub Pages deixa no navegador
  e.respondWith(fetch(u.href, {cache: "no-cache", credentials: "same-origin"}).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {}, projeto = d.projeto;
  // "Limite liberado": abre o Maestro de bolso na janela com o botão Continuar (ele copia o texto e abre o chat)
  const abrir = d.limite ? "./?limite=1" : "./" + (projeto ? "?p=" + encodeURIComponent(projeto) : "");
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cs => {
    const c = cs[0];
    if (c) { c.postMessage(d.limite ? {limite: true} : {projeto}); return c.focus(); }
    return self.clients.openWindow(abrir);
  }));
});
