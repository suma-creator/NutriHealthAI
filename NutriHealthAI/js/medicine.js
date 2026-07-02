/* =========================================================================
   medicine.js
   ========================================================================= */

let medUser = null;

document.addEventListener("DOMContentLoaded", async () => {
  medUser = await requireAuth();
  if (!medUser) return;

  renderShell("medicine.html");
  await loadUserChip(medUser);
  await loadReminders();
  hidePageLoader();

  qs("#medForm").addEventListener("submit", handleAddReminder);
});

async function handleAddReminder(event) {
  event.preventDefault();
  const btn = qs("#medBtn");

  const payload = {
    user_id: medUser.id,
    medicine_name: qs("#medName").value.trim(),
    dosage: qs("#medDosage").value.trim(),
    frequency: qs("#medFrequency").value,
    time: qs("#medTime").value
  };

  setBtnLoading(btn, true, "Adding...");
  const { error } = await supabaseClient.from("medicine_reminders").insert(payload);
  setBtnLoading(btn, false, "Add reminder");

  if (error) { showToast(error.message, "error"); return; }

  showToast("Reminder added!", "success");
  qs("#medForm").reset();
  await loadReminders();
}

function playReminderTone() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.18);
  } catch (error) {
    console.warn("Reminder tone not supported", error);
  }
}

async function loadReminders() {
  const { data, error } = await supabaseClient
    .from("medicine_reminders")
    .select("*")
    .eq("user_id", medUser.id)
    .order("time", { ascending: true });

  const container = qs("#medList");

  if (error || !data || !data.length) {
    container.innerHTML = `<p class="text-sm text-muted">No reminders yet — add your first one.</p>`;
    return;
  }

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  let hasDueSoon = false;

  container.innerHTML = data.map((r) => {
    const [h, m] = r.time.split(":").map(Number);
    const dueMinutes = h * 60 + m;
    const isDueSoon = Math.abs(dueMinutes - nowMinutes) <= 30;
    if (isDueSoon) hasDueSoon = true;
    return `
      <div class="flex-between" style="padding:12px 14px;border-radius:12px;border:1px solid var(--color-border);${isDueSoon ? "background:var(--color-primary-light);" : ""}">
        <div>
          <div style="font-weight:600;">${r.medicine_name} ${isDueSoon ? '<span class="text-sm" style="color:var(--color-primary);">· due soon</span>' : ""}</div>
          <div class="text-sm text-muted">${r.dosage || "No dosage set"} · ${r.frequency}</div>
        </div>
        <div class="flex gap-16">
          <span class="mono text-sm" style="font-weight:600;">${formatTime12h(r.time)}</span>
          <button class="btn btn-ghost btn-sm" onclick="deleteReminder('${r.id}')" aria-label="Delete reminder">🗑️</button>
        </div>
      </div>
    `;
  }).join("");

  if (hasDueSoon) {
    playReminderTone();
  }
}

async function deleteReminder(id) {
  const { error } = await supabaseClient.from("medicine_reminders").delete().eq("id", id);
  if (error) { showToast(error.message, "error"); return; }
  showToast("Reminder removed", "info");
  await loadReminders();
}
