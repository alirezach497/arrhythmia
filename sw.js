// ============================================================
//  Service Worker — تشخیص هوشمند دیابت (کاملاً آفلاین، بدون CDN)
// ============================================================

// نام کش — با هر تغییر در فایل‌ها، نسخه را افزایش دهید (v1 → v2 → v3 ...)
const CACHE_NAME = 'arr-app-v2';

// فهرست فایل‌های محلی که باید کش شوند
// ⚠️ مسیرها را دقیقاً مطابق ساختار واقعی پروژه خودتان تنظیم کنید
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './model.json',

  './assets/css/style.css',
  './assets/fonts/vazirmatn.css',
  './assets/fonts/vazirmatn.ttf',
  './assets/js/script.js',
  './assets/icons/icon-192x192.png',
  './assets/icons/icon-512x512.png',
];

// ========== مرحله نصب: کش کردن فایل‌ها ==========
self.addEventListener('install', (event) => {
  console.log('[SW] نصب نسخه جدید...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] شروع کش کردن فایل‌های محلی');
        // هر فایل جداگانه کش می‌شود تا خطای یک فایل کل فرآیند را نشکند
        return Promise.allSettled(
          ASSETS_TO_CACHE.map((url) =>
            cache.add(url).catch((err) => {
              console.warn('[SW] خطا در کش فایل:', url, err);
            })
          )
        );
      })
      .then(() => self.skipWaiting()) // فعال‌سازی فوری نسخه جدید
  );
});

// ========== مرحله فعال‌سازی: پاک کردن کش‌های قدیمی ==========
self.addEventListener('activate', (event) => {
  console.log('[SW] فعال‌سازی...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              console.log('[SW] حذف کش قدیمی:', name);
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim()) // کنترل فوری همه تب‌ها
  );
});

// ========== مرحله Fetch: استراتژی Cache First ==========
self.addEventListener('fetch', (event) => {
  // فقط درخواست‌های GET را مدیریت می‌کنیم
  if (event.request.method !== 'GET') return;

  // فقط درخواست‌های هم‌مبدأ (same-origin) را کش می‌کنیم
  // چون پروژه هیچ CDN ای fetch نمی‌کند، این شرط همه چیز را پوشش می‌دهد
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) {
    // درخواست خارجی (در صورت وجود) — مستقیم از شبکه
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // ۱. اگر در کش بود → همان را برگردان
      if (cachedResponse) {
        return cachedResponse;
      }

      // ۲. اگر نبود → از شبکه بگیر و در کش ذخیره کن
      return fetch(event.request)
        .then((networkResponse) => {
          // فقط پاسخ‌های موفق را کش کن
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return networkResponse;
        })
        .catch(() => {
          // ۳. اگر شبکه قطع بود و درخواست HTML بود → صفحه آفلاین
          if (event.request.headers.get('accept')?.includes('text/html')) {
            return caches.match('./offline.html');
          }
          // برای سایر درخواست‌ها، پاسخ خطای آفلاین برگردان
          return new Response('آفلاین هستید', {
            status: 503,
            statusText: 'Offline',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        });
    })
  );
});

// ========== پیام از صفحه به SW (اختیاری) ==========
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});