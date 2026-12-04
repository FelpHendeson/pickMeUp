"use client";

import { useState } from "react";
import { SYNTHESIS_CONFIG, getSynthesisBlockReason, isEchoHero, isSynthesisUnlocked, previewSynthesis } from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Crest, ScreenHead, Sheet, Stars } from "../ui";

export function SynthesisScreen() {
  const state = useGameStore((store) => store.state);
  const synthesize = useGameStore((store) => store.synthesizeEchoes);
  const { back } = useNav();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  const unlocked = isSynthesisUnlocked(state);
  const echoes = state.heroes.filter((hero) => isEchoHero(hero)).sort((a, b) => a.rarity - b.rarity || b.level - a.level);
  const selectedRarity = selected.length ? state.heroes.find((hero) => hero.id === selected[0])?.rarity : null;
  const preview = selected.length === SYNTHESIS_CONFIG.inputs ? previewSynthesis(state, selected) : null;
  const affordable = preview?.cost ? state.resources.gold >= preview.cost.gold && state.resources.essence >= preview.cost.essence : false;

  function toggle(heroId: string) {
    setSelected((current) =>
      current.includes(heroId) ? current.filter((id) => id !== heroId) : current.length >= SYNTHESIS_CONFIG.inputs ? current : [...current, heroId],
    );
  }

  return (
    <div className="stack">
      <ScreenHead eyebrow="Altares" onBack={back} title="Câmara de Síntese" />

      <section className="sys-window stack-sm">
        <span className="sys-title">[Câmara de Síntese]</span>
        <p className="small">
          {unlocked
            ? `Funda ${SYNTHESIS_CONFIG.inputs} Ecos de Moebius da mesma raridade em um Eco de raridade acima. Os materiais desaparecem; equipamentos voltam ao depósito. Heróis da obra nunca podem ser fundidos.`
            : `A câmara desperta ao vencer o andar ${SYNTHESIS_CONFIG.unlockTowerFloor - 1}.`}
        </p>
        {preview ? (
          <>
            <p className="small">
              {preview.ok ? preview.message : `⚠ ${preview.message}`}
              {preview.cost ? ` Custo: ${preview.cost.gold} ouro e ${preview.cost.essence} essência.` : ""}
            </p>
            <button className="btn primary" disabled={!preview.ok || !affordable || !unlocked} onClick={() => setConfirming(true)} type="button">
              Fundir
            </button>
          </>
        ) : (
          <p className="tiny muted">
            Selecionados: {selected.length}/{SYNTHESIS_CONFIG.inputs}
          </p>
        )}
      </section>

      {echoes.length === 0 ? <p className="small muted center">Nenhum Eco na guilda. Ecos surgem nos altares quando os heróis da obra se esgotam.</p> : null}

      <div className="stack-sm">
        {echoes.map((hero) => {
          const reason = getSynthesisBlockReason(state, hero);
          const isSelected = selected.includes(hero.id);
          const wrongRarity = selectedRarity != null && hero.rarity !== selectedRarity && !isSelected;
          const disabled = Boolean(reason) || wrongRarity || !unlocked;
          return (
            <button
              aria-pressed={isSelected}
              className={`card row ${isSelected ? "tone-gold" : ""}`}
              disabled={disabled}
              key={hero.id}
              onClick={() => toggle(hero.id)}
              style={{ gap: 12, textAlign: "left", opacity: disabled ? 0.5 : 1 }}
              type="button"
            >
              <Crest hero={hero} size="sm" />
              <span className="grow">
                <strong>{hero.name}</strong>
                <span className="tiny muted" style={{ display: "block" }}>
                  {hero.className} · nv {hero.level}
                  {reason ? ` · ${reason}` : ""}
                </span>
              </span>
              <Stars count={hero.rarity} />
            </button>
          );
        })}
      </div>

      <Sheet eyebrow="Câmara de Síntese" onClose={() => setConfirming(false)} open={confirming} system title="Confirmar síntese">
        <div className="stack">
          <p className="small">
            Estes Ecos serão consumidos para sempre:{" "}
            <strong>{selected.map((id) => state.heroes.find((hero) => hero.id === id)?.name).join(", ")}</strong>.
          </p>
          <p className="small muted">{preview?.message}</p>
          <button
            className="btn primary block"
            onClick={() => {
              const result = synthesize(selected);
              if (result.ok) setSelected([]);
              setConfirming(false);
            }}
            type="button"
          >
            Confirmar fusão
          </button>
          <button className="btn block" onClick={() => setConfirming(false)} type="button">
            Cancelar
          </button>
        </div>
      </Sheet>
    </div>
  );
}
