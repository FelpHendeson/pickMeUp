"use client";

import { useMemo, useState } from "react";
import {
  FACILITY_DEFINITIONS,
  RELIC_DEFINITIONS,
  getActiveWeeklyEvent,
  getClaimableMissionCount,
  getEarlyObjectiveTrack,
  getFacilityLevel,
  getFacilityUpgradeCost,
  getFormationHeroCount,
  getFormationPower,
  getHeroHp,
  getInfirmaryAttendant,
  getInfirmaryHealRate,
  getLobbyLivingReport,
  getRelicState,
  getRelicUpgradeCost,
  getUnequippedInventory,
  isExpeditionComplete,
  isRelicUnlocked,
  type FacilityId,
  type LobbyHeroCard,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { routeFromLegacyTab, useNav } from "../nav";
import { Sheet } from "../ui";
import { LOCATION_TO_ROOM, LobbyScene, type RoomId, type RoomView } from "../lobby/LobbyScene";

type RoomAction = { label: string; primary?: boolean; disabled?: boolean; onClick: () => void };

export function BaseScreen() {
  const state = useGameStore((store) => store.state);
  const upgradeFacility = useGameStore((store) => store.upgradeFacility);
  const { go, tabTo } = useNav();
  const [openRoom, setOpenRoom] = useState<RoomId | null>(null);
  const now = Date.now();

  const lobby = getLobbyLivingReport(state, now);
  const track = getEarlyObjectiveTrack(state);
  const weekly = getActiveWeeklyEvent();
  const formationCount = getFormationHeroCount(state);
  const readyExpeditions = state.activeExpeditions.filter((entry) => isExpeditionComplete(entry, now)).length;
  const claimable = getClaimableMissionCount(state);
  const unequipped = getUnequippedInventory(state).length;
  const attendant = getInfirmaryAttendant(state);
  const wounded = state.heroes.filter((hero) => {
    const hp = getHeroHp(state, hero);
    return hp.current < hp.max || hero.injuries.length > 0;
  }).length;
  const upgradeableRelics = RELIC_DEFINITIONS.filter((relic) => {
    const relicState = getRelicState(state, relic.id);
    return isRelicUnlocked(state, relic) && relicState.level < relic.maxLevel && state.echoFragments >= getRelicUpgradeCost(relic, relicState.level);
  }).length;
  const away = lobby.groups.flatMap((group) => group.heroes).filter((card) => card.onExpedition).length;

  const rooms = useMemo(() => {
    const byRoom: Record<RoomId, LobbyHeroCard[]> = { portal: [], barracks: [], infirmary: [], training: [], arsenal: [], hall: [], gate: [] };
    lobby.groups.forEach((group) => {
      group.heroes.forEach((card) => {
        byRoom[LOCATION_TO_ROOM[card.location] ?? "hall"].push(card);
      });
    });
    const views: Record<RoomId, RoomView> = {
      portal: {
        id: "portal",
        title: "Portal de Invocação",
        heroes: byRoom.portal,
        alert: state.initialSummon.commonRemaining > 0 || state.pendingRecruitmentChoice ? "!" : null,
        note: state.initialSummon.commonRemaining > 0 ? `${state.initialSummon.commonRemaining} convocações grátis` : undefined,
      },
      barracks: { id: "barracks", title: "Quartel", heroes: byRoom.barracks },
      infirmary: { id: "infirmary", title: "Enfermaria", level: getFacilityLevel(state, "infirmary"), heroes: byRoom.infirmary, alert: wounded ? String(wounded) : null },
      training: { id: "training", title: "Campo de Treino", level: getFacilityLevel(state, "trainingGround"), heroes: byRoom.training },
      arsenal: { id: "arsenal", title: "Arsenal", heroes: byRoom.arsenal, alert: unequipped || upgradeableRelics ? "!" : null },
      hall: { id: "hall", title: "Saguão", heroes: byRoom.hall, alert: claimable ? String(claimable) : null },
      gate: {
        id: "gate",
        title: "Portão da Masmorra",
        heroes: byRoom.gate,
        alert: readyExpeditions ? "!" : null,
        note: away ? `${away} em expedição` : `Andar ${Math.min(state.towerFloor, 40)}`,
      },
    };
    return views;
  }, [lobby, state, wounded, unequipped, upgradeableRelics, claimable, readyExpeditions, away]);

  const next = track.completedCount < track.totalCount ? track.nextObjective : null;

  const systemLog: string[] = [];
  if (state.heroes.length === 0) systemLog.push("A sala de espera está vazia. Use o Portal de Invocação.");
  if (readyExpeditions) systemLog.push(`${readyExpeditions} grupo(s) de expedição retornaram ao Portão.`);
  if (claimable) systemLog.push(`${claimable} recompensa(s) aguardam no Quadro de Missões.`);
  if (wounded) systemLog.push(`${wounded} herói(s) em recuperação na Enfermaria.`);
  if (state.pendingRecruitmentChoice) systemLog.push("Um contrato aguarda sua escolha no Portal.");
  if (upgradeableRelics) systemLog.push("Uma relíquia pode ser aprimorada no Arsenal.");
  systemLog.push(`Evento da semana: ${weekly.name}. ${weekly.effects.join(" · ")}.`);

  function heroesList(room: RoomView) {
    if (room.heroes.length === 0) return <p className="small faint">Ninguém aqui agora.</p>;
    return (
      <div className="stack-sm">
        {room.heroes.map((card) => (
          <button className="sys-row" key={card.heroId} onClick={() => go({ name: "hero", heroId: card.heroId })} type="button">
            <strong>{card.heroName}</strong>
            <span className="tiny muted">
              {card.onExpedition ? "Em expedição" : card.activityLabel}
              {card.inFormation ? " · Grupo de ataque" : ""}
            </span>
          </button>
        ))}
      </div>
    );
  }

  function facilityBlock(id: FacilityId) {
    const definition = FACILITY_DEFINITIONS[id];
    const level = getFacilityLevel(state, id);
    const cost = getFacilityUpgradeCost(state, id);
    return (
      <div className="sys-box stack-sm">
        <span className="tiny faint">
          Nível {level}/{definition.maxLevel}
        </span>
        <p className="small">{definition.levels[Math.max(0, level - 1)]?.effect}</p>
        {cost ? (
          <>
            <p className="tiny muted">Próximo nível: {definition.levels[level]?.effect}</p>
            <button
              className="btn sm arcane"
              disabled={state.resources.crystals < cost.crystals || state.resources.gold < cost.gold}
              onClick={() => upgradeFacility(id)}
              type="button"
            >
              Ampliar · ◆ {cost.crystals} · ◈ {cost.gold}
            </button>
          </>
        ) : (
          <p className="tiny faint">Nível máximo.</p>
        )}
      </div>
    );
  }

  function roomContent(id: RoomId): { text: string; body?: React.ReactNode; actions: RoomAction[] } {
    const room = rooms[id];
    switch (id) {
      case "portal":
        return {
          text: "O círculo responde ao chamado do Mestre. Heróis únicos atendem; nenhum se repete.",
          actions: [{ label: "Invocar heróis", primary: true, onClick: () => tabTo("portal") }],
          body: heroesList(room),
        };
      case "barracks":
        return {
          text: `${state.heroes.length} heróis vivem na guilda. Grupo de ataque: ${formationCount}/5, poder ${getFormationPower(state)}.`,
          actions: [{ label: "Organizar heróis e grupo", primary: true, onClick: () => tabTo("heroes") }],
          body: heroesList(room),
        };
      case "infirmary": {
        const rate = getInfirmaryHealRate(state);
        return {
          text: `${rate.label}. Ritmo atual: ${Math.round(rate.pctPerMinute * 1000) / 10}% do HP por minuto.${attendant ? "" : " Designe um responsável para acelerar."}`,
          actions: [{ label: "Entrar na Enfermaria", primary: true, onClick: () => go({ name: "infirmary" }) }],
          body: (
            <>
              {facilityBlock("infirmary")}
              {heroesList(room)}
            </>
          ),
        };
      }
      case "training":
        return {
          text: "Os heróis treinam sozinhos, mesmo com o Mestre ausente. O foco de cada um define o que desenvolvem.",
          actions: [{ label: "Definir focos de treino", primary: true, onClick: () => go({ name: "training" }) }],
          body: (
            <>
              {facilityBlock("trainingGround")}
              {heroesList(room)}
            </>
          ),
        };
      case "arsenal":
        return {
          text: `Itens no depósito: ${state.inventory.length}${unequipped ? ` (${unequipped} sem dono)` : ""}. Fragmentos de eco: ${state.echoFragments}.`,
          actions: [
            { label: "Abrir depósito de armas", primary: true, onClick: () => go({ name: "inventory" }) },
            { label: "Relicário", onClick: () => go({ name: "relics" }) },
          ],
          body: heroesList(room),
        };
      case "hall":
        return {
          text: claimable ? `${claimable} recompensa(s) prontas no Quadro de Missões.` : "Quadro de missões, mural de registros e a conversa da guilda.",
          actions: [
            { label: "Quadro de Missões", primary: true, onClick: () => go({ name: "missions" }) },
            { label: "Biblioteca", onClick: () => go({ name: "library" }) },
          ],
          body: heroesList(room),
        };
      case "gate":
        return {
          text: `A Masmorra espera no andar ${Math.min(state.towerFloor, 40)}. ${state.activeExpeditions.length ? `${state.activeExpeditions.length} expedição(ões) em campo.` : "Nenhuma expedição em campo."}`,
          actions: [
            { label: formationCount ? "Enviar grupo à Masmorra" : "Montar grupo de ataque", primary: true, onClick: () => (formationCount ? tabTo("tower") : tabTo("heroes")) },
            { label: readyExpeditions ? "Receber expedições" : "Expedições", onClick: () => go({ name: "expeditions" }) },
          ],
          body: heroesList(room),
        };
    }
  }

  const content = openRoom ? roomContent(openRoom) : null;

  return (
    <div className="stack">
      <header className="master-bar">
        <div>
          <span className="eyebrow">Mestre da Guilda</span>
          <h1>Sala de Espera</h1>
        </div>
        <div className="master-stats">
          <span>Nv {state.accountLevel}</span>
          <span>{state.heroes.length} heróis</span>
        </div>
      </header>

      {next ? (
        <button className="sys-window quest" onClick={() => (next.targetTab ? go(routeFromLegacyTab(next.targetTab)) : undefined)} type="button">
          <span className="sys-title">[Missão principal {track.completedCount + 1}/{track.totalCount}]</span>
          <strong>{next.title}</strong>
          <span className="small muted">{next.hint}</span>
        </button>
      ) : null}

      <LobbyScene onHero={(heroId) => go({ name: "hero", heroId })} onOpenRoom={setOpenRoom} rooms={rooms} />

      <section className="sys-window">
        <span className="sys-title">[Registro do Sistema]</span>
        <ul className="sys-log">
          {systemLog.map((line) => (
            <li key={line}>[{line}]</li>
          ))}
        </ul>
        <p className="tiny faint">{lobby.ambiance}</p>
      </section>

      <Sheet eyebrow="Instalação" onClose={() => setOpenRoom(null)} open={Boolean(openRoom)} system title={openRoom ? `${rooms[openRoom].title}${rooms[openRoom].level ? ` Lv.${rooms[openRoom].level}` : ""}` : ""}>
        {content ? (
          <div className="stack">
            <p className="small">{content.text}</p>
            {content.body}
            <div className="stack-sm">
              {content.actions.map((action) => (
                <button
                  className={`btn block ${action.primary ? "primary" : ""}`}
                  disabled={action.disabled}
                  key={action.label}
                  onClick={() => {
                    setOpenRoom(null);
                    action.onClick();
                  }}
                  type="button"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
