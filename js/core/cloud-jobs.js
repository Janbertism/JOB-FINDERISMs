// File: js/core/cloud-jobs.js
// Pure HTML/CSS/JS job sync helper (uses fetch + localStorage, no SQL or backend required)

window.CloudJobs = (() => {
  // Optional: set a free JSON endpoint URL (e.g., JSONBin/REST endpoint) if you want cross-device sync.
  // Leave empty ("") to run 100% locally in the browser using HTML + CSS + JS + localStorage.
  const SHARED_ENDPOINT_URL = "";
  const SHARED_API_KEY = "";

  function isCloudEnabled() {
    return Boolean(SHARED_ENDPOINT_URL && SHARED_ENDPOINT_URL.trim().length > 0);
  }

  function getLocalJobs() {
    if (window.SavedStorage && typeof SavedStorage.loadCustomJobs === "function") {
      return SavedStorage.loadCustomJobs();
    }
    try {
      const list = JSON.parse(localStorage.getItem("jobfinder_custom_jobs") || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function setLocalJobs(jobs) {
    const safeList = Array.isArray(jobs) ? jobs : [];
    if (window.SavedStorage && typeof SavedStorage.saveCustomJobs === "function") {
      SavedStorage.saveCustomJobs(safeList);
      return;
    }
    localStorage.setItem("jobfinder_custom_jobs", JSON.stringify(safeList));
  }

  function buildHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (SHARED_API_KEY) {
      headers["X-Master-Key"] = SHARED_API_KEY;
      headers["Authorization"] = `Bearer ${SHARED_API_KEY}`;
    }
    return headers;
  }

  async function fetchAll() {
    const localJobs = getLocalJobs();
    if (!isCloudEnabled()) return localJobs;

    try {
      const res = await fetch(SHARED_ENDPOINT_URL, { headers: buildHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const cloudJobs = Array.isArray(data)
        ? data
        : Array.isArray(data?.record?.jobs)
        ? data.record.jobs
        : Array.isArray(data?.jobs)
        ? data.jobs
        : null;

      if (cloudJobs) {
        setLocalJobs(cloudJobs);
        return cloudJobs;
      }
      return localJobs;
    } catch {
      return localJobs;
    }
  }

  async function syncListToCloud(jobs) {
    if (!isCloudEnabled()) return { ok: true, mode: "local" };
    try {
      const res = await fetch(SHARED_ENDPOINT_URL, {
        method: "PUT",
        headers: buildHeaders(),
        body: JSON.stringify({ jobs })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true, mode: "cloud" };
    } catch (err) {
      return { ok: false, mode: "local", error: err.message };
    }
  }

  async function upsertJob(job) {
    const current = getLocalJobs();
    const idx = current.findIndex((item) => String(item.id) === String(job.id));
    const next = idx >= 0 ? current.map((item, i) => (i === idx ? job : item)) : [job, ...current];
    setLocalJobs(next);
    return syncListToCloud(next);
  }

  async function deleteJob(id) {
    const next = getLocalJobs().filter((item) => String(item.id) !== String(id));
    setLocalJobs(next);
    return syncListToCloud(next);
  }

  return {
    isCloudEnabled,
    fetchAll,
    upsertJob,
    deleteJob
  };
})();
