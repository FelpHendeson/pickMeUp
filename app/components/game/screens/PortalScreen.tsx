"use client";

import { useState } from "react";
import {
  ADVANCED_PITY,
  CURRENCY_ALTAR_OFFERS,
  SUMMON_BATCH_SIZES,
  canUsePaidSummon,
  getAdjustedSummonRarityTable,
  getHeroDefinitionById,
  getHeroPower,
  getOfferRemaining,
  getSummonBatchCost,
  isEchoHero,
  type Hero,
  type HeroDefinition,
  type SummonType,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { CLASS_LABEL, Crest, ScreenHead, SectionTitle, Sheet, Stars, fmt } from "../ui";

type Revealed = { heroes: Hero[]; label: string };
type Tab = "altars" | "coin" | "contracts";

function OriginChip({ hero }: { hero: Hero }) {
  return isEchoHero(hero) ? <span className="chip arcane">Eco</span> : <span className="chip gold">Lendário</span>;
}

export function PortalScreen() {
  const state = useGameStore((store) => store.state);
  const summonHeroes = useGameStore((store) => store.summonHeroes);
  const useStarter = useGameStore((store) => store.useStarterCommonSummon);
  const prepareSpecial = useGameStore((store) => store.prepareInitialSpecialSummon);
  const claimSpecial = useGameStore((store) => store.claimInitialSpecialSummon);
  const startContract = useGameStore((store) => store.startContractRecruitment);
  const chooseRecruit = useGameStore((store) => store.chooseRecruitmentHero);
  const buyOffer = useGameStore((store) => store.buyCurrencyAltarOffer);
  const { go } = useNav();
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [tab, setTab] = useState<Tab>("altars");

  const initial = state.initialSummon;
  const paidUnlocked = canUsePaidSummon(state);
  const specialOptions = initial.specialOptions.map(getHeroDefinitionById).filter((entry): entry is HeroDefinition => Boolean(entry));
  const choice = state.pendingRecruitmentChoice;
  const pityLeft = Math.max(1, ADVANCED_PITY - (state.summonPity?.advancedSinceHigh ?? 0));

  function revealOne(result: { ok: boolean; hero?: Hero }, label: string) {
    if (result.ok && result.hero) setRevealed({ heroes: [result.hero], label });
  }

  function summon(type: SummonType, count: number) {
    const result = summonHeroes(type, count);
    if (result.ok && result.heroes?.length) setRevealed({ heroes: result.heroes, label: type === "superior" ? "Altar de Cristais" : "Altar do Ouro" });
  }

  const onboarding = initial.commonRemaining > 0 || !initial.specialClaimed;

  return (
    <div className="stack">
      <ScreenHead aside={<span className="chip violet">◆ {fmt(state.resources.crystals)}</span>} eyebrow="Sala de espera" title="Altares" />

      {onboarding ? (
        <section className="sys-window stack">
          <span className="sys-title">[Convocação inicial]</span>
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 19 }}>Chame sua primeira equipe</strong>
          <p className="small muted">Cinco convocações gratuitas e um pacto especial à sua escolha. Depois disso os altares se abrem.</p>
          <button className="btn primary lg block" disabled={initial.commonRemaining <= 0} onClick={() => revealOne(useStarter() as { ok: boolean; hero?: Hero }, "Convocação gratuita")} type="button">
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
                    onClick={() => revealOne(claimSpecial(definition.definitionId) as { ok: boolean; hero?: Hero }, "Pacto especial")}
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

      <div className="seg" role="tablist">
        {(
          [
            ["altars", "Invocar"],
            ["coin", "Altar da Moeda"],
            ["contracts", `Contratos${choice ? " !" : ""}`],
          ] as const
        ).map(([id, label]) => (
          <button aria-pressed={tab === id} key={id} onClick={() => setTab(id)} role="tab" type="button">
            {label}
          </button>
        ))}
      </div>

      {tab === "altars" ? (
        <>
          {(["common", "superior"] as SummonType[]).map((type) => {
            const table = getAdjustedSummonRarityTable(type);
            const isCrystal = type === "superior";
            return (
              <section className={`altar ${isCrystal ? "altar-crystal" : "altar-gold"}`} key={type}>
                <div className="altar-sigil" aria-hidden="true">
                  {isCrystal ? "◆" : "◈"}
                </div>
                <div className="stack-sm">
                  <span className="sys-title">[{isCrystal ? "Altar de Cristais" : "Altar do Ouro"}]</span>
                  <p className="small muted">
                    {isCrystal ? "Invocação avançada: heróis de 3★ a 5★." : "Invocação comum: heróis de 1★ a 3★."} {table.map((entry) => `${entry.rarity}★ ${entry.chance}%`).join(" · ")}
                  </p>
                  {isCrystal ? <p className="tiny faint">Garantia: 4★ ou mais em até {pityLeft} invocação(ões).</p> : null}
                  <div className="altar-buttons">
                    {SUMMON_BATCH_SIZES.map((count) => {
                      const cost = getSummonBatchCost(state, type, count);
                      const afford = state.resources[cost.resource] >= cost.amount;
                      return (
                        <button className={`btn ${count === 10 ? (isCrystal ? "arcane" : "primary") : ""}`} disabled={!paidUnlocked || !afford} key={count} onClick={() => summon(type, count)} type="button">
                          <span>{count}x</span>
                          <small>
                            {cost.resource === "gold" ? "◈" : "◆"} {fmt(cost.amount)}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                  <p className="tiny faint">10x custa o preço de 9 e garante {isCrystal ? "um 4★" : "um 2★"} ou mais.</p>
                </div>
              </section>
            );
          })}
          {!paidUnlocked ? <p className="tiny faint">Os altares se abrem depois da convocação inicial.</p> : null}
          <p className="tiny faint">
            Cada invocação traz um herói que nunca se repete. Os Lendários têm história própria e são raros; os demais são Ecos de Moebius, gerados a partir de
            milhares de padrões.
          </p>
          <button className="btn block arcane" onClick={() => go({ name: "synthesis" })} type="button">
            ⟁ Câmara de Síntese {state.towerFloor >= 11 ? "" : "· abre no andar 10"}
          </button>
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
        </>
      ) : null}

      {tab === "coin" ? (
        <section className="stack-sm">
          <div className="sys-window">
            <span className="sys-title">[Altar da Moeda]</span>
            <p className="small muted">Cristais pagam o Altar de Cristais e a construção de instalações. Aqui eles são trocados por ouro e oferendas.</p>
          </div>
          {CURRENCY_ALTAR_OFFERS.map((offer) => {
            const remaining = getOfferRemaining(state, offer);
            const affordable = !offer.cost || state.resources.gold >= offer.cost.amount;
            const rewardText = Object.entries(offer.reward)
              .map(([key, amount]) => `${key === "crystals" ? "◆" : key === "fragments" ? "fragmentos" : key} ${amount}`)
              .join(" + ");
            return (
              <div className="card stack-sm" key={offer.id} style={remaining ? undefined : { opacity: 0.55 }}>
                <div className="row between">
                  <strong>{offer.name}</strong>
                  <span className="chip violet">{rewardText}</span>
                </div>
                <p className="tiny muted">{offer.description}</p>
                <div className="row between">
                  <span className="tiny faint">
                    {offer.limit === "lifetime" ? "Uma vez" : offer.limit === "weekly" ? "Por semana" : "Por dia"}: {remaining}/{offer.maxPerPeriod}
                  </span>
                  <button className="btn sm arcane" disabled={!remaining || !affordable} onClick={() => buyOffer(offer.id)} type="button">
                    {offer.cost ? `${fmt(offer.cost.amount)} ouro` : "Receber"}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {tab === "contracts" ? (
        choice ? (
          <section className="card tone-gold stack-sm">
            <strong>{choice.title}</strong>
            <p className="small muted">{choice.description}</p>
            {choice.options.map((hero) => (
              <button className="hero-row" key={hero.id} onClick={() => revealOne(chooseRecruit(hero.id) as { ok: boolean; hero?: Hero }, choice.title)} type="button">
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
            <div className="row between">
              <strong>Contratos</strong>
              <span className="chip">{state.heroContracts}</span>
            </div>
            <p className="small muted">Contratos chegam ao concluir capítulos e em eventos da Torre. Cada um revela três aventureiros; você escolhe um.</p>
            <button className="btn" disabled={state.heroContracts <= 0} onClick={() => startContract()} type="button">
              Abrir contrato
            </button>
          </section>
        )
      ) : null}

      <Sheet eyebrow={revealed?.label} onClose={() => setRevealed(null)} open={Boolean(revealed)} system title={revealed && revealed.heroes.length > 1 ? `${revealed.heroes.length} ecos responderam` : "Um eco respondeu"}>
        {revealed ? (
          revealed.heroes.length === 1 ? (
            <div className="stack center">
              <div className={`reveal-burst r${revealed.heroes[0].rarity}`}>
                <Crest hero={revealed.heroes[0]} size="lg" />
              </div>
              <div>
                <h2 style={{ fontSize: 24 }}>{revealed.heroes[0].name}</h2>
                <Stars count={revealed.heroes[0].rarity} />
                <p className="muted small">
                  {CLASS_LABEL[revealed.heroes[0].classKey] ?? revealed.heroes[0].className} · {revealed.heroes[0].traitName}
                </p>
                <div style={{ marginTop: 6 }}>
                  <OriginChip hero={revealed.heroes[0]} />
                </div>
              </div>
              <div className="row">
                <button className="btn grow" onClick={() => setRevealed(null)} type="button">
                  Continuar
                </button>
                <button
                  className="btn primary grow"
                  onClick={() => {
                    const id = revealed.heroes[0].id;
                    setRevealed(null);
                    go({ name: "hero", heroId: id });
                  }}
                  type="button"
                >
                  Ver herói
                </button>
              </div>
            </div>
          ) : (
            <div className="stack">
              <div className="reveal-grid">
                {[...revealed.heroes]
                  .sort((a, b) => b.rarity - a.rarity)
                  .map((hero, index) => (
                    <button className={`reveal-cell r${hero.rarity}`} key={hero.id} onClick={() => go({ name: "hero", heroId: hero.id })} style={{ animationDelay: `${index * 70}ms` }} type="button">
                      <Crest hero={hero} />
                      <Stars count={hero.rarity} />
                      <span className="tiny ellipsis" style={{ maxWidth: "100%" }}>
                        {hero.name.split(" ")[0]}
                      </span>
                      {!isEchoHero(hero) ? <span className="chip gold" style={{ fontSize: 9.5, padding: "1px 6px" }}>Lendário</span> : null}
                    </button>
                  ))}
              </div>
              <button className="btn primary block" onClick={() => setRevealed(null)} type="button">
                Continuar
              </button>
            </div>
          )
        ) : null}
      </Sheet>
    </div>
  );
}
