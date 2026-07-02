/* =========================================================================
   sleep.js
   ========================================================================= */

let sleepUser = null;

document.addEventListener("DOMContentLoaded", async () => {
  sleepUser = await requireAuth();
  if (!sleepUser) return;

  renderShell("sleep.html");
  await loadUserChip(sleepUser);
  await loadSleepHistory();
  hidePageLoader();

  qs("#sleepForm").addEventListener("submit", handleSleepSubmit);
});

function analyzeSleep(hours, stress) {
  let quality, tip, icon;

  if (hours < 6) {
    quality = "Poor sleep";
    icon = "icon-coral";
    tip = "You're running on a sleep deficit. Try to add 30–60 extra minutes tonight and avoid screens before bed.";
  } else if (hours < 7) {
    quality = "Fair sleep";
    icon = "icon-amber";
    tip = "Close to the recommended range — a slightly earlier bedtime could help you feel sharper.";
  } else if (hours <= 9) {
    quality = "Good sleep";
    icon = "icon-mint";
    tip = "Right in the healthy 7–9 hour range. Keep this consistent bedtime routine going.";
  } else {
    quality = "Oversleeping";
    icon = "icon-amber";
    tip = "More than 9 hours regularly can sometimes signal fatigue or poor sleep quality — consider a consistent wake time.";
  }

  if (stress >= 7) {
    tip += " Your stress level is high today — a short walk, breathing exercise, or journaling before bed may help.";
  }

  return { quality, tip, icon };
}

async function handleSleepSubmit(event) {
  event.preventDefault();
  const btn = qs("#sleepBtn");
  const sleep_hours = parseFloat(qs("#sleepHours").value);
  const stress_level = parseInt(qs("#stressLevel").value, 10);

  setBtnLoading(btn, true, "Saving...");

  const { error } = await supabaseClient.from("sleep_logs").insert({
    user_id: sleepUser.id,
    sleep_hours,
    stress_level
  });

  setBtnLoading(btn, false, "Save entry");

  if (error) { showToast(error.message, "error"); return; }

  const { quality, tip, icon } = analyzeSleep(sleep_hours, stress_level);
  qs("#sleepResult").style.display = "block";
  const grid = qs("#sleepGrid");
  if (grid) {
    grid.classList.remove("grid-single");
    grid.classList.add("grid-double");
  }
  qs("#sleepQuality").textContent = quality;
  qs("#sleepTip").textContent = tip;
  qs("#sleepIcon").className = `stat-icon ${icon}`;

  showToast("Sleep entry saved!", "success");
  await loadSleepHistory();
}

async function loadSleepHistory() {
  const { data, error } = await supabaseClient
    .from("sleep_logs")
    .select("*")
    .eq("user_id", sleepUser.id)
    .order("created_at", { ascending: false })
    .limit(7);

  const container = qs("#sleepHistory");

  if (error || !data || !data.length) {
    container.innerHTML = `<p class="text-sm text-muted">No entries yet — log your first night above.</p>`;
    return;
  }

  const latest = analyzeSleep(data[0].sleep_hours, data[0].stress_level);
  qs("#sleepResult").style.display = "block";
  qs("#sleepQuality").textContent = latest.quality;
  qs("#sleepTip").textContent = latest.tip;
  qs("#sleepIcon").className = `stat-icon ${latest.icon}`;

  container.innerHTML = data.map((row) => `
    <div class="flex-between" style="padding:10px 0;border-bottom:1px solid var(--color-border);">
      <span class="text-sm">${formatDate(row.created_at)}</span>
      <span class="text-sm mono">${row.sleep_hours}h sleep</span>
      <span class="text-sm mono">Stress ${row.stress_level}/10</span>
    </div>
  `).join("");
}
