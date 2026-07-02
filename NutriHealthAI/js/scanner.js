document.addEventListener("DOMContentLoaded", async () => {
  const user = await requireAuth();
  if (!user) return;

  renderShell("scanner.html");
  await loadUserChip(user);
  hidePageLoader();

  const scannerForm = qs("#scannerForm");
  const scannerResult = qs("#scannerResult");
  const foodNameEl = qs("#foodName");
  const caloriesEl = qs("#calories");
  const proteinEl = qs("#protein");
  const carbsEl = qs("#carbs");
  const fatEl = qs("#fat");
  const foodNote = qs("#foodNote");

  const foodDatabase = {
    apple: { name: "Apple", calories: 95, protein: "0.5g", carbs: "25g", fat: "0.3g" },
    banana: { name: "Banana", calories: 105, protein: "1.3g", carbs: "27g", fat: "0.4g" },
    salad: { name: "Mixed salad", calories: 120, protein: "3g", carbs: "12g", fat: "6g" },
    chicken: { name: "Chicken breast", calories: 165, protein: "31g", carbs: "0g", fat: "3.6g" },
    oatmeal: { name: "Oatmeal", calories: 150, protein: "5g", carbs: "27g", fat: "3g" },
    pizza: { name: "Pizza slice", calories: 285, protein: "12g", carbs: "36g", fat: "10g" },
    burger: { name: "Beef burger", calories: 354, protein: "17g", carbs: "34g", fat: "18g" },
    salmon: { name: "Salmon fillet", calories: 232, protein: "25g", carbs: "0g", fat: "14g" },
    avocado: { name: "Avocado", calories: 240, protein: "3g", carbs: "12g", fat: "22g" },
    yogurt: { name: "Greek yogurt", calories: 100, protein: "10g", carbs: "4g", fat: "0g" }
  };

  const synonyms = {
    "chicken breast": "chicken",
    chicken: "chicken",
    oatmeal: "oatmeal",
    pizza: "pizza",
    burger: "burger",
    salmon: "salmon",
    avocado: "avocado",
    yogurt: "yogurt",
    apple: "apple",
    banana: "banana",
    salad: "salad"
  };

  function findFoodEntry(query) {
    if (!query) return null;
    const normalized = query.toLowerCase().trim();
    if (foodDatabase[normalized]) return foodDatabase[normalized];

    for (const key of Object.keys(synonyms)) {
      if (normalized.includes(key)) {
        return foodDatabase[synonyms[key]];
      }
    }

    const words = normalized.split(/\W+/).filter(Boolean);
    for (const word of words) {
      if (foodDatabase[word]) return foodDatabase[word];
    }
    return null;
  }

  function estimateFood(query) {
    const item = findFoodEntry(query);
    if (item) return item;
    return {
      name: query,
      calories: "~200-400",
      protein: "~10g",
      carbs: "~20-50g",
      fat: "~5-20g"
    };
  }

  async function saveScan(entry) {
    if (!supabaseClient) return;
    await supabaseClient.from("food_scans").insert({
      user_id: user.id,
      food_name: entry.name,
      calories: Number(entry.calories) || null,
      protein: Number(entry.protein) || null,
      carbs: Number(entry.carbs) || null,
      fat: Number(entry.fat) || null
    });
  }

  function renderResult(entry, source) {
    foodNameEl.textContent = entry.name;
    caloriesEl.textContent = entry.calories;
    proteinEl.textContent = entry.protein;
    carbsEl.textContent = entry.carbs;
    fatEl.textContent = entry.fat;
    foodNote.textContent = source;
    scannerResult.style.display = "block";
  }

  scannerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = qs("#foodInput").value.trim();
    if (!query) return;

    const entry = findFoodEntry(query);
    const source = entry
      ? "This is a quick nutrition lookup for the food you entered."
      : "I could not find an exact match, so this is an approximate estimate based on a similar food item.";

    const result = entry || estimateFood(query);
    renderResult(result, source);
    const grid = qs("#scannerGrid");
    if (grid) {
      grid.classList.remove("grid-single");
      grid.classList.add("grid-double");
    }
    await saveScan(result);
  });

  qsa(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      qs("#foodInput").value = btn.dataset.food;
      scannerForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    });
  });
});
