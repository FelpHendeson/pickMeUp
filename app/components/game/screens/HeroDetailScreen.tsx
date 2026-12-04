"use client";

import { useState } from "react";
import {
  ENGRAVING_CONFIG,
  describeEngraving,
  getEngravingCost,
  CONSUMABLE_DEFINITIONS,
  EQUIPMENT_SLOTS,
  INJURY_CONFIG,
  POTENTIAL_CONFIG,
  SPECIALIZATION_LEVEL,
  analyzeEquipmentForHero,
  findEquipmentOwner,
  getClassSpecializations,
  getEquipmentBonusLabel,
  getEquipmentTypeName,
  getHeroActiveInjuries,
  getHeroAffinitySummaries,
  getHeroDefinitionById,
  getHeroEffectiveStats,
  getHeroExpedition,
  getHeroHp,
  getHeroMoraleState,
  getHeroPotentialReport,
  getHeroPowerWithEquipment,
  getHeroProficiencySummary,
  getHeroPromotionPreview,
  getHeroSpecialization,
  getHeroTrainingSummary,
  getHeroXpForNextLevel,
  getInjuryDefinition,
  getMinutesToFullHp,
  getStatLabel,
  getTrainingFocusDefinitions,
  isHeroInFormation,
  type EquipmentSlot,
  type StatKey,
  type TrainingFocus,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, CLASS_LABEL, Crest, Empty, HpBar, Kv, Sheet, Stars } from "../ui";
import { heroStatusChips } from "./HeroesScreen";

type Tab = "overview" | "gear" | "growth";
const STAT_ORDER: StatKey[] = ["hp", "atk", "def", "spd", "focus", "luck"];

