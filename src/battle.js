import { getElementById } from "./entity.js";

export const enemies = [
  {
    id: "fire-beast",
    name: "Огненный зверь",
    maxHp: 90,
    hp: 90,
    resistances: { water: -0.2, ice: -0.1, fire: 0.2 },
    abilities: [
      { name: "Укус", damage: 10 },
      { name: "Пылающий рывок", damage: 16, status: { burn: 2 }, cooldown: 2 },
    ],
  },
  {
    id: "poison-slime",
    name: "Ядовитый слизень",
    maxHp: 80,
    hp: 80,
    resistances: { poison: 0.4, light: -0.2 },
    abilities: [
      { name: "Кислая лужа", damage: 12, status: { poison: 2 } },
      { name: "Разбрызгивание", damage: 8, status: { blind: 1 }, cooldown: 2 },
    ],
  },
  {
    id: "earth-golem",
    name: "Земляной голем",
    maxHp: 110,
    hp: 110,
    resistances: { air: -0.2, lightning: -0.1, earth: 0.3 },
    abilities: [
      { name: "Тяжёлый удар", damage: 14 },
      { name: "Каменный щит", status: { shield: 14 }, cooldown: 2 },
    ],
  },
  {
    id: "steam-golem",
    name: "Паровой голем",
    maxHp: 120,
    hp: 120,
    resistances: { fire: -0.1, water: -0.1, steam: 0.4 },
    abilities: [
      { name: "Steam Punch", damage: 12 },
      { name: "Pressure Burst", damage: 18, status: { blind: 2 }, cooldown: 2 },
    ],
  },
];

export const boss = {
  id: "echo-core",
  name: "Эхо-ядро",
  maxHp: 160,
  hp: 160,
  resistances: { void: 0.4, light: -0.2, shadow: -0.1 },
  abilities: [
    { name: "Поглощение", damage: 16, status: { weaken: 2 }, cooldown: 2 },
    { name: "Волна пустоты", damage: 20, status: { blind: 1 }, cooldown: 3 },
  ],
};

export function cloneEnemy(template) {
  return JSON.parse(JSON.stringify(template));
}

export function createBattleState(player, enemy) {
  return {
    player,
    enemy,
    turn: "player",
    log: [],
    cooldowns: {},
  };
}

function appendLog(state, source, text) {
  state.log.push({ source, text });
  if (state.log.length > 60) state.log.shift();
}

function applyDamage(target, damage, elementId, source) {
  const resist = target.resistances?.[elementId] || 0;
  const finalDamage = Math.max(0, Math.round(damage * (1 - resist)));
  const shieldAbsorb = Math.min(target.shield || 0, finalDamage);
  target.shield = Math.max(0, (target.shield || 0) - finalDamage);
  const hpLoss = finalDamage - shieldAbsorb;
  target.hp = Math.max(0, target.hp - hpLoss);
  return { finalDamage, shieldAbsorb };
}

function applyStatuses(target, status) {
  if (!status) return;
  Object.entries(status).forEach(([key, value]) => {
    if (key === "lifesteal" || key === "burnAura") return;
    target.status = target.status || {};
    target.status[key] = (target.status[key] || 0) + value;
  });
}

function tickStatuses(entity, log) {
  const entries = entity.status || {};
  const effectLog = [];

  if (entries.burn) {
    const dmg = 4;
    entity.hp = Math.max(0, entity.hp - dmg);
    entries.burn -= 1;
    effectLog.push(`получает ${dmg} урона от горения`);
  }
  if (entries.poison) {
    const dmg = 5;
    entity.hp = Math.max(0, entity.hp - dmg);
    entries.poison -= 1;
    effectLog.push(`получает ${dmg} урона от яда`);
  }
  if (entries.shield) {
    // shield is instant, remove marker
    entries.shield = 0;
  }

  Object.keys(entries).forEach((key) => {
    if (entries[key] <= 0) delete entries[key];
  });

  if (effectLog.length && log) {
    effectLog.forEach((t) => log.push({ source: "status", text: t }));
  }
}

export function useAbility(state, ability, elementId) {
  if (state.turn !== "player") return state;
  const target = state.enemy;
  const source = state.player;

  if (!ability) return state;

  const abilityKey = ability.name;
  const cd = state.cooldowns[abilityKey];
  if (cd && cd > 0) return state;

  let dealt = 0;
  if (ability.type === "attack") {
    const dmg = ability.damage || 8;
    const { finalDamage } = applyDamage(target, dmg, elementId, source);
    dealt = finalDamage;
    if (ability.status) applyStatuses(target, ability.status);
    appendLog(state, "player", `${ability.name} наносит ${finalDamage} урона.`);
    if (ability.status?.lifesteal && dealt > 0) {
      const heal = Math.round(dealt * ability.status.lifesteal);
      source.hp = Math.min(source.maxHp, source.hp + heal);
      appendLog(state, "player", `Вампиризм восстанавливает ${heal} HP.`);
    }
  } else if (ability.type === "support") {
    if (ability.status?.shield) {
      source.shield = (source.shield || 0) + ability.status.shield;
      appendLog(state, "player", `${ability.name}: +${ability.status.shield} щита.`);
    }
    if (ability.status) applyStatuses(source, ability.status);
  }

  state.cooldowns[abilityKey] = ability.cooldown || 0;
  state.turn = "enemy";
  tickStatuses(target, state.log);
  return state;
}

export function enemyAction(state) {
  if (state.turn !== "enemy") return state;
  const enemy = state.enemy;
  const ability = pickEnemyAbility(state);
  const target = state.player;

  if (!ability) return state;
  if (ability.damage) {
    const elementId = ability.element || "neutral";
    const { finalDamage } = applyDamage(target, ability.damage, elementId, enemy);
    if (ability.status) applyStatuses(target, ability.status);
    appendLog(state, "enemy", `${ability.name} наносит ${finalDamage} урона.`);
  } else if (ability.status?.shield) {
    enemy.shield = (enemy.shield || 0) + ability.status.shield;
    appendLog(state, "enemy", `${ability.name}: +${ability.status.shield} щита.`);
  }

  tickStatuses(target, state.log);
  state.turn = "player";
  return state;
}

function pickEnemyAbility(state) {
  const list = state.enemy.abilities;
  const available = list.filter((a) => {
    const key = `${state.enemy.id}-${a.name}`;
    const cd = state.cooldowns[key] || 0;
    return cd === 0;
  });
  const choice = (available.length ? available : list)[Math.floor(Math.random() * list.length)];
  const key = `${state.enemy.id}-${choice.name}`;
  state.cooldowns[key] = choice.cooldown || 0;
  return choice;
}

export function endTurn(state) {
  Object.keys(state.cooldowns).forEach((key) => {
    if (state.cooldowns[key] > 0) state.cooldowns[key] -= 1;
  });
  tickStatuses(state.enemy, state.log);
  tickStatuses(state.player, state.log);
  return state;
}

export function applyPassives(state) {
  const passiveStatuses = state.player.status || {};
  if (passiveStatuses.burnAura) {
    const burnStacks = passiveStatuses.burnAura;
    state.enemy.status = state.enemy.status || {};
    state.enemy.status.burn = (state.enemy.status.burn || 0) + burnStacks;
    appendLog(state, "player", `Пылающая кожа накладывает горение (${burnStacks}).`);
  }
}

export function isBattleOver(state) {
  return state.player.hp <= 0 || state.enemy.hp <= 0;
}
