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
          state = normalizeState(remoteState);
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

  function normalizeState(s) {
    if (!s || typeof s !== 'object') return s;
    if (!Array.isArray(s.photos)) {
      s.photos = [];
    }

    const validPhaseIds = (window.WeddingData && Array.isArray(window.WeddingData.PHASES))
      ? window.WeddingData.PHASES.map((p) => p.id)
      : [];
    const seen = new Set();
    const normalizedOrder = [];
    if (Array.isArray(s.phaseOrder)) {
      s.phaseOrder.forEach((id) => {
        if (validPhaseIds.includes(id) && !seen.has(id)) {
          seen.add(id);
          normalizedOrder.push(id);
        }
      });
    }
    validPhaseIds.forEach((id) => {
      if (!seen.has(id)) {
        seen.add(id);
        normalizedOrder.push(id);
      }
    });
    s.phaseOrder = normalizedOrder;

    // Đảm bảo mọi task đều có thuộc tính order (số nguyên liên tiếp theo từng giai đoạn)
    const byPhase = {};
    s.tasks.forEach((t) => {
      const pid = t.phaseId || 'p1';
      if (!byPhase[pid]) byPhase[pid] = [];
      byPhase[pid].push(t);
    });
    Object.keys(byPhase).forEach((pid) => {
      const list = byPhase[pid];
      const needsInit = list.some((t) => typeof t.order !== 'number' || !Number.isFinite(t.order));
      if (needsInit) {
        list.sort((a, b) => {
          const ao = typeof a.order === 'number' && Number.isFinite(a.order) ? a.order : Infinity;
          const bo = typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : Infinity;
          if (ao !== bo) return ao - bo;
          return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
        });
        list.forEach((t, idx) => {
          t.order = idx;
        });
      }
    });
    return s;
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
            state = normalizeState(parsed);
            loadedFromLocal = true;
          }
        }
      } catch (err) {
        console.warn('Không thể đọc localStorage, dùng dữ liệu mặc định:', err);
      }
    }
    if (!loadedFromLocal) {
      state = normalizeState(window.WeddingData.createDefaultState());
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
    state = normalizeState(window.WeddingData.createDefaultState());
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
          state = normalizeState(parsed);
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

  function getPhaseTasksSorted(phaseId) {
    return state.tasks
      .filter((t) => t.phaseId === phaseId)
      .sort((a, b) => {
        const ao = typeof a.order === 'number' && Number.isFinite(a.order) ? a.order : Infinity;
        const bo = typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : Infinity;
        if (ao !== bo) return ao - bo;
        return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
      });
  }

  function addTask(task) {
    const phaseTasks = state.tasks.filter((t) => t.phaseId === task.phaseId);
    const maxOrder = phaseTasks.reduce((m, t) => {
      const o = typeof t.order === 'number' && Number.isFinite(t.order) ? t.order : -1;
      return Math.max(m, o);
    }, -1);
    const created = { ...task, id: genId('t'), order: maxOrder + 1 };
    state.tasks.push(created);
    save(true);
    return created;
  }

  function updateTask(id, patch) {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      const prevPhase = state.tasks[idx].phaseId;
      const nextPhase = patch.phaseId || prevPhase;
      let nextOrder = state.tasks[idx].order;
      if (nextPhase !== prevPhase && typeof patch.order !== 'number') {
        const targetTasks = state.tasks.filter((t) => t.phaseId === nextPhase);
        const maxOrder = targetTasks.reduce((m, t) => {
          const o = typeof t.order === 'number' && Number.isFinite(t.order) ? t.order : -1;
          return Math.max(m, o);
        }, -1);
        nextOrder = maxOrder + 1;
      }
      state.tasks[idx] = { ...state.tasks[idx], ...patch, order: typeof patch.order === 'number' ? patch.order : nextOrder };
      save(true);
    }
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (Array.isArray(state.photos)) {
      state.photos.forEach((p) => {
        if (p.taskId === id) p.taskId = null;
      });
    }
    save(true);
  }

  function moveTaskInPhase(taskId, delta) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const list = getPhaseTasksSorted(task.phaseId);
    const idx = list.findIndex((t) => t.id === taskId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    list.forEach((t, i) => {
      t.order = i;
    });
    save(true);
  }

  function reorderTask(draggedId, targetId, position) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const dragged = state.tasks.find((t) => t.id === draggedId);
    const target = state.tasks.find((t) => t.id === targetId);
    if (!dragged || !target) return;

    const oldPhaseId = dragged.phaseId;
    const newPhaseId = target.phaseId;
    dragged.phaseId = newPhaseId;

    const targetList = getPhaseTasksSorted(newPhaseId).filter((t) => t.id !== draggedId);
    let insertIdx = targetList.findIndex((t) => t.id === targetId);
    if (insertIdx === -1) insertIdx = targetList.length;
    else if (position === 'after') insertIdx += 1;

    targetList.splice(insertIdx, 0, dragged);
    targetList.forEach((t, i) => {
      t.order = i;
    });

    if (oldPhaseId !== newPhaseId) {
      getPhaseTasksSorted(oldPhaseId).forEach((t, i) => {
        t.order = i;
      });
    }
    save(true);
  }

  function movePhase(phaseId, delta) {
    normalizeState(state);
    const idx = state.phaseOrder.indexOf(phaseId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= state.phaseOrder.length) return;
    const [moved] = state.phaseOrder.splice(idx, 1);
    state.phaseOrder.splice(targetIdx, 0, moved);
    save(true);
  }

  function addPhoto(meta) {
    if (!Array.isArray(state.photos)) state.photos = [];
    const created = {
      id: meta.id || genId('img'),
      title: meta.title || meta.fileName || 'File không tên',
      category: meta.category || 'khac',
      taskId: meta.taskId || null,
      note: meta.note || '',
      createdAt: meta.createdAt || new Date().toISOString(),
      sizeKB: Number(meta.sizeKB) || 0,
      driveFileId: meta.driveFileId || '',
      fileName: meta.fileName || '',
      mimeType: meta.mimeType || '',
      webViewLink: meta.webViewLink || '',
      thumbUrl: meta.thumbUrl || '',
      fullUrl: meta.fullUrl || '',
      downloadUrl: meta.downloadUrl || ''
    };
    state.photos.unshift(created);
    save(true);
    return created;
  }

  function updatePhoto(id, patch) {
    if (!Array.isArray(state.photos)) return;
    const idx = state.photos.findIndex((p) => p.id === id);
    if (idx !== -1) {
      state.photos[idx] = { ...state.photos[idx], ...patch };
      save(true);
    }
  }

  function deletePhoto(id) {
    if (!Array.isArray(state.photos)) return;
    const target = state.photos.find((p) => p.id === id);
    state.photos = state.photos.filter((p) => p.id !== id);
    save(true);
    if (target && target.driveFileId && window.WeddingMedia && typeof window.WeddingMedia.deleteFromDrive === 'function') {
      window.WeddingMedia.deleteFromDrive(target.driveFileId, state.settings);
    }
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
    moveTaskInPhase,
    reorderTask,
    movePhase,
    addPhoto,
    updatePhoto,
    deletePhoto,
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
