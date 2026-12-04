// File: js/core/cloud-jobs.js
// Pure HTML/CSS/JS cross-device job sync (JSONBin REST API + localStorage fallback, no SQL)

window.CloudJobs = (() => {
  const SHARED_ENDPOINT_URL = "https://api.jsonbin.io/v3/b/6b12d15275de94618d4344e2";
  const SHARED_API_KEY = "$2a$10$eKlOQgh6o7.8s4vH6TjcvuIkfQgC6rKQ4vTg9UhRjbYNhKP7RPvae";
  const STORAGE_KEY = "jobfinder_custom_jobs";

  function isCloudEnabled() {
    return (
      Boolean(SHARED_ENDPOINT_URL && SHARED_ENDPOINT_URL.trim().length > 0) &&
      Boolean(SHARED_API_KEY && SHARED_API_KEY.trim().length > 0)
    );
  }

  function getLocalJobs() {
    if (window.SavedStorage && typeof SavedStorage.loadCustomJobs === "function") {
      return SavedStorage.loadCustomJobs();
    }
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeList));
  }

  function buildHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (SHARED_API_KEY && SHARED_API_KEY.trim().length > 0) {
      headers["X-Master-Key"] = SHARED_API_KEY.trim();
    }
    return headers;
  }

  function mergeJobs(primaryList, secondaryList) {
    const map = new Map();
    [...(Array.isArray(primaryList) ? primaryList : []), ...(Array.isArray(secondaryList) ? secondaryList : [])].forEach(
      (job) => {
        if (job && job.id !== undefined && job.id !== null) {
          map.set(String(job.id), job);
        }
      }
    );
    return Array.from(map.values());
  }

  async function fetchAll() {
    const localJobs = getLocalJobs();
    if (!isCloudEnabled()) return localJobs;

    try {
      const res = await fetch(SHARED_ENDPOINT_URL, {
        headers: buildHeaders(),
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const rawCloud = Array.isArray(data)
        ? data
        : Array.isArray(data?.record?.jobs)
        ? data.record.jobs
        : Array.isArray(data?.jobs)
        ? data.jobs
        : null;

      if (!rawCloud) return localJobs;

      const merged = mergeJobs(rawCloud, localJobs);
      setLocalJobs(merged);
      return merged;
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
    const latestFromCloud = await fetchAll();
    const idx = latestFromCloud.findIndex((item) => String(item.id) === String(job.id));
    const next =
      idx >= 0
        ? latestFromCloud.map((item, i) => (i === idx ? { ...item, ...job } : item))
        : [job, ...latestFromCloud];
    setLocalJobs(next);
    return syncListToCloud(next);
  }

  async function deleteJob(id) {
    const latestFromCloud = await fetchAll();
    const next = latestFromCloud.filter((item) => String(item.id) !== String(id));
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
