"use client";

import { useState } from "react";
import {
  GAME_CONFIG,
  canChooseTowerEventOption,
  canRepeatTowerFloor,
  describeReward,
  getEnemyArchetype,
  getFloorData,
  FLOOR_MISSIONS,
  getFloorModifierSummary,
  getFormationHeroes,
  getTowerChapterByFloor,
  getTowerDifficultySummary,
  getTowerEventDefinition,
  getTowerEventResourceName,
  getTowerMilestoneInfo,
  getTowerReadinessReport,
  getWeeklyTowerRewardOptions,
  isBossFloor,
  type BattleResult,
  type TowerDifficultyModeId,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useConfirmDialog } from "../../ui";
import { useNav } from "../nav";
import { Crest, Empty, ScreenHead, SectionTitle } from "../ui";
import { BattleSheet } from "./BattleSheet";

const READINESS_COLOR: Record<string, string> = {
  ready: "var(--success)",
  caution: "var(--warning)",
  danger: "var(--ember)",
  critical: "var(--danger)",
};

export function TowerScreen() {
  const state = useGameStore((store) => store.state);
  const startTowerBattle = useGameStore((store) => store.startTowerBattle);
  const startRepeatTowerBattle = useGameStore((store) => store.startRepeatTowerBattle);
  const resolveEvent = useGameStore((store) => store.resolveTowerEventChoice);
  const confirm = useConfirmDialog();
  const { tabTo, go } = useNav();

  const currentFloor = Math.min(state.towerFloor, GAME_CONFIG.towerMaxFloor);
  const towerCleared = state.towerFloor > GAME_CONFIG.towerMaxFloor;
  const [selected, setSelected] = useState(currentFloor);
  const [difficulty, setDifficulty] = useState<TowerDifficultyModeId>("normal");
  const [battle, setBattle] = useState<BattleResult | null>(null);

  const isCurrent = selected === currentFloor && !towerCleared;
  const floor = getFloorData(selected);
  const chapter = getTowerChapterByFloor(selected);
  const milestone = getTowerMilestoneInfo(selected);
  const readiness = getTowerReadinessReport(state, selected);
  const difficultySummary = getTowerDifficultySummary(difficulty);
  const formation = getFormationHeroes(state);
  const formationCount = formation.filter(Boolean).length;
  const energyCost = GAME_CONFIG.towerEnergyCost;
  const pendingEvent = state.pendingTowerEvent;
  const eventDefinition = pendingEvent ? getTowerEventDefinition(pendingEvent.typeKey) : null;
  const reward = describeReward(selected, { ...getWeeklyTowerRewardOptions(), difficultyMode: difficulty });

  const chapterFloors = Array.from({ length: chapter.endFloor - chapter.startFloor + 1 }, (_, index) => chapter.startFloor + index);

  function openLastBattle() {
    const last = useGameStore.getState().state.lastBattle;
    if (last) setBattle(last);
  }

  async function fight() {
    if (formationCount === 0) {
      tabTo("heroes");
      return;
    }
    if (difficulty === "hardcore") {
      const ok = await confirm({
        title: "Entrar no modo Hardcore?",
        description: `Heróis que caírem podem morrer de vez (${difficultySummary.permanentDeath}).`,
        confirmLabel: "Entrar",
        tone: "danger",
      });
      if (!ok) return;
    }
    const result = isCurrent ? startTowerBattle({ difficultyMode: difficulty }) : startRepeatTowerBattle(selected, { difficultyMode: difficulty });
    if (result.ok && "battle" in result) setBattle(result.battle);
    else if (result.ok && "event" in result && result.phase === "post") openLastBattle();
  }

  function choose(choiceId: string) {
    const result = resolveEvent(choiceId);
    if (result.ok && result.battleStarted) openLastBattle();
  }

  return (
    <div className="stack">
      <ScreenHead
        aside={state.lastBattle ? <button className="btn sm" onClick={() => setBattle(state.lastBattle)} type="button">Última luta</button> : null}
        eyebrow={`Capítulo ${chapter.number} · ${chapter.name}`}
        title="Torre dos Ecos"
      />

      {towerCleared ? (
        <div className="notice arcane">
          <span aria-hidden="true">✦</span>
          <span>Você venceu os {GAME_CONFIG.towerMaxFloor} andares. Repita andares para treinar e coletar recursos.</span>
        </div>
      ) : null}

      <section className="card stack-sm">
        <div className="floor-path">
          {chapterFloors.map((number) => {
            const done = number < state.towerFloor;
            const current = number === currentFloor && !towerCleared;
            const selectable = current || canRepeatTowerFloor(state, number);
            return (
              <button
                aria-label={`Andar ${number}`}
                aria-pressed={selected === number}
                className={`floor-dot ${done ? "done" : ""} ${current ? "current" : ""} ${isBossFloor(number) ? "boss" : ""}`}
                disabled={!selectable}
                key={number}
                onClick={() => setSelected(number)}
                type="button"
              >
                {isBossFloor(number) ? "☠" : number}
              </button>
            );
          })}
        </div>
        <div className="row between tiny faint">
          <button disabled={chapter.startFloor <= 1} onClick={() => setSelected(Math.max(1, chapter.startFloor - 1))} type="button">
            ‹ capítulo anterior
          </button>
          <button
            disabled={chapter.endFloor >= GAME_CONFIG.towerMaxFloor || chapter.endFloor + 1 > currentFloor}
            onClick={() => setSelected(Math.min(currentFloor, chapter.endFloor + 1))}
            type="button"
          >
            próximo capítulo ›
          </button>
        </div>
      </section>

      {pendingEvent && eventDefinition ? (
        <section className="card tone-arcane stack-sm pop">
          <span className="eyebrow">Evento · andar {pendingEvent.floor}</span>
          <h3>{eventDefinition.title}</h3>
          <p className="small muted">{eventDefinition.description}</p>
          {eventDefinition.choices.map((choice) => {
            const check = canChooseTowerEventOption(state, pendingEvent, choice.id);
            return (
              <button className="card flat" disabled={!check.ok} key={choice.id} onClick={() => choose(choice.id)} style={{ opacity: check.ok ? 1 : 0.5 }} type="button">
                <div className="row between">
                  <strong className="small">{choice.label}</strong>
                  {choice.cost ? (
                    <span className="chip">
                      {choice.cost.amount} {getTowerEventResourceName(choice.cost.resource)}
                    </span>
                  ) : null}
                </div>
                <p className="tiny muted">{choice.description}</p>
              </button>
            );
          })}
        </section>
      ) : null}

      {floor ? (
        <section className={`card ${isBossFloor(selected) ? "tone-danger" : "hero-card"} floor-hero stack-sm`}>
          <span className="eyebrow">{isCurrent ? "Próximo desafio" : "Repetir andar"}</span>
          <div className="floor-number">{selected}</div>
          <h3 style={{ fontSize: 20 }}>{floor.title}</h3>
          <p className="small muted">
            Nível sugerido {floor.recommendedLevel} · {floor.mechanic}
          </p>
          {getFloorModifierSummary(floor) ? <p className="tiny faint">{getFloorModifierSummary(floor)}</p> : null}
          {floor.mission ? (
            <div className="sys-box stack-sm" style={{ textAlign: "left" }}>
              <span className="sys-title">[Missão: {FLOOR_MISSIONS[floor.mission].label}]</span>
              <span className="small">{FLOOR_MISSIONS[floor.mission].description}</span>
            </div>
          ) : null}
          {milestone.type !== "normal" && milestone.warning ? <p className="chip danger" style={{ alignSelf: "center" }}>{milestone.warning}</p> : null}
          <div className="row wrap" style={{ justifyContent: "center", gap: 6, marginTop: 4 }}>
            {floor.enemyKeys.map((key, index) => (
              <span className="chip" key={`${key}-${index}`}>
                {getEnemyArchetype(key).name}
              </span>
            ))}
          </div>
        </section>
      ) : (
        <Empty title="Andar desconhecido" />
      )}

      <section className="card stack-sm">
        <div className="row" style={{ gap: 14 }}>
          <div className="ring" style={{ ["--p" as string]: readiness.score, ["--ring" as string]: READINESS_COLOR[readiness.level] }}>
            <div>{readiness.score}</div>
          </div>
          <div className="grow">
            <strong style={{ color: READINESS_COLOR[readiness.level] }}>{readiness.label}</strong>
            <p className="small muted">{readiness.summary}</p>
          </div>
        </div>
        {readiness.checks
          .filter((check) => check.status !== "good")
          .slice(0, 3)
          .map((check) => (
            <div className="kv" key={check.key}>
              <span>{check.label}</span>
              <strong className="small" style={{ color: check.status === "bad" ? "var(--danger)" : "var(--warning)" }}>
                {check.status === "bad" ? "Ruim" : "Atenção"}
              </strong>
            </div>
          ))}
        <button className="row" onClick={() => tabTo("heroes")} style={{ gap: 6 }} type="button">
          {formation.map((hero, index) => (
            <Crest badge={hero?.level} hero={hero} key={index} size="sm" />
          ))}
          <span className="chev" style={{ marginLeft: "auto" }}>
            ›
          </span>
        </button>
        {readiness.metrics.criticalHpCount + readiness.metrics.wornHpCount > 0 ? (
          <button className="btn sm" onClick={() => go({ name: "infirmary" })} type="button">
            Ver enfermaria
          </button>
        ) : null}
      </section>

      <SectionTitle title="Dificuldade" />
      <div className="seg" role="group">
        {(["normal", "challenge", "hardcore"] as const).map((mode) => (
          <button aria-pressed={difficulty === mode} key={mode} onClick={() => setDifficulty(mode)} type="button">
            {getTowerDifficultySummary(mode).name}
          </button>
        ))}
      </div>
      <p className="tiny muted">
        Inimigos {difficultySummary.enemyPower} · recompensa {difficultySummary.reward} · ferimentos {difficultySummary.injuryRisk} · morte permanente:{" "}
        {difficultySummary.permanentDeath}
      </p>

      <section className="card flat">
        <span className="tiny faint">Recompensa</span>
        <p className="small">{reward}</p>
      </section>

      {towerCleared && isCurrent ? null : (
        <button
          className="btn primary lg block"
          disabled={Boolean(pendingEvent) || (formationCount > 0 && state.resources.energy < energyCost) || !floor}
          onClick={fight}
          type="button"
        >
          {formationCount === 0
            ? "Montar formação"
            : state.resources.energy < energyCost
              ? `Interferência insuficiente (${energyCost})`
              : `${isCurrent ? "Enfrentar" : "Repetir"} andar ${selected} · ☽ ${energyCost}`}
        </button>
      )}

      <BattleSheet battle={battle} onClose={() => setBattle(null)} />
    </div>
  );
}
