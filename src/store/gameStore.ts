"use client";

import { create } from "zustand";
import {
  GAME_CONFIG,
  addHeroToFormation,
  applyTowerPresetToFormation,
  chooseHeroSpecialization,
  chooseRecruitmentHero,
  claimInitialSpecialSummonOption,
  claimAchievementReward,
  claimDailyMissionReward,
  clearChapterCompletion,
  clearTeamPreset,
  collectExpedition,
  createInitialState,
  downloadGameStateExport,
  ensureStateShape,
  equipItem,
  importGameStateFromText,
  generateInitialSpecialSummonOptions,
  initializeNarrativeForSession,
  markNarrativeSceneSeen,
  prepareLoadedGameState,
  queueBossBeforeNarrative,
  regenerateEnergy,
  removeHeroFromFormation,
  resolveTowerEventChoice,
  runTowerBattle,
  saveExpeditionPresetFromFormation,
  saveTowerPresetFromFormation,
  setTeamPresetHero,
  skipNarrativeScene,
  startContractRecruitment,
  startExpedition,
  summonHero,
  treatHeroInjuries,
  unequipItem,
  upgradeRelic,
  useStarterCommonSummon,
  useConsumable,
  applyPreferencesToDocument,
  resetPreferences as resetStoredPreferences,
  updatePreference as updateStoredPreference,
  assignHeroTrainingFocus,
  progressTrainingForElapsedTime,
  progressProficienciesForTrainingResult,
  progressPotentialFromProficiencyOutcomes,
  analyzeHeroPotential,
  promoteHero,
  progressInfirmaryHealing,
  assignInfirmaryAttendant,
  upgradeFacility,
  summonHeroes,
  buyCurrencyAltarOffer,
  runDailyDungeon,
  type DailyDungeonRunResult,
  progressRestaurantMeals,
  progressJobs,
  assignHeroJob,
  type JobId,
  assignTrainingInstructor,
  engraveHero,
  synthesizeEchoes,
  type Stats,
  enhanceEquipment,
  assignViceMaster,
  runViceMasterDuties,
  getHeroHp,
  VICE_MASTER_CONFIG,
  type FacilityId,
  type EquipmentSlot,
  type GameState,
  type Hero,
  type PartialGameState,
  type RunTowerBattleOptions,
  type RunTowerBattleResult,
  type SummonType,
  type TeamPresetType,
  type TrainingFocus,
} from "@/src/game";

type InjuryTreatmentResource = keyof typeof import("@/src/game/hero-status/injuries").INJURY_CONFIG.treatmentCosts;

type ActionResult = { ok: boolean; message: string };

export type AbsenceReport = {
  awayMs: number;
  viceMasterName: string | null;
  blockedReason: string | null;
  collected: Array<{ name: string; reward: string }>;
  energyGained: number;
  hpHealed: number;
  trainingXp: number;
  trainedHeroes: number;
  jobsProduced?: string;
};
type FeedbackToastTone = "default" | "info" | "success" | "warning" | "danger" | "reward" | "arcane";

const GAME_TOAST_EVENT = "ascensao:toast";

