// Retire the old offline cache. The portfolio now relies on fresh network responses
// so visitors never get stuck with stale HTML or JavaScript after an update.
self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const regs = await self.registration.unregister();
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("ishraq-portfolio-shell-")).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});
