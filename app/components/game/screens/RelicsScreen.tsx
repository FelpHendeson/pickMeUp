"use client";

import {
  RELIC_DEFINITIONS,
  getRelicCurrentEffectText,
  getRelicNextEffectText,
  getRelicState,
  getRelicUnlockText,
  getRelicUpgradeCost,
  isRelicUnlocked,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, ScreenHead } from "../ui";

export function RelicsScreen() {
  const state = useGameStore((store) => store.state);
  const upgradeRelic = useGameStore((store) => store.upgradeRelic);
  const { back } = useNav();

  return (
    <div className="stack">
      <ScreenHead aside={<span className="chip violet">✧ {state.echoFragments}</span>} eyebrow="Sala da guilda" onBack={back} title="Relicário" />
      <p className="small muted">Fragmentos de Eco caem de chefes e andares altos. Relíquias melhoram a conta inteira.</p>
      {RELIC_DEFINITIONS.map((relic) => {
        const relicState = getRelicState(state, relic.id);
        const unlocked = isRelicUnlocked(state, relic);
        const maxed = relicState.level >= relic.maxLevel;
        const cost = getRelicUpgradeCost(relic, relicState.level);
        return (
          <section className={`card stack-sm ${unlocked ? "" : "flat"}`} key={relic.id} style={unlocked ? undefined : { opacity: 0.6 }}>
            <div className="row between">
              <strong>{relic.name}</strong>
              <span className="chip">
                nv {relicState.level}/{relic.maxLevel}
              </span>
            </div>
            <p className="small muted">{relic.description}</p>
            <Bar max={relic.maxLevel} size="thin" tone="violet" value={relicState.level} />
            {unlocked ? (
              <>
                <p className="tiny">
                  Agora: {getRelicCurrentEffectText(state, relic)}
                  {!maxed ? ` · Próximo: ${getRelicNextEffectText(state, relic)}` : ""}
                </p>
                <button className="btn sm" disabled={maxed || state.echoFragments < cost} onClick={() => upgradeRelic(relic.id)} type="button">
                  {maxed ? "Nível máximo" : `Aprimorar · ✧ ${cost}`}
                </button>
              </>
            ) : (
              <p className="tiny faint">🔒 {getRelicUnlockText(state, relic)}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
