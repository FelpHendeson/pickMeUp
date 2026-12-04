import { isEchoHero, createEchoHero } from "../summon/echoes";
import { recalculateHeroStats } from "../heroes/heroFactory";
import { isHeroOnExpedition } from "../expeditions/expeditionRules";
import { canSpendResource, spendResource } from "../state/resources";
import type { GameState, Hero, Stats } from "../types";
import { ENGRAVING_CONFIG } from "./engraving";

export { ENGRAVING_CONFIG, applyEngravingModifiers } from "./engraving";

/**
 * Câmara de Síntese: três Ecos de Moebius da mesma raridade se fundem num Eco
 * de raridade acima. Heróis da obra (com definitionId) nunca entram aqui.
 */
export const SYNTHESIS_CONFIG = {
  inputs: 3,
  maxInputRarity: 4,
  unlockTowerFloor: 11,
  /** Fração do maior nível dos materiais que o novo Eco herda. */
  levelCarry: 0.5,
} as const;

export function getSynthesisCost(rarity: number): { gold: number; essence: number } {
  return { gold: 300 * rarity * rarity, essence: 15 * rarity };
}

export function isSynthesisUnlocked(state: Pick<GameState, "towerFloor">): boolean {
  return state.towerFloor >= SYNTHESIS_CONFIG.unlockTowerFloor;
}

export function getSynthesisBlockReason(state: GameState, hero: Hero): string | null {
  if (!isEchoHero(hero)) return "Heróis da obra não podem ser fundidos.";
  if (hero.rarity > SYNTHESIS_CONFIG.maxInputRarity) return "Ecos 5★ já estão no topo.";
  if (state.formation.includes(hero.id)) return "Está no grupo de ataque.";
  if (isHeroOnExpedition(state, hero.id)) return "Está em expedição.";
  return null;
}

export function getSynthesisCandidates(state: GameState): Hero[] {
  return state.heroes.filter((hero) => !getSynthesisBlockReason(state, hero));
}

export function previewSynthesis(state: GameState, heroIds: string[]): { ok: boolean; message: string; rarity?: number; level?: number; cost?: { gold: number; essence: number } } {
  const unique = Array.from(new Set(heroIds));
  if (unique.length !== SYNTHESIS_CONFIG.inputs) return { ok: false, message: `Escolha ${SYNTHESIS_CONFIG.inputs} Ecos.` };
  const heroes = unique.map((id) => state.heroes.find((hero) => hero.id === id));
  if (heroes.some((hero) => !hero)) return { ok: false, message: "Herói não encontrado." };
  for (const hero of heroes as Hero[]) {
    const reason = getSynthesisBlockReason(state, hero);
    if (reason) return { ok: false, message: `${hero.name}: ${reason}` };
  }
  const rarity = (heroes as Hero[])[0].rarity;
  if ((heroes as Hero[]).some((hero) => hero.rarity !== rarity)) return { ok: false, message: "Os três Ecos precisam ter a mesma raridade." };
  const level = Math.max(1, Math.floor(Math.max(...(heroes as Hero[]).map((hero) => hero.level)) * SYNTHESIS_CONFIG.levelCarry));
  return { ok: true, message: `Fundir em um Eco ${rarity + 1}★ (nível ${level}).`, rarity: rarity + 1, level, cost: getSynthesisCost(rarity) };
}

function clearHeroReferences(state: GameState, heroId: string): void {
  state.formation = state.formation.map((id) => (id === heroId ? null : id));
  (["tower", "expedition"] as const).forEach((type) => {
    (state.teamPresets?.[type] ?? []).forEach((preset) => (preset.heroIds = preset.heroIds.map((id) => (id === heroId ? null : id))));
  });
  if (state.viceMaster?.heroId === heroId) state.viceMaster.heroId = null;
  if (state.infirmary?.attendantHeroId === heroId) state.infirmary.attendantHeroId = null;
  if (state.training) {
    if (state.training.instructorHeroId === heroId) state.training.instructorHeroId = null;
    delete state.training.currentFocusByHeroId[heroId];
    delete state.training.heroProgress[heroId];
  }
}

