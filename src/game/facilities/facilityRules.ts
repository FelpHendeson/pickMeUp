import type { GameState } from "../types";
import { canSpendResource, spendResource } from "../state/resources";
import { EQUIPMENT_MAX_ENHANCE, getEnhancedBonusValue } from "../equipment/equipmentFactory";

/**
 * Instalações da sala de espera. O nível de cada uma vive em `state.baseRooms`
 * (já persistido), então construir/melhorar não exige migration.
 * Só instalações com efeito real no domínio podem ser melhoradas.
 */
export type FacilityId = "infirmary" | "trainingGround" | "forge" | "restaurant" | "lodging";

export type FacilityLevelInfo = {
  level: number;
  effect: string;
};

export type FacilityDefinition = {
  id: FacilityId;
  name: string;
  maxLevel: number;
  levels: FacilityLevelInfo[];
  /** Custo para subir do nível (índice) para o seguinte. Índice 0 = construir. */
  upgradeCosts: Array<{ crystals: number; gold: number }>;
  /** Texto do requisito para construir, quando houver. */
  requirement?: string;
};

export const FACILITY_DEFINITIONS: Record<FacilityId, FacilityDefinition> = {
  infirmary: {
    id: "infirmary",
    name: "Enfermaria",
    maxLevel: 3,
    levels: [
      { level: 1, effect: "Recuperação passiva de 1% do HP por minuto." },
      { level: 2, effect: "Recuperação passiva de 1,5% do HP por minuto." },
      { level: 3, effect: "Recuperação passiva de 2% do HP por minuto." },
    ],
    upgradeCosts: [
      { crystals: 0, gold: 0 },
      { crystals: 120, gold: 300 },
      { crystals: 300, gold: 900 },
    ],
  },
  trainingGround: {
    id: "trainingGround",
    name: "Campo de Treino",
    maxLevel: 3,
    levels: [
      { level: 1, effect: "Treino rende 1 XP a cada 10 minutos." },
      { level: 2, effect: "Treino rende 2 XP a cada 10 minutos." },
      { level: 3, effect: "Treino rende 3 XP a cada 10 minutos." },
    ],
    upgradeCosts: [
      { crystals: 0, gold: 0 },
      { crystals: 100, gold: 250 },
      { crystals: 260, gold: 800 },
    ],
  },
  lodging: {
    id: "lodging",
    name: "Alojamento",
    maxLevel: 3,
    levels: [
      { level: 1, effect: "A guilda abriga até 40 heróis." },
      { level: 2, effect: "A guilda abriga até 55 heróis." },
      { level: 3, effect: "A guilda abriga até 75 heróis." },
    ],
    upgradeCosts: [
      { crystals: 100, gold: 300 },
      { crystals: 250, gold: 900 },
      { crystals: 500, gold: 2000 },
    ],
  },
  restaurant: {
    id: "restaurant",
    name: "Restaurante",
    maxLevel: 3,
    requirement: "Anexo do Saguão. Libera ao vencer o andar 5.",
    levels: [
      { level: 1, effect: "Heróis na base recuperam 1 de moral a cada 15 min (até 70)." },
      { level: 2, effect: "Heróis na base recuperam 1 de moral a cada 10 min (até 85)." },
      { level: 3, effect: "Heróis na base recuperam 1 de moral a cada 6 min (até 100)." },
    ],
    upgradeCosts: [
      { crystals: 150, gold: 400 },
      { crystals: 300, gold: 900 },
      { crystals: 500, gold: 1600 },
    ],
  },
  forge: {
    id: "forge",
    name: "Forja",
    maxLevel: 2,
    requirement: "Anexo do Arsenal. Libera ao vencer o andar 10.",
    levels: [
      { level: 1, effect: "Aprimora equipamentos até +3." },
      { level: 2, effect: "Aprimora equipamentos até +5." },
    ],
    upgradeCosts: [
      { crystals: 200, gold: 400 },
      { crystals: 400, gold: 1200 },
    ],
  },
};

export function isFacilityAvailable(state: Pick<GameState, "baseRooms"> & Partial<Pick<GameState, "towerFloor">>, id: FacilityId): boolean {
  if (id === "forge") return Math.floor(Number(state.baseRooms?.workshop) || 0) >= 1;
  if (id === "restaurant") return Math.floor(Number(state.towerFloor) || 1) >= 6;
  return true;
}

export function getFacilityLevel(state: Pick<GameState, "baseRooms">, id: FacilityId): number {
  const definition = FACILITY_DEFINITIONS[id];
  const raw = Math.floor(Number(state.baseRooms?.[id]) || 0);
  return Math.max(0, Math.min(definition.maxLevel, raw));
}

export function getFacilityUpgradeCost(state: Pick<GameState, "baseRooms">, id: FacilityId): { crystals: number; gold: number } | null {
  const definition = FACILITY_DEFINITIONS[id];
  const level = getFacilityLevel(state, id);
  if (level >= definition.maxLevel) return null;
  return definition.upgradeCosts[level] ?? null;
}

/** Multiplicador da cura passiva da enfermaria (nível 1 = 1x). */
export function getInfirmaryLevelMultiplier(state: Pick<GameState, "baseRooms">): number {
  const level = Math.max(1, getFacilityLevel(state, "infirmary"));
  return 1 + (level - 1) * 0.5;
}

/** Multiplicador de XP do treino idle (nível 1 = 1x). */
export function getTrainingGroundMultiplier(state: Pick<GameState, "baseRooms">): number {
  return Math.max(1, getFacilityLevel(state, "trainingGround"));
}

