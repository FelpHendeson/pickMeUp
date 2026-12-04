"use client";

import { useState } from "react";
import {
  CONSUMABLE_DEFINITIONS,
  EQUIPMENT_SLOTS,
  analyzeEquipmentForHero,
  findEquipmentOwner,
  getEquipmentBonusLabel,
  getEquipmentTypeName,
  getEnhanceCost,
  getForgeMaxEnhance,
  type EquipmentItem,
  type EquipmentSlot,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Crest, Empty, ScreenHead, SectionTitle, Sheet, Stars } from "../ui";

type Filter = "all" | EquipmentSlot;

export function InventoryScreen() {
  const state = useGameStore((store) => store.state);
  const { back } = useNav();
  const [filter, setFilter] = useState<Filter>("all");
  const [item, setItem] = useState<EquipmentItem | null>(null);

  const items = [...state.inventory]
    .filter((entry) => filter === "all" || entry.type === filter)
    .sort((a, b) => b.rarity - a.rarity || b.bonusValue - a.bonusValue);
  const consumables = Object.entries(state.consumables).filter(([, amount]) => amount > 0);

  return (
    <div className="stack">
      <ScreenHead eyebrow="Sala da guilda" onBack={back} title="Arsenal" />

      <SectionTitle title="Consumíveis" />
      <section className="card stack-sm">
        {consumables.length === 0 ? <p className="small muted">Nenhum consumível. Eles caem na Torre e vêm de missões.</p> : null}
        {consumables.map(([id, amount]) => (
          <div className="kv" key={id}>
            <span>
              {CONSUMABLE_DEFINITIONS[id]?.name ?? id}
              <span className="tiny faint" style={{ display: "block" }}>
                {CONSUMABLE_DEFINITIONS[id]?.description}
              </span>
            </span>
            <strong>×{amount}</strong>
          </div>
        ))}
        {consumables.length ? <p className="tiny faint">Use poções pela ficha do herói ou pela enfermaria.</p> : null}
      </section>

      <SectionTitle title={`Equipamentos (${state.inventory.length})`} />
      <div className="seg" role="group">
        {(["all", ...EQUIPMENT_SLOTS] as Filter[]).map((id) => (
          <button aria-pressed={filter === id} key={id} onClick={() => setFilter(id)} type="button">
            {id === "all" ? "Todos" : getEquipmentTypeName(id)}
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <div className="card">
          <Empty title="Arsenal vazio">
            <p className="small">Equipamentos caem ao vencer andares da Torre.</p>
          </Empty>
        </div>
      ) : (
        <div className="stack-sm">
          {items.map((entry) => {
            const owner = findEquipmentOwner(state, entry.id);
            return (
              <button className="hero-row" key={entry.id} onClick={() => setItem(entry)} type="button">
                <span className="crest sm" style={{ ["--c" as string]: entry.rarity >= 3 ? "var(--gold)" : entry.rarity === 2 ? "var(--arcane)" : "var(--text-2)" }}>
                  {entry.type === "weapon" ? "⚔" : entry.type === "armor" ? "⛨" : "◇"}
                </span>
                <span className="meta">
                  <strong className="ellipsis">
                    {entry.name}
                    {entry.enhanceLevel ? <span style={{ color: "var(--gold)" }}> +{entry.enhanceLevel}</span> : null}
                  </strong>
                  <span className="tiny muted">
                    <Stars count={entry.rarity} /> {getEquipmentBonusLabel(entry)}
                  </span>
                </span>
                {owner ? <span className="chip gold">{owner.name.split(" ")[0]}</span> : <span className="chip">Livre</span>}
              </button>
            );
          })}
        </div>
      )}

      <EquipSheet item={item} onClose={() => setItem(null)} />
    </div>
  );
}

function EquipSheet({ item, onClose }: { item: EquipmentItem | null; onClose: () => void }) {
  const state = useGameStore((store) => store.state);
  const equipItem = useGameStore((store) => store.equipItem);
  const enhance = useGameStore((store) => store.enhanceEquipment);
  const { go } = useNav();
  if (!item) return null;
  const live = state.inventory.find((entry) => entry.id === item.id) ?? item;
  const forgeCap = getForgeMaxEnhance(state);
  const enhanceLevel = live.enhanceLevel ?? 0;
  const enhanceCost = getEnhanceCost(live);
  const owner = findEquipmentOwner(state, item.id);
  const rows = state.heroes
    .map((hero) => {
      const currentItem = state.inventory.find((entry) => entry.id === hero.equipment[item.type]) ?? null;
      return { hero, analysis: analyzeEquipmentForHero({ currentItem, hero, item, slot: item.type }) };
    })
    .sort((a, b) => b.analysis.powerDelta - a.analysis.powerDelta);

  return (
    <Sheet eyebrow={`${getEquipmentTypeName(live.type)} · ${getEquipmentBonusLabel(live)}`} onClose={onClose} open title={`${live.name}${enhanceLevel ? ` +${enhanceLevel}` : ""}`}>
      <div className="stack-sm">
        <div className="sys-window stack-sm">
          <span className="sys-title">[Forja]</span>
          {forgeCap === 0 ? (
            <>
              <p className="small muted">A Forja ainda não foi construída. Ela é um anexo do Arsenal, na Sala de Espera.</p>
              <button
                className="btn sm"
                onClick={() => {
                  onClose();
                  go({ name: "base" });
                }}
                type="button"
              >
                Ir para a Sala de Espera
              </button>
            </>
          ) : (
            <>
              <p className="small">
                Aprimoramento +{enhanceLevel}/{forgeCap}. Cada nível soma 15% ao bônus base.
              </p>
              <button
                className="btn sm arcane"
                disabled={
                  enhanceLevel >= forgeCap || state.resources.gold < enhanceCost.gold || state.resources.fragments < enhanceCost.fragments
                }
                onClick={() => enhance(live.id)}
                type="button"
              >
                {enhanceLevel >= forgeCap ? "Limite da Forja atual" : `Forjar +${enhanceLevel + 1} · ◈ ${enhanceCost.gold} · ${enhanceCost.fragments} fragmentos`}
              </button>
            </>
          )}
        </div>
        {owner ? <p className="small muted">Equipado em {owner.name}. Escolher outro herói transfere o item.</p> : null}
        {rows.length === 0 ? <Empty title="Nenhum herói" /> : null}
        {rows.map(({ hero, analysis }) => (
          <button
            className="hero-row"
            disabled={!analysis.canEquip}
            key={hero.id}
            onClick={() => {
              equipItem(hero.id, item.id);
              onClose();
            }}
            style={{ opacity: analysis.canEquip ? 1 : 0.5 }}
            type="button"
          >
            <Crest badge={hero.level} hero={hero} size="sm" />
            <span className="meta">
              <strong>{hero.name}</strong>
              <span className="tiny muted">{analysis.compatibility.badge}</span>
            </span>
            <span className={`chip ${analysis.powerDelta > 0 ? "success" : analysis.powerDelta < 0 ? "danger" : ""}`}>
              {analysis.powerDelta > 0 ? "+" : ""}
              {analysis.powerDelta}
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
