/* ==========================================================================
   Wedding Planner 2027 — LocalStorage Store + Firebase Firestore Sync + JSON Backup
   ========================================================================== */

window.WeddingStore = (function () {
  const STORAGE_KEY = 'wedding_planner_state_v1';
  const CLIENT_ID = `wp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let storageAvailable = true;
  let state = null;
  const listeners = [];

  // Cloud sync & auth state (Firebase Auth + Firestore)
  let syncStatus = {
    status: 'local', // 'local' | 'auth' | 'connecting' | 'syncing' | 'synced' | 'error'
    message: 'Chưa cấu hình Firebase (đang lưu trên trình duyệt)'
  };
  const syncListeners = [];
  let docRef = null;
  let snapshotUnsub = null;
  let cloudSaveTimer = null;
  let cloudInitialized = false;
  let authUser = null;
  let lastAuthError = '';
  const authListeners = [];

  function setSyncStatus(status, message) {
    syncStatus = { status, message: message || '' };
    syncListeners.forEach((fn) => fn(syncStatus));
  }

  function getSyncStatus() {
    return syncStatus;
  }

  function subscribeSyncStatus(fn) {
    syncListeners.push(fn);
  }

  function isFirebaseConfigured() {
    const cfg = window.FIREBASE_CONFIG;
    if (typeof window.firebase === 'undefined' || !cfg || typeof cfg !== 'object') {
      return false;
    }
    const apiKey = String(cfg.apiKey || '').trim();
    const projectId = String(cfg.projectId || '').trim();
    if (!apiKey || !projectId) return false;
    if (apiKey.startsWith('PASTE_') || apiKey.startsWith('YOUR_')) return false;
    if (projectId.startsWith('PASTE_') || projectId.startsWith('YOUR_')) return false;
    return true;
  }

  function saveLocalOnly() {
    if (!storageAvailable) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Không thể lưu localStorage:', err);
      storageAvailable = false;
    }
  }

  function pushToCloud() {
    if (!docRef || !state) return;
    setSyncStatus('syncing', 'Đang lưu dữ liệu lên Firebase Cloud...');
    const payload = {
      state: state,
      updatedAt: state.updatedAt || new Date().toISOString(),
      clientId: CLIENT_ID
    };
    docRef
      .set(payload)
      .then(() => {
        if (cloudSaveTimer === null) {
          setSyncStatus('synced', `Đã đồng bộ Cloud lúc ${new Date().toLocaleTimeString('vi-VN')}`);
        }
      })
      .catch((err) => {
        console.warn('Lỗi ghi dữ liệu lên Firebase:', err);
        setSyncStatus('error', err && err.message ? err.message : 'Không thể ghi dữ liệu lên Firebase');
      });
  }

  function scheduleCloudSave() {
    if (!docRef) return;
    if (cloudSaveTimer !== null) {
      clearTimeout(cloudSaveTimer);
    }
    setSyncStatus('syncing', 'Đang chuẩn bị lưu lên Firebase Cloud...');
    cloudSaveTimer = setTimeout(() => {
      cloudSaveTimer = null;
      pushToCloud();
    }, 600);
  }

  function isAuthRequired() {
    return Boolean(
      window.FIREBASE_REQUIRE_AUTH &&
      isFirebaseConfigured() &&
      typeof window.firebase.auth === 'function'
    );
  }

  function getAuthUser() {
    return authUser;
  }

  function subscribeAuth(fn) {
    authListeners.push(fn);
  }

  function isEmailAllowed(email) {
    const list = window.FIREBASE_ALLOWED_EMAILS;
    if (!Array.isArray(list) || list.length === 0) return true;
    const normalized = String(email || '').trim().toLowerCase();
    return list.some((item) => String(item || '').trim().toLowerCase() === normalized);
  }

  function notifyAuth(errorMsg = '') {
    authListeners.forEach((fn) => fn(authUser, errorMsg));
  }

  function detachFirestore() {
    if (cloudSaveTimer !== null) {
      clearTimeout(cloudSaveTimer);
      cloudSaveTimer = null;
    }
    if (typeof snapshotUnsub === 'function') {
      snapshotUnsub();
    }
    snapshotUnsub = null;
    docRef = null;
  }

  function attachFirestore(app) {
    detachFirestore();
    const db = app.firestore();
    const path = window.FIREBASE_DOC_PATH || {};
    const collection = path.collection || 'wedding_planner';
    const docId = path.docId || 'main';
    docRef = db.collection(collection).doc(docId);

    setSyncStatus('connecting', 'Đang kết nối Firebase Cloud...');

    snapshotUnsub = docRef.onSnapshot(
      (snap) => {
        if (!snap.exists) {
          pushToCloud();
          return;
        }
        const data = snap.data();
        const remoteState = data && data.state;

        // Bỏ qua nếu đang có thay đổi cục bộ chờ đẩy lên
        if (cloudSaveTimer !== null) return;

        // Bỏ qua echo từ chính tab này để không làm mất focus khi đang gõ
        if (data && data.clientId === CLIENT_ID && state && data.updatedAt === state.updatedAt) {
          setSyncStatus('synced', `Đã đồng bộ Cloud lúc ${new Date().toLocaleTimeString('vi-VN')}`);
          return;
        }

        if (isValidState(remoteState)) {
          state = remoteState;
          saveLocalOnly();
          setSyncStatus('synced', `Đã đồng bộ từ Cloud lúc ${new Date().toLocaleTimeString('vi-VN')}`);
          emit();
        }
      },
      (err) => {
        console.warn('Lỗi lắng nghe Firebase Firestore:', err);
        setSyncStatus('error', err && err.message ? err.message : 'Mất kết nối Firebase Firestore');
      }
    );
  }

  function signInWithGoogle() {
    lastAuthError = '';
    if (!isFirebaseConfigured() || typeof window.firebase.auth !== 'function') {
      return Promise.reject(new Error('Firebase Auth chưa sẵn sàng.'));
    }
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return window.firebase.auth().signInWithPopup(provider).catch((err) => {
      if (err && err.code === 'auth/popup-blocked') {
        return window.firebase.auth().signInWithRedirect(provider);
      }
      throw err;
    });
  }

  function signOut() {
    lastAuthError = '';
    detachFirestore();
    if (!isFirebaseConfigured() || typeof window.firebase.auth !== 'function') {
      return Promise.resolve();
    }
    return window.firebase.auth().signOut();
  }

  function initCloudSync() {
    if (cloudInitialized) return;
    cloudInitialized = true;

    if (!isFirebaseConfigured()) {
      setSyncStatus('local', 'Chưa cấu hình Firebase (đang lưu trên trình duyệt)');
      return;
    }

    try {
      const app = firebase.apps && firebase.apps.length
        ? firebase.app()
        : firebase.initializeApp(window.FIREBASE_CONFIG);

      if (isAuthRequired()) {
        setSyncStatus('auth', 'Đang kiểm tra đăng nhập...');
        firebase.auth().onAuthStateChanged((user) => {
          if (user) {
            if (!isEmailAllowed(user.email)) {
              detachFirestore();
              authUser = null;
              lastAuthError = `Tài khoản ${user.email || ''} không có trong danh sách được phép truy cập.`;
              setSyncStatus('auth', 'Tài khoản không có quyền truy cập');
              notifyAuth(lastAuthError);
              firebase.auth().signOut();
              return;
            }
            lastAuthError = '';
            authUser = {
              email: user.email || '',
              uid: user.uid,
              displayName: user.displayName || ''
            };
            notifyAuth('');
            attachFirestore(app);
          } else {
            authUser = null;
            detachFirestore();
            setSyncStatus('auth', lastAuthError || 'Vui lòng đăng nhập bằng Google để đồng bộ Cloud');
            notifyAuth(lastAuthError);
          }
        });
      } else {
        attachFirestore(app);
      }
    } catch (err) {
      console.warn('Không thể khởi tạo Firebase:', err);
      detachFirestore();
      setSyncStatus('error', err && err.message ? err.message : 'Không thể khởi tạo Firebase');
    }
  }

  function testStorage() {
    try {
      const k = '__wp_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (err) {
      return false;
    }
  }

  function load() {
    storageAvailable = testStorage();
    let loadedFromLocal = false;
    if (storageAvailable) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (isValidState(parsed)) {
            state = parsed;
            loadedFromLocal = true;
          }
        }
      } catch (err) {
        console.warn('Không thể đọc localStorage, dùng dữ liệu mặc định:', err);
      }
    }
    if (!loadedFromLocal) {
      state = window.WeddingData.createDefaultState();
      state.updatedAt = new Date().toISOString();
      saveLocalOnly();
    }
    initCloudSync();
    return state;
  }

  function isValidState(obj) {
    return (
      obj &&
      typeof obj === 'object' &&
      obj.settings &&
      Array.isArray(obj.tasks) &&
      Array.isArray(obj.guests) &&
      Array.isArray(obj.contractChecklist) &&
      Array.isArray(obj.budget) &&
      Array.isArray(obj.vendors)
    );
  }

  function save(notify = true) {
    state.updatedAt = new Date().toISOString();
    saveLocalOnly();
    scheduleCloudSave();
    if (notify) emit();
  }

  function emit() {
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function isStorageAvailable() {
    return storageAvailable;
  }

  function genId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function resetToDefault() {
    state = window.WeddingData.createDefaultState();
    save(true);
  }

  function exportJSON() {
    const today = new Date().toISOString().slice(0, 10);
    const filename = `wedding-planner-backup-${today}.json`;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return filename;
  }

  function importJSONFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!isValidState(parsed)) {
            reject(new Error('File JSON không đúng định dạng của Wedding Planner.'));
            return;
          }
          state = parsed;
          save(true);
          resolve(state);
        } catch (err) {
          reject(new Error('Không thể đọc file JSON: ' + err.message));
        }
      };
      reader.onerror = () => reject(new Error('Lỗi khi đọc file từ thiết bị.'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  // Mutations
  function updateSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    save(true);
  }

  function addTask(task) {
    state.tasks.push({ ...task, id: genId('t') });
    save(true);
  }

  function updateTask(id, patch) {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      state.tasks[idx] = { ...state.tasks[idx], ...patch };
      save(true);
    }
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    save(true);
  }

  function addGuest(guest) {
    state.guests.push({ ...guest, id: genId('g') });
    save(true);
  }

  function updateGuest(id, patch) {
    const idx = state.guests.findIndex((g) => g.id === id);
    if (idx !== -1) {
      state.guests[idx] = { ...state.guests[idx], ...patch };
      save(true);
    }
  }

  function deleteGuest(id) {
    state.guests = state.guests.filter((g) => g.id !== id);
    save(true);
  }

  function updateContractItem(id, patch, notify = true) {
    const idx = state.contractChecklist.findIndex((c) => c.id === id);
    if (idx !== -1) {
      state.contractChecklist[idx] = { ...state.contractChecklist[idx], ...patch };
      save(notify);
    }
  }

  function addBudgetItem(item) {
    state.budget.push({ ...item, id: genId('b') });
    save(true);
  }

  function updateBudgetItem(id, patch, notify = true) {
    const idx = state.budget.findIndex((b) => b.id === id);
    if (idx !== -1) {
      state.budget[idx] = { ...state.budget[idx], ...patch };
      save(notify);
    }
  }

  function deleteBudgetItem(id) {
    state.budget = state.budget.filter((b) => b.id !== id);
    save(true);
  }

  function addVendor(vendor) {
    state.vendors.push({ ...vendor, id: genId('v') });
    save(true);
  }

  function updateVendor(id, patch) {
    const idx = state.vendors.findIndex((v) => v.id === id);
    if (idx !== -1) {
      state.vendors[idx] = { ...state.vendors[idx], ...patch };
      save(true);
    }
  }

  function deleteVendor(id) {
    state.vendors = state.vendors.filter((v) => v.id !== id);
    save(true);
  }

  return {
    load,
    save,
    subscribe,
    getState,
    getSyncStatus,
    subscribeSyncStatus,
    isAuthRequired,
    getAuthUser,
    subscribeAuth,
    signInWithGoogle,
    signOut,
    isStorageAvailable,
    resetToDefault,
    exportJSON,
    importJSONFile,
    updateSettings,
    addTask,
    updateTask,
    deleteTask,
    addGuest,
    updateGuest,
    deleteGuest,
    updateContractItem,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    addVendor,
    updateVendor,
    deleteVendor
  };
})();
