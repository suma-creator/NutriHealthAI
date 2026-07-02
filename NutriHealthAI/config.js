/* =========================================================================
   config.js
   -------------------------------------------------------------------------
   Central configuration file for NutriHealth AI.
   ========================================================================= */

/* ---------------- Supabase Configuration ---------------- */

const SUPABASE_URL = "https://umhyklqhzxcblwiheeuq.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_Ja--_RmO1TIG-zPQBAjgiQ_PhC8oBc6";

/* Validate configuration */
const SUPABASE_CONFIG_VALID =
  typeof SUPABASE_URL === "string" &&
  typeof SUPABASE_ANON_KEY === "string" &&
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_URL.includes(".supabase.co") &&
  !SUPABASE_URL.includes("YOUR_") &&
  (
    SUPABASE_ANON_KEY.startsWith("eyJ") ||
    SUPABASE_ANON_KEY.startsWith("sb_publishable_")
  );

/* Create shared Supabase client */
const supabaseClient = SUPABASE_CONFIG_VALID
  ? window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY
    )
  : null;

/* Show helpful error if configuration is invalid */
if (!SUPABASE_CONFIG_VALID) {
  console.error(
    "Invalid Supabase configuration. Check SUPABASE_URL and SUPABASE_ANON_KEY."
  );
}

/* ---------------- App Configuration ---------------- */

const APP_NAME = "NutriHealth AI";

/* Public routes */
const PUBLIC_PAGES = [
  "index.html",
  "about.html",
  "features.html",
  "contact.html",
  "login.html",
  "register.html",
  "forgot-password.html"
];

/* Authentication routes */
const LOGIN_ROUTE = "login.html";
const DASHBOARD_ROUTE = "dashboard.html";

/* Protected pages */
const PROTECTED_PAGES = [
  "dashboard.html",
  "bmi.html",
  "symptoms.html",
  "nutrition.html",
  "diet-plan.html",
  "exercise.html",
  "water.html",
  "medicine.html",
  "sleep.html",
  "scanner.html",
  "recipes.html",
  "chatbot.html",
  "profile.html"
];

/* ---------------- Optional AI Configuration ---------------- */

/*
   To power the universal AI chatbot, add your OpenAI API key below.
   For local testing, you can place the key here, but for production
   host requests on a backend or proxy to keep secrets secure.

   If you use another provider, set AI_API_URL to its chat endpoint and
   AI_MODEL to the provider’s model name.

   This app also supports a direct OpenAI fallback from the browser when
   the Supabase chat function is not available.
*/

const AI_API_KEY = "";
const AI_API_URL = "";
