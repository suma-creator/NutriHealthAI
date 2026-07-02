let nutritionReportUser = null;
let foodLog = [];

const FOOD_LOG_KEY_PREFIX = "nutrihealth-food-log-";

let nutritionReportProfile = {};

document.addEventListener("DOMContentLoaded", async () => {
  nutritionReportUser = await requireAuth();
  if (!nutritionReportUser) return;

  renderShell("nutrition-report.html");
  nutritionReportProfile = await loadUserChip(nutritionReportUser);
  renderReportUserDetails(nutritionReportProfile);
  await loadReport();
  hidePageLoader();
});

function renderReportUserDetails(profile = {}) {
  qs("#reportUserName").textContent = profile.name || nutritionReportUser.user_metadata?.name || "Your Name";
  qs("#reportUserAge").textContent = profile.age || "Your Age";
}

async function loadReport() {
  const plan = await loadLatestNutritionPlan();
  loadFoodLog();
  renderFoodLog();

  const today = new Date().toLocaleDateString();
  qs("#reportDate").textContent = today;

  if (!plan) {
    qs("#planSavedDate").textContent = "—";
    qs("#planStatus").textContent = "No nutrition plan saved yet. Calculate one in the Nutrition Plan feature to see your full report.";
    qs("#reportCalories").textContent = "—";
    qs("#reportProtein").textContent = "—";
    qs("#reportCarbs").textContent = "—";
    qs("#reportFat").textContent = "—";
    qs("#reportProgress").textContent = "—";
    return;
  }

  const planDate = new Date(plan.created_at).toLocaleDateString();
  qs("#planSavedDate").textContent = planDate;
  qs("#planStatus").textContent = `Latest plan saved on ${planDate}.`;
  renderNutritionReport(plan);
}

async function loadLatestNutritionPlan() {
  const { data, error } = await supabaseClient
    .from("nutrition_plans")
    .select("*")
    .eq("user_id", nutritionReportUser.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) {
    showToast(error.message, "error");
    return null;
  }

  return data && data.length ? data[0] : null;
}

function loadFoodLog() {
  const key = `${FOOD_LOG_KEY_PREFIX}${nutritionReportUser.id}`;
  try {
    const stored = localStorage.getItem(key);
    foodLog = stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.warn("Failed to load food log", error);
    foodLog = [];
  }
}

function renderNutritionReport(plan) {
  const totals = foodLog.reduce((sum, entry) => ({
    calories: sum.calories + entry.calories,
    protein: sum.protein + entry.protein,
    carbs: sum.carbs + entry.carbs,
    fat: sum.fat + entry.fat,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const remaining = {
    calories: plan.calories - totals.calories,
    protein: plan.protein_g - totals.protein,
    carbs: plan.carbs_g - totals.carbs,
    fat: plan.fat_g - totals.fat,
  };

  const percent = plan.calories > 0 ? Math.min(100, Math.round((totals.calories / plan.calories) * 100)) : 0;

  qs("#reportCalories").textContent = `${plan.calories} kcal`;
  qs("#reportProtein").textContent = `${plan.protein_g} g`;
  qs("#reportCarbs").textContent = `${plan.carbs_g} g`;
  qs("#reportFat").textContent = `${plan.fat_g} g`;
  qs("#reportProgress").textContent = `${percent}%`;

  const calorieMessage = remaining.calories >= 0
    ? `The current intake is ${remaining.calories} kcal below the target. This is a moderate deficit and may support a weight loss goal if sustained appropriately.`
    : `The current intake is ${Math.abs(remaining.calories)} kcal above the target. Adjust meal portions or activity to avoid sustained surplus.`;

  const macroLines = [
    remaining.protein >= 0
      ? `Protein is ${remaining.protein.toFixed(1)} g below target; ensure lean protein at each meal.`
      : `Protein is ${Math.abs(remaining.protein).toFixed(1)} g above target; this supports muscle maintenance.`,
    remaining.carbs >= 0
      ? `Carbs are ${remaining.carbs.toFixed(1)} g below target; include whole grains or starchy vegetables.`
      : `Carbs are ${Math.abs(remaining.carbs).toFixed(1)} g above target; consider choosing lower glycemic options.`,
    remaining.fat >= 0
      ? `Fat is ${remaining.fat.toFixed(1)} g below target; incorporate healthy fats like nuts, seeds, or olive oil.`
      : `Fat is ${Math.abs(remaining.fat).toFixed(1)} g above target; balance with lean proteins and fiber.`,
  ];

  const recommendation = plan.goal === "loss"
    ? "Maintain a slight calorie deficit and prioritize protein to preserve lean mass."
    : plan.goal === "gain"
      ? "Ensure a slight calorie surplus with protein-rich meals and strength-supporting carbs."
      : "Focus on consistency, whole foods, and balanced macros to maintain your current weight.";

  qs("#reportMessage").textContent = calorieMessage;
  qs("#reportDetails").innerHTML = `
    <ul class="text-sm mt-12" style="padding-left:18px;line-height:1.8;">
      <li>${macroLines[0]}</li>
      <li>${macroLines[1]}</li>
      <li>${macroLines[2]}</li>
    </ul>
    <p class="text-sm text-muted mt-14"><strong>Recommended approach:</strong> ${recommendation}</p>
  `;
}

function renderFoodLog() {
  const list = qs("#foodLogList");
  list.innerHTML = "";

  if (!foodLog.length) {
    list.innerHTML = `<div class="text-sm text-muted">No food log entries yet. Log meals in the Food Tracker to populate this report.</div>`;
  } else {
    foodLog.forEach((entry) => {
      const item = document.createElement("div");
      item.className = "card";
      item.style.padding = "14px";
      item.style.marginBottom = "12px";
      item.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div class="text-sm text-muted">${entry.meal.charAt(0).toUpperCase() + entry.meal.slice(1)}</div>
            <div style="font-weight:700;">${entry.name}</div>
          </div>
          <div style="text-align:right;">
            <div class="text-sm text-muted">${new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
            <div>${entry.calories} kcal</div>
          </div>
        </div>
        <div class="grid grid-3" style="gap:12px;margin-top:12px;">
          <div class="text-sm">Protein: ${entry.protein} g</div>
          <div class="text-sm">Carbs: ${entry.carbs} g</div>
          <div class="text-sm">Fat: ${entry.fat} g</div>
        </div>
      `;
      list.appendChild(item);
    });
  }

  const totals = foodLog.reduce((sum, entry) => ({
    calories: sum.calories + entry.calories,
    protein: sum.protein + entry.protein,
    carbs: sum.carbs + entry.carbs,
    fat: sum.fat + entry.fat,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  qs("#totalCalories").textContent = `${totals.calories} kcal`;
  qs("#totalProtein").textContent = `${totals.protein.toFixed(1)} g`;
  qs("#totalCarbs").textContent = `${totals.carbs.toFixed(1)} g`;
  qs("#totalFat").textContent = `${totals.fat.toFixed(1)} g`;
}