type GameStore = {
  state: GameState;
  source: "initial" | "local-storage" | "manual" | "cloud-postgres";
  /** Preenchido quando o save local existe mas não pôde ser lido; a escrita fica bloqueada. */
  saveIssue: { message: string; backupKey: string | null } | null;
  assignInfirmaryAttendant: (heroId: string | null) => ActionResult;
  upgradeFacility: (id: FacilityId) => ActionResult;
  enhanceEquipment: (itemId: string) => ActionResult;
  assignViceMaster: (heroId: string | null) => ActionResult;
  /** Relatório da última ausência longa (não persistido). */
  absenceReport: AbsenceReport | null;
  dismissAbsenceReport: () => void;
  loadLocalSave: (options?: { silent?: boolean }) => { ok: true; state: GameState } | { ok: false; message: string };
  replaceState: (state: PartialGameState) => void;
  resetLocalState: () => void;
  persistLocalSave: () => void;
  refreshSession: () => void;
  continueNarrative: (sceneId: string) => ActionResult;
  skipNarrative: (sceneId: string) => ActionResult;
  clearChapterCompletion: () => ActionResult;
  exportSave: () => ActionResult;
  importSave: (text: string) => ActionResult;
  updatePreference: (path: string, value: unknown) => ReturnType<typeof updateStoredPreference>;
  resetPreferences: () => void;
  applyPreferences: () => void;
  resolveTowerEventChoice: (choiceId: string) => ActionResult & { startBattle?: boolean; battleStarted?: boolean };
  startTowerBattle: (options?: RunTowerBattleOptions) => RunTowerBattleResult;
  runDailyDungeon: (dungeonId: string, tierId: string, partyHeroIds?: Array<string | null>) => DailyDungeonRunResult;
  assignTrainingInstructor: (heroId: string | null) => ActionResult;
  engraveHero: (heroId: string, stat: keyof Stats) => ActionResult;
  assignHeroJob: (heroId: string, jobId: JobId | null) => ActionResult;
  synthesizeEchoes: (heroIds: string[]) => ActionResult;
  startRepeatTowerBattle: (floor: number, options?: Omit<RunTowerBattleOptions, "repeatFloor">) => RunTowerBattleResult;
  addHeroToFormation: (heroId: string) => ActionResult;
  removeHeroFromFormation: (heroId: string) => ActionResult;
  equipItem: (heroId: string, equipmentId: string) => ActionResult;
  unequipItem: (heroId: string, slot: EquipmentSlot) => ActionResult;
  useConsumable: (consumableId: string, heroId?: string | null) => ActionResult;
  startExpedition: (expeditionId: string, heroIds: string[]) => ActionResult;
  collectExpedition: (expeditionId: string) => ActionResult;
  claimDailyMission: (missionId: string) => ActionResult;
  claimAchievement: (achievementId: string) => ActionResult;
  upgradeRelic: (relicId: string) => ActionResult;
  summonHero: (type: SummonType) => ActionResult;
  summonHeroes: (type: SummonType, count: number) => ActionResult & { heroes?: Hero[] };
  buyCurrencyAltarOffer: (offerId: string) => ActionResult;
  useStarterCommonSummon: () => ActionResult;
  prepareInitialSpecialSummon: () => ActionResult;
  claimInitialSpecialSummon: (definitionId: string) => ActionResult;
  startContractRecruitment: () => ActionResult;
  chooseRecruitmentHero: (heroId: string) => ActionResult;
  chooseHeroSpecialization: (heroId: string, specializationKey: string) => ActionResult;
  treatHeroInjuries: (heroId: string, resourceKey: InjuryTreatmentResource) => ActionResult;
  assignTrainingFocus: (heroId: string, focus: TrainingFocus) => ActionResult;
  progressTraining: () => void;
  analyzeHero: (heroId: string) => ActionResult;
  promoteHero: (heroId: string) => ActionResult;
  saveTowerPresetFromFormation: (presetIndex: number) => ActionResult;
  applyTowerPresetToFormation: (presetIndex: number) => ActionResult;
  saveExpeditionPresetFromFormation: (presetIndex: number) => ActionResult;
  clearTeamPreset: (type: TeamPresetType, presetIndex: number) => ActionResult;
  setTeamPresetHero: (type: TeamPresetType, presetIndex: number, slotIndex: number, heroId: string | null) => ActionResult;
  loadCloudSave: (playerId: string) => Promise<ActionResult>;
  saveCloudSave: (playerId: string) => Promise<ActionResult>;
};

function readLocalSave(): unknown {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(GAME_CONFIG.saveKey);
  return raw ? JSON.parse(raw) : null;
}

/**
 * Quando existe um save que não pôde ser carregado (JSON inválido ou versão futura),
 * nenhuma escrita automática pode sobrescrevê-lo. Ele é copiado para uma chave de backup
 * e a persistência fica bloqueada até o jogador escolher importar ou começar de novo.
 */
let persistenceBlocked = false;

function backupUnreadableSave(reason: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.saveKey);
    if (!raw) return null;
    const backupKey = `${GAME_CONFIG.saveKey}-backup-${Date.now()}`;
    window.localStorage.setItem(backupKey, raw);
    window.localStorage.setItem(`${GAME_CONFIG.saveKey}-backup-reason`, reason);
    return backupKey;
  } catch {
    return null;
  }
}

