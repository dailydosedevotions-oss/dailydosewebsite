const CACHE_VERSION = 'daily-dose-pwa-v55-verse-deduplication';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const CORE_ASSETS = [
  '/devotion-stories.js?v=story-7',
  '/',
  '/devotions',
  '/subscribe',
  '/prayer',
  '/series',
  '/series/formed.html',
  '/verse-library',
  '/start-here',
  '/what-we-believe',
  '/need-help-now',
  '/privacy',
  '/story',
  '/prayer-admin.html',
  '/pwa-stats.html',
  '/subscribe-health.html',
  '/offline',
  '/styles-brand-v4.css?v=home-spacing-fix-1',
  '/daily-dose-home.css?v=20261122-1',
  '/analytics-consent.css?v=1',
  '/analytics-consent.js?v=1',
  '/script.js?v=dd-v9',
  '/script-brand-share-v6.js?v=dd-v9',
  '/pwa.js?v=add-to-home-3',
  '/verse-of-the-day.js?v=verse-template-4',
  '/verses-of-the-day.json',
  '/manifest.webmanifest?v=3',
  '/icons/icon-192-v3.png',
  '/icons/icon-512-v3.png',
  '/icons/apple-touch-icon-v3.png',
  '/icons/brand-mark-v3.png',
  '/icons/verse-story-background.jpg?v=2',
  '/icons/verse-story-template-v4.jpg',
  '/favicon.ico'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => ![CORE_CACHE, RUNTIME_CACHE].includes(key))
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

function isStaticAsset(url) {
  return [
    '.css',
    '.js',
    '.json',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.svg',
    '.webmanifest'
  ].some(ext => url.pathname.endsWith(ext));
}

async function networkFirstPage(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    return await cache.match(request)
      || await caches.match(request)
      || await caches.match('/offline');
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);

  return cached || fresh;
}
