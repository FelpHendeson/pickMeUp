import type { GameState, Hero } from "../types";
import { getHeroEffectiveStats } from "../equipment/heroEffectiveStats";
import { isHeroOnExpedition } from "../expeditions/expeditionRules";
import { getInfirmaryLevelMultiplier } from "../facilities/facilityRules";

export type InfirmaryState = {
  attendantHeroId: string | null;
  lastHealAt: number;
};

export const INFIRMARY_CONFIG = {
  tickMs: 60 * 1000,
  passivePctPerTick: 0.01,
  attendantPctPerTick: 0.015,
  healerAttendantPctPerTick: 0.03,
  maxOfflineTicks: 24 * 60,
} as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function createInfirmaryState(now = Date.now()): InfirmaryState {
  return { attendantHeroId: null, lastHealAt: now };
}

export function normalizeInfirmaryState(state: GameState, now = Date.now()): void {
  const raw = asRecord((state as GameState & { infirmary?: unknown }).infirmary);
  const attendant = typeof raw.attendantHeroId === "string" ? raw.attendantHeroId : null;
  const lastHealAt = Number(raw.lastHealAt);
  state.infirmary = {
    attendantHeroId: attendant && state.heroes.some((hero) => hero.id === attendant) ? attendant : null,
    lastHealAt: Number.isFinite(lastHealAt) && lastHealAt > 0 ? Math.min(lastHealAt, now) : now,
    lastMealAt: Number.isFinite(Number(raw.lastMealAt)) && Number(raw.lastMealAt) > 0 ? Math.min(Number(raw.lastMealAt), now) : now,
  };
}

export function getHeroHp(state: GameState, hero: Hero): { current: number; max: number } {
  const max = Math.max(1, getHeroEffectiveStats(state, hero).hp);
  const current = Number.isFinite(Number(hero.currentHp)) ? Math.max(0, Math.round(Number(hero.currentHp))) : max;
  return { current: Math.min(current, max), max };
}

export function isHeroBusy(state: GameState, heroId: string): boolean {
  return state.formation.includes(heroId) || isHeroOnExpedition(state, heroId);
}

export function getInfirmaryAttendant(state: GameState): Hero | null {
  const id = state.infirmary?.attendantHeroId;
  return id ? state.heroes.find((hero) => hero.id === id) ?? null : null;
}

/** Percentual de HP máximo recuperado por minuto, por herói ferido. */
export function getInfirmaryHealRate(state: GameState): { pctPerMinute: number; attendantActive: boolean; label: string } {
  const attendant = getInfirmaryAttendant(state);
  const roomLevel = Math.max(0, Math.floor(Number(state.baseRooms?.infirmary) || 0));
  let pct: number = INFIRMARY_CONFIG.passivePctPerTick * getInfirmaryLevelMultiplier(state);
  let attendantActive = false;

  if (attendant && roomLevel > 0 && !isHeroBusy(state, attendant.id)) {
    attendantActive = true;
    pct += attendant.classKey === "priest" ? INFIRMARY_CONFIG.healerAttendantPctPerTick : INFIRMARY_CONFIG.attendantPctPerTick;
  }

  const label = attendantActive
    ? `${attendant!.name} cuida da enfermaria`
    : attendant
      ? `${attendant.name} está ocupado fora da enfermaria`
      : "Sem responsável: recuperação passiva";

  return { pctPerMinute: pct, attendantActive, label };
}

/** Aplica a recuperação de HP acumulada desde lastHealAt. Retorna o total curado. */
export function progressInfirmaryHealing(state: GameState, now = Date.now()): number {
  if (!state.infirmary) normalizeInfirmaryState(state, now);
  const elapsed = now - state.infirmary.lastHealAt;
  const ticks = Math.min(INFIRMARY_CONFIG.maxOfflineTicks, Math.floor(elapsed / INFIRMARY_CONFIG.tickMs));
  if (ticks <= 0) return 0;

  const { pctPerMinute } = getInfirmaryHealRate(state);
  let healed = 0;

  state.heroes.forEach((hero) => {
    const hp = getHeroHp(state, hero);
    if (hp.current >= hp.max) {
      hero.currentHp = hp.max;
      return;
    }
    const amount = Math.max(1, Math.round(hp.max * pctPerMinute * ticks));
    const next = Math.min(hp.max, hp.current + amount);
    healed += next - hp.current;
    hero.currentHp = next;
  });

  state.infirmary.lastHealAt = elapsed >= INFIRMARY_CONFIG.maxOfflineTicks * INFIRMARY_CONFIG.tickMs
    ? now
    : state.infirmary.lastHealAt + ticks * INFIRMARY_CONFIG.tickMs;
  return healed;
}

export function getMinutesToFullHp(state: GameState, hero: Hero): number {
  const hp = getHeroHp(state, hero);
  if (hp.current >= hp.max) return 0;
  const { pctPerMinute } = getInfirmaryHealRate(state);
  return Math.ceil((hp.max - hp.current) / Math.max(1, hp.max * pctPerMinute));
}

export function assignInfirmaryAttendant(state: GameState, heroId: string | null, now = Date.now()): { ok: boolean; message: string } {
  progressInfirmaryHealing(state, now);
  if (!heroId) {
    state.infirmary.attendantHeroId = null;
    return { ok: true, message: "A enfermaria ficou sem responsável." };
  }
  const hero = state.heroes.find((entry) => entry.id === heroId);
  if (!hero) return { ok: false, message: "Herói não encontrado." };
  state.infirmary.attendantHeroId = hero.id;
  const busy = isHeroBusy(state, hero.id);
  return {
    ok: true,
    message: busy
      ? `${hero.name} assumiu a enfermaria, mas só ajuda quando estiver fora da formação e de expedições.`
      : `${hero.name} agora cuida da enfermaria.`,
  };
}
