// Основная логика приложения
class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.notificationPermission = null;
        this.deferredPrompt = null;
        
        this.init();
    }

    async init() {
        await taskDB.init();
        await this.loadTasks();
        this.setupEventListeners();
        this.setupNotifications();
        this.checkOnlineStatus();
        this.setupInstallPrompt();
        this.updateStats();
    }

    setupEventListeners() {
        const taskInput = document.getElementById('task-input');
        const addTaskBtn = document.getElementById('add-task-btn');
        const filterBtns = document.querySelectorAll('.filter-btn');
        const installBtn = document.getElementById('install-btn');
        const enableNotificationsBtn = document.getElementById('enable-notifications');

        // Добавление задачи
        addTaskBtn.addEventListener('click', () => this.addTask());
        taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTask();
            }
        });

        // Фильтры
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        // Установка приложения
        if (installBtn) {
            installBtn.addEventListener('click', () => this.installApp());
        }

        // Уведомления
        if (enableNotificationsBtn) {
            enableNotificationsBtn.addEventListener('click', () => this.requestNotificationPermission());
        }

        // Слушаем изменения онлайн статуса
        window.addEventListener('online', () => this.updateOnlineStatus(true));
        window.addEventListener('offline', () => this.updateOnlineStatus(false));
    }

    async loadTasks() {
        try {
            this.tasks = await taskDB.getAllTasks();
            this.renderTasks();
        } catch (error) {
            console.error('Ошибка загрузки задач:', error);
        }
    }

    async addTask() {
        const taskInput = document.getElementById('task-input');
        const text = taskInput.value.trim();

        if (!text) return;

        const newTask = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        try {
            await taskDB.addTask(newTask);
            this.tasks.unshift(newTask);
            taskInput.value = '';
            this.renderTasks();
            this.updateStats();
            
            // Показываем уведомление
            this.showNotification('Новая задача добавлена', {
                body: text,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/icon-72x72.png'
            });

        } catch (error) {
            console.error('Ошибка добавления задачи:', error);
            alert('Не удалось добавить задачу');
        }
    }

    async toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        try {
            const updatedTask = await taskDB.updateTask(taskId, {
                completed: !task.completed
            });
            
            const index = this.tasks.findIndex(t => t.id === taskId);
            if (index !== -1) {
                this.tasks[index] = updatedTask;
            }
            
            this.renderTasks();
            this.updateStats();

            // Уведомление при завершении задачи
            if (updatedTask.completed) {
                this.showNotification('Задача выполнена!', {
                    body: task.text,
                    icon: '/icons/icon-192x192.png'
                });
            }
        } catch (error) {
            console.error('Ошибка обновления задачи:', error);
        }
    }

    async deleteTask(taskId) {
        try {
            await taskDB.deleteTask(taskId);
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.renderTasks();
            this.updateStats();
        } catch (error) {
            console.error('Ошибка удаления задачи:', error);
            alert('Не удалось удалить задачу');
        }
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'active':
                return this.tasks.filter(t => !t.completed);
            case 'completed':
                return this.tasks.filter(t => t.completed);
            default:
                return this.tasks;
        }
    }

    renderTasks() {
        const tasksList = document.getElementById('tasks-list');
        const emptyState = document.getElementById('empty-state');
        const filteredTasks = this.getFilteredTasks();

        tasksList.innerHTML = '';

        if (filteredTasks.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
            filteredTasks.forEach(task => {
                const taskItem = this.createTaskElement(task);
                tasksList.appendChild(taskItem);
            });
        }
    }

    createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        
        li.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="taskManager.toggleTask(${task.id})"
            >
            <span class="task-text">${this.escapeHtml(task.text)}</span>
            <div class="task-actions">
                <button 
                    class="btn-action btn-delete" 
                    onclick="taskManager.deleteTask(${task.id})"
                    title="Удалить"
                >
                    🗑️
                </button>
            </div>
        `;

        return li;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const active = total - completed;

        document.getElementById('total-tasks').textContent = total;
        document.getElementById('active-tasks').textContent = active;
        document.getElementById('completed-tasks').textContent = completed;
    }

    checkOnlineStatus() {
        this.updateOnlineStatus(navigator.onLine);
    }

    updateOnlineStatus(isOnline) {
        const statusDot = document.getElementById('status-dot');
        const statusText = document.getElementById('status-text');
        
        if (isOnline) {
            statusDot.classList.remove('offline');
            statusDot.classList.add('online');
            statusText.textContent = 'Онлайн';
        } else {
            statusDot.classList.remove('online');
            statusDot.classList.add('offline');
            statusText.textContent = 'Оффлайн';
        }
    }

    setupNotifications() {
        if ('Notification' in window) {
            this.notificationPermission = Notification.permission;
            
            if (this.notificationPermission === 'default') {
                document.getElementById('enable-notifications').style.display = 'block';
            }
        }
    }

    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            this.showToast('Ваш браузер не поддерживает уведомления');
            return;
        }

        const permission = await Notification.requestPermission();
        this.notificationPermission = permission;

        if (permission === 'granted') {
            document.getElementById('enable-notifications').style.display = 'none';
            this.showToast('Уведомления включены!');
            
            // Показываем тестовое уведомление
            this.showNotification('Уведомления включены', {
                body: 'Вы будете получать уведомления о новых задачах',
                icon: '/icons/icon-192x192.png'
            });
        } else {
            this.showToast('Разрешение на уведомления отклонено');
        }
    }

    showNotification(title, options = {}) {
        if (this.notificationPermission === 'granted' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, {
                    badge: '/icons/icon-72x72.png',
                    icon: '/icons/icon-192x192.png',
                    vibrate: [200, 100, 200],
                    tag: 'task-notification',
                    ...options
                });
            });
        }
    }

    showToast(message) {
        const toast = document.getElementById('notification-permission-toast');
        toast.textContent = message;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
        }, 3000);
    }

    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            document.getElementById('install-btn').style.display = 'flex';
        });

        window.addEventListener('appinstalled', () => {
            this.deferredPrompt = null;
            document.getElementById('install-btn').style.display = 'none';
            this.showToast('Приложение установлено!');
        });
    }

    async installApp() {
        if (!this.deferredPrompt) {
            this.showToast('Приложение уже установлено или недоступно для установки');
            return;
        }

        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
            this.showToast('Приложение будет установлено');
        }
        
        this.deferredPrompt = null;
        document.getElementById('install-btn').style.display = 'none';
    }
}

// Инициализация приложения
let taskManager;
window.addEventListener('DOMContentLoaded', () => {
    taskManager = new TaskManager();
});

