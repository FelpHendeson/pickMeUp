"use client";

import { useState } from "react";
import {
  ENEMY_ARCHETYPES,
  TOWER_CHAPTERS,
  TOWER_EVENT_LIBRARY_DEFINITIONS,
  getCompletedTowerChapterIds,
  getLibraryEnemyView,
  getLibraryTotals,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Crest, Empty, ScreenHead, Stars } from "../ui";

type Tab = "bestiary" | "chapters" | "events" | "memorial";

export function LibraryScreen() {
  const state = useGameStore((store) => store.state);
  const { back } = useNav();
  const [tab, setTab] = useState<Tab>("bestiary");
  const totals = getLibraryTotals(state);
  const completed = getCompletedTowerChapterIds(state);
  const fallen = (state.deadHeroes as Array<{ id?: string; name?: string; classKey?: string; rarity?: number; level?: number; lostAtFloor?: number | null }>) ?? [];

  return (
    <div className="stack">
      <ScreenHead eyebrow="Arquivo da guilda" onBack={back} title="Biblioteca" />
      <div className="seg" role="group">
        {(
          [
            ["bestiary", `Bestiário ${totals.enemies}`],
            ["chapters", "Capítulos"],
            ["events", "Eventos"],
            ["memorial", "Memorial"],
          ] as const
        ).map(([id, label]) => (
          <button aria-pressed={tab === id} key={id} onClick={() => setTab(id)} type="button">
            {label}
          </button>
        ))}
      </div>

      {tab === "bestiary" ? (
        <div className="stack-sm">
          {Object.keys(ENEMY_ARCHETYPES).map((key) => {
            const view = getLibraryEnemyView(state, key);
            const known = view.encountered > 0;
            return (
              <section className="card stack-sm" key={key} style={known ? undefined : { opacity: 0.5 }}>
                <div className="row" style={{ gap: 10 }}>
                  <Crest enemy name={known ? view.name : "?"} size="sm" />
                  <div className="grow">
                    <strong>{view.name}</strong>
                    <p className="tiny muted">
                      {view.role} · {view.region}
                    </p>
                  </div>
                  {known ? (
                    <span className="tiny faint num">
                      {view.defeated}/{view.encountered}
                    </span>
                  ) : null}
                </div>
                {known ? <p className="small muted">{view.description}</p> : null}
                {view.abilities.length ? <p className="tiny faint">{view.abilities.join(" · ")}</p> : null}
              </section>
            );
          })}
        </div>
      ) : null}

      {tab === "chapters" ? (
        <div className="stack-sm">
          {TOWER_CHAPTERS.map((chapter) => {
            const done = completed.includes(chapter.id);
            const reached = state.towerFloor >= chapter.startFloor;
            return (
              <section className={`card stack-sm ${done ? "tone-gold" : ""}`} key={chapter.id} style={reached ? undefined : { opacity: 0.5 }}>
                <div className="row between">
                  <strong>
                    {chapter.number}. {reached ? chapter.name : "???"}
                  </strong>
                  <span className="chip">
                    {chapter.startFloor}–{chapter.endFloor}
                  </span>
                </div>
                {reached ? <p className="small muted">{chapter.description}</p> : <p className="small faint">Região ainda não alcançada.</p>}
                {reached ? <p className="tiny faint">Chefe: {done ? chapter.finalBoss : "???"}</p> : null}
              </section>
            );
          })}
        </div>
      ) : null}

      {tab === "events" ? (
        <div className="stack-sm">
          {Object.entries(TOWER_EVENT_LIBRARY_DEFINITIONS).map(([key, definition]) => {
            const record = state.library.events[key];
            const known = (record?.encountered ?? 0) > 0;
            return (
              <section className="card stack-sm" key={key} style={known ? undefined : { opacity: 0.5 }}>
                <strong>{known ? definition.title : "Evento desconhecido"}</strong>
                <p className="small muted">{known ? definition.description : "Continue subindo para registrar."}</p>
              </section>
            );
          })}
        </div>
      ) : null}

      {tab === "memorial" ? (
        fallen.length === 0 ? (
          <div className="card">
            <Empty title="Nenhum herói perdido">
              <p className="small">Heróis caídos no modo Hardcore ficam registrados aqui.</p>
            </Empty>
          </div>
        ) : (
          <div className="stack-sm">
            {fallen.map((entry, index) => (
              <div className="hero-row" key={entry.id ?? index}>
                <Crest classKey={entry.classKey} name={entry.name} size="sm" />
                <span className="meta">
                  <strong>{entry.name}</strong>
                  <span className="tiny muted">
                    <Stars count={entry.rarity ?? 1} /> nv {entry.level} · caiu no andar {entry.lostAtFloor ?? "?"}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
