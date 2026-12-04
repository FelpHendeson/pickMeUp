import type { AccountResourceKey, GameState } from "../types";
import { addResource, canSpendResource, spendResource } from "../state/resources";
import { getLocalDateKey } from "../missions/missionRules";
import { getActiveWeeklyEvent } from "../weekly-events";

/**
 * Altar da Moeda: onde a moeda premium (cristais) é obtida. Na obra as gemas
 * são compradas com dinheiro real; aqui, nesta fase, só com recursos do jogo.
 */
export type ShopLimit = "daily" | "weekly" | "lifetime";

export type ShopOffer = {
  id: string;
  name: string;
  description: string;
  cost: { resource: AccountResourceKey; amount: number } | null;
  reward: Partial<Record<AccountResourceKey, number>>;
  limit: ShopLimit;
  maxPerPeriod: number;
};

export const CURRENCY_ALTAR_OFFERS: ShopOffer[] = [
  {
    id: "daily_offering",
    name: "Oferenda diária",
    description: "O altar concede cristais a quem o visita todo dia.",
    cost: null,
    reward: { crystals: 30 },
    limit: "daily",
    maxPerPeriod: 1,
  },
  {
    id: "gold_exchange",
    name: "Câmbio de ouro",
    description: "Troque ouro por cristais. Até cinco vezes por dia.",
    cost: { resource: "gold", amount: 1000 },
    reward: { crystals: 20 },
    limit: "daily",
    maxPerPeriod: 5,
  },
  {
    id: "starter_pack",
    name: "Pacote do iniciante",
    description: "Uma única vez: cristais e fragmentos para começar a guilda.",
    cost: { resource: "gold", amount: 2000 },
    reward: { crystals: 150, fragments: 20 },
    limit: "lifetime",
    maxPerPeriod: 1,
  },
  {
    id: "weekly_pack",
    name: "Tributo semanal",
    description: "Um por semana: grande quantia de cristais.",
    cost: { resource: "gold", amount: 6000 },
    reward: { crystals: 300 },
    limit: "weekly",
    maxPerPeriod: 1,
  },
];

export type ShopState = {
  dayKey: string;
  weekKey: string;
  daily: Record<string, number>;
  weekly: Record<string, number>;
  lifetime: Record<string, number>;
};

function asCounts(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, count]) => [key, Math.max(0, Math.floor(Number(count) || 0))]));
}

export function getShopWeekKey(date = new Date()): string {
  return `${date.getFullYear()}-W${getActiveWeeklyEvent(date).weekNumber}`;
}

export function createShopState(date = new Date()): ShopState {
  return { dayKey: getLocalDateKey(date), weekKey: getShopWeekKey(date), daily: {}, weekly: {}, lifetime: {} };
}

/** Normaliza e reinicia os contadores quando o dia ou a semana mudam. */
export function normalizeShopState(state: GameState, date = new Date()): void {
  const raw = (state as GameState & { shop?: unknown }).shop;
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const dayKey = getLocalDateKey(date);
  const weekKey = getShopWeekKey(date);
  state.shop = {
    dayKey,
    weekKey,
    daily: record.dayKey === dayKey ? asCounts(record.daily) : {},
    weekly: record.weekKey === weekKey ? asCounts(record.weekly) : {},
    lifetime: asCounts(record.lifetime),
  };
}

export function getOfferUses(state: GameState, offer: ShopOffer): number {
  const bucket = offer.limit === "daily" ? state.shop.daily : offer.limit === "weekly" ? state.shop.weekly : state.shop.lifetime;
  return bucket[offer.id] ?? 0;
}

export function getOfferRemaining(state: GameState, offer: ShopOffer, date = new Date()): number {
  normalizeShopState(state, date);
  return Math.max(0, offer.maxPerPeriod - getOfferUses(state, offer));
}

export function buyCurrencyAltarOffer(state: GameState, offerId: string, date = new Date()): { ok: boolean; message: string } {
  const offer = CURRENCY_ALTAR_OFFERS.find((entry) => entry.id === offerId);
  if (!offer) return { ok: false, message: "Oferta desconhecida." };
  if (getOfferRemaining(state, offer, date) <= 0) {
    return { ok: false, message: offer.limit === "lifetime" ? "Oferta já usada." : "Limite desta oferta atingido. Volte depois." };
  }
  if (offer.cost && !canSpendResource(state, offer.cost.resource, offer.cost.amount)) {
    return { ok: false, message: `Requer ${offer.cost.amount} de ouro.` };
  }
  if (offer.cost) spendResource(state, offer.cost.resource, offer.cost.amount);
  Object.entries(offer.reward).forEach(([resource, amount]) => addResource(state, resource as AccountResourceKey, Number(amount)));
  const bucket = offer.limit === "daily" ? state.shop.daily : offer.limit === "weekly" ? state.shop.weekly : state.shop.lifetime;
  bucket[offer.id] = (bucket[offer.id] ?? 0) + 1;
  const parts = Object.entries(offer.reward).map(([resource, amount]) => `+${amount} ${resource === "crystals" ? "cristais" : resource === "fragments" ? "fragmentos" : resource}`);
  return { ok: true, message: `[${offer.name}] ${parts.join(", ")}.` };
}
