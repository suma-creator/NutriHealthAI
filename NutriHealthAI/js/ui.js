/* =========================================================================
   ui.js — shared UI helpers used on every page
   - Toast notifications
   - Page loader
   - Dark mode toggle (saved in localStorage)
   - Mobile sidebar / nav toggle
   - Small DOM helpers
   ========================================================================= */

/* ---------- Toast notifications ---------- */
// Call showToast("Water logged!", "success") from any page.
function showToast(message, type = "success", duration = 3500) {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const icons = { success: "✅", error: "⚠️", warning: "⏰", info: "ℹ️" };

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("hide");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ---------- Page loader ---------- */
// Add <div class="page-loader" id="pageLoader"><div class="loader-pulse"></div></div>
// as the first element inside <body> on any page that fetches data on load.
function hidePageLoader() {
  const loader = document.getElementById("pageLoader");
  if (loader) loader.classList.add("hidden");
}
window.addEventListener("load", () => setTimeout(hidePageLoader, 250));

/* ---------- Dark mode ---------- */
function initTheme() {
  const saved = localStorage.getItem("nh_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  updateThemeIcon(saved);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("nh_theme", next);
  updateThemeIcon(next);
}
function updateThemeIcon(theme) {
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.textContent = theme === "dark" ? "☀️" : "🌙";
  });
}
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
  });
});

/* ---------- Mobile sidebar toggle (dashboard pages) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.querySelector(".sidebar-overlay");
  const toggleBtns = document.querySelectorAll(".nav-toggle");

  const openSidebar = () => { sidebar?.classList.add("open"); overlay?.classList.add("open"); };
  const closeSidebar = () => { sidebar?.classList.remove("open"); overlay?.classList.remove("open"); };

  toggleBtns.forEach((btn) => btn.addEventListener("click", openSidebar));
  overlay?.addEventListener("click", closeSidebar);
});

/* ---------- Mobile public-nav toggle ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const navToggle = document.querySelector(".navbar .nav-toggle");
  const navLinks = document.querySelector(".navbar .nav-links");
  navToggle?.addEventListener("click", () => navLinks?.classList.toggle("mobile-open"));
});

/* ---------- Small DOM helper ---------- */
function qs(selector, scope = document) { return scope.querySelector(selector); }
function qsa(selector, scope = document) { return Array.from(scope.querySelectorAll(selector)); }

/* ---------- Initials for avatar chips ---------- */
function getInitials(name) {
  if (!name) return "U";
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

/* ---------- Shared health helpers (used across bmi/dashboard/nutrition/diet pages) ---------- */
function getBmiCategory(bmi) {
  if (bmi < 18.5) return { category: "Underweight", color: "icon-amber", tip: "Consider adding nutrient-dense meals and speak with a doctor if weight loss was unintentional." };
  if (bmi < 25) return { category: "Normal weight", color: "icon-mint", tip: "Great range — keep up a balanced diet and regular activity." };
  if (bmi < 30) return { category: "Overweight", color: "icon-amber", tip: "Small, consistent changes to diet and activity can help move toward a healthier range." };
  return { category: "Obese", color: "icon-coral", tip: "Consider consulting a healthcare provider to build a safe, personalized plan." };
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatTime12h(timeStr) {
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":");
  const hour = parseInt(h, 10);
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m} ${period}`;
}

function todayDateStr() {
  return new Date().toISOString().split("T")[0];
}
