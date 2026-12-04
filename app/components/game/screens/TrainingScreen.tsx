"use client";

import { useState } from "react";
import {
  INSTRUCTOR_CONFIG,
  describeTrainingBonus,
  getFocusBonusPct,
  getHeroTechniques,
  getHeroTrainingSummary,
  getTechniqueForLevel,
  getTrainingFocusDefinition,
  getTrainingFocusDefinitions,
  getTrainingInstructor,
  getRecommendedTrainingFocusForHero,
  isInstructorActive,
  type TrainingFocus,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, Crest, Empty, ScreenHead, Sheet } from "../ui";

export function TrainingScreen() {
  const state = useGameStore((store) => store.state);
  const assignTrainingFocus = useGameStore((store) => store.assignTrainingFocus);
  const assignInstructor = useGameStore((store) => store.assignTrainingInstructor);
  const { back, go } = useNav();
  const focuses = getTrainingFocusDefinitions();
  const [picking, setPicking] = useState(false);
  const instructor = getTrainingInstructor(state);
  const instructorActive = isInstructorActive(state);
  const instructorFocus = instructor ? getTrainingFocusDefinition(getRecommendedTrainingFocusForHero(instructor)) : null;
  const candidates = state.heroes.filter((hero) => hero.level >= INSTRUCTOR_CONFIG.minLevel);

  return (
    <div className="stack">
      <ScreenHead eyebrow="Sala da guilda" onBack={back} title="Campo de Treino" />
      <p className="small muted">
        Heróis treinam sozinhos com o passar do tempo. Cada nível de foco dá +0,5% nos atributos ligados a ele, e os níveis 5 e 10 revelam técnicas com bônus
        maiores. O que foi aprendido em um foco continua valendo ao trocar.
      </p>

      <section className="sys-window stack-sm">
        <span className="sys-title">[Instrutor]</span>
        {instructor ? (
          <div className="row" style={{ gap: 12 }}>
            <Crest hero={instructor} size="sm" />
            <div className="grow">
              <strong>{instructor.name}</strong>
              <div className="tiny muted">
                {instructorActive
                  ? `Alunos +${INSTRUCTOR_CONFIG.xpBonusPerBlock} XP por bloco, +${INSTRUCTOR_CONFIG.xpBonusPerBlock + INSTRUCTOR_CONFIG.matchingFocusBonus} em ${instructorFocus?.label}.`
                  : "Fora da base (grupo de ataque ou expedição): aulas pausadas."}
              </div>
            </div>
          </div>
        ) : (
          <p className="small">Nenhum instrutor. Um herói de nível {INSTRUCTOR_CONFIG.minLevel}+ pode ensinar os demais; ele para de treinar enquanto instrui.</p>
        )}
        <button className="btn sm arcane" onClick={() => setPicking(true)} type="button">
          {instructor ? "Trocar instrutor" : "Nomear instrutor"}
        </button>
      </section>

      {state.heroes.length === 0 ? (
        <div className="card">
          <Empty title="Ninguém para treinar" />
        </div>
      ) : null}
      <div className="stack-sm">
        {state.heroes.map((hero) => {
          const summary = getHeroTrainingSummary(state, hero.id);
          if (!summary) return null;
          const techniques = getHeroTechniques(state, hero.id);
          const nextThreshold = summary.level < 5 ? 5 : summary.level < 10 ? 10 : null;
          const nextTechnique = nextThreshold ? getTechniqueForLevel(summary.focus, nextThreshold) : null;
          return (
            <section className="card stack-sm" key={hero.id}>
              <button className="row" onClick={() => go({ name: "hero", heroId: hero.id })} style={{ gap: 12, textAlign: "left" }} type="button">
                <Crest hero={hero} size="sm" />
                <span className="grow">
                  <strong>{hero.name}</strong>
                  <span className="tiny muted" style={{ display: "block" }}>
                    {summary.statusLabel} · {summary.progressLabel}
                  </span>
                </span>
              </button>
              <Bar max={summary.xpForNextLevel ?? 1} size="thin" value={summary.xpForNextLevel ? summary.xpIntoLevel : 1} />
              <div className="tiny muted">
                Bônus em combate: {describeTrainingBonus(state, hero.id)}
                {nextTechnique ? ` · Próxima técnica no nv ${nextThreshold}: ${nextTechnique.name}` : ""}
              </div>
              {techniques.length ? (
                <div className="row" style={{ gap: 4, flexWrap: "wrap" }}>
                  {techniques.map((technique) => (
                    <span className="chip arcane" key={`${technique.focus}-${technique.level}`} title={technique.description}>
                      ✦ {technique.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="scroll-x">
                {focuses.map((focus) => (
                  <button
                    aria-pressed={summary.focus === focus.focus}
                    className={`chip ${summary.focus === focus.focus ? "gold" : summary.recommendedFocus === focus.focus ? "arcane" : ""}`}
                    key={focus.focus}
                    onClick={() => assignTrainingFocus(hero.id, focus.focus as TrainingFocus)}
                    style={{ padding: "7px 12px", fontSize: 12.5 }}
                    type="button"
                  >
                    {focus.label}
                    {summary.recommendedFocus === focus.focus ? " ★" : ""}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <p className="tiny faint center">
        ★ foco ideal para a classe. Nível 10 de um foco vale +{String(Math.round(getFocusBonusPct(10) * 1000) / 10).replace(".", ",")}% nos atributos dele.
      </p>

      <Sheet eyebrow="Campo de Treino" onClose={() => setPicking(false)} open={picking} system title="Nomear instrutor">
        <div className="stack-sm">
          {instructor ? (
            <button
              className="btn danger block"
              onClick={() => {
                assignInstructor(null);
                setPicking(false);
              }}
              type="button"
            >
              Dispensar {instructor.name}
            </button>
          ) : null}
          {candidates.length === 0 ? <p className="small muted">Nenhum herói chegou ao nível {INSTRUCTOR_CONFIG.minLevel} ainda.</p> : null}
          {candidates.map((hero) => (
            <button
              className="sys-row"
              key={hero.id}
              onClick={() => {
                assignInstructor(hero.id);
                setPicking(false);
              }}
              type="button"
            >
              <strong>
                {hero.name} {instructor?.id === hero.id ? "✦" : ""}
              </strong>
              <span className="tiny muted">
                {hero.className} · nv {hero.level} · ensina {getTrainingFocusDefinition(getRecommendedTrainingFocusForHero(hero))?.label}
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
