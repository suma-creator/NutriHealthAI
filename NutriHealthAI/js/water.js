/* =========================================================================
   water.js
   ========================================================================= */

let waterUser = null;
let todayWaterRow = null; // holds the row id for today's log, if it exists

document.addEventListener("DOMContentLoaded", async () => {
  waterUser = await requireAuth();
  if (!waterUser) return;

  renderShell("water.html");
  await loadUserChip(waterUser);
  await loadTodayWater();
  hidePageLoader();

  qs("#waterForm").addEventListener("submit", handleGoalUpdate);
});

async function loadTodayWater() {
  const { data } = await supabaseClient
    .from("water_logs")
    .select("*")
    .eq("user_id", waterUser.id)
    .eq("log_date", todayDateStr())
    .limit(1);

  if (data && data.length) {
    todayWaterRow = data[0];
  } else {
    // No log yet today — create one with a default 2000ml goal.
    const { data: created } = await supabaseClient
      .from("water_logs")
      .insert({ user_id: waterUser.id, recommended_water: 2000, consumed_water: 0, log_date: todayDateStr() })
      .select()
      .single();
    todayWaterRow = created;
  }
  renderWater();
}

function renderWater() {
  if (!todayWaterRow) return;
  const { consumed_water, recommended_water } = todayWaterRow;
  qs("#waterConsumed").textContent = `${consumed_water} ml`;
  qs("#waterGoal").textContent = `${recommended_water} ml`;
  const pct = Math.min(100, Math.round((consumed_water / recommended_water) * 100));
  qs("#waterProgressBar").style.width = `${pct}%`;
}

async function addWater(amount) {
  if (!todayWaterRow) return;
  const newAmount = todayWaterRow.consumed_water + amount;

  const { data, error } = await supabaseClient
    .from("water_logs")
    .update({ consumed_water: newAmount })
    .eq("id", todayWaterRow.id)
    .select()
    .single();

  if (error) { showToast(error.message, "error"); return; }

  todayWaterRow = data;
  renderWater();
  showToast(`+${amount}ml logged 💧`, "success", 2000);

  if (data.consumed_water >= data.recommended_water) {
    showToast("Daily water goal reached! 🎉", "success");
  }
}

async function resetWater() {
  if (!todayWaterRow) return;
  const { data, error } = await supabaseClient
    .from("water_logs")
    .update({ consumed_water: 0 })
    .eq("id", todayWaterRow.id)
    .select()
    .single();

  if (error) { showToast(error.message, "error"); return; }
  todayWaterRow = data;
  renderWater();
}

async function handleGoalUpdate(event) {
  event.preventDefault();
  const btn = qs("#waterBtn");
  const weight = parseFloat(qs("#wWeight").value);
  const recommended = Math.round(weight * 35);

  setBtnLoading(btn, true, "Updating...");

  const { data, error } = await supabaseClient
    .from("water_logs")
    .update({ recommended_water: recommended })
    .eq("id", todayWaterRow.id)
    .select()
    .single();

  setBtnLoading(btn, false, "Update daily goal");

  if (error) { showToast(error.message, "error"); return; }

  todayWaterRow = data;
  renderWater();
  showToast(`Daily goal set to ${recommended}ml`, "success");
}
