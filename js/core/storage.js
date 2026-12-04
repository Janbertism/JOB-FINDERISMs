// File: js/core/storage.js
// Manages per-user saved jobs, application statuses, custom jobs, and theme preferences

window.SavedStorage = (() => {
  const BASE_SAVED_KEY = "jobfinder_saved";
  const CUSTOM_JOBS_KEY = "jobfinder_custom_jobs";
  const THEME_KEY = "jobfinder_theme";

  function getCurrentUserIdentifier() {
    try {
      const user = JSON.parse(localStorage.getItem("jf_user_profile") || "null");
      const rawId = user && (user.email || user.id || user.name);
      if (!rawId) return "guest";
      return String(rawId)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9@._-]/g, "_");
    } catch {
      return "guest";
    }
  }

  function getSavedKey() {
    return `${BASE_SAVED_KEY}_${getCurrentUserIdentifier()}`;
  }

  function migrateLegacySavedIfNeeded(scopedKey) {
    if (scopedKey === `${BASE_SAVED_KEY}_guest`) return;
    if (localStorage.getItem(scopedKey) !== null) return;

    const legacyRaw = localStorage.getItem(BASE_SAVED_KEY);
    if (!legacyRaw) return;

    try {
      const parsed = JSON.parse(legacyRaw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
        localStorage.setItem(scopedKey, JSON.stringify(parsed));
      }
      localStorage.removeItem(BASE_SAVED_KEY);
    } catch {
      localStorage.removeItem(BASE_SAVED_KEY);
    }
  }

  function notifySavedChanged() {
    try {
      window.dispatchEvent(new CustomEvent("jf:saved-jobs-changed"));
    } catch {}
  }

  function load() {
    const key = getSavedKey();
    migrateLegacySavedIfNeeded(key);
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "{}");
      if (Array.isArray(raw)) {
        const migrated = {};
        raw.forEach((id) => {
          if (id !== null && id !== undefined) migrated[String(id)] = "saved";
        });
        save(migrated);
        return migrated;
      }
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  function save(map) {
    localStorage.setItem(getSavedKey(), JSON.stringify(map || {}));
    notifySavedChanged();
  }

  function isSaved(id) {
    const map = load();
    return Boolean(map[String(id)]);
  }

  function getStatus(id) {
    const map = load();
    return map[String(id)] || null;
  }

  function setStatus(id, status) {
    const key = String(id);
    const map = load();
    if (status) {
      map[key] = status;
    } else {
      delete map[key];
    }
    save(map);
    return map;
  }

  function toggle(id) {
    const key = String(id);
    const map = load();
    if (map[key]) {
      delete map[key];
      save(map);
      return false;
    }
    map[key] = "saved";
    save(map);
    return true;
  }

  function add(id, status = "saved") {
    return setStatus(id, status);
  }

  function remove(id) {
    return setStatus(id, null);
  }

  function clear() {
    save({});
  }

  function count() {
    return Object.keys(load()).length;
  }

  function getAllIds() {
    return Object.keys(load());
  }

  function loadCustomJobs() {
    try {
      const list = JSON.parse(localStorage.getItem(CUSTOM_JOBS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function saveCustomJobs(list) {
    localStorage.setItem(CUSTOM_JOBS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  }

  function addCustomJob(job) {
    const list = loadCustomJobs();
    list.unshift(job);
    saveCustomJobs(list);
    return list;
  }

  function deleteCustomJob(id) {
    const list = loadCustomJobs().filter((j) => String(j.id) !== String(id));
    saveCustomJobs(list);
    return list;
  }

  function getTheme() {
    return localStorage.getItem(THEME_KEY) || localStorage.getItem("jf_theme") || "light";
  }

  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem("jf_theme", theme);
  }

  return {
    getSavedKey,
    load,
    getAll: load,
    getSaved: load,
    save,
    isSaved,
    has: isSaved,
    getStatus,
    setStatus,
    toggle,
    add,
    remove,
    clear,
    count,
    getAllIds,
    savedIds: getAllIds,
    ids: getAllIds,
    loadCustomJobs,
    saveCustomJobs,
    addCustomJob,
    deleteCustomJob,
    getTheme,
    setTheme
  };
})();
