// Service Worker для оффлайн функциональности и кэширования
const CACHE_NAME = 'task-manager-v1';
const STATIC_CACHE_NAME = 'task-manager-static-v1';
const DYNAMIC_CACHE_NAME = 'task-manager-dynamic-v1';

// Файлы для кэширования при установке
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/styles.css',
    '/app.js',
    '/db.js',
    '/manifest.json',
    '/icons/icon-72x72.png',
    '/icons/icon-96x96.png',
    '/icons/icon-128x128.png',
    '/icons/icon-144x144.png',
    '/icons/icon-152x152.png',
    '/icons/icon-192x192.png',
    '/icons/icon-384x384.png',
    '/icons/icon-512x512.png'
];

// Установка Service Worker
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Установка...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Кэширование статических файлов');
                return cache.addAll(STATIC_ASSETS);
            })
            .catch((error) => {
                console.error('[Service Worker] Ошибка кэширования:', error);
            })
    );
    
    self.skipWaiting();
});

// Активация Service Worker
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Активация...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== STATIC_CACHE_NAME && 
                        cacheName !== DYNAMIC_CACHE_NAME &&
                        cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Удаление старого кэша:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    
    return self.clients.claim();
});

// Перехват запросов (Network First стратегия)
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Пропускаем запросы к внешним API и другие не-GET запросы
    if (request.method !== 'GET' || url.origin !== location.origin) {
        return;
    }

    event.respondWith(
        caches.match(request)
            .then((cachedResponse) => {
                // Сначала пробуем сеть
                return fetch(request)
                    .then((networkResponse) => {
                        // Если сеть доступна, кэшируем и возвращаем ответ
                        if (networkResponse && networkResponse.status === 200) {
                            const responseToCache = networkResponse.clone();
                            caches.open(DYNAMIC_CACHE_NAME)
                                .then((cache) => {
                                    cache.put(request, responseToCache);
                                });
                        }
                        return networkResponse;
                    })
                    .catch(() => {
                        // Если сеть недоступна, возвращаем из кэша
                        if (cachedResponse) {
                            return cachedResponse;
                        }
                        // Если нет в кэше, возвращаем оффлайн страницу
                        if (request.destination === 'document') {
                            return caches.match('/index.html');
                        }
                    });
            })
    );
});

// Обработка push-уведомлений
self.addEventListener('push', (event) => {
    console.log('[Service Worker] Push уведомление получено');
    
    const options = {
        body: event.data ? event.data.text() : 'Новое уведомление',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        vibrate: [200, 100, 200],
        tag: 'push-notification',
        requireInteraction: false
    };

    event.waitUntil(
        self.registration.showNotification('Task Manager', options)
    );
});

// Обработка кликов по уведомлениям
self.addEventListener('notificationclick', (event) => {
    console.log('[Service Worker] Уведомление кликнуто');
    
    event.notification.close();

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Если окно уже открыто, фокусируемся на нём
                for (const client of clientList) {
                    if (client.url === '/' && 'focus' in client) {
                        return client.focus();
                    }
                }
                // Иначе открываем новое окно
                if (clients.openWindow) {
                    return clients.openWindow('/');
                }
            })
    );
});

// Синхронизация данных в фоне (Background Sync)
self.addEventListener('sync', (event) => {
    console.log('[Service Worker] Background Sync:', event.tag);
    
    if (event.tag === 'sync-tasks') {
        event.waitUntil(syncTasks());
    }
});

async function syncTasks() {
    // Здесь можно добавить логику синхронизации с сервером
    console.log('[Service Worker] Синхронизация задач...');
}

// Периодическая синхронизация (Periodic Background Sync)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'sync-tasks-periodic') {
        event.waitUntil(syncTasks());
    }
});

