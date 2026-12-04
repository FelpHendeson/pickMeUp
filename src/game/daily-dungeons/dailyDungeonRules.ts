import { addBattleEvent, createBattleResult, createPlayerTeam, runAutoBattle } from "../battle";
import { getFormationHeroes } from "../formation";
import { isHeroOnExpedition } from "../expeditions/expeditionRules";
import { addHeroXp } from "../heroes/heroFactory";
import { applyBattleMoraleChanges, resolveBattleInjuries } from "../hero-status";
import { getLocalDateKey } from "../missions/missionRules";
import { addResource, canSpendResource, spendResource } from "../state/resources";
import { regenerateEnergy } from "../state/energy";
import { createEnemyUnit } from "../tower/enemies";
import type { AccountResourceKey, AutoBattleResult, BattleResult, BattleUnit, GameState, Hero } from "../types";

/**
 * Portal Diário: na obra, a masmorra diária abre no andar 5, gira por dia e
 * serve para coletar materiais de promoção. Aqui, três masmorras rotativas,
 * três tiers liberados pelo andar alcançado e três entradas por dia.
 */
export type DailyDungeonId = "gold_vault" | "essence_grove" | "echo_mine";
export type DailyTierId = "low" | "mid" | "high";

export type DailyDungeonDefinition = {
  id: DailyDungeonId;
  name: string;
  description: string;
  /** Dias da semana em que abre (0 = domingo). */
  weekdays: number[];
  enemyKeys: string[];
  rewards: Record<DailyTierId, Partial<Record<AccountResourceKey, number>>>;
};

export type DailyTierDefinition = { id: DailyTierId; name: string; enemyFloor: number; requiredTowerFloor: number; heroXp: number };

export const DAILY_DUNGEON_CONFIG = {
  unlockTowerFloor: 6,
  entriesPerDay: 3,
  energyCost: 4,
} as const;

export const DAILY_TIERS: DailyTierDefinition[] = [
  { id: "low", name: "Baixo", enemyFloor: 8, requiredTowerFloor: 6, heroXp: 60 },
  { id: "mid", name: "Médio", enemyFloor: 19, requiredTowerFloor: 16, heroXp: 160 },
  { id: "high", name: "Alto", enemyFloor: 29, requiredTowerFloor: 26, heroXp: 320 },
];

export const DAILY_DUNGEONS: DailyDungeonDefinition[] = [
  {
    id: "gold_vault",
    name: "Cofre Submerso",
    description: "Ruínas alagadas cheias de moedas antigas. Abre todos os dias.",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    enemyKeys: ["stoneSlime", "markedAcolyte", "stoneSlime"],
    rewards: { low: { gold: 700 }, mid: { gold: 1800 }, high: { gold: 3600 } },
  },
  {
    id: "essence_grove",
    name: "Bosque das Essências",
    description: "Árvores que destilam essência de treino. Seg, qua, sex e dom.",
    weekdays: [0, 1, 3, 5],
    enemyKeys: ["emberHound", "duskBat", "emberHound"],
    rewards: { low: { essence: 25 }, mid: { essence: 60 }, high: { essence: 120 } },
  },
  {
    id: "echo_mine",
    name: "Mina de Ecos",
    description: "Veios de cristal que guardam fragmentos. Ter, qui, sáb e dom.",
    weekdays: [0, 2, 4, 6],
    enemyKeys: ["graveWarden", "crystalSeer", "graveWarden"],
    rewards: { low: { fragments: 12, crystals: 10 }, mid: { fragments: 30, crystals: 20 }, high: { fragments: 60, crystals: 35, echoFragments: 2 } },
  },
];

export type DailyDungeonState = { dayKey: string; entries: number };

export function normalizeDailyDungeonState(state: GameState, date = new Date()): void {
  const raw = (state as GameState & { dailyDungeon?: unknown }).dailyDungeon;
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const dayKey = getLocalDateKey(date);
  state.dailyDungeon = {
    dayKey,
    entries: record.dayKey === dayKey ? Math.max(0, Math.floor(Number(record.entries) || 0)) : 0,
  };
}

export function isDailyPortalUnlocked(state: Pick<GameState, "towerFloor">): boolean {
  return state.towerFloor >= DAILY_DUNGEON_CONFIG.unlockTowerFloor;
}

export function getOpenDailyDungeons(date = new Date()): DailyDungeonDefinition[] {
  return DAILY_DUNGEONS.filter((dungeon) => dungeon.weekdays.includes(date.getDay()));
}

export function getDailyEntriesLeft(state: GameState, date = new Date()): number {
  normalizeDailyDungeonState(state, date);
  return Math.max(0, DAILY_DUNGEON_CONFIG.entriesPerDay - state.dailyDungeon.entries);
}

export function isDailyTierUnlocked(state: Pick<GameState, "towerFloor">, tier: DailyTierDefinition): boolean {
  return state.towerFloor >= tier.requiredTowerFloor;
}

export function describeDailyReward(reward: Partial<Record<AccountResourceKey, number>>): string {
  const names: Record<string, string> = { gold: "ouro", essence: "essência", fragments: "fragmentos", crystals: "cristais", echoFragments: "ecos" };
  return Object.entries(reward)
    .map(([key, amount]) => `${amount} ${names[key] ?? key}`)
    .join(" + ");
}

export type DailyDungeonRunResult = { ok: false; message: string } | { ok: true; message: string; battle: BattleResult; rawBattle: AutoBattleResult };

