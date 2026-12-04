import { isHeroOnExpedition } from "../expeditions/expeditionRules";
import { addResource } from "../state/resources";
import type { AccountResourceKey, GameState, Hero } from "../types";

/**
 * Trabalhos de apoio: heróis fora do grupo de ataque produzem recursos para a
 * guilda (como os heróis que trabalham no lobby no manhwa). Só rendem quando o
 * herói está na base: fora da formação, fora de expedição e sem ferimento.
 */
export type JobId = "gather" | "research" | "mining";

export type JobDefinition = {
  id: JobId;
  name: string;
  resource: AccountResourceKey;
  description: string;
  /** Produção por hora = base + nível do herói × perLevel. */
  base: number;
  perLevel: number;
};

export const JOB_DEFINITIONS: Record<JobId, JobDefinition> = {
  gather: { id: "gather", name: "Coleta", resource: "gold", description: "Vasculha as ruínas próximas atrás de ouro.", base: 20, perLevel: 2 },
  research: { id: "research", name: "Pesquisa", resource: "essence", description: "Estuda ecos na Biblioteca e destila essência.", base: 0.8, perLevel: 0.08 },
  mining: { id: "mining", name: "Garimpo", resource: "fragments", description: "Quebra cristais velhos em busca de fragmentos.", base: 0.5, perLevel: 0.05 },
};

export const JOB_CONFIG = {
  maxWorkers: 6,
  maxOfflineMs: 12 * 60 * 60 * 1000,
} as const;

export type JobsState = {
  assignments: Record<string, JobId>;
  lastJobAt: number;
  /** Frações acumuladas por recurso (para produções menores que 1/h). */
  carry: Partial<Record<AccountResourceKey, number>>;
};

export function createJobsState(now = Date.now()): JobsState {
  return { assignments: {}, lastJobAt: now, carry: {} };
}

export function normalizeJobsState(state: GameState, now = Date.now()): void {
  const raw = (state as GameState & { jobs?: unknown }).jobs;
  const record = raw && typeof raw === "object" ? (raw as Partial<JobsState>) : {};
  const valid = new Set(state.heroes.map((hero) => hero.id));
  const assignments: Record<string, JobId> = {};
  Object.entries(record.assignments ?? {}).forEach(([heroId, jobId]) => {
    if (valid.has(heroId) && jobId in JOB_DEFINITIONS && Object.keys(assignments).length < JOB_CONFIG.maxWorkers) assignments[heroId] = jobId as JobId;
  });
  const last = Number(record.lastJobAt);
  const carry: JobsState["carry"] = {};
  Object.entries(record.carry ?? {}).forEach(([key, value]) => {
    const amount = Number(value);
    if (Number.isFinite(amount) && amount > 0) carry[key as AccountResourceKey] = Math.min(1, amount);
  });
  state.jobs = { assignments, lastJobAt: Number.isFinite(last) && last > 0 ? Math.min(last, now) : now, carry };
}

export function isHeroWorking(state: GameState, hero: Hero): boolean {
  if (!state.jobs?.assignments[hero.id]) return false;
  if (state.formation.includes(hero.id) || isHeroOnExpedition(state, hero.id)) return false;
  return !(Array.isArray(hero.injuries) && hero.injuries.some((injury) => Number(injury.remainingBattles) > 0));
}

export function getJobRatePerHour(job: JobDefinition, hero: Pick<Hero, "level">): number {
  return job.base + job.perLevel * Math.max(1, hero.level);
}

export function assignHeroJob(state: GameState, heroId: string, jobId: JobId | null, now = Date.now()): { ok: boolean; message: string } {
  progressJobs(state, now);
  const hero = state.heroes.find((entry) => entry.id === heroId);
  if (!hero) return { ok: false, message: "Herói não encontrado." };
  if (!jobId) {
    delete state.jobs.assignments[heroId];
    return { ok: true, message: `${hero.name} voltou ao descanso.` };
  }
  const job = JOB_DEFINITIONS[jobId];
  if (!job) return { ok: false, message: "Trabalho desconhecido." };
  const workers = Object.keys(state.jobs.assignments).filter((id) => id !== heroId).length;
  if (workers >= JOB_CONFIG.maxWorkers) return { ok: false, message: `No máximo ${JOB_CONFIG.maxWorkers} heróis podem trabalhar ao mesmo tempo.` };
  state.jobs.assignments[heroId] = jobId;
  return { ok: true, message: `${hero.name} agora faz ${job.name}.` };
}

export function progressJobs(state: GameState, now = Date.now()): Partial<Record<AccountResourceKey, number>> {
  if (!state.jobs) normalizeJobsState(state, now);
  const elapsed = Math.min(Math.max(0, now - state.jobs.lastJobAt), JOB_CONFIG.maxOfflineMs);
  state.jobs.lastJobAt = now;
  const hours = elapsed / 3_600_000;
  const produced: Partial<Record<AccountResourceKey, number>> = {};
  if (hours <= 0) return produced;
  const totals: Partial<Record<AccountResourceKey, number>> = {};
  state.heroes.forEach((hero) => {
    if (!isHeroWorking(state, hero)) return;
    const job = JOB_DEFINITIONS[state.jobs.assignments[hero.id]];
    totals[job.resource] = (totals[job.resource] ?? 0) + getJobRatePerHour(job, hero) * hours;
  });
  (Object.keys(totals) as AccountResourceKey[]).forEach((resource) => {
    const exact = (totals[resource] ?? 0) + (state.jobs.carry[resource] ?? 0);
    const whole = Math.floor(exact);
    state.jobs.carry[resource] = exact - whole;
    if (whole > 0) {
      addResource(state, resource, whole);
      produced[resource] = whole;
    }
  });
  return produced;
}
