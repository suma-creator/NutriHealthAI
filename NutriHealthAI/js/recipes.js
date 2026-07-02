document.addEventListener("DOMContentLoaded", async () => {
  const user = await requireAuth();
  if (!user) return;

  renderShell("recipes.html");
  const profile = await loadUserChip(user);
  hidePageLoader();

  const searchForm = qs("#recipeSearchForm");
  const searchInput = qs("#recipeSearchInput");
  const resultsGrid = qs("#recipeResults");

  const recipes = [
    {
      title: "Grilled Chicken Salad",
      description: "Light, high-protein, and perfect for lunch or dinner.",
      calories: 420,
      protein: 35,
      carbs: 18,
      fat: 20,
      tags: ["high-protein", "low-carb", "salad"],
      ingredients: ["chicken breast", "mixed greens", "tomato", "cucumber", "olive oil"],
      steps: ["Grill the chicken", "Toss with greens", "Dress with olive oil and lemon"]
    },
    {
      title: "Berry Oat Smoothie",
      description: "A quick breakfast with fruit, oats, and yogurt.",
      calories: 310,
      protein: 14,
      carbs: 45,
      fat: 7,
      tags: ["breakfast", "vegetarian", "quick"],
      ingredients: ["oats", "berries", "yogurt", "banana", "almond milk"],
      steps: ["Blend all ingredients", "Pour into a glass", "Enjoy immediately"]
    },
    {
      title: "Veggie Power Bowl",
      description: "A colorful bowl with grains, veggies, and a tangy dressing.",
      calories: 480,
      protein: 16,
      carbs: 58,
      fat: 18,
      tags: ["vegetarian", "meal prep", "balanced"],
      ingredients: ["quinoa", "roasted veggies", "avocado", "spinach", "feta"],
      steps: ["Cook quinoa", "Roast vegetables", "Assemble bowl and drizzle dressing"]
    },
    {
      title: "One-Pan Salmon Dinner",
      description: "Simple, flavorful, and rich in omega-3 fats.",
      calories: 520,
      protein: 34,
      carbs: 24,
      fat: 30,
      tags: ["dinner", "fish", "low-carb"],
      ingredients: ["salmon", "asparagus", "lemon", "garlic", "olive oil"],
      steps: ["Season salmon", "Roast with asparagus", "Serve with lemon"]
    }
  ];

  function renderRecipes(list) {
    if (!list.length) {
      resultsGrid.innerHTML = `<div class="card"><p class="text-sm text-muted">I couldn’t find a perfect match. Here are some healthy ideas to try instead.</p></div>`;
      return;
    }

    resultsGrid.innerHTML = list.map((recipe) => `
      <div class="card" style="padding:24px;">
        <h4>${recipe.title}</h4>
        <p class="text-sm text-muted mt-8">${recipe.description}</p>
        <div class="grid grid-3 mt-16" style="gap:12px;">
          <div class="card" style="padding:12px;text-align:center;">Calories<br /><strong>${recipe.calories}</strong></div>
          <div class="card" style="padding:12px;text-align:center;">Protein<br /><strong>${recipe.protein}g</strong></div>
          <div class="card" style="padding:12px;text-align:center;">Carbs<br /><strong>${recipe.carbs}g</strong></div>
        </div>
        <div class="mt-16 text-sm">Ingredients: ${recipe.ingredients.join(", ")}</div>
        <details class="mt-16"><summary style="cursor:pointer;font-weight:600;">Preparation steps</summary><div class="text-sm mt-12">${recipe.steps.map((step) => `<div>• ${step}</div>`).join("")}</div></details>
      </div>
    `).join("");
  }

  function searchRecipes(query) {
    const lower = query.toLowerCase().trim();
    if (!lower) return recipes;

    return recipes.filter((recipe) =>
      recipe.title.toLowerCase().includes(lower) ||
      recipe.description.toLowerCase().includes(lower) ||
      recipe.tags.some((tag) => tag.includes(lower)) ||
      recipe.ingredients.some((ingredient) => ingredient.includes(lower))
    );
  }

  qsa(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.recipe;
      searchInput.value = value.replace("-", " ");
      const result = searchRecipes(searchInput.value);
      renderRecipes(result);
    });
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    const results = searchRecipes(query);
    renderRecipes(results);
  });

  renderRecipes(recipes);
});
