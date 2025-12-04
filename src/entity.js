export const baseElements = [
  { id: "fire", name: "Огонь", tier: "base" },
  { id: "water", name: "Вода", tier: "base" },
  { id: "earth", name: "Земля", tier: "base" },
  { id: "air", name: "Воздух", tier: "base" },
  { id: "poison", name: "Яд", tier: "base" },
  { id: "light", name: "Свет", tier: "base" },
  { id: "shadow", name: "Тень", tier: "base" },
];

export const rareElements = [
  { id: "steam", name: "Пар", tier: "rare", recipe: ["fire", "water"] },
  { id: "ice", name: "Лёд", tier: "rare", recipe: ["water", "air"] },
  { id: "lightning", name: "Молния", tier: "rare", recipe: ["fire", "air"] },
];

export const epicElements = [
  { id: "void", name: "Пустота", tier: "epic", recipe: ["shadow", "steam"] },
  { id: "aether", name: "Эфир", tier: "epic", recipe: ["light", "air", "earth"] },
];

export const fusionTable = {
  "fire+water": "steam",
  "water+air": "ice",
  "fire+air": "lightning",
  "shadow+steam": "void",
  "light+air+earth": "aether",
};

export const slots = [
  { id: "mouth", name: "Рога / рот", role: "Дальние атаки", visualPart: "horns" },
  { id: "eyes", name: "Глаза", role: "Контроль и дебаффы", visualPart: "eyes" },
  { id: "chest", name: "Торс", role: "Щиты и ауры", visualPart: "body" },
  { id: "back", name: "Спина / правая рука", role: "Турели и автоатаки", visualPart: "rightarm" },
  { id: "claws", name: "Левая рука", role: "Ближний бой", visualPart: "leftarm" },
  { id: "legs", name: "Левая нога", role: "Скорость", visualPart: "leftleg" },
  { id: "tail", name: "Хвост", role: "Контратаки", visualPart: "tail" },
  { id: "skin", name: "Правая нога / кожа", role: "Ауры", visualPart: "rightleg" },
  { id: "core", name: "Голова / ядро", role: "Пассивы", visualPart: "head" },
];

const slotAbilities = {
  mouth: {
    fire: { name: "Огненное дыхание", type: "attack", damage: 18, status: { burn: 3 }, cooldown: 2 },
    water: { name: "Водяной плевок", type: "attack", damage: 12, status: { weaken: 2 }, cooldown: 1 },
    steam: { name: "Паровой конус", type: "attack", damage: 14, status: { blind: 2 }, cooldown: 2 },
  },
  eyes: {
    light: { name: "Сияние", type: "support", status: { blind: 2 }, cooldown: 2 },
    shadow: { name: "Теневой взгляд", type: "support", status: { weaken: 2 }, cooldown: 2 },
    ice: { name: "Ледяной взор", type: "attack", damage: 10, status: { freeze: 1 }, cooldown: 2 },
  },
  chest: {
    light: { name: "Световой щит", type: "support", status: { shield: 18 }, cooldown: 3 },
    steam: { name: "Аура пара", type: "support", status: { blind: 1 }, cooldown: 3 },
    earth: { name: "Каменная грудь", type: "support", status: { shield: 12 }, cooldown: 2 },
  },
  back: {
    ice: { name: "Ледяные шипы", type: "attack", damage: 8, status: { freeze: 1 }, cooldown: 0, passive: true },
    lightning: { name: "Спинная турель", type: "attack", damage: 16, cooldown: 1 },
    steam: { name: "Давление", type: "attack", damage: 10, status: { blind: 1 }, cooldown: 1 },
  },
  claws: {
    poison: { name: "Ядовитые когти", type: "attack", damage: 12, status: { poison: 3 }, cooldown: 1 },
    earth: { name: "Каменные кулаки", type: "attack", damage: 14, status: { stun: 1 }, cooldown: 2 },
    fire: { name: "Пылающие когти", type: "attack", damage: 16, status: { burn: 2 }, cooldown: 1 },
  },
  legs: {
    air: { name: "Бурный рывок", type: "support", status: { haste: 2 }, cooldown: 2 },
    ice: { name: "Обморожение", type: "attack", damage: 10, status: { freeze: 1 }, cooldown: 2 },
    light: { name: "Светлый шаг", type: "support", status: { haste: 1, shield: 8 }, cooldown: 2 },
  },
  tail: {
    shadow: { name: "Хвост-жнец", type: "attack", damage: 14, status: { lifesteal: 0.25 }, cooldown: 2 },
    fire: { name: "Огненный удар хвоста", type: "attack", damage: 18, status: { burn: 2 }, cooldown: 2 },
    poison: { name: "Ядовитый лест", type: "attack", damage: 12, status: { poison: 2 }, cooldown: 1 },
  },
  skin: {
    fire: { name: "Пылающая кожа", type: "support", status: { burnAura: 3 }, cooldown: 0, passive: true },
    ice: { name: "Морозный доспех", type: "support", status: { freeze: 1 }, cooldown: 0, passive: true },
    void: { name: "Пустотная вуаль", type: "support", status: { weaken: 2 }, cooldown: 0, passive: true },
  },
  core: {
    aether: { name: "Эфирный импульс", type: "support", status: { haste: 1, shield: 10 }, cooldown: 3 },
    void: { name: "Сердце пустоты", type: "support", status: { weaken: 2 }, cooldown: 3 },
    light: { name: "Луч надежды", type: "support", status: { shield: 14 }, cooldown: 2 },
  },
};

export function generateAbility(slotId, elementId) {
  const defaults = {
    name: `${elementId} pulse`,
    type: "attack",
    damage: 10,
    cooldown: 1,
  };
  return slotAbilities?.[slotId]?.[elementId] || defaults;
}

export function getElementById(id) {
  return [...baseElements, ...rareElements, ...epicElements].find((e) => e.id === id);
}

export function getSlotById(id) {
  return slots.find((s) => s.id === id);
}

export function createCreature() {
  const slotState = slots.reduce((acc, slot) => {
    acc[slot.id] = null;
    return acc;
  }, {});

  return {
    name: "Конструкт",
    maxHp: 100,
    hp: 100,
    shield: 0,
    slotState,
    status: {},
    abilities: [],
  };
}
