/* =========================================================================
   symptoms.js
   Educational, rule-based matching only — not a medical diagnostic tool.
   ========================================================================= */

let symptomUser = null;

const SYMPTOM_LIST = [
  "Fever", "Cough", "Headache", "Fatigue", "Sore throat", "Nausea",
  "Chest pain", "Shortness of breath", "Body ache", "Dizziness",
  "Rash", "Diarrhea", "Runny nose", "Loss of appetite"
];

// Simple educational knowledge base: condition -> its typical symptom set.
const CONDITION_RULES = [
  { name: "Common cold", symptoms: ["Cough", "Sore throat", "Runny nose", "Headache"] },
  { name: "Seasonal flu", symptoms: ["Fever", "Body ache", "Fatigue", "Headache", "Cough"] },
  { name: "Migraine", symptoms: ["Headache", "Dizziness", "Nausea"] },
  { name: "Food poisoning / gastroenteritis", symptoms: ["Nausea", "Diarrhea", "Fatigue", "Fever"] },
  { name: "Allergic reaction", symptoms: ["Rash", "Runny nose", "Sore throat"] },
  { name: "Respiratory infection", symptoms: ["Fever", "Cough", "Shortness of breath", "Fatigue", "Loss of appetite"] },
  { name: "Stress / anxiety response", symptoms: ["Dizziness", "Fatigue", "Chest pain", "Shortness of breath"] }
];

document.addEventListener("DOMContentLoaded", async () => {
  symptomUser = await requireAuth();
  if (!symptomUser) return;

  renderShell("symptoms.html");
  await loadUserChip(symptomUser);
  renderSymptomGrid();
  await loadSymptomHistory();
  hidePageLoader();

  qs("#symptomForm").addEventListener("submit", handleSymptomSubmit);
});

function renderSymptomGrid() {
  qs("#symptomGrid").innerHTML = SYMPTOM_LIST.map((s, i) => `
    <label class="symptom-chip">
      <input type="checkbox" value="${s}" id="sym${i}" />
      ${s}
    </label>
  `).join("");
}

function getSelectedSymptoms() {
  return SYMPTOM_LIST.filter((_, i) => qs(`#sym${i}`).checked);
}

function matchConditions(selected) {
  if (!selected.length) return [];
  return CONDITION_RULES
    .map((rule) => {
      const matched = rule.symptoms.filter((s) => selected.includes(s));
      return { name: rule.name, matched: matched.length, ratio: matched.length / rule.symptoms.length };
    })
    .filter((r) => r.matched >= 2 && r.ratio >= 0.4)
    .sort((a, b) => b.ratio - a.ratio)
    .map((r) => r.name);
}

async function handleSymptomSubmit(event) {
  event.preventDefault();
  const btn = qs("#symptomBtn");
  const selected = getSelectedSymptoms();

  if (!selected.length) {
    showToast("Select at least one symptom.", "warning");
    return;
  }

  const possibleConditions = matchConditions(selected);
  const isUrgent = selected.includes("Chest pain") || selected.includes("Shortness of breath");

  const recommendation = isUrgent
    ? "Some of your symptoms can be serious. Please consult a doctor promptly or seek emergency care if symptoms worsen."
    : possibleConditions.length
      ? "Rest, stay hydrated, and monitor your symptoms. If they persist beyond 3–5 days or worsen, consult a doctor."
      : "Your symptoms don't clearly match a common pattern in our simple checker. If you're concerned, please consult a healthcare professional.";

  setBtnLoading(btn, true, "Checking...");
  const { error } = await supabaseClient.from("symptom_logs").insert({
    user_id: symptomUser.id,
    symptoms: selected,
    possible_conditions: possibleConditions,
    recommendations: recommendation
  });
  setBtnLoading(btn, false, "Check symptoms");

  if (error) { showToast(error.message, "error"); return; }

  renderResult(possibleConditions, recommendation, isUrgent);
  showToast("Symptom check saved.", "success");
  await loadSymptomHistory();
}

function renderResult(conditions, recommendation, isUrgent) {
  qs("#symptomResult").style.display = "block";
  qs("#urgentNotice").style.display = isUrgent ? "block" : "none";
  qs("#recommendationText").textContent = recommendation;

  qs("#conditionsList").innerHTML = conditions.length
    ? conditions.map((c) => `<div class="flex gap-12"><span class="stat-icon icon-blue" style="width:32px;height:32px;font-size:1rem;">🩺</span><span>${c}</span></div>`).join("")
    : `<p class="text-sm text-muted">No specific conditions strongly matched — that's often a good sign.</p>`;
}

async function loadSymptomHistory() {
  const { data, error } = await supabaseClient
    .from("symptom_logs")
    .select("*")
    .eq("user_id", symptomUser.id)
    .order("created_at", { ascending: false })
    .limit(6);

  const container = qs("#symptomHistoryList");

  if (error || !data || !data.length) {
    container.innerHTML = `<p class="text-sm text-muted">No past checks yet.</p>`;
    return;
  }

  container.innerHTML = data.map((row) => `
    <div style="padding:10px 0;border-bottom:1px solid var(--color-border);">
      <div class="flex-between">
        <span style="font-weight:600;font-size:0.9rem;">${row.symptoms.join(", ")}</span>
        <span class="text-sm text-muted">${formatDate(row.created_at)}</span>
      </div>
      <div class="text-sm text-muted mt-8">${(row.possible_conditions || []).join(", ") || "No conditions flagged"}</div>
    </div>
  `).join("");
}
