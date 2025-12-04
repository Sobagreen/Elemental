import { slots, getSlotById, getElementById } from "./entity.js";

export function renderSlots(creature, onAssign) {
  const container = document.getElementById("slots");
  container.innerHTML = "";
  slots.forEach((slot) => {
    const wrapper = document.createElement("div");
    wrapper.className = "slot";
    const assigned = creature.slotState[slot.id];
    wrapper.innerHTML = `
      <h4>${slot.name}</h4>
      <div class="small">${slot.role}</div>
      <div class="assigned">${assigned ? assigned.name : "—"}</div>
      <button data-slot="${slot.id}">${assigned ? "Заменить" : "Установить"}</button>
    `;
    wrapper.querySelector("button").addEventListener("click", () => onAssign(slot.id));
    container.appendChild(wrapper);
  });
}

export function renderInventory(inventory, onPick, selected) {
  const container = document.getElementById("inventory");
  container.innerHTML = "";
  inventory.forEach((item, idx) => {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.textContent = `${item.name} (${item.tier || "base"})`;
    chip.dataset.index = idx;
    if (selected?.includes(idx)) chip.classList.add("primary");
    chip.addEventListener("click", () => onPick(idx));
    container.appendChild(chip);
  });
}

export function renderFusionSelected(selectedItems, inventory) {
  const container = document.getElementById("fusion-selected");
  container.innerHTML = "";
  selectedItems.forEach((idx) => {
    const item = inventory[idx];
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.textContent = item.name;
    container.appendChild(chip);
  });
}

export function renderFusionResult(result) {
  const container = document.getElementById("fusion-output");
  container.textContent = result ? `${result.name} (${result.tier || ""})` : "—";
}

export function renderAbilities(abilities, onUse) {
  const container = document.getElementById("abilities");
  container.innerHTML = "";
  abilities.forEach((ability) => {
    const card = document.createElement("button");
    card.className = "ability";
    card.innerHTML = `
      <h4>${ability.name}</h4>
      <div>${ability.type === "attack" ? "Атака" : "Поддержка"}</div>
      <div class="small">CD: ${ability.cooldown || 0}</div>
    `;
    card.addEventListener("click", () => onUse(ability));
    container.appendChild(card);
  });
}

export function renderBattleStats(state) {
  document.getElementById("player-hp").textContent = `${state.player.hp}/${state.player.maxHp}`;
  document.getElementById("player-shield").textContent = state.player.shield || 0;
  document.getElementById("enemy-hp").textContent = `${state.enemy.hp}/${state.enemy.maxHp}`;
  document.getElementById("enemy-shield").textContent = state.enemy.shield || 0;
  const weakness = Object.entries(state.enemy.resistances || {})
    .filter(([, v]) => v < 0)
    .map(([k]) => getElementById(k)?.name || k)
    .join(", ");
  document.getElementById("enemy-weakness").textContent = weakness || "—";
}

export function renderLog(log) {
  const container = document.getElementById("battle-log");
  container.innerHTML = "";
  log.slice(-30).forEach((entry) => {
    const row = document.createElement("div");
    row.className = "log-entry";
    row.innerHTML = `<span class="tag">${entry.source}</span>${entry.text}`;
    container.appendChild(row);
  });
  container.scrollTop = container.scrollHeight;
}

export function setTutorialText(text) {
  document.getElementById("tutorial-text").textContent = text;
}

export function toggleTutorial(show) {
  document.getElementById("tutorial-panel").style.display = show ? "block" : "none";
}

export function updateSlotOverlays(creature) {
  const container = document.getElementById("slot-overlays");
  container.innerHTML = "";
  Object.entries(creature.slotState).forEach(([slotId, element]) => {
    if (!element) return;
    const overlay = document.createElement("div");
    overlay.className = "chip";
    overlay.textContent = `${getSlotById(slotId)?.name}: ${element.name}`;
    // TODO: заменить на PNG слой: img/${element.id}-${slotId}.png
    container.appendChild(overlay);
  });
}
