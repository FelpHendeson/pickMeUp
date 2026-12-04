import type { GameState, Hero, Stats } from "../types";
import { TRAINING_CONFIG, type TrainingFocus } from "./definitions";

/**
 * Técnicas do Campo de Treino. Cada foco treinado dá um bônus percentual
 * pequeno nos atributos ligados a ele e libera duas técnicas nomeadas
 * (níveis 5 e 10). O bônus soma todos os focos que o herói já treinou,
 * então trocar de foco não apaga o que foi aprendido.
 */
type StatKey = keyof Stats;

export type TrainingTechnique = { focus: TrainingFocus; level: number; name: string; description: string };

export const TECHNIQUE_CONFIG = {
  pctPerLevel: 0.005,
  techniqueBonus: { 5: 0.03, 10: 0.05 } as Record<number, number>,
} as const;

export const FOCUS_STATS: Record<TrainingFocus, StatKey[]> = {
  frontline: ["hp", "def"],
  damage: ["atk"],
  defense: ["def"],
  support: ["focus"],
  mobility: ["spd"],
  arcane: ["focus"],
  discipline: ["focus", "luck"],
  survival: ["hp"],
};

const TECHNIQUE_NAMES: Record<TrainingFocus, [string, string]> = {
  frontline: ["Linha Inquebrável", "Muralha Viva"],
  damage: ["Golpe Preciso", "Execução"],
  defense: ["Guarda Férrea", "Bastião"],
  support: ["Mãos Serenas", "Bênção Coordenada"],
  mobility: ["Passo Leve", "Sombra Veloz"],
  arcane: ["Canal Estável", "Eco Arcano"],
  discipline: ["Mente Fria", "Vontade de Aço"],
  survival: ["Fôlego Curto", "Instinto de Sobrevivência"],
};

const STAT_LABEL: Record<StatKey, string> = { hp: "HP", atk: "ATK", def: "DEF", spd: "SPD", focus: "FOCO", luck: "SORTE" };

function getFocusLevels(state: Pick<GameState, "training"> | null, heroId: string): Array<[TrainingFocus, number]> {
  const progress = state?.training?.heroProgress?.[heroId];
  if (!progress) return [];
  return Object.entries(progress)
    .filter(([, entry]) => entry && Number(entry.xp) > 0)
    .map(([focus, entry]) => [focus as TrainingFocus, Math.max(1, Math.min(TRAINING_CONFIG.maxLevel, Number(entry!.level) || 1))]);
}

export function getFocusBonusPct(level: number): number {
  let pct = Math.max(0, level - 1) * TECHNIQUE_CONFIG.pctPerLevel;
  for (const [threshold, bonus] of Object.entries(TECHNIQUE_CONFIG.techniqueBonus)) if (level >= Number(threshold)) pct += bonus;
  return pct;
}

export function getTechniqueForLevel(focus: TrainingFocus, level: 5 | 10): TrainingTechnique {
  const stats = FOCUS_STATS[focus].map((stat) => STAT_LABEL[stat]).join(" e ");
  const pct = Math.round(TECHNIQUE_CONFIG.techniqueBonus[level] * 100);
  return { focus, level, name: TECHNIQUE_NAMES[focus][level === 5 ? 0 : 1], description: `+${pct}% ${stats} em combate.` };
}

export function getHeroTechniques(state: Pick<GameState, "training"> | null, heroId: string): TrainingTechnique[] {
  return getFocusLevels(state, heroId).flatMap(([focus, level]) =>
    ([5, 10] as const).filter((threshold) => level >= threshold).map((threshold) => getTechniqueForLevel(focus, threshold)),
  );
}

export function getHeroTrainingStatBonus(state: Pick<GameState, "training"> | null, heroId: string): Partial<Record<StatKey, number>> {
  const bonus: Partial<Record<StatKey, number>> = {};
  getFocusLevels(state, heroId).forEach(([focus, level]) => {
    const pct = getFocusBonusPct(level);
    if (pct <= 0) return;
    FOCUS_STATS[focus].forEach((stat) => (bonus[stat] = (bonus[stat] ?? 0) + pct));
  });
  return bonus;
}

export function applyTrainingStatModifiers(stats: Stats, state: Pick<GameState, "training"> | null, hero: Pick<Hero, "id">): Stats {
  const bonus = getHeroTrainingStatBonus(state, hero.id);
  (Object.keys(bonus) as StatKey[]).forEach((stat) => {
    stats[stat] = Math.max(1, Math.round(stats[stat] * (1 + (bonus[stat] ?? 0))));
  });
  return stats;
}

export function describeTrainingBonus(state: Pick<GameState, "training"> | null, heroId: string): string {
  const bonus = getHeroTrainingStatBonus(state, heroId);
  const parts = (Object.keys(bonus) as StatKey[]).map((stat) => `+${String(Math.round((bonus[stat] ?? 0) * 1000) / 10).replace(".", ",")}% ${STAT_LABEL[stat]}`);
  return parts.length ? parts.join(" · ") : "Nenhum bônus ainda.";
}
