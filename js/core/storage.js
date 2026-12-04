// File: js/core/storage.js
// localStorage helpers for saved jobs, application statuses, custom jobs,
// and theme preference. All keys namespaced under "jobfinder_".

const STORAGE_KEY_SAVED = "jobfinder_saved";
const STORAGE_KEY_CUSTOM = "jobfinder_custom_jobs";
const STORAGE_KEY_THEME = "jobfinder_theme";

const SavedStorage = {
  // ---------- Saved jobs + application status ----------
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAVED);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      console.warn("Failed to read saved jobs from localStorage", e);
      return {};
    }
  },

  save(map) {
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(map));
      window.dispatchEvent(new CustomEvent("jf:saved-jobs-changed", { detail: { map } }));
    } catch (e) {
      console.warn("Failed to write saved jobs to localStorage", e);
    }
  },

  getStatus(jobId) {
    if (jobId === undefined || jobId === null) return null;
    return this.load()[String(jobId)] || null;
  },

  setStatus(jobId, status) {
    if (jobId === undefined || jobId === null) return this.load();
    const key = String(jobId);
    const map = this.load();
    if (status) map[key] = status;
    else delete map[key];
    this.save(map);
    return map;
  },

  toggleSaved(jobId) {
    if (jobId === undefined || jobId === null) return this.load();
    const key = String(jobId);
    const map = this.load();
    if (map[key]) delete map[key];
    else map[key] = "saved";
    this.save(map);
    return map;
  },

  savedIds() {
    return Object.keys(this.load());
  },

  getSavedIds() {
    return this.savedIds();
  },

  count() {
    return Object.keys(this.load()).length;
  },

  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY_SAVED);
      window.dispatchEvent(new CustomEvent("jf:saved-jobs-changed", { detail: { map: {} } }));
    } catch (e) {
      console.warn("Failed to clear saved jobs", e);
    }
  },

  // ---------- Custom jobs (employer portal) ----------
  loadCustomJobs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CUSTOM);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.warn("Failed to read custom jobs", e);
      return [];
    }
  },

  saveCustomJobs(jobs) {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(jobs));
    } catch (e) {
      console.warn("Failed to write custom jobs", e);
    }
  },

  addCustomJob(job) {
    const all = this.loadCustomJobs();
    all.push(job);
    this.saveCustomJobs(all);
    return all;
  },

  /** Delete a custom posted job by id */
  deleteCustomJob(id) {
    const all = this.loadCustomJobs();
    const filtered = all.filter((job) => String(job.id) !== String(id));
    this.saveCustomJobs(filtered);
    return filtered;
  },

  // ---------- Theme ----------
  getTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) || "light";
    } catch (e) {
      return "light";
    }
  },

  setTheme(theme) {
    try { localStorage.setItem(STORAGE_KEY_THEME, theme); }
    catch (e) { /* ignore */ }
  }
};

window.SavedStorage = SavedStorage;
