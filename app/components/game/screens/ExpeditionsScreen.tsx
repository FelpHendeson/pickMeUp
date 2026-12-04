"use client";

import { useEffect, useState } from "react";
import {
  EXPEDITION_DEFINITIONS,
  GAME_CONFIG,
  getActiveExpedition,
  getExpeditionDurationMs,
  getExpeditionRemainingMs,
  getExpeditionRewardName,
  getExpeditionRewardPreview,
  getHeroPower,
  hasHeroInjuries,
  isExpeditionComplete,
  isHeroInFormation,
  isHeroOnExpedition,
  type ExpeditionDefinition,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, Crest, ScreenHead, Sheet, formatMs } from "../ui";

export function ExpeditionsScreen() {
  const state = useGameStore((store) => store.state);
  const collect = useGameStore((store) => store.collectExpedition);
  const { back } = useNav();
  const [now, setNow] = useState(() => Date.now());
  const [planning, setPlanning] = useState<ExpeditionDefinition | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="stack">
      <ScreenHead eyebrow="Portão da guilda" onBack={back} title="Portais de Exploração" />
      <p className="small muted">
        Envie até {GAME_CONFIG.maxExpeditionHeroes} heróis fora da Torre. Quanto maior o poder do grupo, maior a recompensa. Heróis em expedição não lutam nem
        cuidam da enfermaria.
      </p>

      {EXPEDITION_DEFINITIONS.map((definition) => {
        const active = getActiveExpedition(state, definition.id);
        const complete = active ? isExpeditionComplete(active, now) : false;
        const duration = getExpeditionDurationMs(state, definition);
        return (
          <section className={`card stack-sm ${complete ? "tone-gold" : active ? "tone-arcane" : ""}`} key={definition.id}>
            <div className="row between">
              <strong>{definition.name}</strong>
              <span className="chip">{getExpeditionRewardName(definition.reward.type)}</span>
            </div>
            <p className="small muted">{definition.description}</p>
            {active ? (
              <>
                <div className="row" style={{ gap: 6 }}>
                  {active.heroIds.map((id) => {
                    const hero = state.heroes.find((entry) => entry.id === id);
                    return <Crest hero={hero} key={id} size="sm" />;
                  })}
                  <span className="grow tiny muted" style={{ textAlign: "right" }}>
                    {complete ? "Retornou!" : `volta em ${formatMs(getExpeditionRemainingMs(active, now))}`}
                  </span>
                </div>
                <Bar max={active.endsAt - active.startedAt} tone={complete ? "gold" : undefined} value={Math.min(now, active.endsAt) - active.startedAt} />
                <button className="btn primary" disabled={!complete} onClick={() => collect(definition.id)} type="button">
                  {complete ? `Coletar ${active.reward.amount} ${getExpeditionRewardName(active.reward.type)}` : "Em andamento"}
                </button>
              </>
            ) : (
              <div className="row between">
                <span className="tiny faint">
                  {formatMs(duration)} · poder sugerido {definition.recommendedPower}
                </span>
                <button className="btn sm" onClick={() => setPlanning(definition)} type="button">
                  Enviar
                </button>
              </div>
            )}
          </section>
        );
      })}

      <PlanSheet definition={planning} onClose={() => setPlanning(null)} />
    </div>
  );
}

function PlanSheet({ definition, onClose }: { definition: ExpeditionDefinition | null; onClose: () => void }) {
  const state = useGameStore((store) => store.state);
  const startExpedition = useGameStore((store) => store.startExpedition);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    setSelected([]);
  }, [definition?.id]);

  if (!definition) return null;
  const preview = getExpeditionRewardPreview(state, definition, selected);
  const candidates = [...state.heroes]
    .filter((hero) => !isHeroOnExpedition(state, hero.id))
    .sort((a, b) => getHeroPower(b) - getHeroPower(a));

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : current.length >= GAME_CONFIG.maxExpeditionHeroes ? current : [...current, id],
    );
  }

  return (
    <Sheet eyebrow="Montar grupo" onClose={onClose} open title={definition.name}>
      <div className="stack">
        <div className="card flat row between">
          <span className="small">
            Poder {preview.power ?? 0}/{definition.recommendedPower}
          </span>
          <strong className="small">
            ≈ {preview.amount} {getExpeditionRewardName(preview.type)}
          </strong>
        </div>
        <div className="stack-sm">
          {candidates.map((hero) => (
            <button aria-pressed={selected.includes(hero.id)} className="hero-row" key={hero.id} onClick={() => toggle(hero.id)} type="button">
              <Crest badge={hero.level} hero={hero} size="sm" />
              <span className="meta">
                <strong>{hero.name}</strong>
                <span className="tiny muted">poder {getHeroPower(hero)}</span>
              </span>
              {isHeroInFormation(state, hero.id) ? <span className="chip gold">Formação</span> : null}
              {hasHeroInjuries(hero) ? <span className="chip danger">Ferido</span> : null}
            </button>
          ))}
        </div>
        <button
          className="btn primary lg block"
          disabled={selected.length === 0}
          onClick={() => {
            const result = startExpedition(definition.id, selected);
            if (result.ok) onClose();
          }}
          type="button"
        >
          Enviar {selected.length}/{GAME_CONFIG.maxExpeditionHeroes}
        </button>
      </div>
    </Sheet>
  );
}