export function HeroDetailScreen({ heroId }: { heroId: string }) {
  const state = useGameStore((store) => store.state);
  const { back } = useNav();
  const [tab, setTab] = useState<Tab>("overview");
  const hero = state.heroes.find((entry) => entry.id === heroId);

  if (!hero) {
    return (
      <div className="stack">
        <button className="back" onClick={back} type="button">
          ‹ Voltar
        </button>
        <Empty title="Herói não encontrado" />
      </div>
    );
  }

  const hp = getHeroHp(state, hero);
  const morale = getHeroMoraleState(hero);
  const xpNext = getHeroXpForNextLevel(hero.level);
  const definition = hero.definitionId ? getHeroDefinitionById(hero.definitionId) : null;

  return (
    <div className="stack">
      <button className="back" onClick={back} type="button">
        ‹ Voltar
      </button>

      <section className="card hero-card stack">
        <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
          <Crest hero={hero} size="lg" />
          <div className="grow stack-sm">
            <div>
              <h1 style={{ fontSize: 24 }}>{hero.name}</h1>
              <div className="row" style={{ gap: 6 }}>
                <Stars count={hero.rarity} />
                <span className="small muted">
                  {CLASS_LABEL[hero.classKey] ?? hero.className} · nv {hero.level}/{hero.maxLevel}
                </span>
              </div>
            </div>
            <div className="row wrap" style={{ gap: 4 }}>
              {hero.definitionId ? <span className="chip gold">Lendário</span> : <span className="chip arcane">Eco de Moebius</span>}
              <span className="chip">{hero.traitName}</span>
              {heroStatusChips(state, hero).map((chip) => (
                <span className={`chip ${chip.tone}`} key={chip.label}>
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="stack-sm">
          <div className="row between tiny">
            <span className="muted">HP</span>
            <span className="num">
              {hp.current}/{hp.max}
              {hp.current < hp.max ? ` · cheio em ~${getMinutesToFullHp(state, hero)} min` : ""}
            </span>
          </div>
          <HpBar current={hp.current} max={hp.max} />
          <div className="row between tiny">
            <span className="muted">XP</span>
            <span className="num">{hero.level >= hero.maxLevel ? "nível máximo" : `${hero.xp}/${xpNext}`}</span>
          </div>
          <Bar max={xpNext} size="thin" tone="gold" value={hero.level >= hero.maxLevel ? xpNext : hero.xp} />
          <div className="row between tiny">
            <span className="muted">Moral · {morale.label}</span>
            <span className="num">{hero.morale}</span>
          </div>
          <Bar max={100} size="thin" tone="violet" value={hero.morale} />
        </div>

        <HeroActions heroId={hero.id} />
      </section>

      <div className="seg" role="tablist">
        {(
          [
            ["overview", "Visão"],
            ["gear", "Equipamento"],
            ["growth", "Evolução"],
          ] as const
        ).map(([id, label]) => (
          <button aria-pressed={tab === id} key={id} onClick={() => setTab(id)} role="tab" type="button">
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" ? <OverviewTab heroId={hero.id} /> : null}
      {tab === "gear" ? <GearTab heroId={hero.id} /> : null}
      {tab === "growth" ? <GrowthTab heroId={hero.id} /> : null}

      {definition && tab === "overview" ? (
        <section className="card stack-sm">
          <span className="eyebrow">{definition.origin}</span>
          <p className="muted small">{definition.personality}</p>
        </section>
      ) : null}
    </div>
  );
}

function HeroActions({ heroId }: { heroId: string }) {
  const state = useGameStore((store) => store.state);
  const addHeroToFormation = useGameStore((store) => store.addHeroToFormation);
  const removeHeroFromFormation = useGameStore((store) => store.removeHeroFromFormation);
  const assignInfirmaryAttendant = useGameStore((store) => store.assignInfirmaryAttendant);
  const inFormation = isHeroInFormation(state, heroId);
  const expedition = getHeroExpedition(state, heroId);
  const isAttendant = state.infirmary?.attendantHeroId === heroId;

  if (expedition) {
    return <p className="notice arcane small">Em expedição: {expedition.name}.</p>;
  }

  return (
    <div className="row">
      <button className={`btn grow ${inFormation ? "" : "primary"}`} onClick={() => (inFormation ? removeHeroFromFormation(heroId) : addHeroToFormation(heroId))} type="button">
        {inFormation ? "Tirar da formação" : "Escalar"}
      </button>
      <button className="btn grow" onClick={() => assignInfirmaryAttendant(isAttendant ? null : heroId)} type="button">
        {isAttendant ? "Sair da enfermaria" : "Cuidar da enfermaria"}
      </button>
    </div>
  );
}

function OverviewTab({ heroId }: { heroId: string }) {
  const state = useGameStore((store) => store.state);
  const chooseSpecialization = useGameStore((store) => store.chooseHeroSpecialization);
  const treatInjuries = useGameStore((store) => store.treatHeroInjuries);
  const hero = state.heroes.find((entry) => entry.id === heroId)!;
  const stats = getHeroEffectiveStats(state, hero);
  const specialization = getHeroSpecialization(hero);
  const options = getClassSpecializations(hero.classKey);
  const injuries = getHeroActiveInjuries(hero);
  const affinities = getHeroAffinitySummaries(state, heroId).slice(0, 4);

  return (
    <div className="stack">
      <section className="card stack-sm">
        <div className="row between">
          <strong>Atributos</strong>
          <span className="chip gold">Poder {getHeroPowerWithEquipment(state, hero)}</span>
        </div>
        <div className="stat-grid">
          {STAT_ORDER.map((key) => (
            <div className="stat" key={key}>
              <small>{getStatLabel(key)}</small>
              <strong>{stats[key]}</strong>
            </div>
          ))}
        </div>
        <p className="tiny faint">{hero.traitDescription}</p>
      </section>

      {injuries.length ? (
        <section className="card tone-danger stack-sm">
          <strong>Ferimentos</strong>
          {injuries.map((injury) => {
            const info = getInjuryDefinition(injury.typeKey);
            return (
              <div className="kv" key={injury.id}>
                <span>{info?.name ?? injury.typeKey}</span>
                <strong className="small">{injury.remainingBattles} lutas</strong>
              </div>
            );
          })}
          <div className="row">
            <button className="btn sm grow" disabled={state.resources.gold < INJURY_CONFIG.treatmentCosts.gold * injuries.length} onClick={() => treatInjuries(heroId, "gold")} type="button">
              Tratar · {INJURY_CONFIG.treatmentCosts.gold * injuries.length} ouro
            </button>
            <button className="btn sm grow" disabled={state.resources.essence < INJURY_CONFIG.treatmentCosts.essence * injuries.length} onClick={() => treatInjuries(heroId, "essence")} type="button">
              {INJURY_CONFIG.treatmentCosts.essence * injuries.length} essência
            </button>
          </div>
        </section>
      ) : null}

      <section className="card stack-sm">
        <strong>Especialização</strong>
        {specialization ? (
          <>
            <span className="chip violet" style={{ alignSelf: "flex-start" }}>
              {specialization.name} · {specialization.passiveName}
            </span>
            <p className="small muted">{specialization.description}</p>
          </>
        ) : hero.level < SPECIALIZATION_LEVEL ? (
          <p className="small muted">Disponível no nível {SPECIALIZATION_LEVEL}.</p>
        ) : (
          <div className="stack-sm">
            {options.map((option) => (
              <button className="card flat" key={option.key} onClick={() => chooseSpecialization(heroId, option.key)} type="button">
                <strong>{option.name}</strong>
                <p className="small muted">{option.description}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      {affinities.length ? (
        <section className="card stack-sm">
          <strong>Afinidades</strong>
          {affinities.map((entry) => (
            <Kv key={entry.key} label={entry.ally.name}>
              <span className="small">{entry.label}</span>
            </Kv>
          ))}
        </section>
      ) : null}
    </div>
  );
}

function GearTab({ heroId }: { heroId: string }) {
  const state = useGameStore((store) => store.state);
  const equipItem = useGameStore((store) => store.equipItem);
  const unequipItem = useGameStore((store) => store.unequipItem);
  const useConsumable = useGameStore((store) => store.useConsumable);
  const [slot, setSlot] = useState<EquipmentSlot | null>(null);
  const hero = state.heroes.find((entry) => entry.id === heroId)!;

  const candidates = slot
    ? state.inventory
        .filter((item) => item.type === slot)
        .map((item) => {
          const currentItem = state.inventory.find((entry) => entry.id === hero.equipment[slot]) ?? null;
          return { item, owner: findEquipmentOwner(state, item.id), analysis: analyzeEquipmentForHero({ currentItem, hero, item, slot }) };
        })
        .sort((a, b) => b.analysis.powerDelta - a.analysis.powerDelta)
    : [];

  const consumables = Object.entries(state.consumables).filter(([id, amount]) => amount > 0 && CONSUMABLE_DEFINITIONS[id]?.target === "hero");

  return (
    <div className="stack">
      <section className="card stack-sm">
        {EQUIPMENT_SLOTS.map((key) => {
          const item = state.inventory.find((entry) => entry.id === hero.equipment[key]) ?? null;
          return (
            <button className="hero-row" key={key} onClick={() => setSlot(key)} type="button">
              <span className="crest sm" style={{ ["--c" as string]: item ? "var(--gold)" : "var(--text-3)" }}>
                {key === "weapon" ? "⚔" : key === "armor" ? "⛨" : "◇"}
              </span>
              <span className="meta">
                <span className="tiny faint">{getEquipmentTypeName(key)}</span>
                <strong className="ellipsis">{item ? item.name : "Vazio"}</strong>
                {item ? <span className="tiny muted">{getEquipmentBonusLabel(item)}</span> : null}
              </span>
              <span className="chev">›</span>
            </button>
          );
        })}
      </section>

      <section className="card stack-sm">
        <strong>Consumíveis</strong>
        {consumables.length === 0 ? <p className="small muted">Nenhum item de uso disponível.</p> : null}
        {consumables.map(([id, amount]) => (
          <div className="row" key={id}>
            <div className="grow">
              <strong className="small">
                {CONSUMABLE_DEFINITIONS[id].name} ×{amount}
              </strong>
              <p className="tiny faint">{CONSUMABLE_DEFINITIONS[id].description}</p>
            </div>
            <button className="btn sm" onClick={() => useConsumable(id, heroId)} type="button">
              Usar
            </button>
          </div>
        ))}
      </section>

      <Sheet eyebrow={hero.name} onClose={() => setSlot(null)} open={slot !== null} title={slot ? getEquipmentTypeName(slot) : ""}>
        <div className="stack-sm">
          {slot && hero.equipment[slot] ? (
            <button
              className="btn danger block"
              onClick={() => {
                unequipItem(heroId, slot);
                setSlot(null);
              }}
              type="button"
            >
              Desequipar atual
            </button>
          ) : null}
          {candidates.length === 0 ? <Empty title="Nada deste tipo no arsenal" /> : null}
          {candidates.map(({ item, owner, analysis }) => (
            <div className="card flat stack-sm" key={item.id}>
              <div className="row between">
                <div className="grow">
                  <strong className="small">{item.name}</strong>
                  <p className="tiny muted">
                    <Stars count={item.rarity} /> {getEquipmentBonusLabel(item)}
                  </p>
                </div>
                <span className={`chip ${analysis.powerDelta > 0 ? "success" : analysis.powerDelta < 0 ? "danger" : ""}`}>
                  {analysis.powerDelta > 0 ? "+" : ""}
                  {analysis.powerDelta}
                </span>
              </div>
              <p className="tiny faint">
                {analysis.compatibility.badge}
                {owner && owner.id !== heroId ? ` · com ${owner.name}` : ""}
              </p>
              <button
                className="btn sm primary"
                disabled={!analysis.canEquip}
                onClick={() => {
                  equipItem(heroId, item.id);
                  setSlot(null);
                }}
                type="button"
              >
                {analysis.actionLabel}
              </button>
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

function GrowthTab({ heroId }: { heroId: string }) {
  const state = useGameStore((store) => store.state);
  const assignTrainingFocus = useGameStore((store) => store.assignTrainingFocus);
  const analyzeHero = useGameStore((store) => store.analyzeHero);
  const promoteHero = useGameStore((store) => store.promoteHero);
  const engraveHero = useGameStore((store) => store.engraveHero);
  const hero = state.heroes.find((entry) => entry.id === heroId);
  const training = getHeroTrainingSummary(state, heroId);
  const proficiency = getHeroProficiencySummary(state, heroId);
  const potential = getHeroPotentialReport(state, heroId);
  const promotion = getHeroPromotionPreview(state, heroId);
  const focuses = getTrainingFocusDefinitions();

  return (
    <div className="stack">
      {training ? (
        <section className="card stack-sm">
          <div className="row between">
            <strong>Treino</strong>
            <span className="chip">{training.statusLabel}</span>
          </div>
          <p className="tiny muted">{training.progressLabel}</p>
          <Bar max={training.xpForNextLevel ?? 1} size="thin" value={training.xpForNextLevel ? training.xpIntoLevel : 1} />
          <div className="grid-2">
            {focuses.map((focus) => (
              <button
                aria-pressed={training.focus === focus.focus}
                className="card flat"
                key={focus.focus}
                onClick={() => assignTrainingFocus(heroId, focus.focus as TrainingFocus)}
                style={training.focus === focus.focus ? { borderColor: "var(--gold)" } : undefined}
                type="button"
              >
                <strong className="small">{focus.label}</strong>
                {training.recommendedFocus === focus.focus ? <span className="chip arcane" style={{ marginLeft: 6 }}>ideal</span> : null}
                <p className="tiny faint">{focus.description}</p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {proficiency ? (
        <section className="card stack-sm">
          <strong>Proficiências</strong>
          {proficiency.discovered.length === 0 ? <p className="small muted">Treine para descobrir os talentos deste herói.</p> : null}
          {proficiency.discovered.map((entry) => (
            <Kv key={entry.key} label={entry.label}>
              <span className="small">{entry.rankLabel}</span>
            </Kv>
          ))}
          {proficiency.unlockedTechniques.map((technique) => (
            <span className="chip violet" key={technique.key} style={{ alignSelf: "flex-start" }}>
              {technique.name}
            </span>
          ))}
          {proficiency.potentialHint ? <p className="tiny faint">{proficiency.potentialHint}</p> : null}
        </section>
      ) : null}

      {potential ? (
        <section className="card stack-sm">
          <div className="row between">
            <strong>Potencial</strong>
            <span className="chip">{potential.analysisLevelLabel}</span>
          </div>
          <p className="small muted">{potential.summary}</p>
          {potential.revealedInsights.map((insight) => (
            <div key={insight.key}>
              <strong className="small">{insight.label}</strong>
              <p className="tiny muted">{insight.description}</p>
            </div>
          ))}
          {potential.lockedInsights.length ? <p className="tiny faint">{potential.lockedInsights.length} revelações ainda ocultas.</p> : null}
          <button className="btn sm" disabled={state.resources.gold < POTENTIAL_CONFIG.manualAnalysisGoldCost} onClick={() => analyzeHero(heroId)} type="button">
            Analisar · {POTENTIAL_CONFIG.manualAnalysisGoldCost} ouro
          </button>
        </section>
      ) : null}

      {promotion ? (
        <section className={`card stack-sm ${promotion.eligible ? "tone-gold" : ""}`}>
          <div className="row between">
            <strong>{promotion.title}</strong>
            {promotion.targetRarity ? <Stars count={promotion.targetRarity} /> : null}
          </div>
          <p className="small muted">{promotion.summary}</p>
          {promotion.requirements.map((requirement) => (
            <div className="kv" key={requirement.key}>
              <span>
                {requirement.status === "met" ? "✓ " : "· "}
                {requirement.label}
              </span>
              <strong className="small">
                {requirement.currentValue !== undefined ? `${requirement.currentValue}/${requirement.requiredValue}` : ""}
              </strong>
            </div>
          ))}
          {promotion.promotionAvailable ? (
            <button className="btn primary" disabled={!promotion.eligible} onClick={() => promoteHero(heroId)} type="button">
              Promover · {promotion.costLabel}
            </button>
          ) : (
            <p className="tiny faint">{promotion.systemNotice}</p>
          )}
        </section>
      ) : null}

      {hero ? (
        <section className="card stack-sm">
          <div className="row between">
            <strong>Gravação</strong>
            <span className="chip">{describeEngraving(hero)}</span>
          </div>
          {hero.rarity < ENGRAVING_CONFIG.minRarity ? (
            <p className="tiny faint">Libera em {ENGRAVING_CONFIG.minRarity}★. Grava um atributo com +{ENGRAVING_CONFIG.pctPerLevel * 100}% por nível (até {ENGRAVING_CONFIG.maxLevel}).</p>
          ) : (
            <>
              <p className="tiny muted">
                Marca um atributo com +{ENGRAVING_CONFIG.pctPerLevel * 100}% por nível. Gravar outro atributo recomeça do nível 1.
              </p>
              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                {(["hp", "atk", "def", "spd", "focus", "luck"] as const).map((stat) => {
                  const same = hero.engraving?.stat === stat;
                  const nextLevel = same ? hero.engraving!.level + 1 : 1;
                  const maxed = nextLevel > ENGRAVING_CONFIG.maxLevel;
                  const cost = getEngravingCost(Math.min(nextLevel, ENGRAVING_CONFIG.maxLevel));
                  return (
                    <button
                      className={`btn sm ${same ? "arcane" : ""}`}
                      disabled={maxed || state.resources.gold < cost.gold || state.echoFragments < cost.echoFragments}
                      key={stat}
                      onClick={() => engraveHero(heroId, stat)}
                      type="button"
                    >
                      {stat === "focus" ? "FOCO" : stat === "luck" ? "SORTE" : stat.toUpperCase()} {maxed ? "máx" : `· ${cost.gold}◈ ${cost.echoFragments}✧`}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
