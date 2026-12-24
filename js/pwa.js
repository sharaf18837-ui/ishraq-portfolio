// Remove older service workers and their stale cached bundles.
(async function () {
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister()));
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("ishraq-portfolio-shell-")).map((key) => caches.delete(key)));
    }
  } catch (error) {
    console.warn("Portfolio cache refresh skipped:", error);
  }
})();
