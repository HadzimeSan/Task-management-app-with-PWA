// IndexedDB для хранения задач оффлайн
class TaskDB {
    constructor() {
        this.dbName = 'TaskManagerDB';
        this.version = 1;
        this.storeName = 'tasks';
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    const objectStore = db.createObjectStore(this.storeName, {
                        keyPath: 'id',
                        autoIncrement: true
                    });
                    objectStore.createIndex('completed', 'completed', { unique: false });
                    objectStore.createIndex('createdAt', 'createdAt', { unique: false });
                }
            };
        });
    }

    async getAllTasks() {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAll();

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result || []);
        });
    }

    async addTask(task) {
        if (!this.db) await this.init();

        const taskData = {
            ...task,
            id: task.id || Date.now(),
            createdAt: task.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.put(taskData);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(taskData);
        });
    }

    async updateTask(taskId, updates) {
        if (!this.db) await this.init();

        return new Promise(async (resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const getRequest = store.get(taskId);

            getRequest.onerror = () => reject(getRequest.error);
            getRequest.onsuccess = () => {
                const task = getRequest.result;
                if (!task) {
                    reject(new Error('Task not found'));
                    return;
                }

                const updatedTask = {
                    ...task,
                    ...updates,
                    updatedAt: new Date().toISOString()
                };

                const putRequest = store.put(updatedTask);
                putRequest.onerror = () => reject(putRequest.error);
                putRequest.onsuccess = () => resolve(updatedTask);
            };
        });
    }

    async deleteTask(taskId) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(taskId);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    }

    async clearAllTasks() {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.clear();

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    }
}

const taskDB = new TaskDB();

