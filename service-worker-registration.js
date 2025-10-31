// Регистрация Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const registration = await navigator.serviceWorker.register('/service-worker.js', {
                scope: '/'
            });

            console.log('[Service Worker] Зарегистрирован:', registration.scope);

            // Проверка обновлений Service Worker
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        console.log('[Service Worker] Доступна новая версия');
                        // Можно показать уведомление пользователю о новой версии
                    }
                });
            });

            // Периодическая синхронизация (если поддерживается)
            if ('periodicSync' in registration) {
                try {
                    await registration.periodicSync.register('sync-tasks-periodic', {
                        minInterval: 24 * 60 * 60 * 1000 // 24 часа
                    });
                    console.log('[Service Worker] Периодическая синхронизация зарегистрирована');
                } catch (error) {
                    console.log('[Service Worker] Периодическая синхронизация не поддерживается:', error);
                }
            }

        } catch (error) {
            console.error('[Service Worker] Ошибка регистрации:', error);
        }
    });

    // Обработка обновлений Service Worker
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
            refreshing = true;
            console.log('[Service Worker] Новая версия активирована, перезагрузка страницы...');
            window.location.reload();
        }
    });
} else {
    console.warn('[Service Worker] Не поддерживается в этом браузере');
}

