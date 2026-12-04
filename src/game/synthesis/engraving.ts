import type { Hero, Stats } from "../types";

export const ENGRAVING_CONFIG = {
  minRarity: 3,
  maxLevel: 3,
  pctPerLevel: 0.04,
} as const;

export function applyEngravingModifiers(stats: Stats, hero: Pick<Hero, "engraving">): Stats {
  const engraving = hero.engraving;
  if (!engraving) return stats;
  stats[engraving.stat] = Math.max(1, Math.round(stats[engraving.stat] * (1 + engraving.level * ENGRAVING_CONFIG.pctPerLevel)));
  return stats;
}