export function upgradeFacility(state: GameState, id: FacilityId): { ok: boolean; message: string } {
  const definition = FACILITY_DEFINITIONS[id];
  if (!definition) return { ok: false, message: "Instalação desconhecida." };
  if (!isFacilityAvailable(state, id)) return { ok: false, message: definition.requirement ?? "Instalação ainda bloqueada." };
  const cost = getFacilityUpgradeCost(state, id);
  if (!cost) return { ok: false, message: `${definition.name} já está no nível máximo.` };
  if (!canSpendResource(state, "crystals", cost.crystals) || !canSpendResource(state, "gold", cost.gold)) {
    return { ok: false, message: `Recursos insuficientes: ${cost.crystals} cristais e ${cost.gold} ouro.` };
  }
  spendResource(state, "crystals", cost.crystals);
  spendResource(state, "gold", cost.gold);
  const next = getFacilityLevel(state, id) + 1;
  state.baseRooms[id] = next;
  return { ok: true, message: `[${definition.name} Lv.${next} construída.] ${definition.levels[next - 1].effect}` };
}

// ---------------- Forja ----------------

export function getForgeMaxEnhance(state: Pick<GameState, "baseRooms">): number {
  const level = getFacilityLevel(state, "forge");
  if (level <= 0) return 0;
  return level === 1 ? 3 : EQUIPMENT_MAX_ENHANCE;
}

export function getEnhanceCost(item: { rarity: number; enhanceLevel?: number }): { gold: number; fragments: number } {
  const next = Math.max(0, Math.floor(Number(item.enhanceLevel) || 0)) + 1;
  return { gold: 60 * next * Math.max(1, item.rarity), fragments: 3 * next };
}

export function enhanceEquipment(state: GameState, itemId: string): { ok: boolean; message: string } {
  const item = state.inventory.find((entry) => entry.id === itemId);
  if (!item) return { ok: false, message: "Item não encontrado." };
  const cap = getForgeMaxEnhance(state);
  if (cap <= 0) return { ok: false, message: "Construa a Forja no Arsenal para aprimorar equipamentos." };
  const current = Math.max(0, Math.floor(Number(item.enhanceLevel) || 0));
  if (current >= cap) return { ok: false, message: cap < EQUIPMENT_MAX_ENHANCE ? `A Forja Lv.1 só chega a +${cap}.` : "Item no aprimoramento máximo." };
  const cost = getEnhanceCost(item);
  if (!canSpendResource(state, "gold", cost.gold) || !canSpendResource(state, "fragments", cost.fragments)) {
    return { ok: false, message: `Requer ${cost.gold} ouro e ${cost.fragments} fragmentos.` };
  }
  spendResource(state, "gold", cost.gold);
  spendResource(state, "fragments", cost.fragments);
  const base = item.bonusValue / (1 + 0.15 * current);
  item.enhanceLevel = current + 1;
  item.bonusValue = getEnhancedBonusValue(Math.round(base), item.enhanceLevel);
  return { ok: true, message: `[${item.name} +${item.enhanceLevel}] O bônus subiu para ${item.bonusValue}.` };
}

// ---------------- Restaurante ----------------

export const RESTAURANT_CONFIG = {
  intervalMs: { 1: 15 * 60 * 1000, 2: 10 * 60 * 1000, 3: 6 * 60 * 1000 } as Record<number, number>,
  moraleCap: { 1: 70, 2: 85, 3: 100 } as Record<number, number>,
  maxOfflineMs: 8 * 60 * 60 * 1000,
} as const;

/**
 * Refeições do Restaurante: a cada intervalo, heróis fora de expedição sobem
 * 1 de moral até o teto do nível. Usa `infirmary.lastMealAt` como relógio.
 */
export function progressRestaurantMeals(state: GameState, now = Date.now()): number {
  const level = getFacilityLevel(state, "restaurant");
  const infirmary = state.infirmary as GameState["infirmary"] & { lastMealAt?: number };
  if (!infirmary) return 0;
  const last = Number(infirmary.lastMealAt);
  if (level <= 0 || !Number.isFinite(last) || last <= 0 || last > now) {
    infirmary.lastMealAt = now;
    return 0;
  }
  const interval = RESTAURANT_CONFIG.intervalMs[level];
  const elapsed = Math.min(now - last, RESTAURANT_CONFIG.maxOfflineMs);
  const meals = Math.floor(elapsed / interval);
  if (meals <= 0) return 0;
  const cap = RESTAURANT_CONFIG.moraleCap[level];
  const away = new Set(state.activeExpeditions.flatMap((expedition) => expedition.heroIds));
  let gained = 0;
  state.heroes.forEach((hero) => {
    if (away.has(hero.id)) return;
    const morale = Math.floor(Number(hero.morale) || 0);
    if (morale >= cap) return;
    const next = Math.min(cap, morale + meals);
    gained += next - morale;
    hero.morale = next;
  });
  infirmary.lastMealAt = now - last > RESTAURANT_CONFIG.maxOfflineMs ? now : last + meals * interval;
  return gained;
}

// ---------------- Alojamento ----------------

const LODGING_CAPACITY = [30, 40, 55, 75];

/** Quantos heróis a guilda abriga. Invocações pagas param quando o teto é atingido. */
export function getRosterCapacity(state: Pick<GameState, "baseRooms">): number {
  return LODGING_CAPACITY[getFacilityLevel(state, "lodging")] ?? LODGING_CAPACITY[0];
}
