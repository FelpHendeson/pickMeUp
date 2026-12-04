"use client";

import {
  RELIC_DEFINITIONS,
  getActiveWeeklyEvent,
  getClaimableMissionCount,
  getEarlyObjectiveTrack,
  getFormationHeroCount,
  getFormationPower,
  getHeroHp,
  getInfirmaryAttendant,
  getLobbyLivingReport,
  getRelicState,
  getRelicUpgradeCost,
  getUnequippedInventory,
  isExpeditionComplete,
  isRelicUnlocked,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { routeFromLegacyTab, useNav, type Route } from "../nav";
import { Bar, Crest, SectionTitle } from "../ui";

type Room = {
  id: string;
  title: string;
  glyph: string;
  color: string;
  status: string;
  alert?: { label: string; tone: string };
  route: Route | { tab: "portal" | "heroes" };
};

export function BaseScreen() {
  const state = useGameStore((store) => store.state);
  const { go, tabTo } = useNav();
  const now = Date.now();

  const weekly = getActiveWeeklyEvent();
  const track = getEarlyObjectiveTrack(state);
  const lobby = getLobbyLivingReport(state, now);
  const formationCount = getFormationHeroCount(state);
  const power = getFormationPower(state);

  const wounded = state.heroes.filter((hero) => {
    const hp = getHeroHp(state, hero);
    return hp.current < hp.max || hero.injuries.length > 0;
  });
  const attendant = getInfirmaryAttendant(state);
  const readyExpeditions = state.activeExpeditions.filter((entry) => isExpeditionComplete(entry, now)).length;
  const claimable = getClaimableMissionCount(state);
  const unequipped = getUnequippedInventory(state).length;
  const upgradeableRelics = RELIC_DEFINITIONS.filter((relic) => {
    const relicState = getRelicState(state, relic.id);
    return isRelicUnlocked(state, relic) && relicState.level < relic.maxLevel && state.echoFragments >= getRelicUpgradeCost(relic, relicState.level);
  }).length;
  const portalLeft = state.initialSummon.commonRemaining + (state.pendingRecruitmentChoice ? 1 : 0);

  const rooms: Room[] = [
    {
      id: "portal",
      title: "Portal",
      glyph: "✺",
      color: "var(--violet)",
      status: state.initialSummon.commonRemaining > 0 ? `${state.initialSummon.commonRemaining} convocações grátis` : "Invocar e recrutar",
      alert: portalLeft > 0 ? { label: String(portalLeft), tone: "violet" } : undefined,
      route: { tab: "portal" },
    },
    {
      id: "barracks",
      title: "Quartel",
      glyph: "♟",
      color: "var(--gold)",
      status: `${state.heroes.length} heróis · ${formationCount}/5 na formação`,
      route: { tab: "heroes" },
    },
    {
      id: "infirmary",
      title: "Enfermaria",
      glyph: "✚",
      color: "var(--success)",
      status: wounded.length ? `${wounded.length} em recuperação${attendant ? ` · ${attendant.name}` : ""}` : attendant ? `${attendant.name} de plantão` : "Todos de pé",
      alert: wounded.length ? { label: String(wounded.length), tone: "danger" } : undefined,
      route: { name: "infirmary" },
    },
    {
      id: "training",
      title: "Campo de Treino",
      glyph: "⚔",
      color: "var(--ember)",
      status: `${lobby.summary.training} treinando`,
      route: { name: "training" },
    },
    {
      id: "expeditions",
      title: "Expedições",
      glyph: "☽",
      color: "var(--arcane)",
      status: state.activeExpeditions.length ? `${state.activeExpeditions.length} em campo` : "Nenhuma em andamento",
      alert: readyExpeditions ? { label: `${readyExpeditions} pronta${readyExpeditions > 1 ? "s" : ""}`, tone: "arcane" } : undefined,
      route: { name: "expeditions" },
    },
    {
      id: "arsenal",
      title: "Arsenal",
      glyph: "⛨",
      color: "var(--c-guardian)",
      status: unequipped ? `${unequipped} itens sem dono` : "Equipamentos e poções",
      route: { name: "inventory" },
    },
    {
      id: "board",
      title: "Quadro de Missões",
      glyph: "✉",
      color: "var(--warning)",
      status: claimable ? "Recompensas para coletar" : "Diárias e conquistas",
      alert: claimable ? { label: String(claimable), tone: "gold" } : undefined,
      route: { name: "missions" },
    },
    {
      id: "reliquary",
      title: "Relicário",
      glyph: "✧",
      color: "var(--c-rogue)",
      status: `${state.echoFragments} fragmentos de eco`,
      alert: upgradeableRelics ? { label: "Melhorar", tone: "violet" } : undefined,
      route: { name: "relics" },
    },
  ];

  const next = track.completedCount < track.totalCount ? track.nextObjective : null;
  const firstAttention = lobby.attention[0];

  function openRoom(room: Room) {
    if ("tab" in room.route) tabTo(room.route.tab);
    else go(room.route);
  }

  return (
    <div className="stack">
      <header className="screen-head">
        <div>
          <span className="eyebrow">Salão da Guilda</span>
          <h1>Ascensão dos Ecos</h1>
        </div>
        <span className="chip gold">Conta nv {state.accountLevel}</span>
      </header>

      {state.heroes.length === 0 ? (
        <section className="card hero-card stack">
          <span className="eyebrow">Primeiro passo</span>
          <h3 style={{ fontSize: 22 }}>A guilda está vazia</h3>
          <p className="muted">O portal guarda cinco convocações gratuitas e um pacto especial. Chame seus primeiros heróis.</p>
          <button className="btn primary lg block" onClick={() => tabTo("portal")} type="button">
            Abrir o Portal
          </button>
        </section>
      ) : next ? (
        <section className="card hero-card stack">
          <div className="row between">
            <span className="eyebrow">Próximo objetivo</span>
            <span className="chip">
              {track.completedCount}/{track.totalCount}
            </span>
          </div>
          <h3 style={{ fontSize: 20 }}>{next.title}</h3>
          <p className="muted small">{next.hint}</p>
          <Bar max={track.totalCount} tone="gold" value={track.completedCount} />
          {next.targetTab ? (
            <button className="btn primary block" onClick={() => go(routeFromLegacyTab(next.targetTab))} type="button">
              {next.actionLabel ?? "Ir"}
            </button>
          ) : null}
        </section>
      ) : (
        <section className="card hero-card stack">
          <span className="eyebrow">Prontidão</span>
          <div className="row between">
            <div>
              <h3 style={{ fontSize: 20 }}>Andar {state.towerFloor}</h3>
              <p className="muted small">
                Formação {formationCount}/5 · poder {power}
              </p>
            </div>
            <button className="btn primary" onClick={() => tabTo("tower")} type="button">
              Subir
            </button>
          </div>
        </section>
      )}

      <section className={`card tone-${weekly.tone === "danger" ? "danger" : "arcane"}`}>
        <div className="row between">
          <span className="eyebrow">Evento da semana</span>
          <span className="chip">sem. {weekly.weekNumber}</span>
        </div>
        <h3 style={{ marginTop: 4 }}>{weekly.name}</h3>
        <p className="small muted" style={{ marginTop: 4 }}>
          {weekly.effects.join(" · ")}
        </p>
      </section>

      <SectionTitle title="Salas" />
      <div className="rooms">
        {rooms.map((room) => (
          <button className="room" data-glyph={room.glyph} key={room.id} onClick={() => openRoom(room)} style={{ ["--room" as string]: room.color }} type="button">
            {room.alert ? <span className={`chip ${room.alert.tone} room-alert`}>{room.alert.label}</span> : null}
            <span aria-hidden="true" className="room-icon">
              {room.glyph}
            </span>
            <div>
              <h3>{room.title}</h3>
              <p className="room-status">{room.status}</p>
            </div>
          </button>
        ))}
        <button className="room" data-glyph="☰" onClick={() => go({ name: "library" })} style={{ ["--room" as string]: "var(--text-2)" }} type="button">
          <span aria-hidden="true" className="room-icon">
            ☰
          </span>
          <div>
            <h3>Biblioteca</h3>
            <p className="room-status">Bestiário e registros</p>
          </div>
        </button>
      </div>

      {state.heroes.length > 0 ? (
        <>
          <SectionTitle title="Pela guilda" aside={<span className="faint small">{lobby.summary.total} heróis</span>} />
          {firstAttention ? (
            <button className="notice warning" onClick={() => go({ name: "hero", heroId: firstAttention.heroId })} style={{ textAlign: "left" }} type="button">
              <span aria-hidden="true">!</span>
              <span className="grow">
                <strong>{firstAttention.heroName}</strong> <span className="muted">— {firstAttention.reason}</span>
              </span>
            </button>
          ) : null}
          <div className="stack-sm">
            {lobby.groups
              .flatMap((group) => group.heroes)
              .slice(0, 6)
              .map((card) => (
                <button className="hero-row" key={card.heroId} onClick={() => go({ name: "hero", heroId: card.heroId })} type="button">
                  <Crest classKey={card.classKey} name={card.heroName} size="sm" />
                  <span className="meta">
                    <strong>{card.heroName}</strong>
                    <span className="small muted ellipsis">
                      {card.locationLabel} · {card.activityLabel}
                    </span>
                  </span>
                  {card.inFormation ? <span className="chip gold">Formação</span> : card.onExpedition ? <span className="chip arcane">Expedição</span> : null}
                </button>
              ))}
          </div>
          <p className="faint small center">{lobby.ambiance}</p>
        </>
      ) : null}
    </div>
  );
}
