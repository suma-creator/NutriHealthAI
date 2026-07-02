/* =========================================================================
   shell.js — renders the sidebar + topbar shared by every dashboard page.
   Each protected page just needs:

     <div class="app-shell">
       <div id="sidebarContainer"></div>
       <div class="sidebar-overlay"></div>
       <div class="main-content">
         <div id="topbarContainer"></div>
         <div class="page-body"> ...page content... </div>
       </div>
     </div>
     <script>renderShell('bmi.html', 'BMI Calculator');</script>

   Call this AFTER config.js, ui.js and auth.js are loaded.
   ========================================================================= */

const SIDEBAR_NAV = [
  { group: "Overview", links: [
    { href: "profile.html", icon: "👤", label: "Profile" },
    { href: "dashboard.html", icon: "📊", label: "Dashboard" }
  ]},
  { group: "Track", links: [
    { href: "bmi.html", icon: "⚖️", label: "BMI Calculator" },
    { href: "water.html", icon: "💧", label: "Water Intake" },
    { href: "sleep.html", icon: "😴", label: "Sleep & Stress" },
    { href: "medicine.html", icon: "⏰", label: "Medicine Reminders" },
    { href: "symptoms.html", icon: "🩺", label: "Symptom Checker" }
  ]},
  { group: "Nutrition", links: [
    { href: "nutrition.html", icon: "🥗", label: "Nutrition Plan" },
    { href: "nutrition-report.html", icon: "📊", label: "Nutrition Report" },
    { href: "food-tracker.html", icon: "🍲", label: "Food Tracker" },
    { href: "diet-plan.html", icon: "🍽️", label: "Diet Plan" },
    { href: "scanner.html", icon: "📷", label: "Food Scanner" },
    { href: "recipes.html", icon: "👩‍🍳", label: "Recipes" }
  ]},
  { group: "Move & Ask", links: [
    { href: "exercise.html", icon: "🏃", label: "Exercise" },
    { href: "chatbot.html", icon: "🤖", label: "AI Chatbot" }
  ]}
];

function renderShell(activePage) {
  const sidebarEl = document.getElementById("sidebarContainer");
  const topbarEl = document.getElementById("topbarContainer");
  if (!sidebarEl || !topbarEl) return;

  const groups = SIDEBAR_NAV.map((g) => `
    <div class="sidebar-section-label">${g.group}</div>
    ${g.links.map((l) => `
      <a href="${l.href}" class="sidebar-link ${l.href === activePage ? "active" : ""}">
        <span class="ic">${l.icon}</span> ${l.label}
      </a>
    `).join("")}
  `).join("");

  sidebarEl.outerHTML = `
    <aside class="sidebar" id="sidebarContainer">
      <a href="dashboard.html" class="brand">
        <span class="brand-mark">✚</span> NutriHealth <span class="gradient-text">AI</span>
      </a>
      ${groups}
      <div class="sidebar-footer">
        <button class="sidebar-link" style="width:100%;" onclick="handleLogout()">
          <span class="ic">🚪</span> Log out
        </button>
      </div>
    </aside>
  `;

  topbarEl.outerHTML = `
    <div class="topbar" id="topbarContainer">
      <div class="flex gap-16">
        <button class="nav-toggle" aria-label="Open menu">☰</button>
        <h4 class="js-page-title">${document.title.split("—")[0].trim()}</h4>
      </div>
      <div class="flex gap-16">
        <button class="theme-toggle" aria-label="Toggle dark mode">🌙</button>
        <div class="user-chip">
          <div class="avatar js-user-avatar">U</div>
          <div>
            <div class="text-sm" style="font-weight:600;" class="js-user-name">Loading...</div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Re-bind listeners for the elements we just injected (ui.js binds on DOMContentLoaded,
  // which has already fired by the time this HTML exists).
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.querySelector(".sidebar-overlay");
  document.querySelectorAll(".nav-toggle").forEach((btn) =>
    btn.addEventListener("click", () => { sidebar?.classList.add("open"); overlay?.classList.add("open"); })
  );
  overlay?.addEventListener("click", () => { sidebar?.classList.remove("open"); overlay?.classList.remove("open"); });
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
    btn.textContent = (localStorage.getItem("nh_theme") || "light") === "dark" ? "☀️" : "🌙";
  });
}
