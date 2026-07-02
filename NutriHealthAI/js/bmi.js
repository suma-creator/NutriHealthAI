/* =========================================================================
   bmi.js
   ========================================================================= */

let currentUser = null;

document.addEventListener("DOMContentLoaded", async () => {
  currentUser = await requireAuth();
  if (!currentUser) return;

  renderShell("bmi.html");
  await loadUserChip(currentUser);
  await loadBmiHistory();
  hidePageLoader();

  qs("#bmiForm").addEventListener("submit", handleBmiSubmit);
});

async function handleBmiSubmit(event) {
  event.preventDefault();
  const btn = qs("#bmiBtn");
  const height = parseFloat(qs("#height").value);
  const weight = parseFloat(qs("#weight").value);

  const heightM = height / 100;
  const bmi = +(weight / (heightM * heightM)).toFixed(1);
  const { category, tip, color } = getBmiCategory(bmi);

  setBtnLoading(btn, true, "Saving...");

  const { error } = await supabaseClient.from("bmi_logs").insert({
    user_id: currentUser.id,
    height,
    weight,
    bmi,
    category
  });

  setBtnLoading(btn, false, "Calculate & save");

  if (error) {
    showToast(error.message, "error");
    return;
  }

  showResult(bmi, category, tip, color);
  showToast("BMI calculated and saved!", "success");
  await loadBmiHistory();
}

function showResult(bmi, category, tip, color) {
  const grid = qs("#bmiGrid");
  if (grid) {
    grid.classList.add("grid-2");
    grid.style.gridTemplateColumns = "1fr 1fr";
  }
  qs("#resultCard").style.display = "block";
  qs("#resultBmi").textContent = bmi;
  qs("#resultCategory").textContent = category;
  qs("#resultTip").textContent = tip;
  qs("#resultIcon").className = `stat-icon ${color}`;
}

async function loadBmiHistory() {
  const { data, error } = await supabaseClient
    .from("bmi_logs")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const body = qs("#historyBody");

  if (error || !data || !data.length) {
    body.innerHTML = `<tr><td colspan="5" class="text-sm text-muted" style="padding:16px 0;">No entries yet — calculate your first BMI above.</td></tr>`;
    return;
  }

  // Show the most recent result in the result card too
  const latest = data[0];
  const cat = getBmiCategory(latest.bmi);
  showResult(latest.bmi, latest.category, cat.tip, cat.color);

  body.innerHTML = data.map((row) => `
    <tr style="border-bottom:1px solid var(--color-border);">
      <td style="padding:10px 0;" class="text-sm">${formatDate(row.created_at)}</td>
      <td style="padding:10px 0;" class="text-sm">${row.height} cm</td>
      <td style="padding:10px 0;" class="text-sm">${row.weight} kg</td>
      <td style="padding:10px 0;" class="text-sm mono" style="font-weight:600;">${row.bmi}</td>
      <td style="padding:10px 0;" class="text-sm">${row.category}</td>
    </tr>
  `).join("");
}
