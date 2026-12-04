"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GAME_CONFIG } from "@/src/game";
import { InstallCard } from "./pwa";

export function TitleScreen() {
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    try {
      setHasSave(Boolean(window.localStorage.getItem(GAME_CONFIG.saveKey)));
    } catch {
      setHasSave(false);
    }
  }, []);

  return (
    <main className="title-screen">
      <div className="stack-sm">
        <span className="eyebrow">RPG de guilda e torre</span>
        <h1>
          Ascensão
          <br />
          dos Ecos
        </h1>
        <p className="tagline">Convoque heróis, cuide da sua guilda e suba a Torre andar por andar.</p>
      </div>
      <div className="stack">
        <Link className="btn primary lg block" href="/jogar">
          {hasSave ? "Continuar jornada" : "Começar jornada"}
        </Link>
        <InstallCard compact />
        <p className="tiny faint center">
          v{GAME_CONFIG.gameVersion} · o progresso fica salvo neste aparelho
        </p>
      </div>
    </main>
  );
}
