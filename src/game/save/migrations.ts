import { GAME_CONFIG } from "../config";
import type { PartialGameState } from "../types";

export const CURRENT_SAVE_SCHEMA_VERSION = 12;

type SaveRecord = Record<string, unknown>;
type SaveMigration = (save: SaveRecord) => SaveRecord;

export class SaveMigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SaveMigrationError";
  }
}

function asSaveRecord(value: unknown): SaveRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new SaveMigrationError("O conteudo nao parece ser um save.");
  }
  return { ...(value as SaveRecord) };
}

function readPositiveVersion(value: unknown, fieldName: string, fallback: number): number {
  if (value === undefined) return fallback;
  const version = Number(value);
  if (!Number.isInteger(version) || version <= 0) {
    throw new SaveMigrationError(`${fieldName} ausente ou corrompida.`);
  }
  return version;
}

function readSchemaVersion(value: unknown): number {
  if (value === undefined) return 0;
  const version = Number(value);
  if (!Number.isInteger(version) || version < 0) {
    throw new SaveMigrationError("schemaVersion ausente ou corrompida.");
  }
  return version;
}

const migrations: Record<number, SaveMigration> = {
  0: (save) => ({
    ...save,
    schemaVersion: 1,
    saveVersion: save.saveVersion ?? 1,
  }),
  1: (save) => ({
    ...save,
    schemaVersion: 2,
    initialSummon: save.initialSummon ?? {
      commonRemaining: 5,
      specialAvailable: true,
      specialClaimed: false,
      specialOptions: [],
    },
  }),
  2: (save) => ({
    ...save,
    schemaVersion: 3,
    training: save.training ?? {
      currentFocusByHeroId: {},
      heroProgress: {},
      lastTrainingAt: null,
    },
  }),
  3: (save) => ({
    ...save,
    schemaVersion: 4,
    proficiencies: save.proficiencies ?? {
      heroProgress: {},
    },
  }),
  4: (save) => ({
    ...save,
    schemaVersion: 5,
    potential: save.potential ?? {
      heroAnalysis: {},
    },
  }),
  5: (save) => ({
    ...save,
    schemaVersion: 6,
    infirmary: save.infirmary ?? {
      attendantHeroId: null,
      lastHealAt: Date.now(),
    },
  }),
  6: (save) => ({
    ...save,
    schemaVersion: 7,
    viceMaster: save.viceMaster ?? {
      heroId: null,
      lastSeenAt: Date.now(),
    },
  }),
  7: (save) => ({
    ...save,
    schemaVersion: 8,
    summonPity: save.summonPity ?? { advancedSinceHigh: 0 },
    shop: save.shop ?? { dayKey: "", weekKey: "", daily: {}, weekly: {}, lifetime: {} },
  }),
  8: (save) => ({
    ...save,
    schemaVersion: 9,
    dailyDungeon: save.dailyDungeon ?? { dayKey: "", entries: 0 },
  }),
  9: (save) => ({
    ...save,
    schemaVersion: 10,
    training: save.training ? { ...(save.training as object), instructorHeroId: (save.training as { instructorHeroId?: unknown }).instructorHeroId ?? null } : save.training,
    infirmary: save.infirmary ? { ...(save.infirmary as object), lastMealAt: (save.infirmary as { lastMealAt?: unknown }).lastMealAt ?? Date.now() } : save.infirmary,
  }),  // 0.16: heróis podem ter `engraving` (opcional, default ausente). Nada a converter.
  10: (save) => ({ ...save, schemaVersion: 11 }),
  11: (save) => ({ ...save, schemaVersion: 12, jobs: save.jobs ?? { assignments: {}, lastJobAt: Date.now(), carry: {} } }),
};

export function migrateSaveData(data: unknown): PartialGameState {
  let migrated = asSaveRecord(data);
  const saveVersion = readPositiveVersion(migrated.saveVersion, "Versao do save", 1);
  if (saveVersion > GAME_CONFIG.saveVersion) {
    throw new SaveMigrationError(`Save v${saveVersion} requer uma versao mais recente do jogo.`);
  }

  let schemaVersion = readSchemaVersion(migrated.schemaVersion);
  if (schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
    throw new SaveMigrationError(`Schema v${schemaVersion} requer uma versao mais recente do jogo.`);
  }

  while (schemaVersion < CURRENT_SAVE_SCHEMA_VERSION) {
    const migration = migrations[schemaVersion];
    if (!migration) {
      throw new SaveMigrationError(`Nao existe migration para o schema v${schemaVersion}.`);
    }
    migrated = migration(migrated);
    schemaVersion = readSchemaVersion(migrated.schemaVersion);
  }

  return {
    ...migrated,
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    saveVersion: GAME_CONFIG.saveVersion,
  } as PartialGameState;
}
