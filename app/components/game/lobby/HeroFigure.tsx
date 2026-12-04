"use client";

import type { CSSProperties } from "react";

const BODY: Record<string, string> = {
  warrior: "#c8583a",
  guardian: "#5f86b3",
  archer: "#5e9e48",
  mage: "#7b5cc9",
  priest: "#d8c084",
  rogue: "#a8478e",
};

const HAIR = ["#2b1d16", "#e9d6a3", "#8a3b22", "#1c2233", "#c9c9d6", "#5b3a26", "#d77f3c"];
const SKIN = ["#f1c9a5", "#d9a57e", "#b07a52", "#f6dcc4"];

function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) value = (value * 31 + text.charCodeAt(index)) >>> 0;
  return value;
}

export type FigureMood = "idle" | "train" | "rest" | "hurt" | "heal" | "away";

/**
 * Pequeno herói em estilo chibi, desenhado em SVG. A cor do corpo vem da classe;
 * cabelo e pele vêm do id, para cada herói ser reconhecível na sala.
 */
export function HeroFigure({
  id,
  classKey,
  name,
  stars,
  mood = "idle",
  crown,
  style,
  onClick,
}: {
  id: string;
  classKey: string;
  name: string;
  stars: number;
  mood?: FigureMood;
  /** Vice-Mestre usa uma coroa. */
  crown?: boolean;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  const seed = hash(id);
  const hair = HAIR[seed % HAIR.length];
  const skin = SKIN[(seed >>> 3) % SKIN.length];
  const body = BODY[classKey] ?? "#8d8473";
  const bubble = mood === "hurt" ? "!" : mood === "rest" ? "z" : mood === "heal" ? "+" : mood === "train" ? "⚔" : null;

  return (
    <button aria-label={name} className={`figure mood-${mood}`} onClick={onClick} style={{ ...style, ["--d" as string]: `${(seed % 7) + 6}s`, ["--delay" as string]: `-${seed % 5}s` }} type="button">
      {bubble ? <span className="figure-bubble">{bubble}</span> : null}
      {crown ? <span className="figure-crown" aria-label="Vice-Mestre">♛</span> : null}
      <svg aria-hidden="true" height="44" viewBox="0 0 32 44" width="32">
        <ellipse cx="16" cy="42" fill="rgba(0,0,0,.35)" rx="9" ry="2" />
        <path d={`M8 40 L9 24 Q16 20 23 24 L24 40 Z`} fill={body} />
        <path d="M9 30 L23 30" stroke="rgba(0,0,0,.25)" strokeWidth="2" />
        <circle cx="16" cy="15" fill={skin} r="9" />
        <path d={`M7 15 Q7 5 16 5 Q25 5 25 15 Q22 9 16 10 Q10 9 7 15 Z`} fill={hair} />
        <circle cx="12.5" cy="16" fill="#1b1420" r="1.3" />
        <circle cx="19.5" cy="16" fill="#1b1420" r="1.3" />
        {classKey === "warrior" ? <path d="M25 22 L30 10" stroke="#d7d7e0" strokeLinecap="round" strokeWidth="2.2" /> : null}
        {classKey === "guardian" ? <rect fill="#9fb6d3" height="12" rx="3" stroke="#2a3850" width="8" x="1" y="25" /> : null}
        {classKey === "archer" ? <path d="M27 18 Q32 28 27 38" fill="none" stroke="#b58a4b" strokeWidth="1.8" /> : null}
        {classKey === "mage" ? (
          <>
            <path d="M27 40 L27 18" stroke="#8b6a3e" strokeWidth="1.8" />
            <circle cx="27" cy="16" fill="#9fe8de" r="2.6" />
          </>
        ) : null}
        {classKey === "priest" ? <path d="M3 24 L3 32 M0 27 L6 27" stroke="#f6d999" strokeWidth="1.8" /> : null}
        {classKey === "rogue" ? <path d="M26 30 L30 24" stroke="#d7d7e0" strokeLinecap="round" strokeWidth="1.8" /> : null}
      </svg>
      <span className="figure-name">
        {name.split(" ")[0]}
        <i>{Math.max(1, Math.min(5, stars))}★</i>
      </span>
    </button>
  );
}
