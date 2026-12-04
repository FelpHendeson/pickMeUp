import type { BattleObjective, BattleUnit } from "../types";

/**
 * Missões especiais dos andares superiores (inspiradas nas missões do jogo do
 * manhwa): sobreviver N turnos, escoltar um NPC ou destruir um altar.
 */
export type FloorMissionType = "survival" | "escort" | "altar";

export const FLOOR_MISSIONS: Record<FloorMissionType, { label: string; description: string }> = {
  survival: { label: "Sobrevivência", description: "Resista por 8 turnos. Reforços inimigos entram no campo." },
  escort: { label: "Escolta", description: "Proteja o Peregrino até o fim do combate. Se ele cair, a missão falha." },
  altar: { label: "Altar", description: "Destrua o Altar Profano. A cada turno ele restaura 6% do HP dos inimigos." },
};

export const SURVIVAL_ROUNDS = 8;

function average(units: BattleUnit[], pick: (unit: BattleUnit) => number): number {
  return units.length ? units.reduce((sum, unit) => sum + pick(unit), 0) / units.length : 1;
}

/** Ajusta as equipes para a missão e devolve o objetivo e as linhas de introdução. */
export function prepareFloorMission(
  mission: FloorMissionType | undefined,
  floorNumber: number,
  playerTeam: BattleUnit[],
  enemyTeam: BattleUnit[],
): { objective: BattleObjective | null; intro: string[] } {
  if (!mission) return { objective: null, intro: [] };

  if (mission === "survival") {
    const template = enemyTeam.find((unit) => unit.role === "veloz") ?? enemyTeam[0];
    if (template) {
      enemyTeam.push({
        ...template,
        id: `${template.id}_reforco`,
        name: `${template.name.replace(/ \d+$/, "")} (reforço)`,
        stats: { ...template.stats },
        hp: template.maxHp,
        statuses: {},
        position: "back",
      });
    }
    return {
      objective: { type: "survival", rounds: SURVIVAL_ROUNDS },
      intro: [`[Missão: Sobrevivência] Resista por ${SURVIVAL_ROUNDS} turnos.`],
    };
  }

  if (mission === "escort") {
    const hp = Math.round(average(playerTeam, (unit) => unit.maxHp) * 0.9);
    const def = Math.round(average(playerTeam, (unit) => unit.stats.def));
    const escort: BattleUnit = {
      id: `escort_${floorNumber}`,
      name: "Peregrino",
      side: "player",
      className: "Protegido",
      role: "escolta",
      rarity: 1,
      level: 1,
      stats: { hp, atk: 1, def, spd: 1, focus: 1, luck: 1 },
      maxHp: hp,
      hp,
      energy: 0,
      statuses: { inert: 9999 },
      position: "back",
    };
    playerTeam.push(escort);
    return {
      objective: { type: "escort", unitId: escort.id },
      intro: ["[Missão: Escolta] O Peregrino precisa sair vivo deste andar."],
    };
  }

  const hp = Math.round(average(enemyTeam, (unit) => unit.maxHp) * 2.4);
  const def = Math.round(average(enemyTeam, (unit) => unit.stats.def) * 1.1);
  const altar: BattleUnit = {
    id: `altar_${floorNumber}`,
    name: "Altar Profano",
    side: "enemy",
    role: "altar",
    enemyKey: "altar",
    rarity: 3,
    level: Math.ceil(floorNumber / 2),
    stats: { hp, atk: 1, def, spd: 1, focus: 1, luck: 1 },
    maxHp: hp,
    hp,
    energy: 0,
    statuses: { inert: 9999 },
    position: "front",
  };
  enemyTeam.unshift(altar);
  return {
    objective: { type: "altar", unitId: altar.id, healPct: 0.06 },
    intro: ["[Missão: Altar] Destrua o Altar Profano para vencer."],
  };
}