export function runDailyDungeon(state: GameState, dungeonId: string, tierId: string, date = new Date(), partyHeroIds?: Array<string | null>): DailyDungeonRunResult {
  const dungeon = DAILY_DUNGEONS.find((entry) => entry.id === dungeonId);
  const tier = DAILY_TIERS.find((entry) => entry.id === tierId);
  if (!dungeon || !tier) return { ok: false, message: "Portal desconhecido." };
  if (!isDailyPortalUnlocked(state)) return { ok: false, message: "O Portal Diário abre ao vencer o andar 5." };
  if (!dungeon.weekdays.includes(date.getDay())) return { ok: false, message: `${dungeon.name} está fechado hoje.` };
  if (!isDailyTierUnlocked(state, tier)) return { ok: false, message: `O nível ${tier.name} abre ao alcançar o andar ${tier.requiredTowerFloor}.` };
  if (getDailyEntriesLeft(state, date) <= 0) return { ok: false, message: "As entradas de hoje acabaram. O portal reabre amanhã." };

  const formation = (
    partyHeroIds ? partyHeroIds.map((id) => state.heroes.find((hero) => hero.id === id) ?? null) : getFormationHeroes(state)
  ).filter((hero): hero is Hero => Boolean(hero));
  if (formation.length === 0) return { ok: false, message: "Escolha um grupo com heróis antes de entrar no portal." };
  const busy = formation.find((hero) => isHeroOnExpedition(state, hero.id));
  if (busy) return { ok: false, message: `${busy.name} está em expedição.` };

  regenerateEnergy(state);
  if (!canSpendResource(state, "energy", DAILY_DUNGEON_CONFIG.energyCost)) return { ok: false, message: "Poder de Interferência insuficiente." };
  const energyWasFull = state.resources.energy >= (state.resources.maxEnergy || 30);
  spendResource(state, "energy", DAILY_DUNGEON_CONFIG.energyCost);
  if (energyWasFull) state.lastEnergyAt = Date.now();
  state.dailyDungeon.entries += 1;

  const playerTeam = createPlayerTeam(formation, state);
  const totals: Record<string, number> = {};
  dungeon.enemyKeys.forEach((key) => (totals[key] = (totals[key] ?? 0) + 1));
  const seen: Record<string, number> = {};
  const enemyTeam: BattleUnit[] = dungeon.enemyKeys.map((key, index) => {
    seen[key] = (seen[key] ?? 0) + 1;
    const unit = createEnemyUnit(key, tier.enemyFloor, index, null, { duplicateNumber: totals[key] > 1 && seen[key] > 1 ? seen[key] : 0 });
    return { ...unit, statuses: {} } as BattleUnit;
  });

  const intro = [`Portal Diário: ${dungeon.name} (${tier.name}).`];
  const battle = runAutoBattle(playerTeam, enemyTeam, intro, {});
  const log = (type: string, message: string) =>
    addBattleEvent(
      { playerTeam: battle.playerTeam, enemyTeam: battle.enemyTeam, log: battle.log, events: battle.events, round: battle.round ?? battle.rounds ?? 0, modifiers: {} } as never,
      type,
      message,
    );

  const reward = dungeon.rewards[tier.id as DailyTierId];
  const rewards = { gold: 0, crystals: 0, essence: 0, fragments: 0, echoFragments: 0, energyRefund: 0, heroContracts: 0, equipment: [], consumables: [] } as NonNullable<AutoBattleResult["rewards"]>;
  const heroXp: Array<{ heroId: string; heroName: string; xp: number }> = [];
  const levelUps: Array<{ heroId: string; heroName: string; level: number; levels: number[] }> = [];

  if (battle.result === "victory") {
    Object.entries(reward).forEach(([key, amount]) => {
      addResource(state, key as AccountResourceKey, Number(amount));
      if (key in rewards) (rewards as unknown as Record<string, number>)[key] = Number(amount);
    });
    formation.forEach((hero) => {
      const result = addHeroXp(hero, tier.heroXp);
      heroXp.push({ heroId: hero.id, heroName: hero.name, xp: tier.heroXp });
      if (result.levelUps.length > 0) levelUps.push({ heroId: hero.id, heroName: hero.name, level: hero.level, levels: result.levelUps });
    });
    log("victory", `Portal limpo! Recompensa: ${describeDailyReward(reward)}.`);
  } else {
    log("defeat", "A equipe recuou do portal. A entrada foi consumida.");
  }

  resolveBattleInjuries(state, playerTeam, battle.result, (message) => log("injury", message));
  applyBattleMoraleChanges(state, playerTeam, battle.result, (message) => log("morale", message));
  playerTeam.forEach((unit) => {
    const hero = state.heroes.find((entry) => entry.id === unit.sourceId);
    if (hero) hero.currentHp = Math.max(1, Math.min(unit.maxHp, Math.round(unit.hp)));
  });

  const result = createBattleResult(battle.result, tier.enemyFloor, battle.rounds, playerTeam, enemyTeam, battle.log, battle.events, battle.performance);
  result.id = `daily_${dungeon.id}_${Date.now()}`;
  result.rewards = rewards;
  result.progression = { heroXp, levelUps, specializationsAvailable: [], missionUpdates: [], achievementsAvailable: [], libraryUpdates: [] };
  result.summary = {
    chapterId: "daily",
    chapterName: `${dungeon.name} · ${tier.name}`,
    chapterNumber: 0,
    difficultyId: "normal",
    difficultyName: "Portal Diário",
    enemyNames: enemyTeam.map((unit) => unit.name),
    modifiers: [],
    weeklyEvent: "",
    isBoss: false,
  };

  return {
    ok: true,
    battle: result,
    rawBattle: battle,
    message: battle.result === "victory" ? `${dungeon.name} limpo: ${describeDailyReward(reward)}.` : `Derrota em ${dungeon.name}.`,
  };
}
