"use client";

import { useMemo, useState } from "react";
import {
  GAME_CONFIG,
  getFormationHeroes,
  getFormationPower,
  getHeroHp,
  getHeroMoraleState,
  getHeroPowerWithEquipment,
  getTeamPresetPower,
  getTeamPresets,
  hasHeroInjuries,
  isHeroInFormation,
  isHeroOnExpedition,
  type GameState,
  type Hero,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { CLASS_LABEL, Crest, Empty, HpBar, ScreenHead, SectionTitle, Stars } from "../ui";

type Filter = "all" | "ready" | "hurt";

export function heroStatusChips(state: GameState, hero: Hero) {
  const chips: Array<{ label: string; tone: string }> = [];
  if (isHeroInFormation(state, hero.id)) chips.push({ label: "Formação", tone: "gold" });
  if (isHeroOnExpedition(state, hero.id)) chips.push({ label: "Expedição", tone: "arcane" });
  if (hasHeroInjuries(hero)) chips.push({ label: "Ferido", tone: "danger" });
  const morale = getHeroMoraleState(hero);
  if (morale.tone === "shaken" || morale.tone === "collapse") chips.push({ label: morale.label, tone: "warning" });
  if (state.infirmary?.attendantHeroId === hero.id) chips.push({ label: "Enfermaria", tone: "success" });
  if (state.viceMaster?.heroId === hero.id) chips.push({ label: "♛ Vice-Mestre", tone: "violet" });
  return chips;
}

export function HeroesScreen() {
  const state = useGameStore((store) => store.state);
  const addHeroToFormation = useGameStore((store) => store.addHeroToFormation);
  const removeHeroFromFormation = useGameStore((store) => store.removeHeroFromFormation);
  const savePreset = useGameStore((store) => store.saveTowerPresetFromFormation);
  const applyPreset = useGameStore((store) => store.applyTowerPresetToFormation);
  const { go, tabTo } = useNav();
  const [filter, setFilter] = useState<Filter>("all");

  const formation = getFormationHeroes(state);
  const power = getFormationPower(state);
  const presets = getTeamPresets(state, "tower");

  const heroes = useMemo(() => {
    const list = [...state.heroes].sort((a, b) => {
      const fa = isHeroInFormation(state, a.id) ? 1 : 0;
      const fb = isHeroInFormation(state, b.id) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return getHeroPowerWithEquipment(state, b) - getHeroPowerWithEquipment(state, a);
    });
    if (filter === "ready") return list.filter((hero) => !isHeroOnExpedition(state, hero.id) && !hasHeroInjuries(hero));
    if (filter === "hurt") return list.filter((hero) => {
      const hp = getHeroHp(state, hero);
      return hasHeroInjuries(hero) || hp.current < hp.max;
    });
    return list;
  }, [state, filter]);

  if (state.heroes.length === 0) {
    return (
      <div className="stack">
        <ScreenHead eyebrow="Quartel" title="Heróis" />
        <div className="card">
          <Empty title="Nenhum herói ainda">
            <p className="small">Use o Portal para convocar seus primeiros heróis.</p>
            <button className="btn primary" onClick={() => tabTo("portal")} style={{ marginTop: 12 }} type="button">
              Abrir o Portal
            </button>
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <ScreenHead aside={<span className="chip gold">Poder {power}</span>} eyebrow="Quartel" title="Heróis" />

      <section className="card stack-sm">
        <div className="row between">
          <strong>Formação da Torre</strong>
          <span className="faint small">frente: 2 · retaguarda: 3</span>
        </div>
        <div className="formation">
          {formation.map((hero, index) => (
            <button
              aria-label={hero ? `Remover ${hero.name} da formação` : `Posição ${index + 1} vazia`}
              className="slot"
              disabled={!hero}
              key={index}
              onClick={() => hero && removeHeroFromFormation(hero.id)}
              type="button"
            >
              <Crest badge={hero ? hero.level : undefined} hero={hero} />
              <span className="slot-label">{hero ? hero.name.split(" ")[0] : index < GAME_CONFIG.frontSlots ? "Frente" : "Trás"}</span>
            </button>
          ))}
        </div>
        <p className="tiny faint">Toque num herói da formação para removê-lo. Toque em “+” na lista para escalar.</p>
        <div className="scroll-x">
          {presets.map((preset, index) => {
            const filled = preset.heroIds.filter(Boolean).length;
            return (
              <div className="card flat" key={preset.id} style={{ width: 168, padding: 10 }}>
                <div className="row between">
                  <strong className="small">{preset.name}</strong>
                  <span className="tiny faint">{filled ? `P ${getTeamPresetPower(state, "tower", index)}` : "vazio"}</span>
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn sm grow" onClick={() => savePreset(index)} type="button">
                    Salvar
                  </button>
                  <button className="btn sm grow" disabled={!filled} onClick={() => applyPreset(index)} type="button">
                    Usar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SectionTitle title={`Elenco (${state.heroes.length})`} />
      <div className="seg" role="group">
        {(
          [
            ["all", "Todos"],
            ["ready", "Disponíveis"],
            ["hurt", "Machucados"],
          ] as const
        ).map(([id, label]) => (
          <button aria-pressed={filter === id} key={id} onClick={() => setFilter(id)} type="button">
            {label}
          </button>
        ))}
      </div>

      <div className="stack-sm">
        {heroes.map((hero) => {
          const hp = getHeroHp(state, hero);
          const inFormation = isHeroInFormation(state, hero.id);
          return (
            <div className="hero-row" key={hero.id}>
              <button className="row grow" onClick={() => go({ name: "hero", heroId: hero.id })} style={{ textAlign: "left", gap: 12 }} type="button">
                <Crest badge={hero.level} hero={hero} />
                <span className="meta">
                  <span className="row" style={{ gap: 6 }}>
                    <strong className="ellipsis">{hero.name}</strong>
                    <Stars count={hero.rarity} />
                  </span>
                  <span className="tiny muted">
                    {CLASS_LABEL[hero.classKey] ?? hero.className} · poder {getHeroPowerWithEquipment(state, hero)}
                  </span>
                  <HpBar current={hp.current} max={hp.max} size="thin" />
                  <span className="row wrap" style={{ gap: 4 }}>
                    {heroStatusChips(state, hero).map((chip) => (
                      <span className={`chip ${chip.tone}`} key={chip.label}>
                        {chip.label}
                      </span>
                    ))}
                  </span>
                </span>
              </button>
              <button
                aria-label={inFormation ? `Tirar ${hero.name} da formação` : `Colocar ${hero.name} na formação`}
                className="icon-btn"
                onClick={() => (inFormation ? removeHeroFromFormation(hero.id) : addHeroToFormation(hero.id))}
                style={inFormation ? { color: "var(--gold)" } : undefined}
                type="button"
              >
                {inFormation ? "−" : "+"}
              </button>
            </div>
          );
        })}
        {heroes.length === 0 ? <Empty title="Ninguém neste filtro" /> : null}
      </div>
    </div>
  );
}
