"use client";

import { useState } from "react";
import {
  CONSUMABLE_DEFINITIONS,
  INFIRMARY_CONFIG,
  getHeroActiveInjuries,
  getHeroHp,
  getInfirmaryAttendant,
  getInfirmaryHealRate,
  getMinutesToFullHp,
  isHeroBusy,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { CLASS_LABEL, Crest, Empty, HpBar, ScreenHead, SectionTitle, Sheet } from "../ui";

export function InfirmaryScreen() {
  const state = useGameStore((store) => store.state);
  const assign = useGameStore((store) => store.assignInfirmaryAttendant);
  const useConsumable = useGameStore((store) => store.useConsumable);
  const { back, go } = useNav();
  const [picking, setPicking] = useState(false);

  const rate = getInfirmaryHealRate(state);
  const attendant = getInfirmaryAttendant(state);
  const potions = state.consumables.small_healing_potion ?? 0;
  const patients = state.heroes
    .map((hero) => ({ hero, hp: getHeroHp(state, hero), injuries: getHeroActiveInjuries(hero) }))
    .filter((entry) => entry.hp.current < entry.hp.max || entry.injuries.length > 0)
    .sort((a, b) => a.hp.current / a.hp.max - b.hp.current / b.hp.max);

  return (
    <div className="stack">
      <ScreenHead eyebrow="Sala da guilda" onBack={back} title="Enfermaria" />

      <section className="card tone-arcane stack-sm">
        <div className="row between">
          <strong>Recuperação</strong>
          <span className="chip arcane">{Math.round(rate.pctPerMinute * 1000) / 10}% HP/min</span>
        </div>
        <p className="small muted">{rate.label}.</p>
        <p className="tiny faint">
          Todos recuperam {INFIRMARY_CONFIG.passivePctPerTick * 100}% do HP máximo por minuto, até fora do jogo. Um responsável livre soma{" "}
          {INFIRMARY_CONFIG.attendantPctPerTick * 100}% ({INFIRMARY_CONFIG.healerAttendantPctPerTick * 100}% se for sacerdote). Quem está na formação ou em expedição
          não pode cuidar da sala.
        </p>
        <div className="hero-row" style={{ background: "transparent" }}>
          <Crest hero={attendant} size="sm" />
          <span className="meta">
            <span className="tiny faint">Responsável</span>
            <strong>{attendant ? attendant.name : "Ninguém"}</strong>
          </span>
          <button className="btn sm" onClick={() => setPicking(true)} type="button">
            {attendant ? "Trocar" : "Designar"}
          </button>
        </div>
      </section>

      <SectionTitle title={`Pacientes (${patients.length})`} aside={<span className="faint small">Poções: {potions}</span>} />
      {patients.length === 0 ? (
        <div className="card">
          <Empty title="Ninguém machucado">
            <p className="small">A equipe está inteira para a próxima subida.</p>
          </Empty>
        </div>
      ) : (
        <div className="stack-sm">
          {patients.map(({ hero, hp, injuries }) => (
            <div className="hero-row" key={hero.id}>
              <button className="row grow" onClick={() => go({ name: "hero", heroId: hero.id })} style={{ gap: 12, textAlign: "left" }} type="button">
                <Crest hero={hero} size="sm" />
                <span className="meta">
                  <strong>{hero.name}</strong>
                  <HpBar current={hp.current} max={hp.max} size="thin" />
                  <span className="tiny muted">
                    {hp.current}/{hp.max} HP{hp.current < hp.max ? ` · ~${getMinutesToFullHp(state, hero)} min` : ""}
                    {injuries.length ? ` · ${injuries.length} ferimento${injuries.length > 1 ? "s" : ""}` : ""}
                  </span>
                </span>
              </button>
              <button
                aria-label={`Usar poção em ${hero.name}`}
                className="btn sm"
                disabled={potions <= 0 || hp.current >= hp.max}
                onClick={() => useConsumable("small_healing_potion", hero.id)}
                type="button"
              >
                Poção
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="tiny faint center">
        {CONSUMABLE_DEFINITIONS.small_healing_potion?.description} Ferimentos se curam lutando ou com tratamento na ficha do herói.
      </p>

      <Sheet eyebrow="Enfermaria" onClose={() => setPicking(false)} open={picking} title="Escolher responsável">
        <div className="stack-sm">
          {attendant ? (
            <button
              className="btn danger block"
              onClick={() => {
                assign(null);
                setPicking(false);
              }}
              type="button"
            >
              Deixar sem responsável
            </button>
          ) : null}
          {[...state.heroes]
            .sort((a, b) => (a.classKey === "priest" ? -1 : 0) - (b.classKey === "priest" ? -1 : 0))
            .map((hero) => {
              const busy = isHeroBusy(state, hero.id);
              return (
                <button
                  aria-pressed={attendant?.id === hero.id}
                  className="hero-row"
                  key={hero.id}
                  onClick={() => {
                    assign(hero.id);
                    setPicking(false);
                  }}
                  type="button"
                >
                  <Crest hero={hero} size="sm" />
                  <span className="meta">
                    <strong>{hero.name}</strong>
                    <span className="tiny muted">
                      {CLASS_LABEL[hero.classKey] ?? hero.className}
                      {hero.classKey === "priest" ? " · cura dobrada" : ""}
                    </span>
                  </span>
                  {busy ? <span className="chip warning">Ocupado</span> : <span className="chip success">Livre</span>}
                </button>
              );
            })}
        </div>
      </Sheet>
    </div>
  );
}
