// File: js/components/map.js
// Leaflet.js map wrapper for the Nearby Job Finder page.
// Exposes window.JobMap following the project's global window.* script pattern.

const JobMap = {
  map: null,
  pinLayer: null,
  userLayer: null,
  jobs: [],
  onPinClick: null,
  _focusTimer: null,

  /**
   * Create the Leaflet map inside #jobs-map, add the tile layer, and
   * render pins for the given jobs.
   * @param {string} mapId
   * @param {Object[]} jobs
   * @param {object} [opts]
   * @returns {L.Map|null}
   */
  init(mapId, jobs = [], opts = {}) {
    const el = document.getElementById(mapId);
    if (!el || !window.L) {
      console.warn("Leaflet or map element missing.");
      return null;
    }

    if (this.map) {
      this.map.remove();
      this.map = null;
    }

    const center = opts.center || [10.323, 123.954];
    const zoom = opts.zoom || 12;

    this.map = L.map(el, { zoomControl: true }).setView(center, zoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(this.map);

    this.pinLayer = L.layerGroup().addTo(this.map);
    this.userLayer = L.layerGroup().addTo(this.map);
    this.jobs = jobs;
    this.onPinClick = opts.onPinClick || null;

    this.renderPins(jobs);

    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 150);

    return this.map;
  },

  /** Clear and re-render pins for the given job list. */
  renderPins(jobs) {
    if (!this.map || !this.pinLayer) return;
    this.pinLayer.clearLayers();
    this.jobs = jobs;

    jobs.forEach((job) => {
      const lat = Number(job.lat);
      const lng = Number(job.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const marker = L.marker([lat, lng]).addTo(this.pinLayer);
      marker.jobId = job.id;
      marker.bindPopup(this.buildPopup(job));
      marker.on("click", () => this.firePinClick(job.id));
    });
  },

  /** Build the HTML shown in a pin's popup. */
  buildPopup(job) {
    const esc = (window.JFUtils && JFUtils.escapeHtml)
      ? JFUtils.escapeHtml
      : (s) => String(s ?? "");
    const salary = (window.JFUtils && JFUtils.formatSalaryRange)
      ? JFUtils.formatSalaryRange(job.salaryMin, job.salaryMax)
      : (job.salaryMin != null && job.salaryMax != null
        ? `₱${Number(job.salaryMin).toLocaleString()} – ₱${Number(job.salaryMax).toLocaleString()}/mo`
        : "");
    const locLine = job.locationName ? `<span>${esc(job.locationName)}</span><br/>` : "";

    return (
      '<div class="map-popup">' +
      "<strong>" + esc(job.title) + "</strong><br/>" +
      "<span>" + esc(job.company) + "</span><br/>" +
      locLine +
      "<span>" + esc(salary) + "</span>" +
      "</div>"
    );
  },

  /** Notify listeners that a pin was clicked. */
  firePinClick(jobId) {
    if (this.onPinClick) this.onPinClick(jobId);
  },

  /** Register a pin-click handler (used by the results panel to sync cards). */
  setPinClickHandler(fn) {
    this.onPinClick = fn;
  },

  /**
   * Add/update the user's current-location marker without overriding an active job focus.
   * @param {number} lat
   * @param {number} lng
   * @param {boolean} [shouldPan=false]
   */
  setUserLocation(lat, lng, shouldPan = false) {
    if (!this.map) return;
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return;

    this.userLayer.clearLayers();

    L.circleMarker([numLat, numLng], {
      radius: 8,
      color: "#2563eb",
      fillColor: "#3b82f6",
      fillOpacity: 0.9
    }).addTo(this.userLayer).bindPopup("You are here");

    L.marker([numLat, numLng], {
      icon: L.divIcon({
        className: "user-dot",
        html: '<div style="width:14px;height:14px;background:#1d4ed8;border:3px solid #fff;border-radius:50%"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      })
    }).addTo(this.userLayer);

    if (shouldPan) {
      this.map.flyTo([numLat, numLng], Math.max(this.map.getZoom(), 13), { duration: 0.5 });
      setTimeout(() => {
        if (this.map) this.map.invalidateSize();
      }, 150);
    }
  },

  /** Fly the map to a job's exact coordinates and open its pin popup. */
  flyToJob(job) {
    if (!this.map || !job) return;
    const lat = Number(job.lat);
    const lng = Number(job.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    if (this._focusTimer) {
      clearTimeout(this._focusTimer);
    }

    this.map.stop();
    this.map.flyTo([lat, lng], Math.max(this.map.getZoom(), 16), { duration: 0.45 });

    this._focusTimer = setTimeout(() => {
      if (!this.map) return;
      this.map.invalidateSize();
      this.openPinPopup(job.id);
    }, 200);
  },

  /** Open the popup of the pin matching the given job id. */
  openPinPopup(jobId) {
    if (!this.pinLayer) return;
    this.pinLayer.eachLayer((layer) => {
      if (String(layer.jobId) === String(jobId) && layer.openPopup) {
        layer.openPopup();
      }
    });
  }
};

// Expose globally.
window.JobMap = JobMap;