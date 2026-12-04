"use client";

import { useEffect, useRef, useState } from "react";
import {
  GAME_CONFIG,
  formatMissionReward,
  getClaimableMissionCount,
  getEnergyRegenProgress,
  getPendingNarrativeScene,
  hasChapterCompletion,
  isExpeditionComplete,
  type MissionReward,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { NavProvider, useNav, type TabId } from "./nav";
import { Sheet, fmt, formatMs } from "./ui";
import { BaseScreen } from "./screens/BaseScreen";
import { HeroesScreen } from "./screens/HeroesScreen";
import { HeroDetailScreen } from "./screens/HeroDetailScreen";
import { TowerScreen } from "./screens/TowerScreen";
import { PortalScreen } from "./screens/PortalScreen";
import { MoreScreen } from "./screens/MoreScreen";
import { InfirmaryScreen } from "./screens/InfirmaryScreen";
import { TrainingScreen } from "./screens/TrainingScreen";
import { DailyPortalScreen } from "./screens/DailyPortalScreen";
import { SynthesisScreen } from "./screens/SynthesisScreen";
import { JobsScreen } from "./screens/JobsScreen";
import { ExpeditionsScreen } from "./screens/ExpeditionsScreen";
import { InventoryScreen } from "./screens/InventoryScreen";
import { MissionsScreen } from "./screens/MissionsScreen";
import { RelicsScreen } from "./screens/RelicsScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { SettingsScreen } from "./screens/SettingsScreen";

const TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "base", label: "Guilda", icon: "⌂" },
  { id: "heroes", label: "Heróis", icon: "♟" },
  { id: "tower", label: "Torre", icon: "▲" },
  { id: "portal", label: "Altares", icon: "✺" },
  { id: "more", label: "Mais", icon: "☰" },
];

export function GameApp() {
  return (
    <NavProvider>
      <Bootstrap />
      <Hud />
      <Main />
      <TabBar />
      <NarrativeSheet />
      <AbsenceSheet />
      <ChapterSheet />
    </NavProvider>
  );
}

function Main() {
  const { route } = useNav();
  const hub = route.name === "base";
  useEffect(() => {
    document.documentElement.classList.toggle("in-hub", hub);
  }, [hub]);
  return (
    <main className={`app${hub ? " app-hub" : ""}`}>
      <SaveIssueBanner />
      <RouteView />
    </main>
  );
}

function Bootstrap() {
  const loadLocalSave = useGameStore((store) => store.loadLocalSave);
  const refreshSession = useGameStore((store) => store.refreshSession);
  const applyPreferences = useGameStore((store) => store.applyPreferences);
  const { tabTo, go } = useNav();
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    loadLocalSave({ silent: true });
    applyPreferences();
    refreshSession();
    // Atalhos do app instalado: /jogar?tab=tower etc.
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "tower" || requested === "heroes" || requested === "portal" || requested === "more") tabTo(requested);
    else if (requested === "infirmary") go({ name: "infirmary" });
    const interval = window.setInterval(refreshSession, 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshSession();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadLocalSave, refreshSession, applyPreferences, tabTo, go]);

  return null;
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function Hud() {
  const state = useGameStore((store) => store.state);
  const { tabTo } = useNav();
  const now = useNow();
  const { energy, maxEnergy } = state.resources;
  const regen = getEnergyRegenProgress(state, now);
  const full = energy >= maxEnergy;

  return (
    <header className="hud">
      <div className="hud-res gold" title="Ouro">
        <i>◈</i>
        <span className="num">{fmt(state.resources.gold)}</span>
      </div>
      <div className="hud-res crystal" title="Cristais">
        <i>◆</i>
        <span className="num">{fmt(state.resources.crystals)}</span>
      </div>
      <div className="hud-res energy" title="Poder de Interferência">
        <i>☽</i>
        <span className="num">
          {energy}/{maxEnergy}
        </span>
        {!full ? <small>{formatMs(regen.msRemaining)}</small> : null}
      </div>
      <button aria-label={`Andar ${state.towerFloor}. Abrir Torre`} className="hud-floor" onClick={() => tabTo("tower")} type="button">
        <span>{Math.min(state.towerFloor, GAME_CONFIG.towerMaxFloor)}</span>
        <small>andar</small>
      </button>
    </header>
  );
}

function TabBar() {
  const state = useGameStore((store) => store.state);
  const { tab, tabTo, route } = useNav();
  const now = useNow(15_000);
  const badges: Partial<Record<TabId, number>> = {
    more: getClaimableMissionCount(state),
    portal: (state.pendingRecruitmentChoice ? 1 : 0) + (state.initialSummon.commonRemaining > 0 ? state.initialSummon.commonRemaining : 0),
    base: state.activeExpeditions.filter((entry) => isExpeditionComplete(entry, now)).length,
  };

  // No hub a navegação vive nos prédios e no dock; a barra volta nas outras telas.
  if (route.name === "base") return null;

  return (
    <nav aria-label="Navegação principal" className="tabbar">
      {TABS.map((item) => (
        <button aria-current={tab === item.id ? "page" : undefined} className="tab" key={item.id} onClick={() => tabTo(item.id)} type="button">
          <span aria-hidden="true" className="tab-icon">
            {item.icon}
          </span>
          {item.label}
          {badges[item.id] ? <span className="dot">{badges[item.id]! > 9 ? "9+" : badges[item.id]}</span> : null}
        </button>
      ))}
    </nav>
  );
}