function writeLocalSave(state: GameState): void {
  if (typeof window === "undefined" || persistenceBlocked) return;
  try {
    window.localStorage.setItem(
      GAME_CONFIG.saveKey,
      JSON.stringify({
        ...state,
        lastSavedAt: new Date().toISOString(),
      }),
    );
  } catch {
    emitFeedbackToast({ ok: false, message: "Não foi possível gravar o save neste navegador (armazenamento cheio ou bloqueado)." }, { tone: "danger", title: "Save" });
  }
}

function emitFeedbackToast(result: ActionResult, options?: { title?: string; tone?: FeedbackToastTone }): void {
  if (typeof window === "undefined" || !result.message) return;

  const tone = options?.tone ?? (result.ok ? "success" : "warning");
  window.dispatchEvent(
    new CustomEvent(GAME_TOAST_EVENT, {
      detail: {
        message: result.message,
        title: options?.title ?? (result.ok ? "Ação concluída" : "Ação indisponível"),
        tone,
      },
    }),
  );
}

function commitState(state: GameState): GameState {
  const normalized = ensureStateShape(state);
  writeLocalSave(normalized);
  return normalized;
}

function hydrateLoadedState(raw: PartialGameState): GameState {
  const state = prepareLoadedGameState(raw);
  initializeNarrativeForSession(state);
  return state;
}

