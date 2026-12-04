"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getBattleEvents,
  getBattlePlaybackDelay,
  getDefaultBattleSpeed,
  type BattleResult,
  type BattleSpeed,
  type SerializedBattleUnit,
} from "@/src/game";
import { Crest, HpBar, Sheet, fmt } from "../ui";

export function BattleSheet({ battle, onClose }: { battle: BattleResult | null; onClose: () => void }) {
  if (!battle) return null;
  return (
    <Sheet eyebrow={`Andar ${battle.floor}${battle.summary?.chapterName ? ` · ${battle.summary.chapterName}` : ""}`} onClose={onClose} open title="Combate">
      <BattlePlayer battle={battle} key={battle.id} onClose={onClose} />
    </Sheet>
  );
}

function BattlePlayer({ battle, onClose }: { battle: BattleResult; onClose: () => void }) {
  const events = useMemo(() => getBattleEvents(battle), [battle]);
  const [speed, setSpeed] = useState<BattleSpeed>(() => {
    const preferred = getDefaultBattleSpeed();
    return preferred === "instant" ? "2x" : preferred;
  });
  const [cursor, setCursor] = useState(1);
  const done = cursor >= events.length;

  useEffect(() => {
    if (done || speed === "instant") return;
    const id = window.setTimeout(() => setCursor((value) => Math.min(events.length, value + 1)), getBattlePlaybackDelay(speed));
    return () => window.clearTimeout(id);
  }, [cursor, done, speed, events.length]);

  const current = events[Math.max(0, cursor - 1)];
  const playerTeam = current?.playerTeam ?? battle.playerTeam;
  const enemyTeam = current?.enemyTeam ?? battle.enemyTeam;
  const log = events.slice(Math.max(0, cursor - 6), cursor);

  return (
    <div className="stack">
      {done ? <BattleSummary battle={battle} onClose={onClose} /> : null}
      <div className="battle-field">
        <TeamColumn actorId={current?.actorId} targetId={current?.targetId} units={playerTeam} />
        <TeamColumn actorId={current?.actorId} enemy targetId={current?.targetId} units={enemyTeam} />
      </div>

      <div className="card flat battle-log" aria-live="polite">
        {log.map((event, index) => (
          <p key={`${cursor}-${index}`}>
            <span className="faint">R{event.round} </span>
            {event.message}
          </p>
        ))}
      </div>

      {!done ? (
        <div className="row">
          <div className="seg grow" role="group">
            {(["1x", "2x"] as const).map((value) => (
              <button aria-pressed={speed === value} key={value} onClick={() => setSpeed(value)} type="button">
                {value}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => setCursor(events.length)} type="button">
            Pular ›
          </button>
        </div>
      ) : null}
    </div>
  );
}

function TeamColumn({ units, enemy, actorId, targetId }: { units: SerializedBattleUnit[]; enemy?: boolean; actorId?: string; targetId?: string }) {
  return (
    <div className="stack-sm">
      <span className="eyebrow" style={{ color: enemy ? "var(--danger)" : undefined }}>
        {enemy ? "Inimigos" : "Equipe"}
      </span>
      {units.map((unit) => (
        <div className={`unit ${unit.id === actorId ? "acting" : ""} ${unit.id === targetId ? "targeted" : ""} ${unit.alive ? "" : "down"}`} key={unit.id}>
          <div className="row" style={{ gap: 6 }}>
            <Crest classKey={enemy ? undefined : classKeyFromName(unit.className)} enemy={enemy} name={unit.name} size="sm" />
            <span className="unit-name ellipsis grow">{unit.name}</span>
          </div>
          <HpBar current={unit.hp} max={unit.maxHp} size="thin" />
          <span className="tiny faint num">
            {Math.max(0, Math.round(unit.hp))}/{unit.maxHp}
          </span>
        </div>
      ))}
    </div>
  );
}

function classKeyFromName(className: string): string {
  const name = className.toLowerCase();
  if (name.startsWith("guer")) return "warrior";
  if (name.startsWith("guard")) return "guardian";
  if (name.startsWith("arq")) return "archer";
  if (name.startsWith("mag")) return "mage";
  if (name.startsWith("sac")) return "priest";
  if (name.startsWith("lad")) return "rogue";
  return "warrior";
}

function BattleSummary({ battle, onClose }: { battle: BattleResult; onClose: () => void }) {
  const victory = battle.result === "victory";
  const rewards = battle.rewards;
  const performance = Object.values(battle.performance ?? {}).sort((a, b) => b.damageDealt + b.healingDone - (a.damageDealt + a.healingDone));
  const mvp = performance[0];
  const rewardChips = rewards
    ? [
        rewards.gold ? `${fmt(rewards.gold)} ouro` : "",
        rewards.crystals ? `${rewards.crystals} cristais` : "",
        rewards.essence ? `${rewards.essence} essência` : "",
        rewards.fragments ? `${rewards.fragments} fragmentos` : "",
        rewards.echoFragments ? `${rewards.echoFragments} ecos` : "",
        rewards.energyRefund ? `+${rewards.energyRefund} interferência` : "",
        ...(rewards.equipment ?? []).map((item) => item.name),
        ...(rewards.consumables ?? []).map((item) => `${item.name} ×${item.amount}`),
      ].filter(Boolean)
    : [];

  return (
    <div className="stack pop">
      <div className={`result-banner ${victory ? "victory" : "defeat"}`}>
        <h2>{victory ? "Vitória" : "Derrota"}</h2>
        <p className="muted small">
          {battle.rounds} rodadas{battle.summary?.difficultyName ? ` · ${battle.summary.difficultyName}` : ""}
        </p>
      </div>
      {rewardChips.length ? (
        <div className="row wrap" style={{ justifyContent: "center" }}>
          {rewardChips.map((label, index) => (
            <span className="chip gold" key={index}>
              {label}
            </span>
          ))}
        </div>
      ) : null}
      {battle.progression?.levelUps?.length ? (
        <p className="center small">
          {battle.progression.levelUps.map((entry) => `${entry.heroName} → nv ${entry.level}`).join(" · ")}
        </p>
      ) : null}
      {mvp ? (
        <p className="center tiny muted">
          Destaque: <strong>{mvp.name}</strong> — {fmt(mvp.damageDealt)} de dano{mvp.healingDone ? `, ${fmt(mvp.healingDone)} de cura` : ""}
        </p>
      ) : null}
      {!victory ? <p className="center small muted">Recupere a equipe na enfermaria, ajuste equipamentos ou suba de nível repetindo andares anteriores.</p> : null}
      <button className="btn primary block" onClick={onClose} type="button">
        Continuar
      </button>
    </div>
  );
}