export function synthesizeEchoes(
  state: GameState,
  heroIds: string[],
  random: () => number = Math.random,
): { ok: boolean; message: string; hero?: Hero } {
  if (!isSynthesisUnlocked(state)) return { ok: false, message: `A Câmara de Síntese abre ao vencer o andar ${SYNTHESIS_CONFIG.unlockTowerFloor - 1}.` };
  const preview = previewSynthesis(state, heroIds);
  if (!preview.ok || !preview.cost || !preview.rarity || !preview.level) return { ok: false, message: preview.message };
  if (!canSpendResource(state, "gold", preview.cost.gold) || !canSpendResource(state, "essence", preview.cost.essence)) {
    return { ok: false, message: `Requer ${preview.cost.gold} ouro e ${preview.cost.essence} essência.` };
  }
  spendResource(state, "gold", preview.cost.gold);
  spendResource(state, "essence", preview.cost.essence);

  const consumed = heroIds.map((id) => state.heroes.find((hero) => hero.id === id)!).map((hero) => hero.name);
  heroIds.forEach((id) => clearHeroReferences(state, id));
  state.heroes = state.heroes.filter((hero) => !heroIds.includes(hero.id));

  const hero = createEchoHero(state, preview.rarity, random);
  hero.level = Math.min(hero.maxLevel, preview.level);
  recalculateHeroStats(hero);
  hero.currentHp = hero.stats.hp;
  state.heroes.push(hero);
  return { ok: true, hero, message: `[Síntese concluída] ${consumed.join(", ")} se fundiram em ${hero.name} (${hero.rarity}★, nível ${hero.level}).` };
}

// ---------------- Gravação ----------------

const STAT_NAMES: Record<keyof Stats, string> = { hp: "HP", atk: "ATK", def: "DEF", spd: "SPD", focus: "FOCO", luck: "SORTE" };

export function getEngravingCost(level: number): { gold: number; echoFragments: number } {
  return { gold: 500 * level, echoFragments: 6 * level };
}

export function engraveHero(state: GameState, heroId: string, stat: keyof Stats): { ok: boolean; message: string } {
  const hero = state.heroes.find((entry) => entry.id === heroId);
  if (!hero) return { ok: false, message: "Herói não encontrado." };
  if (hero.rarity < ENGRAVING_CONFIG.minRarity) return { ok: false, message: `A Gravação exige ${ENGRAVING_CONFIG.minRarity}★.` };
  if (!(stat in STAT_NAMES)) return { ok: false, message: "Atributo inválido." };
  const same = hero.engraving?.stat === stat;
  const nextLevel = same ? (hero.engraving!.level ?? 1) + 1 : 1;
  if (nextLevel > ENGRAVING_CONFIG.maxLevel) return { ok: false, message: "Gravação no nível máximo." };
  const cost = getEngravingCost(nextLevel);
  if (!canSpendResource(state, "gold", cost.gold) || !canSpendResource(state, "echoFragments", cost.echoFragments)) {
    return { ok: false, message: `Requer ${cost.gold} ouro e ${cost.echoFragments} fragmentos de eco.` };
  }
  spendResource(state, "gold", cost.gold);
  spendResource(state, "echoFragments", cost.echoFragments);
  hero.engraving = { stat, level: nextLevel };
  return { ok: true, message: `[Gravação ${nextLevel}] ${hero.name}: +${Math.round(nextLevel * ENGRAVING_CONFIG.pctPerLevel * 100)}% ${STAT_NAMES[stat]}.` };
}

export function describeEngraving(hero: Pick<Hero, "engraving">): string {
  return hero.engraving ? `${STAT_NAMES[hero.engraving.stat]} +${Math.round(hero.engraving.level * ENGRAVING_CONFIG.pctPerLevel * 100)}% (Gravação ${hero.engraving.level})` : "Sem gravação";
}
