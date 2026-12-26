// ======== [1/3] Service Worker 初始化、快取版本與核心靜態資源清單 ========
const CACHE_NAME = "web-visual-ide-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./css/variables.css",
  "./css/reset.css",
  "./css/layout.css",
  "./css/editor.css",
  "./css/preview.css",
  "./css/snippets.css",
  "./css/diagnose.css",
  "./css/translate.css",
  "./css/spreadsheet.css",
  "./css/zip.css",
  "./js/main.js",
  "./js/config.js",
  "./locales/zh-TW.json",
  "./locales/en.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});
// ======== [1/3] END ========

// ======== [2/3] Activate 清理舊快取與 Fetch 快取優先／網絡後備策略 ========
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200) return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
// ======== [2/3] END ========

// ======== [3/3] 訊息通道：估算快取大小與清除快取 ========
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (data.type === "CLEAR_CACHE") {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});
// ======== [3/3] END ========
