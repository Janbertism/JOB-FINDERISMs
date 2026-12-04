// File: js/core/auth.js
// Renders signed-in user state in the navbar and intercepts Sign Out to prevent broken redirects

(() => {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem("jf_user_profile") || "null");
    } catch {
      return null;
    }
  }

  function getLoginHref() {
    const path = window.location.pathname || "/";
    const inHtmlSubdir = path.includes("/html/");
    const currentFile = path.split("/").pop() || "jobs.html";

    if (inHtmlSubdir) {
      return `login.html?redirect=${encodeURIComponent(currentFile)}`;
    }
    return `html/login.html?redirect=${encodeURIComponent("../" + currentFile)}`;
  }

  function handleSignOut(e) {
    if (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
    }
    localStorage.removeItem("jf_user_profile");
    window.location.replace(getLoginHref());
  }

  // Capture-phase listener overrides any broken Sign Out handler in home.js
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("#navbar-signout-btn, #sign-out-btn, [data-action='signout']");
      if (btn) {
        handleSignOut(e);
        return;
      }
      const anyButton = e.target.closest("button, a");
      if (anyButton && anyButton.textContent && anyButton.textContent.trim().toLowerCase() === "sign out") {
        handleSignOut(e);
      }
    },
    true
  );

  function renderAuthNavbar() {
    const authContainer = document.getElementById("auth-container");
    if (!authContainer) return;

    const user = getCurrentUser();
    if (user && (user.name || user.email)) {
      const displayName = String(user.name || user.email)
        .replace(/\s*\(\d+\)\s*$/, "")
        .trim();

      authContainer.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.6rem; background: var(--bg-subtle); padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border-color);">
          <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">${escapeHtml(displayName)}</span>
          <button id="navbar-signout-btn" type="button" style="background: none; border: none; color: #dc2626; font-size: 0.75rem; font-weight: 700; cursor: pointer;" title="Sign Out">Sign Out</button>
        </div>
      `;

      document.getElementById("navbar-signout-btn")?.addEventListener("click", handleSignOut);
      return;
    }

    authContainer.innerHTML = `
      <a href="${getLoginHref()}" id="sign-in-btn" class="icon-btn" style="font-size: 0.85rem; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; padding: 0.4rem 0.75rem; white-space: nowrap; width: auto; border: 1px solid var(--border-color); border-radius: 8px; background: var(--bg-card); color: var(--text-primary);">Sign In</a>
    `;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderAuthNavbar);
  } else {
    renderAuthNavbar();
  }

  window.addEventListener("storage", (e) => {
    if (e.key === "jf_user_profile" || e.key === null) {
      renderAuthNavbar();
    }
  });
})();
