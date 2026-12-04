import type { GameState } from "../types";
import { canSpendResource, spendResource } from "../state/resources";

/**
 * Instalações da sala de espera. O nível de cada uma vive em `state.baseRooms`
 * (já persistido), então construir/melhorar não exige migration.
 * Só instalações com efeito real no domínio podem ser melhoradas.
 */
export type FacilityId = "infirmary" | "trainingGround";

export type FacilityLevelInfo = {
  level: number;
  effect: string;
};

export type FacilityDefinition = {
  id: FacilityId;
  name: string;
  maxLevel: number;
  levels: FacilityLevelInfo[];
  /** Custo para subir do nível (índice) para o seguinte. */
  upgradeCosts: Array<{ crystals: number; gold: number }>;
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
};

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