function SaveIssueBanner() {
  const saveIssue = useGameStore((store) => store.saveIssue);
  const { go } = useNav();
  if (!saveIssue) return null;
  return (
    <div className="notice danger" role="alert" style={{ marginBottom: 12 }}>
      <span aria-hidden="true">⚠</span>
      <div className="stack-sm grow">
        <strong>Seu save não pôde ser carregado</strong>
        <span className="small muted">
          {saveIssue.message} Nada foi sobrescrito{saveIssue.backupKey ? " e uma cópia foi guardada" : ""}. O progresso desta sessão não será salvo até você importar
          um save ou começar de novo.
        </span>
        <button className="btn sm" onClick={() => go({ name: "settings" })} type="button">
          Gerenciar save
        </button>
      </div>
    </div>
  );
}

function RouteView() {
  const { route } = useNav();
  switch (route.name) {
    case "base":
      return <BaseScreen />;
    case "heroes":
      return <HeroesScreen />;
    case "hero":
      return <HeroDetailScreen heroId={route.heroId} />;
    case "tower":
      return <TowerScreen />;
    case "portal":
      return <PortalScreen />;
    case "more":
      return <MoreScreen />;
    case "infirmary":
      return <InfirmaryScreen />;
    case "training":
      return <TrainingScreen />;
    case "expeditions":
      return <ExpeditionsScreen />;
    case "dailyPortal":
      return <DailyPortalScreen />;
    case "synthesis":
      return <SynthesisScreen />;
    case "jobs":
      return <JobsScreen />;
    case "inventory":
      return <InventoryScreen />;
    case "missions":
      return <MissionsScreen />;
    case "relics":
      return <RelicsScreen />;
    case "library":
      return <LibraryScreen />;
    case "settings":
      return <SettingsScreen />;
    default:
      return <BaseScreen />;
  }
}

function NarrativeSheet() {
  const state = useGameStore((store) => store.state);
  const continueNarrative = useGameStore((store) => store.continueNarrative);
  const skipNarrative = useGameStore((store) => store.skipNarrative);
  const scene = getPendingNarrativeScene(state);
  if (!scene) return null;

  return (
    <Sheet eyebrow="Crônica da Torre" onClose={() => skipNarrative(scene.id)} open title={scene.title}>
      <div className="stack">
        <p style={{ fontFamily: "var(--font-display)", fontSize: 18, lineHeight: 1.55 }}>{scene.text}</p>
        <div className="row">
          <button className="btn ghost" onClick={() => skipNarrative(scene.id)} type="button">
            Pular
          </button>
          <button className="btn primary grow" onClick={() => continueNarrative(scene.id)} type="button">
            Continuar
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function AbsenceSheet() {
  const report = useGameStore((store) => store.absenceReport);
  const dismiss = useGameStore((store) => store.dismissAbsenceReport);
  const pendingScene = useGameStore((store) => Boolean(getPendingNarrativeScene(store.state)));
  if (!report || pendingScene) return null;
  const lines = [
    report.energyGained ? `Poder de Interferência recuperado: +${report.energyGained}.` : null,
    report.jobsProduced ? `Trabalhos de apoio renderam: ${report.jobsProduced}.` : null,
    report.hpHealed ? `A Enfermaria recuperou ${fmt(report.hpHealed)} de HP da equipe.` : null,
    report.trainingXp && report.trainedHeroes ? `${report.trainedHeroes} herói(s) treinaram e ganharam ${report.trainingXp} XP de treino.` : null,
    ...report.collected.map((entry) => `Expedição recebida: ${entry.name} — ${entry.reward}.`),
    report.blockedReason,
  ].filter(Boolean) as string[];

  return (
    <Sheet eyebrow={`Ausência de ${formatMs(report.awayMs)}`} onClose={dismiss} open system title={report.viceMasterName ? "Relatório do Vice-Mestre" : "Relatório da Sala de Espera"}>
      <div className="stack">
        <p className="small">
          {report.viceMasterName
            ? `“Mestre, bem-vindo de volta. Cuidei da sala enquanto esteve fora.” — ${report.viceMasterName}`
            : "Enquanto você esteve fora, os heróis seguiram suas rotinas. Nomeie um Vice-Mestre no Saguão para que alguém receba as expedições por você."}
        </p>
        <ul className="sys-log">
          {lines.length ? lines.map((line) => <li key={line}>[{line}]</li>) : <li>[Nada de novo na sala de espera.]</li>}
        </ul>
        <button className="btn primary block" onClick={dismiss} type="button">
          Entendido
        </button>
      </div>
    </Sheet>
  );
}

function ChapterSheet() {
  const state = useGameStore((store) => store.state);
  const clearChapterCompletion = useGameStore((store) => store.clearChapterCompletion);
  if (!hasChapterCompletion(state)) return null;
  const completion = state.lastChapterCompletion as { chapterName?: string; nextChapterName?: string; reward?: MissionReward } | null;

  return (
    <Sheet eyebrow="Capítulo concluído" onClose={() => clearChapterCompletion()} open title={completion?.chapterName ?? "Capítulo concluído"}>
      <div className="stack">
        <div className="result-banner victory pop">
          <h2>Vitória</h2>
          <p className="muted">{completion?.nextChapterName ? `Próxima região: ${completion.nextChapterName}` : "A Torre foi vencida."}</p>
        </div>
        {completion?.reward ? <p className="center">{formatMissionReward(completion.reward)}</p> : null}
        <button className="btn primary block" onClick={() => clearChapterCompletion()} type="button">
          Seguir
        </button>
      </div>
    </Sheet>
  );
}
