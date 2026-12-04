"use client";

import { useState } from "react";
import {
  CONSUMABLE_DEFINITIONS,
  EQUIPMENT_SLOTS,
  analyzeEquipmentForHero,
  findEquipmentOwner,
  getEquipmentBonusLabel,
  getEquipmentTypeName,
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
                  <strong className="ellipsis">{entry.name}</strong>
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
  if (!item) return null;
  const owner = findEquipmentOwner(state, item.id);
  const rows = state.heroes
    .map((hero) => {
      const currentItem = state.inventory.find((entry) => entry.id === hero.equipment[item.type]) ?? null;
      return { hero, analysis: analyzeEquipmentForHero({ currentItem, hero, item, slot: item.type }) };
    })
    .sort((a, b) => b.analysis.powerDelta - a.analysis.powerDelta);

  return (
    <Sheet eyebrow={`${getEquipmentTypeName(item.type)} · ${getEquipmentBonusLabel(item)}`} onClose={onClose} open title={item.name}>
      <div className="stack-sm">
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
