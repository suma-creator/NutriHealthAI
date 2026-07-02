/* =========================================================================
   diet-plan.js
   ========================================================================= */

let dietUser = null;

const MEAL_LIBRARY = {
  loss: {
    breakfast: ["Oatmeal with berries and a boiled egg", "Greek yogurt with chia seeds and a small apple", "Vegetable omelette with whole-grain toast"],
    lunch: ["Grilled chicken salad with olive oil dressing", "Lentil soup with a side of steamed vegetables", "Quinoa bowl with chickpeas and roasted vegetables"],
    dinner: ["Baked fish with steamed broccoli and brown rice", "Stir-fried tofu with mixed vegetables", "Grilled turkey breast with a large side salad"],
    snacks: ["A handful of almonds", "Carrot sticks with hummus", "A small orange or pear"]
  },
  maintenance: {
    breakfast: ["Whole-grain toast with avocado and eggs", "Smoothie with banana, oats, and peanut butter", "Greek yogurt parfait with granola"],
    lunch: ["Grilled chicken wrap with mixed greens", "Brown rice bowl with beans and vegetables", "Turkey and cheese sandwich with a side salad"],
    dinner: ["Salmon with roasted sweet potato and greens", "Beef stir-fry with vegetables and rice", "Pasta with grilled chicken and vegetables"],
    snacks: ["Trail mix (nuts + dried fruit)", "A banana with peanut butter", "Cottage cheese with pineapple"]
  },
  gain: {
    breakfast: ["Three-egg omelette with cheese, avocado, and toast", "Protein smoothie with oats, banana, and peanut butter", "Pancakes with Greek yogurt and honey"],
    lunch: ["Grilled beef or chicken with rice and vegetables (extra portion)", "Salmon with quinoa and avocado", "Bean and cheese burrito bowl with extra rice"],
    dinner: ["Steak with mashed potatoes and vegetables", "Chicken thighs with pasta and olive oil", "Salmon with sweet potato and a side of nuts"],
    snacks: ["Protein shake with milk", "Peanut butter on whole-grain toast", "Mixed nuts and a banana"]
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  dietUser = await requireAuth();
  if (!dietUser) return;

  renderShell("diet-plan.html");
  await loadUserChip(dietUser);
  await prefillGoalFromNutrition();
  await loadLatestDietPlan();
  hidePageLoader();

  qs("#dietForm").addEventListener("submit", handleGenerate);
});

// If the user already has a saved nutrition plan, default the goal dropdown to match it.
async function prefillGoalFromNutrition() {
  const { data } = await supabaseClient
    .from("nutrition_plans")
    .select("goal")
    .eq("user_id", dietUser.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (data && data.length) qs("#dGoal").value = data[0].goal;
}

function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generateMealPlan(goal) {
  const lib = MEAL_LIBRARY[goal] || MEAL_LIBRARY.maintenance;
  return {
    breakfast: pickRandom(lib.breakfast),
    lunch: pickRandom(lib.lunch),
    dinner: pickRandom(lib.dinner),
    snacks: pickRandom(lib.snacks)
  };
}

async function handleGenerate(event) {
  event.preventDefault();
  const btn = qs("#dietBtn");
  const goal = qs("#dGoal").value;
  const plan = generateMealPlan(goal);

  setBtnLoading(btn, true, "Generating...");
  const { error } = await supabaseClient.from("diet_plans").insert({
    user_id: dietUser.id,
    goal,
    breakfast: plan.breakfast,
    lunch: plan.lunch,
    dinner: plan.dinner,
    snacks: plan.snacks
  });
  setBtnLoading(btn, false, "Generate diet plan");

  if (error) { showToast(error.message, "error"); return; }

  renderPlan(plan);
  showToast("Diet plan generated!", "success");
}

function renderPlan(plan) {
  qs("#dietResult").style.display = "grid";
  qs("#mealBreakfast").textContent = plan.breakfast;
  qs("#mealLunch").textContent = plan.lunch;
  qs("#mealDinner").textContent = plan.dinner;
  qs("#mealSnacks").textContent = plan.snacks;
}

async function loadLatestDietPlan() {
  const { data } = await supabaseClient
    .from("diet_plans")
    .select("*")
    .eq("user_id", dietUser.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (data && data.length) renderPlan(data[0]);
}
