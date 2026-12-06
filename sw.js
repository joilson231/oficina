// Guarda o app no iPhone para abrir sem internet. A cada publicação, troque VERSION.
const VERSION = 'oficina-v2';
const APP_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js',
  'js/core/format.js', 'js/core/pecas.js', 'js/core/os.js', 'js/core/relatorio.js', 'js/core/texto.js', 'js/core/backup.js', 'js/core/pdf.js',
  'js/data/db.js',
  'js/ui/dom.js', 'js/ui/inicio.js', 'js/ui/servicos.js', 'js/ui/os.js', 'js/ui/estoque.js', 'js/ui/clientes.js', 'js/ui/financeiro.js', 'js/ui/mais.js', 'js/ui/documento.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match('index.html'))),
  );
});
