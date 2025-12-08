import { fusionTable, getElementById } from "./entity.js";

export function fuseElements(selected) {
  const ids = [...selected].sort();
  const key = ids.join("+");
  const recipe = fusionTable[key];

  if (recipe) {
    const result = getElementById(recipe);
    return { success: true, result };
  }

  // fallback: upgrade one of the base elements slightly
  const base = getElementById(ids[0]);
  if (!base) return { success: false, reason: "Неизвестные элементы" };
  return {
    success: true,
    result: { ...base, id: `${base.id}-plus`, name: `${base.name} +`, tier: base.tier },
  };
}

export function describeRecipe(elementId) {
  const entry = Object.entries(fusionTable).find(([, value]) => value === elementId);
  if (!entry) return "Случайное усиление";
  return entry[0].split("+").join(" + ");
}
