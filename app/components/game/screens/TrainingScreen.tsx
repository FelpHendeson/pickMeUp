"use client";

import { getHeroTrainingSummary, getTrainingFocusDefinitions, type TrainingFocus } from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, Crest, Empty, ScreenHead } from "../ui";

export function TrainingScreen() {
  const state = useGameStore((store) => store.state);
  const assignTrainingFocus = useGameStore((store) => store.assignTrainingFocus);
  const { back, go } = useNav();
  const focuses = getTrainingFocusDefinitions();

  return (
    <div className="stack">
      <ScreenHead eyebrow="Sala da guilda" onBack={back} title="Campo de Treino" />
      <p className="small muted">
        Heróis treinam sozinhos com o passar do tempo, mesmo com o jogo fechado. O foco escolhido define a profissão que eles desenvolvem e as técnicas que
        podem revelar.
      </p>
      {state.heroes.length === 0 ? (
        <div className="card">
          <Empty title="Ninguém para treinar" />
        </div>
      ) : null}
      <div className="stack-sm">
        {state.heroes.map((hero) => {
          const summary = getHeroTrainingSummary(state, hero.id);
          if (!summary) return null;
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
      <p className="tiny faint center">★ foco ideal para a classe do herói.</p>
    </div>
  );
}
