document.addEventListener("DOMContentLoaded", async () => {
  const user = await requireAuth();
  if (!user) return;

  renderShell("exercise.html");
  await loadUserChip(user);
  hidePageLoader();

  const exerciseBtn = qs("#exerciseBtn");
  const exerciseResult = qs("#exerciseResult");
  const exerciseTitle = qs("#exerciseTitle");
  const exerciseDescription = qs("#exerciseDescription");
  const exerciseList = qs("#exerciseList");

  const plans = {
    strength: {
      title: "Strength Routine",
      description: "A balanced set of bodyweight and resistance exercises.",
      items: ["Push-ups — 3 sets of 10", "Squats — 3 sets of 12", "Plank — 3 sets of 30s", "Lunges — 3 sets of 10 each leg"]
    },
    cardio: {
      title: "Cardio Routine",
      description: "A heart-pumping sequence to improve endurance.",
      items: ["Jumping jacks — 2 min", "High knees — 3 sets of 30s", "Burpees — 3 sets of 8", "Brisk walk or jog — 15 min"]
    },
    flexibility: {
      title: "Flexibility Flow",
      description: "Stretching exercises to help improve mobility.",
      items: ["Cat-Cow stretch — 1 min", "Hamstring stretch — 2 min each leg", "Shoulder circles — 2 sets of 15", "Child's pose — 2 min"]
    }
  };

  exerciseBtn.addEventListener("click", () => {
    const goal = qs("#goalSelect").value;
    const plan = plans[goal];
    exerciseTitle.textContent = plan.title;
    exerciseDescription.textContent = plan.description;
    exerciseList.innerHTML = plan.items.map((item) => `<div class="text-sm mt-8">• ${item}</div>`).join("");
    const grid = qs("#exerciseGrid");
    if (grid) {
      grid.classList.remove("grid-single");
      grid.classList.add("grid-double");
    }
    exerciseResult.style.display = "block";
  });
});