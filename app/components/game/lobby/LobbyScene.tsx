"use client";

import type { ReactNode } from "react";
import type { LobbyHeroCard } from "@/src/game";
import { HeroFigure, type FigureMood } from "./HeroFigure";

export type RoomId = "portal" | "barracks" | "infirmary" | "training" | "arsenal" | "hall" | "gate";

export type RoomView = {
  id: RoomId;
  title: string;
  level?: number;
  alert?: string | null;
  heroes: LobbyHeroCard[];
  note?: string;
};

/** Onde cada local da rotina do Lobby aparece no prédio. */
export const LOCATION_TO_ROOM: Record<string, RoomId> = {
  summonPortal: "portal",
  barracks: "barracks",
  restingQuarters: "barracks",
  infirmary: "infirmary",
  trainingGround: "training",
  workshop: "arsenal",
  missionBoard: "hall",
  square: "hall",
  expeditionGate: "gate",
};

function moodOf(card: LobbyHeroCard): FigureMood {
  if (card.onExpedition) return "away";
  if (card.location === "infirmary") return "heal";
  if (card.injured || card.lowHp) return "hurt";
  if (card.activity === "training") return "train";
  if (card.activity === "resting") return "rest";
  return "idle";
}

const PROPS: Record<RoomId, ReactNode> = {
  portal: (
    <svg className="prop prop-portal" viewBox="0 0 200 60" aria-hidden="true">
      <ellipse cx="100" cy="48" fill="none" rx="70" ry="10" stroke="currentColor" strokeWidth="2" />
      <ellipse cx="100" cy="48" fill="none" rx="52" ry="7" stroke="currentColor" strokeDasharray="4 6" strokeWidth="1.5" />
      <path d="M100 6 L100 40 M86 20 L114 20" stroke="currentColor" strokeWidth="1" opacity=".5" />
    </svg>
  ),
  barracks: (
    <svg className="prop" viewBox="0 0 200 60" aria-hidden="true">
      <rect fill="#3b2c3f" height="10" rx="2" width="44" x="10" y="40" />
      <rect fill="#e9e1d0" height="5" rx="2" width="12" x="12" y="36" />
      <rect fill="#3b2c3f" height="10" rx="2" width="44" x="146" y="40" />
      <rect fill="#e9e1d0" height="5" rx="2" width="12" x="176" y="36" />
      <rect fill="#2a2130" height="22" width="16" x="92" y="28" />
    </svg>
  ),
  infirmary: (
    <svg className="prop" viewBox="0 0 200 60" aria-hidden="true">
      <rect fill="#e9e1d0" height="8" rx="2" width="46" x="10" y="42" />
      <rect fill="#cfe7d6" height="6" rx="2" width="14" x="12" y="37" />
      <path d="M150 14 h10 v10 h10 v10 h-10 v10 h-10 v-10 h-10 v-10 h10 z" fill="#6fcf8e" opacity=".55" />
    </svg>
  ),
  training: (
    <svg className="prop" viewBox="0 0 200 60" aria-hidden="true">
      <path d="M170 52 L170 22" stroke="#7a5a35" strokeWidth="4" />
      <path d="M158 28 L182 28" stroke="#7a5a35" strokeWidth="4" />
      <circle cx="170" cy="17" fill="#b89462" r="7" />
      <circle cx="170" cy="36" fill="none" r="5" stroke="#ef7b55" strokeWidth="2" />
    </svg>
  ),
  arsenal: (
    <svg className="prop" viewBox="0 0 200 60" aria-hidden="true">
      <rect fill="#3a2a22" height="4" width="60" x="130" y="22" />
      <path d="M140 22 L140 50 M152 22 L148 50 M164 22 L166 50 M178 22 L178 50" stroke="#cfd3dc" strokeWidth="2.5" />
      <path d="M20 50 L20 40 Q30 32 40 40 L40 50 Z" fill="#5a4636" />
      <rect fill="#ef7b55" height="4" opacity=".7" width="14" x="23" y="36" />
    </svg>
  ),
  hall: (
    <svg className="prop" viewBox="0 0 200 60" aria-hidden="true">
      <rect fill="#5a4030" height="30" rx="2" width="44" x="14" y="12" />
      <rect fill="#e9d6a3" height="8" width="12" x="19" y="17" />
      <rect fill="#e9d6a3" height="10" width="10" x="35" y="22" />
      <rect fill="#e9d6a3" height="7" width="12" x="22" y="30" />
      <path d="M36 42 L36 52 M24 42 L24 52" stroke="#5a4030" strokeWidth="3" />
    </svg>
  ),
  gate: (
    <svg className="prop prop-gate" viewBox="0 0 200 60" aria-hidden="true">
      <path d="M140 56 L140 20 Q165 0 190 20 L190 56 Z" fill="#120f18" stroke="currentColor" strokeWidth="2" />
      <path d="M165 56 L165 14" stroke="currentColor" strokeWidth="1" opacity=".5" />
    </svg>
  ),
};

function Room({
  room,
  onOpen,
  onHero,
  wide,
  viceMasterId,
}: {
  room: RoomView;
  onOpen: () => void;
  onHero: (heroId: string) => void;
  wide?: boolean;
  viceMasterId?: string | null;
}) {
  const present = room.heroes.filter((card) => !card.onExpedition);
  return (
    <div className={`room-cell room-${room.id} ${wide ? "wide" : ""}`}>
      <button aria-label={`Abrir ${room.title}`} className="room-hit" onClick={onOpen} type="button" />
      {PROPS[room.id]}
      <span className="room-plaque">
        [{room.title}
        {room.level ? ` Lv.${room.level}` : ""}]{room.alert ? <b>{room.alert}</b> : null}
      </span>
      {room.note ? <span className="room-note">{room.note}</span> : null}
      <div className="room-floor">
        {present.slice(0, wide ? 7 : 4).map((card, index, list) => (
          <HeroFigure
            classKey={card.classKey}
            crown={card.heroId === viceMasterId}
            id={card.heroId}
            key={card.heroId}
            mood={moodOf(card)}
            name={card.heroName}
            onClick={() => onHero(card.heroId)}
            stars={card.rarity}
            style={{ left: `${((index + 0.5) / Math.max(list.length, wide ? 5 : 3)) * 86 + 4}%` }}
          />
        ))}
        {present.length > (wide ? 7 : 4) ? <span className="room-more">+{present.length - (wide ? 7 : 4)}</span> : null}
      </div>
    </div>
  );
}

/**
 * Corte transversal da sala de espera da guilda, como o Mestre a observa:
 * andares empilhados, cada sala com seus heróis vivendo a rotina.
 */
export function LobbyScene({
  rooms,
  onOpenRoom,
  onHero,
  viceMasterId,
}: {
  rooms: Record<RoomId, RoomView>;
  onOpenRoom: (id: RoomId) => void;
  onHero: (heroId: string) => void;
  viceMasterId?: string | null;
}) {
  const cell = (id: RoomId, wide?: boolean) => <Room onHero={onHero} onOpen={() => onOpenRoom(id)} room={rooms[id]} viceMasterId={viceMasterId} wide={wide} />;
  return (
    <div className="lobby" role="group" aria-label="Sala de espera da guilda">
      <div className="lobby-roof" aria-hidden="true" />
      <div className="lobby-floor">{cell("portal", true)}</div>
      <div className="lobby-floor">
        {cell("barracks")}
        {cell("infirmary")}
      </div>
      <div className="lobby-floor">
        {cell("training")}
        {cell("arsenal")}
      </div>
      <div className="lobby-floor ground">
        {cell("hall")}
        {cell("gate")}
      </div>
    </div>
  );
}
