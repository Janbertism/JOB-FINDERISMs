// File: js/pages/home.js
// Main controller for the Nearby Job Finder homepage (all-jobs + student-friendly edition)

(function () {
  const state = {
    allJobs: [],
    filteredJobs: [],
    selectedJobId: null,
    userLat: 10.3308, // Default: Cebu IT Park
    userLng: 123.9063,
    radiusKm: 15,
    keyword: "",
    age: null,
    setup: "all",
    type: "all",
    studentFriendlyOnly: false
  };

  function applyQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const loc = params.get("loc");
    const type = params.get("type");
    const setup = params.get("setup");
    const student = params.get("student");

    if (q) {
      state.keyword = q;
      const keywordInput = document.getElementById("keyword-input");
      if (keywordInput) keywordInput.value = q;
    }

    if (loc) {
      const [lat, lng] = loc.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) {
        state.userLat = lat;
        state.userLng = lng;
        const locationSelect = document.getElementById("location-select");
        if (locationSelect) locationSelect.value = loc;
      }
    }

    if (type) {
      state.type = type.toLowerCase();
      document.querySelectorAll("#type-chips .chip[data-type]").forEach((c) => {
        c.classList.toggle("active", c.dataset.type === state.type);
      });
    }

    if (setup) {
      state.setup = setup.toLowerCase();
      document.querySelectorAll("#setup-chips .chip[data-setup]").forEach((c) => {
        c.classList.toggle("active", c.dataset.setup === state.setup);
      });
    }

    if (student === "1" || student === "true") {
      state.studentFriendlyOnly = true;
      const studentChip = document.getElementById("student-friendly-chip");
      if (studentChip) studentChip.classList.add("active");
    }
  }

  function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    if (window.Geo && typeof window.Geo.distanceKm === "function") {
      return window.Geo.distanceKm(lat1, lon1, lat2, lon2);
    }
    if (window.Geo && typeof window.Geo.haversine === "function") {
      return window.Geo.haversine(lat1, lon1, lat2, lon2);
    }
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatSalary(min, max) {
    if (window.Utils && typeof window.Utils.formatSalary === "function") {
      return window.Utils.formatSalary(min, max);
    }
    return `₱${Number(min).toLocaleString()} – ₱${Number(max).toLocaleString()}/mo`;
  }

  function isStudentFriendlyJob(job) {
    if (job && job.studentFriendly) return true;

    const typeStr = String(job.type || "").toLowerCase();
    const minAge = Number(job.minAge || 18);
    const haystack = [
      job.title,
      job.company,
      job.description,
      ...(job.requirements || []),
      ...(job.perks || [])
    ]
      .join(" ")
      .toLowerCase();

    const studentKeywords = [
      "part-time",
      "part time",
      "intern",
      "internship",
      "ojt",
      "trainee",
      "apprentice",
      "student",
      "working student",
      "entry",
      "entry-level",
      "entry level",
      "flexible",
      "shifting",
      "no experience",
      "beginner",
      "fresh grad"
    ];

    return (
      typeStr.includes("part") ||
      minAge <= 20 ||
      studentKeywords.some((kw) => haystack.includes(kw))
    );
  }

  function migrateLegacySaved() {
    try {
      const legacy = JSON.parse(localStorage.getItem("jf_saved_jobs") || "[]");
      if (Array.isArray(legacy) && legacy.length > 0 && window.SavedStorage) {
        const current = SavedStorage.load();
        legacy.forEach((id) => {
          if (!current[id]) current[String(id)] = "Saved";
        });
        SavedStorage.save(current);
        localStorage.removeItem("jf_saved_jobs");
      }
    } catch (e) {}
  }

  function getSavedIds() {
    if (window.SavedStorage) {
      return SavedStorage.savedIds().map(String);
    }
    try {
      return JSON.parse(localStorage.getItem("jf_saved_jobs") || "[]").map(String);
    } catch (e) {
      return [];
    }
  }

  function toggleSavedId(id) {
    if (window.SavedStorage) {
      const map = SavedStorage.load();
      if (map[id]) {
        delete map[id];
      } else {
        map[id] = "Saved";
      }
      SavedStorage.save(map);
    }
    updateSavedBadge();
  }

  function updateSavedBadge() {
    const badge = document.getElementById("saved-count-badge");
    if (badge) badge.textContent = getSavedIds().length;
  }

  function initAuth() {
    const authContainer = document.getElementById("auth-container");
    if (!authContainer) return;

    function renderAuthUI() {
      const storedUser = localStorage.getItem("jf_user_profile");
      if (storedUser) {
        const user = JSON.parse(storedUser);
        authContainer.innerHTML = `
          <div style="display: flex; align-items: center; gap: 0.6rem; background: var(--bg-subtle); padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border-color);">
            <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">${user.name}</span>
            <button id="signout-btn" style="background: none; border: none; color: #dc2626; font-size: 0.75rem; font-weight: 700; cursor: pointer;" title="Sign Out">Sign Out</button>
          </div>
        `;
        const signoutBtn = document.getElementById("signout-btn");
        if (signoutBtn) {
          signoutBtn.addEventListener("click", () => {
            localStorage.removeItem("jf_user_profile");
            sessionStorage.removeItem("jf_session_verified");
            window.location.href = "landing.html";
          });
        }
      } else {
        authContainer.innerHTML = `
          <a href="html/login.html" class="btn-secondary" style="padding: 0.5rem 1rem; border-radius: 10px; font-weight: 600; font-size: 0.88rem; text-decoration: none; display: inline-flex; align-items: center; pointer-events: auto; cursor: pointer;">Sign In</a>
        `;
      }
    }

    renderAuthUI();
  }

  function filterAndSortJobs() {
    const enriched = state.allJobs.map((job) => ({
      ...job,
      distance: calculateDistanceKm(state.userLat, state.userLng, job.lat, job.lng),
      studentFriendly: isStudentFriendlyJob(job)
    }));

    state.filteredJobs = enriched
      .filter((job) => {
        const withinRadius = job.setup === "remote" || job.distance <= state.radiusKm;
        const matchesAge = !state.age || state.age >= (job.minAge || 18);
        const matchesSetup =
          state.setup === "all" ||
          (job.setup || "").toLowerCase() === state.setup.toLowerCase();
        const matchesType =
          state.type === "all" ||
          (job.type || "").toLowerCase() === state.type.toLowerCase();
        const matchesStudent = !state.studentFriendlyOnly || job.studentFriendly;
        const q = state.keyword.trim().toLowerCase();
        const matchesKeyword =
          !q ||
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          (job.locationName || "").toLowerCase().includes(q) ||
          (job.description || "").toLowerCase().includes(q) ||
          (job.requirements || []).some((r) => r.toLowerCase().includes(q)) ||
          (job.perks || []).some((p) => p.toLowerCase().includes(q));

        return (
          withinRadius &&
          matchesAge &&
          matchesSetup &&
          matchesType &&
          matchesStudent &&
          matchesKeyword
        );
      })
      .sort((a, b) => a.distance - b.distance);

    renderFeed();
    syncMap();
  }

  function renderFeed() {
    const feedEl = document.getElementById("jobs-feed") || document.getElementById("jobsFeed");
    const countEl = document.getElementById("results-count") || document.getElementById("resultsCount");
    if (!feedEl) return;

    if (countEl) {
      const label = state.studentFriendlyOnly ? "student-friendly job" : "job";
      const plural = state.filteredJobs.length === 1 ? "" : "s";
      countEl.textContent = `${state.filteredJobs.length} ${label}${plural} near you`;
    }

    if (state.filteredJobs.length === 0) {
      feedEl.innerHTML = `
        <div class="empty-state">
          <h3>No matching jobs within ${state.radiusKm} km</h3>
          <p>Try widening your distance radius, turning off Student-Friendly only, or clearing filters.</p>
        </div>
      `;
      return;
    }

    const savedIds = getSavedIds();

    feedEl.innerHTML = state.filteredJobs
      .map((job) => {
        const isSaved = savedIds.includes(String(job.id));
        const isSelected = String(job.id) === String(state.selectedJobId);
        return `
          <article class="job-card ${isSelected ? "selected" : ""}" data-job-id="${job.id}">
            <div class="card-top">
              <div>
                <h3 class="job-title">${job.title}</h3>
                <p class="company-name">${job.company}${job.locationName ? " • " + job.locationName : ""}</p>
              </div>
              <button type="button" class="bookmark-btn ${isSaved ? "saved" : ""}" data-save-id="${job.id}" title="Save Job">
                ${isSaved ? "Saved" : "Save"}
              </button>
            </div>

            <div class="badge-row">
              <span class="pill distance-pill">${job.distance.toFixed(1)} km away</span>
              <span class="pill setup-pill">${job.setup}</span>
              <span class="pill type-pill">${job.type}</span>
              <span class="pill age-pill">${job.minAge}+ yrs</span>
              ${job.studentFriendly ? `<span class="pill type-pill">Student-Friendly</span>` : ""}
            </div>

            <div class="salary-line">${formatSalary(job.salaryMin, job.salaryMax)}</div>
            <p class="posted-date">Posted: ${job.postedAt}</p>
          </article>
        `;
      })
      .join("");

    feedEl.querySelectorAll(".job-card").forEach((card) => {
      const jobId = card.dataset.jobId;
      card.addEventListener("click", (e) => {
        if (e.target.closest(".bookmark-btn")) return;
        selectJob(jobId);
      });
    });

    feedEl.querySelectorAll(".bookmark-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        toggleSavedId(btn.dataset.saveId);
        renderFeed();
      });
    });

    if (!state.selectedJobId && state.filteredJobs.length > 0) {
      selectJob(state.filteredJobs[0].id);
    }
  }

  function selectJob(jobId) {
    state.selectedJobId = jobId;
    const job =
      state.filteredJobs.find((j) => String(j.id) === String(jobId)) ||
      state.allJobs.find((j) => String(j.id) === String(jobId));
    if (!job) return;

    document.querySelectorAll(".job-card").forEach((el) => {
      el.classList.toggle("selected", String(el.dataset.jobId) === String(jobId));
    });

    const studentBadge = isStudentFriendlyJob(job)
      ? `<span class="pill type-pill">Student-Friendly</span>`
      : "";

    const detailsEl =
      document.getElementById("job-details-panel") || document.getElementById("jobDetails");
    if (detailsEl) {
      detailsEl.innerHTML = `
        <div class="details-header" style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center;">
          <span class="pill distance-pill">${job.distance ? job.distance.toFixed(1) + " km away" : "Nearby"}</span>
          ${studentBadge}
        </div>
        <h2>${job.title}</h2>
        <p class="company-sub">${job.company}${job.locationName ? " • " + job.locationName : ""} • ${job.setup} • ${job.type}</p>
        <div class="salary-highlight">${formatSalary(job.salaryMin, job.salaryMax)}</div>

        <h4>Role Overview</h4>
        <p>${job.description}</p>

        <h4>Requirements & Qualifications</h4>
        <ul class="checklist">
          ${(job.requirements || []).map((req) => `<li>${req}</li>`).join("")}
        </ul>

        <h4>Benefits & Perks</h4>
        <div class="perks-wrap">
          ${(job.perks || []).map((perk) => `<span class="perk-tag">${perk}</span>`).join("")}
        </div>

        <div class="details-actions">
          <button id="open-apply-btn" type="button" class="btn-primary" style="cursor: pointer; pointer-events: auto;">Apply Now</button>
          <a href="https://www.google.com/maps/search/?api=1&query=${job.lat},${job.lng}" target="_blank" rel="noopener" class="btn-secondary" style="cursor: pointer; pointer-events: auto;">
            Open in Google Maps
          </a>
        </div>
      `;

      const applyBtn = document.getElementById("open-apply-btn");
      if (applyBtn) {
        applyBtn.addEventListener("click", () => openApplyModal(job));
      }
    }

    if (window.JobMap) {
      if (typeof window.JobMap.flyToJob === "function") {
        window.JobMap.flyToJob(job);
      } else if (typeof window.JobMap.focusJob === "function") {
        window.JobMap.focusJob(job);
      }
    }
  }

  function closeApplyModal() {
    const modal = document.getElementById("apply-modal") || document.getElementById("applyModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.style.pointerEvents = "none";
    modal.style.display = "";
  }

  function openApplyModal(job) {
    const modal = document.getElementById("apply-modal") || document.getElementById("applyModal");
    const body = document.getElementById("modal-body") || document.getElementById("modalBody");
    if (!modal || !body) return;

    const emailAddress = job.applyEmail || "hr@company.example";
    const subjectText = `Application for ${job.title} - JobFinder Near Me`;
    const bodyText = `Hello ${job.company} Hiring Team,\n\nI would like to apply for the ${job.title} role (${job.type}, ${job.setup}). I am excited about the opportunity and happy to share my availability and experience.\n\nBest regards,`;

    const mailtoUrl = `mailto:${encodeURIComponent(emailAddress)}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}&su=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;

    const locationUrl = job.applyUrl && /^https?:\/\//i.test(job.applyUrl)
      ? job.applyUrl
      : `https://www.google.com/maps/search/?api=1&query=${job.lat},${job.lng}`;

    body.innerHTML = `
      <h3 style="margin-top: 0;">Apply to ${job.company}</h3>
      <p>Position: <strong>${job.title}</strong> (${formatSalary(job.salaryMin, job.salaryMax)})</p>
      <p style="font-size:0.86rem; color:var(--text-secondary); margin-top:4px;">Tip: If you are a student or part-time applicant, feel free to include your schedule availability in your message.</p>
      <div class="modal-cta-group" style="display:flex; flex-direction:column; gap:10px; margin-top:16px; pointer-events:auto;">
        <a href="${mailtoUrl}" class="btn-primary" id="confirm-email-apply" style="text-align:center; text-decoration:none; pointer-events:auto; cursor:pointer;">
          Send Email Application (${emailAddress})
        </a>
        <a href="${gmailUrl}" target="_blank" rel="noopener" class="btn-secondary" style="text-align:center; text-decoration:none; pointer-events:auto; cursor:pointer;">
          Compose in Gmail (Web)
        </a>
        <a href="${locationUrl}" target="_blank" rel="noopener" class="btn-secondary" style="text-align:center; text-decoration:none; pointer-events:auto; cursor:pointer;">
          Open Posted Location / Portal
        </a>
        <button type="button" id="copy-apply-email-btn" class="btn-secondary" style="pointer-events:auto; cursor:pointer;">
          Copy HR Email (${emailAddress})
        </button>
        <span id="apply-copy-status" style="font-size:0.84rem; font-weight:600; color:#16a34a; display:none;"></span>
      </div>
    `;

    modal.classList.remove("hidden");
    modal.style.pointerEvents = "auto";
    modal.style.display = "flex";
    modal.style.alignItems = "center";
    modal.style.justifyContent = "center";

    const sheet = modal.querySelector(".modal-sheet");
    if (sheet) {
      sheet.style.pointerEvents = "auto";
      sheet.style.position = "relative";
      sheet.style.zIndex = "1002";
    }

    const markApplied = () => {
      if (window.SavedStorage && typeof SavedStorage.setStatus === "function") {
        SavedStorage.setStatus(String(job.id), "Applied");
        updateSavedBadge();
        renderFeed();
      }
    };

    document.getElementById("confirm-email-apply")?.addEventListener("click", markApplied);
    document.getElementById("copy-apply-email-btn")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(emailAddress);
        const st = document.getElementById("apply-copy-status");
        if (st) {
          st.textContent = `Copied ${emailAddress} to clipboard.`;
          st.style.display = "block";
        }
        markApplied();
      } catch {
        alert(`HR Email: ${emailAddress}`);
      }
    });
  }

  function syncMap() {
    if (!window.JobMap) return;
    if (typeof window.JobMap.setUserLocation === "function") {
      window.JobMap.setUserLocation(state.userLat, state.userLng);
    }
    if (typeof window.JobMap.renderPins === "function") {
      window.JobMap.renderPins(state.filteredJobs);
      if (typeof window.JobMap.setPinClickHandler === "function") {
        window.JobMap.setPinClickHandler((jobId) => selectJob(jobId));
      }
    }
  }

  function setCustomGpsOption(lat, lng) {
    const locationSelect = document.getElementById("location-select");
    if (!locationSelect) return;

    const coordsValue = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    let gpsOption = locationSelect.querySelector('option[data-gps="1"]');
    if (!gpsOption) {
      gpsOption = document.createElement("option");
      gpsOption.setAttribute("data-gps", "1");
      locationSelect.prepend(gpsOption);
    }
    gpsOption.value = coordsValue;
    gpsOption.textContent = `My Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    locationSelect.value = coordsValue;
  }

  function bindControls() {
    const keywordInput = document.getElementById("keyword-input");
    if (keywordInput) {
      keywordInput.addEventListener("input", (e) => {
        state.keyword = e.target.value;
        filterAndSortJobs();
      });
    }

    const locationSelect = document.getElementById("location-select");
    if (locationSelect) {
      locationSelect.addEventListener("change", (e) => {
        const [lat, lng] = e.target.value.split(",").map(Number);
        if (!isNaN(lat) && !isNaN(lng)) {
          state.userLat = lat;
          state.userLng = lng;
          const gpsBtn = document.getElementById("use-gps-btn");
          if (gpsBtn && !e.target.selectedOptions[0]?.hasAttribute("data-gps")) {
            gpsBtn.textContent = "Use GPS";
          }
          filterAndSortJobs();
        }
      });
    }

    const gpsBtn = document.getElementById("use-gps-btn");
    if (gpsBtn) {
      gpsBtn.addEventListener("click", () => {
        if (!navigator.geolocation) {
          alert("Geolocation is not supported by your browser.");
          return;
        }
        gpsBtn.textContent = "Locating...";
        gpsBtn.disabled = true;

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            state.userLat = pos.coords.latitude;
            state.userLng = pos.coords.longitude;
            setCustomGpsOption(state.userLat, state.userLng);
            gpsBtn.textContent = "GPS Active";
            gpsBtn.disabled = false;
            filterAndSortJobs();
          },
          (err) => {
            gpsBtn.textContent = "Use GPS";
            gpsBtn.disabled = false;
            const reasons = {
              1: "Location permission was denied. Click the icon on the left side of the Chrome address bar and set Location to Allow.",
              2: "Position unavailable. Make sure your PC/device Location Services and Wi-Fi are turned on.",
              3: "Location request timed out. Please try again or pick an area from the dropdown."
            };
            alert(reasons[err.code] || "Unable to retrieve GPS location. Please choose an area from the dropdown.");
          },
          {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 60000
          }
        );
      });
    }

    const radiusSlider = document.getElementById("radius-slider");
    const radiusValue = document.getElementById("radius-value");
    if (radiusSlider) {
      radiusSlider.addEventListener("input", (e) => {
        state.radiusKm = Number(e.target.value);
        if (radiusValue) radiusValue.textContent = `${state.radiusKm} km`;
        filterAndSortJobs();
      });
    }

    const ageInput = document.getElementById("age-input");
    if (ageInput) {
      ageInput.addEventListener("input", (e) => {
        state.age = e.target.value ? Number(e.target.value) : null;
        filterAndSortJobs();
      });
    }

    document.querySelectorAll("#setup-chips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#setup-chips .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.setup = chip.dataset.setup;
        filterAndSortJobs();
      });
    });

    document.querySelectorAll("#type-chips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#type-chips .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.type = chip.dataset.type;
        filterAndSortJobs();
      });
    });

    const typeChipsContainer = document.getElementById("type-chips");
    if (typeChipsContainer && !document.getElementById("student-friendly-chip")) {
      const studentChip = document.createElement("button");
      studentChip.type = "button";
      studentChip.id = "student-friendly-chip";
      studentChip.className = "chip";
      studentChip.textContent = "Student-Friendly";
      studentChip.addEventListener("click", () => {
        state.studentFriendlyOnly = !state.studentFriendlyOnly;
        studentChip.classList.toggle("active", state.studentFriendlyOnly);
        filterAndSortJobs();
      });
      typeChipsContainer.appendChild(studentChip);
    }

    const closeModal = document.getElementById("close-modal-btn");
    const modal = document.getElementById("apply-modal");
    if (closeModal && modal) {
      closeModal.style.pointerEvents = "auto";
      closeModal.style.cursor = "pointer";
      closeModal.addEventListener("click", closeApplyModal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeApplyModal();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    migrateLegacySaved();
    state.allJobs = window.JobAPI ? window.JobAPI.fetchJobs() : [];

    if (window.JobMap && typeof window.JobMap.init === "function") {
      window.JobMap.init("jobs-map", state.allJobs, {
        center: [state.userLat, state.userLng],
        onPinClick: (jobId) => selectJob(jobId)
      });
    }

    updateSavedBadge();
    initAuth();
    bindControls();
    applyQueryParams();
    filterAndSortJobs();
  });
})();