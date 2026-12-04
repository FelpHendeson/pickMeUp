"use client";

import { useState } from "react";
import {
  canUsePaidSummon,
  getAdjustedSummonRarityTable,
  getAvailableHeroDefinitions,
  getHeroDefinitionById,
  getHeroPower,
  getSummonCost,
  type Hero,
  type HeroDefinition,
  type SummonType,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { CLASS_LABEL, Crest, ScreenHead, SectionTitle, Sheet, Stars } from "../ui";

type Revealed = { hero: Hero; label: string };

export function PortalScreen() {
  const state = useGameStore((store) => store.state);
  const summonHero = useGameStore((store) => store.summonHero);
  const useStarter = useGameStore((store) => store.useStarterCommonSummon);
  const prepareSpecial = useGameStore((store) => store.prepareInitialSpecialSummon);
  const claimSpecial = useGameStore((store) => store.claimInitialSpecialSummon);
  const startContract = useGameStore((store) => store.startContractRecruitment);
  const chooseRecruit = useGameStore((store) => store.chooseRecruitmentHero);
  const { go } = useNav();
  const [revealed, setRevealed] = useState<Revealed | null>(null);

  const initial = state.initialSummon;
  const paidUnlocked = canUsePaidSummon(state);
  const remaining = getAvailableHeroDefinitions(state).length;
  const specialOptions = initial.specialOptions.map(getHeroDefinitionById).filter((entry): entry is HeroDefinition => Boolean(entry));
  const choice = state.pendingRecruitmentChoice;

  function reveal(result: { ok: boolean; hero?: Hero }, label: string) {
    if (result.ok && result.hero) setRevealed({ hero: result.hero, label });
  }

  return (
    <div className="stack">
      <ScreenHead aside={<span className="chip violet">{remaining} no roster</span>} eyebrow="Sala da guilda" title="Portal dos Ecos" />

      {initial.commonRemaining > 0 || !initial.specialClaimed ? (
        <section className="card hero-card stack">
          <span className="eyebrow">Convocação inicial</span>
          <div className="row between">
            <div>
              <h3 style={{ fontSize: 20 }}>Chame sua primeira equipe</h3>
              <p className="small muted">Cinco convocações gratuitas e um pacto especial à sua escolha.</p>
            </div>
          </div>
          <button
            className="btn primary lg block"
            disabled={initial.commonRemaining <= 0 || remaining === 0}
            onClick={() => reveal(useStarter() as { ok: boolean; hero?: Hero }, "Convocação gratuita")}
            type="button"
          >
            Convocar grátis · {initial.commonRemaining} restantes
          </button>
          {!initial.specialClaimed ? (
            specialOptions.length === 0 ? (
              <button className="btn arcane block" disabled={!initial.specialAvailable} onClick={() => prepareSpecial()} type="button">
                Abrir o pacto especial
              </button>
            ) : (
              <div className="stack-sm">
                <span className="small muted">Escolha um herói para o pacto:</span>
                {specialOptions.map((definition) => (
                  <button
                    className="hero-row"
                    key={definition.definitionId}
                    onClick={() => reveal(claimSpecial(definition.definitionId) as { ok: boolean; hero?: Hero }, "Pacto especial")}
                    type="button"
                  >
                    <Crest classKey={definition.classKey} name={definition.name} />
                    <span className="meta">
                      <span className="row" style={{ gap: 6 }}>
                        <strong>{definition.name}</strong>
                        <Stars count={definition.initialRarity} />
                      </span>
                      <span className="tiny muted">
                        {CLASS_LABEL[definition.classKey]} · {definition.origin}
                      </span>
                      <span className="tiny faint">{definition.personality}</span>
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : null}
        </section>
      ) : null}

      <SectionTitle title="Invocação" />
      <div className="grid-2">
        {(["common", "superior"] as SummonType[]).map((type) => {
          const cost = getSummonCost(state, type);
          const table = getAdjustedSummonRarityTable(type);
          const canAfford = state.resources[cost.resource] >= cost.amount;
          return (
            <section className={`card stack-sm ${type === "superior" ? "tone-arcane" : ""}`} key={type}>
              <strong>{type === "superior" ? "Selo Superior" : "Selo Comum"}</strong>
              <p className="tiny muted">
                {type === "superior" ? "Favorece heróis de raridade alta." : "Favorece heróis de raridade baixa."} Mira:{" "}
                {table
                  .filter((entry) => entry.chance > 0 && entry.rarity <= 3)
                  .map((entry) => `${entry.rarity}★ ${entry.chance}%`)
                  .join(" · ")}
              </p>
              <button
                className={`btn ${type === "superior" ? "arcane" : "primary"}`}
                disabled={!paidUnlocked || !canAfford || remaining === 0}
                onClick={() => reveal(summonHero(type) as { ok: boolean; hero?: Hero }, type === "superior" ? "Selo Superior" : "Selo Comum")}
                type="button"
              >
                {cost.resource === "gold" ? "◈" : "◆"} {cost.amount}
              </button>
            </section>
          );
        })}
      </div>
      <p className="tiny faint">
        Ainda no roster:{" "}
        {[1, 2, 3]
          .map((rarity) => `${rarity}★ ×${getAvailableHeroDefinitions(state).filter((definition) => definition.initialRarity === rarity).length}`)
          .join(" · ")}
        . Sem o herói mirado, vem o de raridade mais próxima.
      </p>
      {!paidUnlocked ? <p className="tiny faint">Use as convocações iniciais para liberar os selos pagos.</p> : null}
      {remaining === 0 ? <p className="tiny faint">Todos os heróis do roster já atenderam ao chamado. Os contratos ainda trazem aventureiros avulsos.</p> : null}

      <SectionTitle title="Recrutamento" aside={<span className="chip">{state.heroContracts} contratos</span>} />
      {choice ? (
        <section className="card tone-gold stack-sm">
          <strong>{choice.title}</strong>
          <p className="small muted">{choice.description}</p>
          {choice.options.map((hero) => (
            <button className="hero-row" key={hero.id} onClick={() => reveal(chooseRecruit(hero.id) as { ok: boolean; hero?: Hero }, choice.title)} type="button">
              <Crest hero={hero} />
              <span className="meta">
                <span className="row" style={{ gap: 6 }}>
                  <strong>{hero.name}</strong>
                  <Stars count={hero.rarity} />
                </span>
                <span className="tiny muted">
                  {CLASS_LABEL[hero.classKey] ?? hero.className} · {hero.traitName} · poder {getHeroPower(hero)}
                </span>
              </span>
            </button>
          ))}
        </section>
      ) : (
        <section className="card stack-sm">
          <p className="small muted">Contratos chegam ao concluir capítulos e em eventos da Torre. Cada um revela três aventureiros avulsos; você escolhe um.</p>
          <button className="btn" disabled={state.heroContracts <= 0} onClick={() => startContract()} type="button">
            Abrir contrato
          </button>
        </section>
      )}

      {state.summonHistory.length ? (
        <>
          <SectionTitle title="Últimos chamados" />
          <div className="card flat stack-sm">
            {state.summonHistory.slice(0, 6).map((entry) => (
              <div className="kv" key={entry.id}>
                <span>{entry.name}</span>
                <strong className="small">
                  <Stars count={entry.rarity} /> {entry.className}
                </strong>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <Sheet eyebrow={revealed?.label} onClose={() => setRevealed(null)} open={Boolean(revealed)} title="Um eco respondeu">
        {revealed ? (
          <div className="stack center">
            <div className="pop" style={{ display: "grid", placeItems: "center" }}>
              <Crest hero={revealed.hero} size="lg" />
            </div>
            <div>
              <h2 style={{ fontSize: 26 }}>{revealed.hero.name}</h2>
              <Stars count={revealed.hero.rarity} />
              <p className="muted small">
                {CLASS_LABEL[revealed.hero.classKey] ?? revealed.hero.className} · {revealed.hero.traitName}
              </p>
            </div>
            <div className="row">
              <button className="btn grow" onClick={() => setRevealed(null)} type="button">
                Continuar
              </button>
              <button
                className="btn primary grow"
                onClick={() => {
                  const id = revealed.hero.id;
                  setRevealed(null);
                  go({ name: "hero", heroId: id });
                }}
                type="button"
              >
                Ver herói
              </button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
