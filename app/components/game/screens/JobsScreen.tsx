"use client";

import { JOB_CONFIG, JOB_DEFINITIONS, getJobRatePerHour, getRosterCapacity, isHeroWorking, type JobId } from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Crest, ScreenHead } from "../ui";

const JOB_IDS = Object.keys(JOB_DEFINITIONS) as JobId[];
const RESOURCE_LABEL: Record<string, string> = { gold: "ouro", essence: "essência", fragments: "fragmentos" };

function formatRate(value: number): string {
  return value >= 10 ? String(Math.round(value)) : value.toFixed(1).replace(".", ",");
}

export function JobsScreen() {
  const state = useGameStore((store) => store.state);
  const assign = useGameStore((store) => store.assignHeroJob);
  const { back } = useNav();
  const assignments = state.jobs?.assignments ?? {};
  const workers = Object.keys(assignments).length;

  const totals: Record<string, number> = {};
  state.heroes.forEach((hero) => {
    if (!isHeroWorking(state, hero)) return;
    const job = JOB_DEFINITIONS[assignments[hero.id]];
    totals[job.resource] = (totals[job.resource] ?? 0) + getJobRatePerHour(job, hero);
  });

  return (
    <div className="stack">
      <ScreenHead eyebrow="Quartel" onBack={back} title="Trabalhos de apoio" />
      <section className="sys-window stack-sm">
        <span className="sys-title">[Trabalhos]</span>
        <p className="small">
          Heróis fora do grupo de ataque podem trabalhar para a guilda, mesmo com o jogo fechado (até 12 h). Quem está na formação, em expedição ou ferido
          pausa o trabalho.
        </p>
        <p className="small">
          Trabalhando: {workers}/{JOB_CONFIG.maxWorkers} · Alojamento: {state.heroes.length}/{getRosterCapacity(state)} heróis
        </p>
        <p className="small">
          Produção agora:{" "}
          {Object.keys(totals).length
            ? Object.entries(totals)
                .map(([resource, amount]) => `${formatRate(amount)} ${RESOURCE_LABEL[resource]}/h`)
                .join(" · ")
            : "nenhuma"}
        </p>
      </section>

      <div className="stack-sm">
        {state.heroes.map((hero) => {
          const current = assignments[hero.id];
          const working = isHeroWorking(state, hero);
          return (
            <section className="card stack-sm" key={hero.id}>
              <div className="row" style={{ gap: 12 }}>
                <Crest hero={hero} size="sm" />
                <div className="grow">
                  <strong>{hero.name}</strong>
                  <div className="tiny muted">
                    nv {hero.level} · {current ? (working ? `${JOB_DEFINITIONS[current].name} em andamento` : `${JOB_DEFINITIONS[current].name} pausado`) : "Descansando"}
                  </div>
                </div>
              </div>
              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                <button aria-pressed={!current} className={`chip ${!current ? "gold" : ""}`} onClick={() => assign(hero.id, null)} type="button">
                  Descanso
                </button>
                {JOB_IDS.map((jobId) => {
                  const job = JOB_DEFINITIONS[jobId];
                  return (
                    <button
                      aria-pressed={current === jobId}
                      className={`chip ${current === jobId ? "gold" : ""}`}
                      disabled={!current && workers >= JOB_CONFIG.maxWorkers}
                      key={jobId}
                      onClick={() => assign(hero.id, jobId)}
                      title={job.description}
                      type="button"
                    >
                      {job.name} · {formatRate(getJobRatePerHour(job, hero))} {RESOURCE_LABEL[job.resource]}/h
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