function mutateState<T extends ActionResult>(
  get: () => GameStore,
  set: (partial: Pick<GameStore, "state" | "source">) => void,
  action: (state: GameState) => T,
  options?: { silent?: boolean },
): T {
  const current = get().state;
  const result = action(current);
  if (result.ok) {
    const nextState = commitState(current);
    set({ state: nextState, source: "manual" });
  }
  // silent: a própria interface já mostra o resultado; falhas continuam gerando aviso.
  if (!(options?.silent && result.ok)) emitFeedbackToast(result);
  return result;
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: createInitialState(),
  source: "initial",
  saveIssue: null,
  absenceReport: null,
  loadLocalSave: (options) => {
    try {
      const raw = readLocalSave();
      if (!raw) {
        // Nova jornada: garante que a cena de abertura apareça já na primeira visita.
        const fresh = get().state;
        initializeNarrativeForSession(fresh);
        set({ state: { ...fresh }, saveIssue: null });
        const result = { ok: false, message: "Nenhum save local encontrado neste navegador." } as const;
        // silent: a própria interface já mostra o resultado; falhas continuam gerando aviso.
  if (!(options?.silent && result.ok)) emitFeedbackToast(result);
        return result;
      }

      let state: GameState;
      try {
        state = hydrateLoadedState(raw as PartialGameState);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Save local incompatível.";
        persistenceBlocked = true;
        const backupKey = backupUnreadableSave(message);
        set({ saveIssue: { message, backupKey } });
        const result = { ok: false, message: `${message} O save original foi preservado.` } as const;
        // silent: a própria interface já mostra o resultado; falhas continuam gerando aviso.
  if (!(options?.silent && result.ok)) emitFeedbackToast(result);
        return result;
      }
      persistenceBlocked = false;
      set({ state, source: "local-storage", saveIssue: null });
      applyPreferencesToDocument();
      if (!options?.silent) emitFeedbackToast({ ok: true, message: "Save local carregado deste navegador." });
      return { ok: true, state };
    } catch {
      persistenceBlocked = true;
      const backupKey = backupUnreadableSave("JSON inválido");
      set({ saveIssue: { message: "O save local existe, mas não pôde ser lido.", backupKey } });
      const result = { ok: false, message: "Save local existe, mas não pode ser lido. O conteúdo original foi preservado." } as const;
      // silent: a própria interface já mostra o resultado; falhas continuam gerando aviso.
  if (!(options?.silent && result.ok)) emitFeedbackToast(result);
      return result;
    }
  },
  replaceState: (state) => {
    const next = commitState(hydrateLoadedState(state));
    set({ state: next, source: "manual" });
  },
  resetLocalState: () => {
    persistenceBlocked = false;
    const state = createInitialState();
    writeLocalSave(state);
    set({ state, source: "initial", saveIssue: null });
    emitFeedbackToast({ ok: true, message: "Save reiniciado. Uma nova jornada começou." }, { tone: "danger", title: "Save resetado" });
  },
  persistLocalSave: () => {
    const state = commitState(get().state);
    set({ state, source: "manual" });
    emitFeedbackToast({ ok: true, message: "Save local persistido no navegador." });
  },
  refreshSession: () => {
    const current = get().state;
    const now = Date.now();
    const awayMs = now - (current.viceMaster?.lastSeenAt ?? now);
    const energyBefore = current.resources.energy;
    const hpBefore = current.heroes.reduce((total, hero) => total + getHeroHp(current, hero).current, 0);

    regenerateEnergy(current, now);
    progressInfirmaryHealing(current, now);
    progressRestaurantMeals(current, now);
    const jobsProduced = progressJobs(current, now);
    const trainingResult = progressTrainingForElapsedTime(current, now);
    const proficiencyOutcomes = progressProficienciesForTrainingResult(current, trainingResult, trainingResult.generatedAt);
    progressPotentialFromProficiencyOutcomes(current, proficiencyOutcomes, trainingResult.generatedAt);

    let absenceReport: AbsenceReport | null = null;
    if (current.heroes.length > 0 && awayMs >= VICE_MASTER_CONFIG.absenceMs) {
      const duties = runViceMasterDuties(current, now);
      absenceReport = {
        awayMs,
        viceMasterName: duties.viceMasterName,
        blockedReason: duties.blockedReason,
        collected: duties.collected,
        energyGained: Math.max(0, current.resources.energy - energyBefore),
        hpHealed: Math.max(0, current.heroes.reduce((total, hero) => total + getHeroHp(current, hero).current, 0) - hpBefore),
        jobsProduced: Object.entries(jobsProduced).map(([key, amount]) => `${amount} ${key === "gold" ? "ouro" : key === "essence" ? "essência" : "fragmentos"}`).join(", "),
        trainingXp: trainingResult.xpPerHero,
        trainedHeroes: trainingResult.trainedHeroIds.length,
      };
    }
    if (current.viceMaster) current.viceMaster.lastSeenAt = now;

    const nextState = commitState(current);
    set({
      state: nextState,
      source: get().source === "initial" ? "initial" : "manual",
      ...(absenceReport ? { absenceReport } : {}),
    });
  },
  enhanceEquipment: (itemId) => mutateState(get, set, (state) => enhanceEquipment(state, itemId)),
  assignViceMaster: (heroId) => mutateState(get, set, (state) => assignViceMaster(state, heroId)),
  dismissAbsenceReport: () => set({ absenceReport: null }),
  upgradeFacility: (id) => mutateState(get, set, (state) => upgradeFacility(state, id)),
  assignInfirmaryAttendant: (heroId) => mutateState(get, set, (state) => assignInfirmaryAttendant(state, heroId)),
  // Cenas narrativas não geram toast: a própria cena fechando já é o retorno visual.
  continueNarrative: (sceneId) => mutateState(get, set, (state) => markNarrativeSceneSeen(state, sceneId), { silent: true }),
  skipNarrative: (sceneId) => mutateState(get, set, (state) => skipNarrativeScene(state, sceneId), { silent: true }),
  clearChapterCompletion: () => mutateState(get, set, (state) => clearChapterCompletion(state)),
  exportSave: () => {
    downloadGameStateExport(get().state);
    const result = { ok: true, message: "Save exportado para download." };
    emitFeedbackToast(result);
    return result;
  },
  importSave: (text) => {
    const parsed = importGameStateFromText(text);
    if (!parsed.ok) {
      emitFeedbackToast(parsed);
      return parsed;
    }
    initializeNarrativeForSession(parsed.state);
    persistenceBlocked = false;
    const state = commitState(parsed.state);
    set({ state, source: "manual", saveIssue: null });
    const result = { ok: true, message: "Save importado e normalizado." };
    emitFeedbackToast(result);
    return result;
  },
  updatePreference: (path, value) => {
    const result = updateStoredPreference(path, value);
    if (result.preferences) applyPreferencesToDocument(result.preferences);
    emitFeedbackToast(result);
    return result;
  },
  resetPreferences: () => {
    resetStoredPreferences();
    applyPreferencesToDocument();
    emitFeedbackToast({ ok: true, message: "Preferências restauradas para o padrão." });
  },
  applyPreferences: () => {
    applyPreferencesToDocument();
  },
  resolveTowerEventChoice: (choiceId) => {
    const current = get().state;
    const result = resolveTowerEventChoice(current, choiceId);
    if (!result.ok) {
      emitFeedbackToast(result);
      return result;
    }

    let nextState = commitState(current);
    set({ state: nextState, source: "manual" });

    if (result.startBattle) {
      const battleResult = runTowerBattle(nextState, {
        skipEventRoll: true,
        difficultyMode: nextState.pendingTowerDifficultyMode || "normal",
      });
      nextState = commitState(nextState);
      set({ state: nextState, source: "manual" });
      const completedResult = {
        ok: true,
        message: `${result.message} ${battleResult.ok && "battle" in battleResult ? (battleResult.battle.result === "victory" ? "Combate vencido." : "Combate perdido.") : "event" in battleResult && battleResult.event ? battleResult.message : !battleResult.ok ? battleResult.message : "Combate concluido."}`,
        startBattle: true,
        battleStarted: true,
      };
      emitFeedbackToast(completedResult, { title: "Evento resolvido", tone: "arcane" });
      return completedResult;
    }

    emitFeedbackToast(result, { title: "Evento resolvido", tone: "arcane" });
    return result;
  },
  startTowerBattle: (options) => {
    const current = get().state;
    const isRepeat = Number.isInteger(options?.repeatFloor);

    if (!isRepeat && !options?.skipEventRoll) {
      const queued = queueBossBeforeNarrative(current, current.towerFloor);
      if (queued) {
        const nextState = commitState(current);
        set({ state: nextState, source: "manual" });
        return { ok: true, narrative: true, message: "Uma cena apareceu antes do chefe." };
      }
    }

    const result = runTowerBattle(current, options);
    const nextState = commitState(current);
    set({ state: nextState, source: "manual" });
    return result;
  },
  assignHeroJob: (heroId, jobId) => mutateState(get, set, (state) => assignHeroJob(state, heroId, jobId)),
  engraveHero: (heroId, stat) => mutateState(get, set, (state) => engraveHero(state, heroId, stat)),
  synthesizeEchoes: (heroIds) => mutateState(get, set, (state) => synthesizeEchoes(state, heroIds)),
  assignTrainingInstructor: (heroId) => mutateState(get, set, (state) => assignTrainingInstructor(state, heroId)),
  runDailyDungeon: (dungeonId, tierId, partyHeroIds) => {
    const current = get().state;
    const result = runDailyDungeon(current, dungeonId, tierId, new Date(), partyHeroIds);
    if (!result.ok) {
      emitFeedbackToast(result);
      return result;
    }
    const nextState = commitState(current);
    set({ state: nextState, source: "manual" });
    return result;
  },
  startRepeatTowerBattle: (floor, options) => get().startTowerBattle({ ...options, repeatFloor: floor }),
  addHeroToFormation: (heroId) => mutateState(get, set, (state) => addHeroToFormation(state, heroId), { silent: true }),
  removeHeroFromFormation: (heroId) => mutateState(get, set, (state) => removeHeroFromFormation(state, heroId), { silent: true }),
  equipItem: (heroId, equipmentId) => mutateState(get, set, (state) => equipItem(state, heroId, equipmentId)),
  unequipItem: (heroId, slot) => mutateState(get, set, (state) => unequipItem(state, heroId, slot)),
  useConsumable: (consumableId, heroId) => mutateState(get, set, (state) => useConsumable(state, consumableId, heroId)),
  startExpedition: (expeditionId, heroIds) => mutateState(get, set, (state) => startExpedition(state, expeditionId, heroIds)),
  collectExpedition: (expeditionId) => mutateState(get, set, (state) => collectExpedition(state, expeditionId)),
  claimDailyMission: (missionId) => mutateState(get, set, (state) => claimDailyMissionReward(state, missionId)),
  claimAchievement: (achievementId) => mutateState(get, set, (state) => claimAchievementReward(state, achievementId)),
  upgradeRelic: (relicId) => mutateState(get, set, (state) => upgradeRelic(state, relicId)),
  summonHero: (type) => mutateState(get, set, (state) => summonHero(state, type), { silent: true }),
  summonHeroes: (type, count) => mutateState(get, set, (state) => summonHeroes(state, type, count), { silent: true }),
  buyCurrencyAltarOffer: (offerId) => mutateState(get, set, (state) => buyCurrencyAltarOffer(state, offerId)),
  useStarterCommonSummon: () => mutateState(get, set, (state) => useStarterCommonSummon(state), { silent: true }),
  prepareInitialSpecialSummon: () => mutateState(get, set, (state) => generateInitialSpecialSummonOptions(state)),
  claimInitialSpecialSummon: (definitionId) =>
    mutateState(get, set, (state) => claimInitialSpecialSummonOption(state, definitionId), { silent: true }),
  startContractRecruitment: () => mutateState(get, set, (state) => startContractRecruitment(state)),
  chooseRecruitmentHero: (heroId) => mutateState(get, set, (state) => chooseRecruitmentHero(state, heroId), { silent: true }),
  chooseHeroSpecialization: (heroId, specializationKey) =>
    mutateState(get, set, (state) => chooseHeroSpecialization(state, heroId, specializationKey)),
  treatHeroInjuries: (heroId, resourceKey) => mutateState(get, set, (state) => treatHeroInjuries(state, heroId, resourceKey)),
  assignTrainingFocus: (heroId, focus) => mutateState(get, set, (state) => assignHeroTrainingFocus(state, heroId, focus), { silent: true }),
  analyzeHero: (heroId) => mutateState(get, set, (state) => analyzeHeroPotential(state, heroId)),
  promoteHero: (heroId) => mutateState(get, set, (state) => promoteHero(state, heroId)),
  progressTraining: () => {
    const current = get().state;
    const result = progressTrainingForElapsedTime(current);
    if (result.appliedBlocks <= 0) return;
    const proficiencyOutcomes = progressProficienciesForTrainingResult(current, result, result.generatedAt);
    progressPotentialFromProficiencyOutcomes(current, proficiencyOutcomes, result.generatedAt);
    const nextState = commitState(current);
    set({ state: nextState, source: "manual" });
  },
  saveTowerPresetFromFormation: (presetIndex) => mutateState(get, set, (state) => saveTowerPresetFromFormation(state, presetIndex)),
  applyTowerPresetToFormation: (presetIndex) => mutateState(get, set, (state) => applyTowerPresetToFormation(state, presetIndex)),
  saveExpeditionPresetFromFormation: (presetIndex) =>
    mutateState(get, set, (state) => saveExpeditionPresetFromFormation(state, presetIndex)),
  clearTeamPreset: (type, presetIndex) => mutateState(get, set, (state) => clearTeamPreset(state, type, presetIndex)),
  setTeamPresetHero: (type, presetIndex, slotIndex, heroId) =>
    mutateState(get, set, (state) => setTeamPresetHero(state, type, presetIndex, slotIndex, heroId)),
  loadCloudSave: async (playerId) => {
    try {
      const response = await fetch(`/api/saves/${encodeURIComponent(playerId)}`);
      if (response.status === 404) {
        const result = { ok: false, message: "Nenhum save encontrado no PostgreSQL para este jogador." };
        emitFeedbackToast(result);
        return result;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        const result = { ok: false, message: body?.message || "Falha ao carregar save da nuvem." };
        emitFeedbackToast(result);
        return result;
      }

      const body = (await response.json()) as { payload?: PartialGameState };
      if (!body.payload) {
        const result = { ok: false, message: "Resposta da nuvem sem payload valido." };
        emitFeedbackToast(result);
        return result;
      }

      const state = commitState(hydrateLoadedState(body.payload));
      set({ state, source: "cloud-postgres" });
      applyPreferencesToDocument();
      const result = { ok: true, message: "Save carregado do PostgreSQL e sincronizado com o navegador." };
      emitFeedbackToast(result);
      return result;
    } catch {
      const result = { ok: false, message: "Nao foi possivel conectar a API de save." };
      emitFeedbackToast(result);
      return result;
    }
  },
  saveCloudSave: async (playerId) => {
    try {
      const state = commitState(get().state);
      set({ state, source: "manual" });

      const response = await fetch(`/api/saves/${encodeURIComponent(playerId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: state }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        const result = { ok: false, message: body?.message || "Falha ao salvar na nuvem." };
        emitFeedbackToast(result);
        return result;
      }

      set({ state, source: "cloud-postgres" });
      const result = { ok: true, message: "Save enviado para o PostgreSQL." };
      emitFeedbackToast(result);
      return result;
    } catch {
      const result = { ok: false, message: "Nao foi possivel conectar a API de save." };
      emitFeedbackToast(result);
      return result;
    }
  },
}));
