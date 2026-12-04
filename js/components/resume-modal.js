// File: js/components/resume-modal.js
(() => {
  const BASE_RESUME_KEY = "jf_applicant_resume";
  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_EXTS = [".pdf", ".doc", ".docx"];

  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem("jf_user_profile") || "null");
    } catch {
      return null;
    }
  }

  function getScopedResumeKey() {
    const user = getCurrentUser();
    const identifier = user && (user.email || user.id || user.name);
    if (!identifier) return `${BASE_RESUME_KEY}_guest`;
    const safeId = String(identifier).trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
    return `${BASE_RESUME_KEY}_${safeId}`;
  }

  function loadResume() {
    try {
      return JSON.parse(localStorage.getItem(getScopedResumeKey()) || "null");
    } catch {
      return null;
    }
  }

  function ensureModalExists() {
    if (document.getElementById("resume-modal")) return;

    const modalWrapper = document.createElement("div");
    modalWrapper.innerHTML = `
      <div id="resume-modal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="resume-modal-title" style="position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,0.5);">
        <div class="modal-sheet" style="border-radius: 20px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-width: 540px; width: 92%; max-height: 90vh; overflow-y: auto; padding: 1.75rem; background: var(--bg-card); color: var(--text-primary); position: relative;">
          <button id="close-resume-modal-btn" class="close-btn" type="button" aria-label="Close modal">&times;</button>
          <h2 id="resume-modal-title" style="font-size: 1.3rem; font-weight: 800; margin: 0 0 0.35rem;">Student &amp; Applicant Resume</h2>
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin: 0 0 1.25rem;">
            Upload your resume or add your school, availability, and skills so employers can review your profile.
          </p>

          <div id="saved-resume-preview" style="display: none; padding: 0.9rem 1rem; border-radius: 12px; background: var(--bg-subtle); border: 1px solid var(--border-color); margin-bottom: 1.25rem; font-size: 0.88rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;">
              <div>
                <strong id="preview-resume-name">Resume</strong>
                <div id="preview-resume-meta" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.15rem;"></div>
              </div>
              <button id="delete-resume-btn" type="button" style="padding: 0.35rem 0.7rem; border-radius: 8px; border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; font-size: 0.8rem; font-weight: 600; cursor: pointer;">Remove</button>
            </div>
          </div>

          <form id="resume-form" style="display: flex; flex-direction: column; gap: 1rem;">
            <div>
              <label for="resume-fullname" style="display: block; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.35rem;">Full Name *</label>
              <input type="text" id="resume-fullname" required placeholder="e.g., Maria Santos" style="width: 100%; box-sizing: border-box; padding: 0.7rem 0.9rem; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-subtle); color: var(--text-primary); font-family: inherit;" />
            </div>

            <div>
              <label for="resume-headline" style="display: block; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.35rem;">Target Role / Student Status *</label>
              <input type="text" id="resume-headline" required placeholder="e.g., 3rd Year BSIT Student — Part-Time / OJT" style="width: 100%; box-sizing: border-box; padding: 0.7rem 0.9rem; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-subtle); color: var(--text-primary); font-family: inherit;" />
            </div>

            <div>
              <label for="resume-skills" style="display: block; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.35rem;">Key Skills (comma-separated)</label>
              <input type="text" id="resume-skills" placeholder="e.g., HTML, CSS, Canva, Customer Service, Excel" style="width: 100%; box-sizing: border-box; padding: 0.7rem 0.9rem; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-subtle); color: var(--text-primary); font-family: inherit;" />
            </div>

            <div>
              <label for="resume-file" style="display: block; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.35rem;">Resume File (PDF, DOC, DOCX — max 5 MB)</label>
              <input type="file" id="resume-file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style="width: 100%; box-sizing: border-box; padding: 0.55rem; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-subtle); color: var(--text-primary); font-family: inherit; font-size: 0.85rem;" />
            </div>

            <div>
              <label for="resume-summary" style="display: block; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.35rem;">Class Schedule &amp; Availability Notes</label>
              <textarea id="resume-summary" rows="3" placeholder="Share your school/campus, free days or hours, and relevant projects or experience..." style="width: 100%; box-sizing: border-box; padding: 0.7rem 0.9rem; border: 1px solid var(--border-color); border-radius: 10px; background: var(--bg-subtle); color: var(--text-primary); font-family: inherit; resize: vertical;"></textarea>
            </div>

            <p id="resume-status-msg" style="display: none; margin: 0; font-size: 0.85rem; font-weight: 600;"></p>

            <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.25rem;">
              <button type="button" id="cancel-resume-btn" style="padding: 0.65rem 1rem; border-radius: 10px; border: 1px solid var(--border-color); background: var(--bg-subtle); color: var(--text-primary); font-weight: 600; cursor: pointer;">Cancel</button>
              <button type="submit" style="padding: 0.65rem 1.25rem; border-radius: 10px; border: none; background: var(--accent, #2557a7); color: #fff; font-weight: 700; cursor: pointer;">Save Resume</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(modalWrapper.firstElementChild);
  }

  function initResumeModal() {
    ensureModalExists();

    const resumeBtn = document.getElementById("resume-btn");
    const modal = document.getElementById("resume-modal");
    const closeBtn = document.getElementById("close-resume-modal-btn");
    const cancelBtn = document.getElementById("cancel-resume-btn");
    const deleteBtn = document.getElementById("delete-resume-btn");
    const form = document.getElementById("resume-form");
    const statusMsg = document.getElementById("resume-status-msg");

    const nameInput = document.getElementById("resume-fullname");
    const headlineInput = document.getElementById("resume-headline");
    const skillsInput = document.getElementById("resume-skills");
    const fileInput = document.getElementById("resume-file");
    const summaryInput = document.getElementById("resume-summary");

    const previewBox = document.getElementById("saved-resume-preview");
    const previewName = document.getElementById("preview-resume-name");
    const previewMeta = document.getElementById("preview-resume-meta");

    function updateButtonLabel() {
      const saved = loadResume();
      if (resumeBtn) {
        resumeBtn.textContent = saved ? "Resume (Saved)" : "My Resume";
      }
    }

    function showStatus(text, isError) {
      if (!statusMsg) return;
      statusMsg.textContent = text;
      statusMsg.style.color = isError ? "#dc2626" : "#16a34a";
      statusMsg.style.display = "block";
    }

    function populateForm() {
      const saved = loadResume();
      if (statusMsg) statusMsg.style.display = "none";
      if (fileInput) fileInput.value = "";

      if (saved) {
        nameInput.value = saved.fullName || "";
        headlineInput.value = saved.headline || "";
        skillsInput.value = (saved.skills || []).join(", ");
        summaryInput.value = saved.summary || "";

        previewBox.style.display = "block";
        previewName.textContent = saved.fileName ? `Attached: ${saved.fileName}` : `${saved.fullName} — Profile Resume`;
        previewMeta.textContent = `Updated ${new Date(saved.updatedAt).toLocaleDateString()}`;
      } else {
        const user = getCurrentUser();
        nameInput.value = (user && (user.name || user.fullName)) || "";
        headlineInput.value = "";
        skillsInput.value = "";
        summaryInput.value = "";
        previewBox.style.display = "none";
      }
    }

    function openModal() {
      populateForm();
      modal.classList.remove("hidden");
      modal.style.pointerEvents = "auto";
      modal.style.display = "flex";
      modal.style.alignItems = "center";
      modal.style.justifyContent = "center";
    }

    function closeModal() {
      modal.classList.add("hidden");
      modal.style.pointerEvents = "none";
      modal.style.display = "";
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });
    }

    resumeBtn?.addEventListener("click", openModal);
    closeBtn?.addEventListener("click", closeModal);
    cancelBtn?.addEventListener("click", closeModal);
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    deleteBtn?.addEventListener("click", () => {
      localStorage.removeItem(getScopedResumeKey());
      updateButtonLabel();
      populateForm();
      showStatus("Saved resume removed.", false);
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (statusMsg) statusMsg.style.display = "none";

      const fullName = nameInput.value.trim();
      const headline = headlineInput.value.trim();
      if (!fullName || !headline) {
        showStatus("Please enter your full name and target role.", true);
        return;
      }

      const existing = loadResume();
      let fileName = existing?.fileName || null;
      let fileDataUrl = existing?.fileDataUrl || null;
      let fileSize = existing?.fileSize || null;

      const selectedFile = fileInput.files?.[0];
      if (selectedFile) {
        const lowerName = selectedFile.name.toLowerCase();
        const validExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
        if (!validExt) {
          showStatus("Only PDF, DOC, or DOCX files are allowed.", true);
          return;
        }
        if (selectedFile.size > MAX_FILE_BYTES) {
          showStatus("File size must be 5 MB or smaller.", true);
          return;
        }
        try {
          fileDataUrl = await readFileAsDataUrl(selectedFile);
          fileName = selectedFile.name;
          fileSize = selectedFile.size;
        } catch {
          showStatus("Failed to read the selected resume file.", true);
          return;
        }
      }

      const resumePayload = {
        fullName,
        headline,
        skills: skillsInput.value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        summary: summaryInput.value.trim(),
        fileName,
        fileSize,
        fileDataUrl,
        updatedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem(getScopedResumeKey(), JSON.stringify(resumePayload));
        updateButtonLabel();
        populateForm();
        showStatus("Resume saved to your account!", false);
      } catch {
        showStatus("Storage limit reached. Try a smaller resume file.", true);
      }
    });

    localStorage.removeItem(BASE_RESUME_KEY);
    updateButtonLabel();
    window.addEventListener("storage", updateButtonLabel);
  }

  window.ResumeStorage = {
    getKey: getScopedResumeKey,
    load: loadResume
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initResumeModal);
  } else {
    initResumeModal();
  }
})();