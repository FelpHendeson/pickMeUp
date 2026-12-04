"use client";

import { useState } from "react";
import {
  DAILY_DUNGEON_CONFIG,
  DAILY_DUNGEONS,
  DAILY_TIERS,
  describeDailyReward,
  getFormationHeroes,
  getTeamPresets,
  getLocalDateKey,
  isDailyPortalUnlocked,
  isDailyTierUnlocked,
  type BattleResult,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { ScreenHead } from "../ui";
import { BattleSheet } from "./BattleSheet";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function DailyPortalScreen() {
  const state = useGameStore((store) => store.state);
  const run = useGameStore((store) => store.runDailyDungeon);
  const { back, tabTo } = useNav();
  const [battle, setBattle] = useState<BattleResult | null>(null);

  const today = new Date().getDay();
  const unlocked = isDailyPortalUnlocked(state);
  const sameDay = state.dailyDungeon?.dayKey === getLocalDateKey();
  const used = sameDay ? state.dailyDungeon.entries : 0;
  const left = Math.max(0, DAILY_DUNGEON_CONFIG.entriesPerDay - used);
  const presets = getTeamPresets(state, "tower");
  const [party, setParty] = useState<number>(-1);
  const partyIds = party >= 0 ? presets[party]?.heroIds ?? [] : null;
  const formation = partyIds ? partyIds.filter(Boolean) : getFormationHeroes(state).filter(Boolean);

  return (
    <div className="stack">
      <ScreenHead eyebrow="Portão da guilda" onBack={back} title="Portal Diário" />

      <div className="sys-window">
        <div className="sys-title">[Portal Diário]</div>
        <p className="small">
          {unlocked
            ? `Masmorras que mudam a cada dia. Entradas restantes hoje: ${left}/${DAILY_DUNGEON_CONFIG.entriesPerDay}. Cada entrada custa ${DAILY_DUNGEON_CONFIG.energyCost} de Poder de Interferência, e a derrota também consome a entrada.`
            : "O portal se abre quando a guilda vencer o andar 5 da Torre."}
        </p>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          <span className="tiny faint">Grupo:</span>
          <button aria-pressed={party === -1} className={`chip ${party === -1 ? "gold" : ""}`} onClick={() => setParty(-1)} type="button">
            Formação atual
          </button>
          {presets.map((preset, index) => (
            <button
              aria-pressed={party === index}
              className={`chip ${party === index ? "gold" : ""}`}
              disabled={!preset.heroIds.some(Boolean)}
              key={preset.id}
              onClick={() => setParty(index)}
              type="button"
            >
              {preset.name}
            </button>
          ))}
        </div>
        {formation.length === 0 ? (
          <button className="btn sm" onClick={() => tabTo("heroes")} type="button">
            Montar formação
          </button>
        ) : null}
      </div>

      {DAILY_DUNGEONS.map((dungeon) => {
        const open = dungeon.weekdays.includes(today);
        return (
          <section className={`card stack-sm ${open ? "" : "muted"}`} key={dungeon.id} style={open ? undefined : { opacity: 0.55 }}>
            <div className="row between">
              <strong>{dungeon.name}</strong>
              <span className={`chip ${open ? "tone-gold" : ""}`}>{open ? "Aberto hoje" : "Fechado"}</span>
            </div>
            <p className="small muted">{dungeon.description}</p>
            <div className="row" style={{ gap: 4, flexWrap: "wrap" }}>
              {WEEKDAYS.map((label, index) => (
                <span className="chip" key={label} style={{ opacity: dungeon.weekdays.includes(index) ? 1 : 0.3, fontWeight: index === today ? 700 : 400 }}>
                  {label}
                </span>
              ))}
            </div>
            <div className="stack-sm">
              {DAILY_TIERS.map((tier) => {
                const tierOpen = isDailyTierUnlocked(state, tier);
                const disabled = !unlocked || !open || !tierOpen || left <= 0 || formation.length === 0;
                return (
                  <div className="row between" key={tier.id}>
                    <div>
                      <div className="small">
                        <strong>{tier.name}</strong> · {describeDailyReward(dungeon.rewards[tier.id])}
                      </div>
                      <div className="small muted">{tierOpen ? `Inimigos de andar ~${tier.enemyFloor} · +${tier.heroXp} XP` : `Abre no andar ${tier.requiredTowerFloor}`}</div>
                    </div>
                    <button
                      className="btn sm primary"
                      disabled={disabled}
                      onClick={() => {
                        const result = run(dungeon.id, tier.id, partyIds ?? undefined);
                        if (result.ok) setBattle(result.battle);
                      }}
                      type="button"
                    >
                      Entrar
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <BattleSheet battle={battle} onClose={() => setBattle(null)} />
    </div>
  );
}
