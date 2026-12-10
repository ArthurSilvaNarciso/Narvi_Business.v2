/* Tododia · service worker: faz o celular "tocar" quando a Clara liga. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = { titulo: "Clara está ligando", corpo: "Toque aqui para atender.", url: "/c/chamada" };
  try { d = { ...d, ...e.data.json() }; } catch (_) { /* usa o padrão */ }
  const url = typeof d.url === "string" && d.url.startsWith("/c") ? d.url : "/c/chamada";
  e.waitUntil(
    self.registration.showNotification(d.titulo, {
      body: d.corpo,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: "clara",
      renotify: true,
      requireInteraction: true,
      vibrate: [600, 300, 600, 300, 600, 300, 600],
      data: { url },
      actions: [{ action: "atender", title: "Atender" }],
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/c/chamada";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if (new URL(c.url).pathname.startsWith("/c")) { c.navigate(url); return c.focus(); }
      }
      return self.clients.openWindow(url);
    }),
  );
});
