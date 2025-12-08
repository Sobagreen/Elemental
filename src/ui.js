import { slots, getSlotById, getElementById } from "./entity.js";

export function renderSlots(creature, onSelect, selectedSlotId) {
  const container = document.getElementById("slots");
  container.innerHTML = "";
  slots.forEach((slot) => {
    const wrapper = document.createElement("div");
    wrapper.className = `slot ${selectedSlotId === slot.id ? "selected" : ""}`;
    const assigned = creature.slotState[slot.id];
    wrapper.innerHTML = `
      <h4>${slot.name}</h4>
      <div class="role">${slot.role}</div>
      <div class="assigned">${assigned ? assigned.name : "—"}</div>
    `;
    wrapper.addEventListener("click", () => onSelect(slot.id));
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

export function renderAbilities(abilities, onUse, cooldowns = {}) {
  const container = document.getElementById("abilities");
  container.innerHTML = "";
  abilities.forEach((ability) => {
    const cd = cooldowns[ability.name] || 0;
    const card = document.createElement("button");
    card.className = "ability";
    card.disabled = cd > 0;
    card.innerHTML = `
      <h4>${ability.name}</h4>
      <div>${ability.type === "attack" ? "Атака" : "Поддержка"}</div>
      <div class="small">CD: ${cd || ability.cooldown || 0}</div>
    `;
    card.addEventListener("click", () => onUse(ability));
    container.appendChild(card);
  });
}

export function renderBattleStats(state, enemyArtText = "") {
  document.getElementById("player-hp").textContent = `${state.player.hp}/${state.player.maxHp}`;
  document.getElementById("player-shield").textContent = state.player.shield || 0;
  document.getElementById("enemy-hp").textContent = `${state.enemy.hp}/${state.enemy.maxHp}`;
  document.getElementById("enemy-shield").textContent = state.enemy.shield || 0;
  const weakness = Object.entries(state.enemy.resistances || {})
    .filter(([, v]) => v < 0)
    .map(([k]) => getElementById(k)?.name || k)
    .join(", ");
  document.getElementById("enemy-weakness").textContent = weakness || "—";
  document.getElementById("enemy-portrait").textContent = enemyArtText;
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

export function setTutorialList(steps, currentIndex) {
  const list = document.getElementById("tutorial-list");
  list.innerHTML = "";
  steps.forEach((step, idx) => {
    const item = document.createElement("li");
    item.textContent = step;
    if (idx === currentIndex) item.classList.add("active");
    list.appendChild(item);
  });
}

export function setSelectedSlotLabel(label) {
  const badge = document.getElementById("selected-slot-label");
  badge.textContent = label;
}

export function renderGrid(parts, creature) {
  const container = document.getElementById("creature-grid");
  container.innerHTML = "";
  parts.forEach((part) => {
    const slot = getSlotById(part.slotId);
    const element = creature.slotState[part.slotId];
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `
      <div class="label">${part.label}</div>
      <div class="path">img/${part.partId}.png</div>
      <div class="path">→ ${element ? `img/${element.id}${part.partId}.png` : "ожидает элемент"}</div>
    `;
    if (element) {
      const tag = document.createElement("div");
      tag.className = "element-tag";
      tag.textContent = element.name;
      cell.appendChild(tag);
    }
    container.appendChild(cell);
  });
}

export function renderEnemyArtGuide(enemies, boss) {
  const container = document.getElementById("enemy-art-guide");
  container.innerHTML = "";
  const items = [...enemies, boss];
  items.forEach((enemy) => {
    const row = document.createElement("div");
    row.innerHTML = `<strong>${enemy.name}</strong> · idle: ${enemy.art.idle}, attack: ${enemy.art.attack}, victory: ${enemy.art.victory}`;
    container.appendChild(row);
  });
}
