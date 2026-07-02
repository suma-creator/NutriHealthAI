let foodTrackerUser = null;
let foodLog = [];
const FOOD_LOG_KEY_PREFIX = "nutrihealth-food-log-";

document.addEventListener("DOMContentLoaded", async () => {
  foodTrackerUser = await requireAuth();
  if (!foodTrackerUser) return;

  renderShell("food-tracker.html");
  await loadUserChip(foodTrackerUser);
  await loadFoodLog();
  hidePageLoader();

  const foodForm = qs("#foodLogForm");
  const clearBtn = qs("#clearFoodLog");

  if (foodForm) foodForm.addEventListener("submit", handleFoodLogSubmit);
  if (clearBtn) clearBtn.addEventListener("click", clearFoodLog);
});

async function loadFoodLog() {
  const key = `${FOOD_LOG_KEY_PREFIX}${foodTrackerUser.id}`;
  try {
    const stored = localStorage.getItem(key);
    foodLog = stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.warn("Failed to load food log", error);
    foodLog = [];
  }

  renderFoodLog();
}

function saveFoodLog() {
  const key = `${FOOD_LOG_KEY_PREFIX}${foodTrackerUser.id}`;
  try {
    localStorage.setItem(key, JSON.stringify(foodLog));
  } catch (error) {
    console.warn("Failed to save food log", error);
  }
}

function handleFoodLogSubmit(event) {
  event.preventDefault();

  const meal = qs("#foodMeal").value;
  const name = qs("#foodName").value.trim();
  const calories = parseInt(qs("#foodCalories").value, 10);
  const protein = parseFloat(qs("#foodProtein").value);
  const carbs = parseFloat(qs("#foodCarbs").value);
  const fat = parseFloat(qs("#foodFat").value);

  if (!name || Number.isNaN(calories) || Number.isNaN(protein) || Number.isNaN(carbs) || Number.isNaN(fat)) {
    showToast("Please enter valid food details before adding.", "error");
    return;
  }

  const entry = {
    id: Date.now().toString(),
    meal,
    name,
    calories,
    protein,
    carbs,
    fat,
    createdAt: new Date().toISOString(),
  };

  foodLog.unshift(entry);
  saveFoodLog();
  renderFoodLog();
  qs("#foodLogForm").reset();
  showToast("Food entry added.", "success");
}

function clearFoodLog(event) {
  event.preventDefault();
  foodLog = [];
  saveFoodLog();
  renderFoodLog();
  showToast("Food diary cleared.", "success");
}

function renderFoodLog() {
  const list = qs("#foodLogList");
  list.innerHTML = "";

  if (!foodLog.length) {
    list.innerHTML = `<div class="text-sm text-muted">No food entries yet. Add breakfast, lunch, dinner, or snack items above.</div>`;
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

  const totals = foodLog.reduce(
    (sum, entry) => ({
      calories: sum.calories + entry.calories,
      protein: sum.protein + entry.protein,
      carbs: sum.carbs + entry.carbs,
      fat: sum.fat + entry.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  qs("#totalCalories").textContent = `${totals.calories} kcal`;
  qs("#totalProtein").textContent = `${totals.protein.toFixed(1)} g`;
  qs("#totalCarbs").textContent = `${totals.carbs.toFixed(1)} g`;
  qs("#totalFat").textContent = `${totals.fat.toFixed(1)} g`;
}
