/* Tododia · service worker: a ligação da Clara, os lembretes de remédio e os alertas da família. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const urlSegura = (u) => (typeof u === "string" && /^\/(c|app|f)(\/|$|\?)/.test(u) ? u : "/c");

self.addEventListener("push", (e) => {
  let d = { titulo: "Clara está ligando", corpo: "Toque aqui para atender.", url: "/c/chamada", tag: "clara", insistente: true };
  try { d = { ...d, ...e.data.json() }; } catch (_) { /* usa o padrão */ }
  const acoes = Array.isArray(d.acoes) ? d.acoes.slice(0, 2) : [];
  e.waitUntil(
    self.registration.showNotification(String(d.titulo).slice(0, 80), {
      body: String(d.corpo).slice(0, 240),
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: String(d.tag || "clara"),
      renotify: true,
      requireInteraction: Boolean(d.insistente),
      vibrate: d.insistente ? [600, 300, 600, 300, 600, 300, 600] : [200, 100, 200],
      data: { url: urlSegura(d.url), dados: d.dados || null },
      actions: acoes,
    }),
  );
});

async function abrir(url) {
  const lista = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const area = url.startsWith("/app") ? "/app" : url.startsWith("/f") ? "/f" : "/c";
  for (const c of lista) {
    if (new URL(c.url).pathname.startsWith(area)) { await c.navigate(url).catch(() => {}); return c.focus(); }
  }
  return self.clients.openWindow(url);
}

self.addEventListener("notificationclick", (e) => {
  const { url, dados } = e.notification.data || {};
  e.notification.close();
  if (e.action === "tomei" && dados) {
    // confirma o remédio sem abrir o app
    e.waitUntil(
      fetch("/api/aparelho/tomei", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ horario: dados.horario, nome: dados.nome, status: "tomou" }),
      })
        .then((r) => (r.ok ? self.registration.showNotification("Anotado!", { body: `${dados.nome}: tomado.`, icon: "/icons/icon-192.png", tag: "anotado" }) : abrir("/c")))
        .catch(() => abrir("/c")),
    );
    return;
  }
  e.waitUntil(abrir(urlSegura(url)));
});
