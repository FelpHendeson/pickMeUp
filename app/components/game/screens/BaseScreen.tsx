"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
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
  getViceMaster,
  isExpeditionComplete,
  isFacilityAvailable,
  isRelicUnlocked,
  type FacilityId,
  type LobbyHeroCard,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { routeFromLegacyTab, useNav } from "../nav";
import { Sheet } from "../ui";
import { LOCATION_TO_ROOM, LobbyScene, type RoomId, type RoomView } from "../lobby/LobbyScene";

// three.js só carrega na aba da Guilda, e nunca no servidor.
const Lobby3D = dynamic(() => import("../lobby/Lobby3D"), {
  ssr: false,
  loading: () => <div className="lobby3d lobby3d-loading">[Carregando a sala de espera…]</div>,
});

function useWebGL(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setOk(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setOk(false);
    }
  }, []);
  return ok;
}

type RoomAction = { label: string; primary?: boolean; disabled?: boolean; onClick: () => void };

export function BaseScreen() {
  const state = useGameStore((store) => store.state);
  const upgradeFacility = useGameStore((store) => store.upgradeFacility);
  const assignViceMaster = useGameStore((store) => store.assignViceMaster);
  const [pickingVice, setPickingVice] = useState(false);
  const { go, tabTo } = useNav();
  const [openRoom, setOpenRoom] = useState<RoomId | null>(null);
  const webgl = useWebGL();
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
  const viceMaster = getViceMaster(state);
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
        title: "Altares",
        heroes: byRoom.portal,
        alert: state.initialSummon.commonRemaining > 0 || state.pendingRecruitmentChoice ? "!" : null,
        note: state.initialSummon.commonRemaining > 0 ? `${state.initialSummon.commonRemaining} convocações grátis` : undefined,
      },
      barracks: { id: "barracks", title: "Quartel", heroes: byRoom.barracks },
      infirmary: { id: "infirmary", title: "Enfermaria", level: getFacilityLevel(state, "infirmary"), heroes: byRoom.infirmary, alert: wounded ? String(wounded) : null },
      training: { id: "training", title: "Campo de Treino", level: getFacilityLevel(state, "trainingGround"), heroes: byRoom.training },
      arsenal: { id: "arsenal", title: getFacilityLevel(state, "forge") ? `Arsenal · Forja ${getFacilityLevel(state, "forge")}` : "Arsenal", heroes: byRoom.arsenal, alert: unequipped || upgradeableRelics ? "!" : null },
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
  if (!viceMaster && state.heroes.length >= 3) systemLog.push("Nenhum Vice-Mestre nomeado. Nomeie um herói no Saguão.");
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
    const available = isFacilityAvailable(state, id);
    return (
      <div className="sys-box stack-sm">
        <span className="tiny faint">
          {definition.name} · {level === 0 ? "não construída" : `nível ${level}/${definition.maxLevel}`}
        </span>
        {level > 0 ? <p className="small">{definition.levels[level - 1]?.effect}</p> : null}
        {!available ? (
          <p className="tiny muted">🔒 {definition.requirement}</p>
        ) : cost ? (
          <>
            <p className="tiny muted">
              {level === 0 ? "Ao construir" : "Próximo nível"}: {definition.levels[level]?.effect}
            </p>
            <button
              className="btn sm arcane"
              disabled={state.resources.crystals < cost.crystals || state.resources.gold < cost.gold}
              onClick={() => upgradeFacility(id)}
              type="button"
            >
              {level === 0 ? "Construir" : "Ampliar"} · ◆ {cost.crystals} · ◈ {cost.gold}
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
          text: "O Altar do Ouro e o Altar de Cristais respondem ao chamado do Mestre; nenhum herói se repete. O Altar da Moeda troca ouro por cristais.",
          actions: [
            { label: "Ir aos altares", primary: true, onClick: () => tabTo("portal") },
            { label: state.towerFloor >= 11 ? "Câmara de Síntese" : "Câmara de Síntese · andar 10", onClick: () => go({ name: "synthesis" }) },
          ],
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
            { label: getFacilityLevel(state, "forge") ? "Depósito e Forja" : "Abrir depósito de armas", primary: true, onClick: () => go({ name: "inventory" }) },
            { label: "Relicário", onClick: () => go({ name: "relics" }) },
          ],
          body: (
            <>
              {facilityBlock("forge")}
              {heroesList(room)}
            </>
          ),
        };
      case "hall":
        return {
          text: claimable ? `${claimable} recompensa(s) prontas no Quadro de Missões.` : "Quadro de missões, mural de registros e a conversa da guilda.",
          actions: [
            { label: "Quadro de Missões", primary: true, onClick: () => go({ name: "missions" }) },
            { label: "Biblioteca", onClick: () => go({ name: "library" }) },
          ],
          body: (
            <>
              {facilityBlock("restaurant")}
              <div className="sys-box stack-sm">
                <span className="tiny faint">Vice-Mestre</span>
                <p className="small">
                  {viceMaster
                    ? `${viceMaster.name} cuida da sala de espera quando você está fora: recebe as expedições que voltam e prepara um relatório.`
                    : "Ninguém administra a sala na sua ausência. Nomeie um herói para receber as expedições e relatar o que aconteceu."}
                </p>
                <button
                  className="btn sm arcane"
                  onClick={() => {
                    setOpenRoom(null);
                    setPickingVice(true);
                  }}
                  type="button"
                >
                  {viceMaster ? "Trocar Vice-Mestre" : "Nomear Vice-Mestre"}
                </button>
              </div>
              {heroesList(room)}
            </>
          ),
        };
      case "gate":
        return {
          text: `A Masmorra espera no andar ${Math.min(state.towerFloor, 40)}. ${state.activeExpeditions.length ? `${state.activeExpeditions.length} expedição(ões) em campo.` : "Nenhuma expedição em campo."}`,
          actions: [
            { label: formationCount ? "Enviar grupo à Masmorra" : "Montar grupo de ataque", primary: true, onClick: () => (formationCount ? tabTo("tower") : tabTo("heroes")) },
            { label: state.towerFloor >= 6 ? "Portal Diário" : "Portal Diário · andar 5", onClick: () => go({ name: "dailyPortal" }) },
            { label: readyExpeditions ? "Receber exploração" : "Portais de Exploração", onClick: () => go({ name: "expeditions" }) },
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

      {webgl === false ? (
        <LobbyScene onHero={(heroId) => go({ name: "hero", heroId })} onOpenRoom={setOpenRoom} rooms={rooms} viceMasterId={viceMaster?.id ?? null} />
      ) : webgl ? (
        <Lobby3D onHero={(heroId) => go({ name: "hero", heroId })} onOpenRoom={setOpenRoom} rooms={rooms} viceMasterId={viceMaster?.id ?? null} />
      ) : (
        <div className="lobby3d lobby3d-loading">[Carregando a sala de espera…]</div>
      )}

      <section className="sys-window">
        <span className="sys-title">[Registro do Sistema]</span>
        <ul className="sys-log">
          {systemLog.map((line) => (
            <li key={line}>[{line}]</li>
          ))}
        </ul>
        <p className="tiny faint">{lobby.ambiance}</p>
      </section>

      <Sheet eyebrow="Saguão" onClose={() => setPickingVice(false)} open={pickingVice} system title="Nomear Vice-Mestre">
        <div className="stack-sm">
          {viceMaster ? (
            <button
              className="btn danger block"
              onClick={() => {
                assignViceMaster(null);
                setPickingVice(false);
              }}
              type="button"
            >
              Dispensar {viceMaster.name}
            </button>
          ) : null}
          {state.heroes.map((hero) => (
            <button
              className="sys-row"
              key={hero.id}
              onClick={() => {
                assignViceMaster(hero.id);
                setPickingVice(false);
              }}
              type="button"
            >
              <strong>
                {hero.name} {viceMaster?.id === hero.id ? "♛" : ""}
              </strong>
              <span className="tiny muted">
                {hero.className} · nv {hero.level}
              </span>
            </button>
          ))}
        </div>
      </Sheet>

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
