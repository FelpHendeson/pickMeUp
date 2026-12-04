import type { GameState } from "../types";
import { collectExpedition, isExpeditionComplete, isHeroOnExpedition } from "../expeditions/expeditionRules";

/**
 * Vice-Mestre: no jogo do manhwa, um herói designado opera a sala de espera
 * quando o Mestre fica muito tempo ausente. Aqui ele recebe as expedições que
 * voltaram enquanto você estava fora e entrega um relatório da ausência.
 */
export type ViceMasterState = {
  heroId: string | null;
  lastSeenAt: number;
};

export const VICE_MASTER_CONFIG = {
  /** Ausência mínima para gerar relatório e acionar o Vice-Mestre. */
  absenceMs: 30 * 60 * 1000,
} as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function normalizeViceMasterState(state: GameState, now = Date.now()): void {
  const raw = asRecord((state as GameState & { viceMaster?: unknown }).viceMaster);
  const heroId = typeof raw.heroId === "string" && state.heroes.some((hero) => hero.id === raw.heroId) ? raw.heroId : null;
  const lastSeenAt = Number(raw.lastSeenAt);
  state.viceMaster = {
    heroId,
    lastSeenAt: Number.isFinite(lastSeenAt) && lastSeenAt > 0 ? Math.min(lastSeenAt, now) : now,
  };
}

export function getViceMaster(state: GameState) {
  const id = state.viceMaster?.heroId;
  return id ? (state.heroes.find((hero) => hero.id === id) ?? null) : null;
}

export function assignViceMaster(state: GameState, heroId: string | null): { ok: boolean; message: string } {
  if (!heroId) {
    state.viceMaster.heroId = null;
    return { ok: true, message: "A sala de espera ficou sem Vice-Mestre." };
  }
  const hero = state.heroes.find((entry) => entry.id === heroId);
  if (!hero) return { ok: false, message: "Herói não encontrado." };
  state.viceMaster.heroId = hero.id;
  return { ok: true, message: `[${hero.name} foi nomeado Vice-Mestre.] Ele cuidará da sala de espera na sua ausência.` };
}

export type ViceMasterDutyResult = {
  viceMasterName: string | null;
  collected: Array<{ name: string; reward: string }>;
  blockedReason: string | null;
};

/** Executa as tarefas do Vice-Mestre. Só age se ele estiver na guilda (fora de expedições). */
export function runViceMasterDuties(state: GameState, now = Date.now()): ViceMasterDutyResult {
  const viceMaster = getViceMaster(state);
  if (!viceMaster) return { viceMasterName: null, collected: [], blockedReason: null };
  if (isHeroOnExpedition(state, viceMaster.id)) {
    return { viceMasterName: viceMaster.name, collected: [], blockedReason: `${viceMaster.name} estava em expedição e não pôde cuidar da sala.` };
  }

  const collected: ViceMasterDutyResult["collected"] = [];
  [...state.activeExpeditions]
    .filter((entry) => isExpeditionComplete(entry, now))
    .forEach((entry) => {
      const result = collectExpedition(state, entry.expeditionId, now);
      if (result.ok) collected.push({ name: result.message.split(" concluida")[0], reward: result.message.split(": ")[1] ?? "" });
    });

  return { viceMasterName: viceMaster.name, collected, blockedReason: null };
}
