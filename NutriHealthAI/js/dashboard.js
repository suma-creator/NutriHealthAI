/* =========================================================================
   dashboard.js
   ========================================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  const user = await requireAuth();
  if (!user) return;

  renderShell("dashboard.html");
  await loadUserChip(user);
  await loadDashboard(user);
  hidePageLoader();
});

async function loadDashboard(user) {
  await Promise.all([
    loadBmiStat(user),
    loadWaterStat(user),
    loadSleepStat(user),
    loadReminders(user),
    loadSymptomHistory(user)
  ]);
}

async function loadBmiStat(user) {
  const { data } = await supabaseClient
    .from("bmi_logs")
    .select("bmi, category")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (data && data.length) {
    qs("#statBmi").textContent = data[0].bmi;
    qs("#statBmiCategory").textContent = data[0].category;
  }
}

async function loadWaterStat(user) {
  const { data } = await supabaseClient
    .from("water_logs")
    .select("consumed_water, recommended_water")
    .eq("user_id", user.id)
    .eq("log_date", todayDateStr())
    .limit(1);

  if (data && data.length) {
    const { consumed_water, recommended_water } = data[0];
    qs("#statWater").textContent = `${(consumed_water / 1000).toFixed(1)}L`;
    qs("#statWater").nextElementSibling.textContent = `of ${(recommended_water / 1000).toFixed(1)}L today`;
  } else {
    qs("#statWater").textContent = "0L";
  }
}

async function loadSleepStat(user) {
  const { data } = await supabaseClient
    .from("sleep_logs")
    .select("sleep_hours")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (data && data.length) {
    qs("#statSleep").textContent = `${data[0].sleep_hours}h`;
  }
}

async function loadReminders(user) {
  const { data } = await supabaseClient
    .from("medicine_reminders")
    .select("medicine_name, dosage, time, frequency")
    .eq("user_id", user.id)
    .order("time", { ascending: true });

  const container = qs("#reminderList");
  qs("#statReminders").textContent = data ? data.length : 0;

  if (!data || !data.length) {
    container.innerHTML = `<p class="text-sm text-muted">No reminders yet. <a href="medicine.html" class="gradient-text" style="font-weight:600;">Add one →</a></p>`;
    return;
  }

  container.innerHTML = data.slice(0, 4).map((r) => `
    <div class="flex-between" style="padding:10px 0;border-bottom:1px solid var(--color-border);">
      <div>
        <div style="font-weight:600;font-size:0.9rem;">${r.medicine_name}</div>
        <div class="text-sm text-muted">${r.dosage || ""} · ${r.frequency}</div>
      </div>
      <span class="mono text-sm" style="font-weight:600;color:var(--color-primary);">${formatTime12h(r.time)}</span>
    </div>
  `).join("");
}

async function loadSymptomHistory(user) {
  const { data } = await supabaseClient
    .from("symptom_logs")
    .select("symptoms, possible_conditions, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(3);

  const container = qs("#symptomHistory");

  if (!data || !data.length) {
    container.innerHTML = `<p class="text-sm text-muted">No symptom checks yet. <a href="symptoms.html" class="gradient-text" style="font-weight:600;">Run a check →</a></p>`;
    return;
  }

  container.innerHTML = data.map((s) => `
    <div style="padding:10px 0;border-bottom:1px solid var(--color-border);">
      <div class="flex-between">
        <span style="font-weight:600;font-size:0.9rem;">${s.symptoms.join(", ")}</span>
        <span class="text-sm text-muted">${formatDate(s.created_at)}</span>
      </div>
      <div class="text-sm text-muted mt-8">${(s.possible_conditions || []).join(", ") || "No specific conditions flagged"}</div>
    </div>
  `).join("");
}
