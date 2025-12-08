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
  setTutorialList,
  setSelectedSlotLabel,
  renderGrid,
  renderEnemyArtGuide,
} from "./ui.js";

const visualParts = [
  { partId: "horns", slotId: "mouth", label: "1. Рога (horns.png)" },
  { partId: "head", slotId: "core", label: "2. Голова (head.png)" },
  { partId: "eyes", slotId: "eyes", label: "3. Глаза (eyes.png)" },
  { partId: "leftarm", slotId: "claws", label: "4. Левая рука (leftarm.png)" },
  { partId: "body", slotId: "chest", label: "5. Тело (body.png)" },
  { partId: "rightarm", slotId: "back", label: "6. Правая рука (rightarm.png)" },
  { partId: "leftleg", slotId: "legs", label: "7. Левая нога (leftleg.png)" },
  { partId: "tail", slotId: "tail", label: "8. Хвост (tail.png)" },
  { partId: "rightleg", slotId: "skin", label: "9. Правая нога (rightleg.png)" },
];

const tutorialSteps = [
  "Выбери слот «Рога / рот» и поставь Воду — появится waterhorns.png.",
  "Запусти первый бой: базовые кнопки работают сразу после установки элемента.",
  "Получив Огонь, сделай Пар (Огонь + Вода) и поставь его в другой слот.",
  "Начни второй бой: протестируй Пар + первый элемент и забери награды.",
];

const state = {
  creature: createCreature(),
  inventory: [],
  fusionSelection: [],
  fusionResult: null,
  battleState: null,
  tutorialStep: 0,
  essence: 0,
  currentEnemyIndex: 0,
  selectedSlotId: null,
  started: false,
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
  document.getElementById("end-turn").addEventListener("click", handleEndTurn);
  document.getElementById("start-run").addEventListener("click", revealGame);
  document.getElementById("open-guide").addEventListener("click", () => {
    revealGame();
    document.getElementById("enemy-art-guide").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("reset-run").addEventListener("click", () => {
    resetRun();
    updateUI();
  });
}

function revealGame() {
  state.started = true;
  document.getElementById("hero-screen").classList.add("hidden");
  document.getElementById("game-shell").classList.remove("hidden");
  saveProgress();
}

function updateUI() {
  renderSlots(state.creature, handleSelectSlot, state.selectedSlotId);
  renderInventory(state.inventory, handlePickInventory, state.fusionSelection);
  renderFusionSelected(state.fusionSelection, state.inventory);
  renderFusionResult(state.fusionResult);
  renderGrid(visualParts, state.creature);
  setSelectedSlotLabel(state.selectedSlotId ? getSlotName(state.selectedSlotId) : "Слот не выбран");
  setTutorialList(tutorialSteps, state.tutorialStep);
  renderEnemyArtGuide(enemies, boss);
  document.getElementById("essence-counter").textContent = `Эссенция: ${state.essence}`;
  const cooldowns = state.battleState?.cooldowns || {};
  renderAbilities(state.creature.abilities || [], handleUseAbility, cooldowns);
  if (state.battleState) renderBattle();
  saveProgress();
}

function handleSelectSlot(slotId) {
  state.selectedSlotId = slotId;
  updateUI();
}

function handleAssignSlot(slotId, element) {
  const current = state.creature.slotState[slotId];
  if (current) state.inventory.push(current);
  state.creature.slotState[slotId] = element;
  rebuildAbilities();
  checkTutorialProgress(slotId, element.id);
}

function handlePickInventory(idx) {
  // If a slot is selected, assign element. Otherwise, use as fusion selection toggle.
  if (state.selectedSlotId) {
    const element = state.inventory.splice(idx, 1)[0];
    handleAssignSlot(state.selectedSlotId, element);
    state.selectedSlotId = null;
    state.fusionSelection = [];
    updateUI();
    return;
  }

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
  const sortedIndexes = [...state.fusionSelection].sort((a, b) => b - a);
  sortedIndexes.forEach((i) => state.inventory.splice(i, 1));
  state.inventory.push(result);
  state.fusionSelection = [];
  state.fusionResult = result;
  renderFusionResult(result);
  rebuildAbilities();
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
  state.creature.hp = state.creature.maxHp;
  state.creature.shield = 0;
  state.battleState = createBattleState(state.creature, cloneEnemy(enemyTemplate));
  state.battleState.log.push({ source: "system", text: `Противник: ${enemyTemplate.name}` });
  renderBattle();
}

function renderBattle() {
  if (!state.battleState) return;
  const currentEnemy = state.currentEnemyIndex < enemies.length ? enemies[state.currentEnemyIndex] : boss;
  renderBattleStats(state.battleState, `${currentEnemy.art.idle}`);
  renderLog(state.battleState.log);
  highlightEnemyHit();
  renderAbilities(state.creature.abilities || [], handleUseAbility, state.battleState.cooldowns);
}

function highlightEnemyHit() {
  const enemySprite = document.querySelector("#enemy-visual .portrait");
  enemySprite.classList.add("enemy-hit");
  setTimeout(() => enemySprite.classList.remove("enemy-hit"), 300);
}

function handleUseAbility(ability) {
  if (!state.battleState) return;
  useAbility(state.battleState, ability, ability.elementId);
  if (isBattleOver(state.battleState)) return handleBattleEnd();
  enemyAction(state.battleState);
  if (isBattleOver(state.battleState)) return handleBattleEnd();
  endTurn(state.battleState);
  renderBattle();
}

function handleEndTurn() {
  if (!state.battleState) return;
  state.battleState.turn = "enemy";
  enemyAction(state.battleState);
  if (isBattleOver(state.battleState)) return handleBattleEnd();
  endTurn(state.battleState);
  renderBattle();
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
  renderBattleStats({ player: state.creature, enemy: cloneEnemy(enemies[0]) }, "");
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
  state.essence = 0;
  state.fusionSelection = [];
  state.fusionResult = null;
  state.selectedSlotId = null;
  rebuildAbilities();
}

function checkTutorialProgress(slotId, elementId) {
  if (state.tutorialStep === 0 && slotId === "mouth" && elementId === "water") {
    state.tutorialStep = 1;
  } else if (state.tutorialStep === 2 && elementId === "steam") {
    state.tutorialStep = 3;
  }
  setTutorialList(tutorialSteps, state.tutorialStep);
}

function nextTutorial() {
  if (state.tutorialStep < tutorialSteps.length - 1) {
    state.tutorialStep += 1;
    setTutorialList(tutorialSteps, state.tutorialStep);
  }
}

function saveProgress() {
  const payload = {
    creature: state.creature,
    inventory: state.inventory,
    essence: state.essence,
    currentEnemyIndex: state.currentEnemyIndex,
    tutorialStep: state.tutorialStep,
    selectedSlotId: state.selectedSlotId,
    started: state.started,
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
    state.selectedSlotId = data.selectedSlotId || null;
    state.started = data.started || false;
    if (state.started) revealGame();
  } catch (err) {
    console.warn("Не удалось загрузить прогресс", err);
  }
}

function getSlotName(slotId) {
  return slots.find((s) => s.id === slotId)?.name || "Слот";
}

init();
