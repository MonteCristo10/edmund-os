const CACHE = 'edmund-v1';
const ASSETS = [
  '/home.html',
  '/daily_briefing.html',
  '/reminders.html',
  '/accounts.html',
  '/milwaukee.html',
  '/territory_map.html',
  '/salesforce_calendar.html',
  '/linkedin_contacts.html',
  '/lead_brief.html',
  '/job_tracker.html',
  '/jw_library.html',
  '/training.html',
  '/prompt_writer.html',
  '/import_tasks.html',
  '/seed_accounts.html',
  '/data_sync.html',
  '/manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
