"use client";

import { GAME_CONFIG, getClaimableMissionCount } from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav, type Route } from "../nav";
import { ScreenHead } from "../ui";
import { InstallCard } from "../pwa";

export function MoreScreen() {
  const state = useGameStore((store) => store.state);
  const { go } = useNav();
  const claimable = getClaimableMissionCount(state);

  const items: Array<{ route: Route; icon: string; title: string; hint: string; badge?: number }> = [
    { route: { name: "missions" }, icon: "✉", title: "Missões", hint: "Diárias e conquistas", badge: claimable },
    { route: { name: "jobs" }, icon: "⛏", title: "Trabalhos de apoio", hint: "Renda passiva" },
    { route: { name: "synthesis" }, icon: "⟁", title: "Câmara de Síntese", hint: "Funda Ecos" },
    { route: { name: "dailyPortal" }, icon: "◈", title: "Portal Diário", hint: "Masmorras rotativas" },
    { route: { name: "expeditions" }, icon: "☽", title: "Portais de Exploração", hint: `${state.activeExpeditions.length} em andamento` },
    { route: { name: "inventory" }, icon: "⛨", title: "Arsenal", hint: `${state.inventory.length} equipamentos` },
    { route: { name: "infirmary" }, icon: "✚", title: "Enfermaria", hint: "Cura e responsável" },
    { route: { name: "training" }, icon: "⚔", title: "Campo de Treino", hint: "Focos de treino" },
    { route: { name: "relics" }, icon: "✧", title: "Relicário", hint: `${state.echoFragments} fragmentos de eco` },
    { route: { name: "library" }, icon: "☰", title: "Biblioteca", hint: "Bestiário, capítulos e memorial" },
    { route: { name: "settings" }, icon: "⚙", title: "Configurações", hint: "Preferências e save" },
  ];

  return (
    <div className="stack">
      <ScreenHead eyebrow="Guilda" title="Mais" />
      <InstallCard />
      <div className="stack-sm">
        {items.map((item) => (
          <button className="card card-link" key={item.title} onClick={() => go(item.route)} type="button">
            <span className="crest sm" style={{ ["--c" as string]: "var(--gold)" }}>
              {item.icon}
            </span>
            <span className="grow">
              <strong>{item.title}</strong>
              <span className="tiny muted" style={{ display: "block" }}>
                {item.hint}
              </span>
            </span>
            {item.badge ? <span className="chip gold">{item.badge}</span> : null}
            <span className="chev">›</span>
          </button>
        ))}
      </div>
      <p className="tiny faint center">Ascensão dos Ecos · v{GAME_CONFIG.gameVersion}</p>
    </div>
  );
}
