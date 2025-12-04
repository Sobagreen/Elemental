import {
  baseElements,
  rareElements,
  epicElements,
  slots,
  createCreature,
  generateAbility,
  getElementById,
} from "./entity.js";
import { fuseElements } from "./fusion.js";
import {
  enemies,
  boss,
  cloneEnemy,
  createBattleState,
  useAbility,
  enemyAction,
  endTurn,
  applyPassives,
  isBattleOver,
} from "./battle.js";
import {
  renderSlots,
  renderInventory,
  renderFusionSelected,
  renderFusionResult,
  renderAbilities,
  renderBattleStats,
  renderLog,
  setTutorialText,
  toggleTutorial,
  updateSlotOverlays,
} from "./ui.js";

const state = {
  creature: createCreature(),
  inventory: [],
  fusionSelection: [],
  fusionResult: null,
  battleState: null,
  tutorialStep: 0,
  essence: 0,
  currentEnemyIndex: 0,
};

const STORAGE_KEY = "elemental-construct-progress";

function init() {
  loadProgress();
  if (!state.inventory.length) {
    state.inventory = [getElementById("water")];
  }
  rebuildAbilities();
  updateUI();
  setupEvents();
}

function setupEvents() {
  document.getElementById("fusion-run").addEventListener("click", handleFusion);
  document.getElementById("tutorial-continue").addEventListener("click", nextTutorial);
  document.getElementById("start-battle").addEventListener("click", startBattle);
  document.getElementById("end-turn").addEventListener("click", () => {
    if (!state.battleState) return;
    endTurn(state.battleState);
    renderBattle();
  });
}

function updateUI() {
  renderSlots(state.creature, handleAssignSlot);
  renderInventory(state.inventory, handlePickInventory, state.fusionSelection);
  renderFusionSelected(state.fusionSelection, state.inventory);
  renderFusionResult(state.fusionResult);
  updateSlotOverlays(state.creature);
  updateTutorial();
  renderAbilities(state.creature.abilities || [], handleUseAbility);
  if (state.battleState) renderBattle();
  saveProgress();
}

function handleAssignSlot(slotId) {
  const selectedElementIndex = prompt("Введите индекс элемента из инвентаря для установки (начинается с 1)");
  const idx = Number(selectedElementIndex) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= state.inventory.length) return;
  const element = state.inventory.splice(idx, 1)[0];
  state.creature.slotState[slotId] = element;
  rebuildAbilities();
  updateUI();
  checkTutorialProgress(slotId, element.id);
}

function handlePickInventory(idx) {
  if (state.fusionSelection.includes(idx)) {
    state.fusionSelection = state.fusionSelection.filter((i) => i !== idx);
  } else {
    if (state.fusionSelection.length >= 3) return;
    state.fusionSelection.push(idx);
  }
  renderFusionSelected(state.fusionSelection, state.inventory);
  renderInventory(state.inventory, handlePickInventory, state.fusionSelection);
}

function handleFusion() {
  if (state.fusionSelection.length < 2) return alert("Выберите 2-3 элемента для фьюжна");
  const selected = state.fusionSelection.map((i) => state.inventory[i]);
  const ids = selected.map((s) => s.id);
  const { success, result, reason } = fuseElements(ids);
  if (!success) return alert(reason);
  // remove used elements
  const sortedIndexes = [...state.fusionSelection].sort((a, b) => b - a);
  sortedIndexes.forEach((i) => state.inventory.splice(i, 1));
  state.inventory.push(result);
  state.fusionSelection = [];
  state.fusionResult = result;
  renderFusionResult(result);
  updateUI();
}

function rebuildAbilities() {
  const abilities = [];
  Object.entries(state.creature.slotState).forEach(([slotId, element]) => {
    if (!element) return;
    const ability = generateAbility(slotId, element.id);
    abilities.push({ ...ability, elementId: element.id });
  });
  state.creature.abilities = abilities;
}

function startBattle() {
  if (!state.creature.abilities.length) return alert("Установите хотя бы один элемент");
  const enemyTemplate = state.currentEnemyIndex < enemies.length ? enemies[state.currentEnemyIndex] : boss;
  state.battleState = createBattleState(state.creature, cloneEnemy(enemyTemplate));
  state.battleState.log.push({ source: "system", text: `Противник: ${enemyTemplate.name}` });
  renderBattle();
}

function renderBattle() {
  if (!state.battleState) return;
  applyPassives(state.battleState);
  renderBattleStats(state.battleState);
  renderLog(state.battleState.log);
  highlightEnemyHit();
}

function highlightEnemyHit() {
  const enemySprite = document.querySelector("#enemy-visual .sprite");
  enemySprite.classList.add("enemy-hit");
  setTimeout(() => enemySprite.classList.remove("enemy-hit"), 300);
}

function handleUseAbility(ability) {
  if (!state.battleState) return;
  useAbility(state.battleState, ability, ability.elementId);
  renderBattle();
  if (isBattleOver(state.battleState)) return handleBattleEnd();
  enemyAction(state.battleState);
  renderBattle();
  if (isBattleOver(state.battleState)) return handleBattleEnd();
}

function handleBattleEnd() {
  const playerWon = state.battleState.enemy.hp <= 0;
  if (playerWon) {
    state.currentEnemyIndex += 1;
    state.essence += 10;
    awardLoot();
    alert("Победа! Эссенция +10 и новый элемент");
  } else {
    alert("Поражение. Начни забег заново.");
    resetRun();
  }
  state.battleState = null;
  renderLog([]);
  renderBattleStats({ player: state.creature, enemy: cloneEnemy(enemies[0]) });
  updateUI();
}

function awardLoot() {
  const roll = Math.random();
  let loot;
  if (roll > 0.9) loot = epicElements[Math.floor(Math.random() * epicElements.length)];
  else if (roll > 0.6) loot = rareElements[Math.floor(Math.random() * rareElements.length)];
  else loot = baseElements[Math.floor(Math.random() * baseElements.length)];
  state.inventory.push(loot);
  updateUI();
}

function resetRun() {
  state.creature = createCreature();
  state.inventory = [getElementById("water")];
  state.currentEnemyIndex = 0;
  state.tutorialStep = 0;
  rebuildAbilities();
}

function checkTutorialProgress(slotId, elementId) {
  if (state.tutorialStep === 0 && slotId === "mouth" && elementId === "water") {
    setTutorialText("Отлично! Теперь начни первый бой.");
    state.tutorialStep = 1;
  } else if (state.tutorialStep === 2 && elementId === "steam") {
    setTutorialText("Установи Пар в любой другой слот и иди в бой #2.");
  }
}

function nextTutorial() {
  if (state.tutorialStep === 1) {
    setTutorialText("После победы получишь Огонь. Скомбинируй с водой для Пара.");
    state.tutorialStep = 2;
  } else if (state.tutorialStep >= 2) {
    toggleTutorial(false);
  }
}

function updateTutorial() {
  if (state.tutorialStep === 0) {
    setTutorialText("Начни с установки Воды в слот Рот.");
  }
}

function saveProgress() {
  const payload = {
    creature: state.creature,
    inventory: state.inventory,
    essence: state.essence,
    currentEnemyIndex: state.currentEnemyIndex,
    tutorialStep: state.tutorialStep,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.creature = data.creature || state.creature;
    state.inventory = data.inventory || state.inventory;
    state.essence = data.essence || 0;
    state.currentEnemyIndex = data.currentEnemyIndex || 0;
    state.tutorialStep = data.tutorialStep || 0;
  } catch (err) {
    console.warn("Не удалось загрузить прогресс", err);
  }
}

init();
