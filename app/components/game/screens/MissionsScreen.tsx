"use client";

import { useState } from "react";
import {
  ACHIEVEMENT_DEFINITIONS,
  DAILY_MISSION_DEFINITIONS,
  formatMissionReward,
  getAchievementProgress,
  getDailyMissionProgress,
  isAchievementComplete,
  isDailyMissionComplete,
} from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useNav } from "../nav";
import { Bar, ScreenHead } from "../ui";

export function MissionsScreen() {
  const state = useGameStore((store) => store.state);
  const claimDaily = useGameStore((store) => store.claimDailyMission);
  const claimAchievement = useGameStore((store) => store.claimAchievement);
  const { back } = useNav();
  const [tab, setTab] = useState<"daily" | "achievements">("daily");

  const daily = DAILY_MISSION_DEFINITIONS.map((mission) => ({
    id: mission.id,
    title: mission.title,
    description: mission.description,
    progress: getDailyMissionProgress(state, mission),
    target: mission.target,
    complete: isDailyMissionComplete(state, mission),
    claimed: Boolean(state.dailyMissions.claimed[mission.id]),
    reward: formatMissionReward(mission.reward),
    claim: () => claimDaily(mission.id),
  }));
  const achievements = ACHIEVEMENT_DEFINITIONS.map((achievement) => ({
    id: achievement.id,
    title: achievement.title,
    description: achievement.description,
    progress: getAchievementProgress(state, achievement),
    target: achievement.target,
    complete: isAchievementComplete(state, achievement),
    claimed: Boolean(state.achievements[achievement.id]?.claimed),
    reward: formatMissionReward(achievement.reward),
    claim: () => claimAchievement(achievement.id),
  }));
  const list = (tab === "daily" ? daily : achievements).sort((a, b) => Number(b.complete && !b.claimed) - Number(a.complete && !a.claimed) || Number(a.claimed) - Number(b.claimed));

  return (
    <div className="stack">
      <ScreenHead eyebrow="Quadro de missões" onBack={back} title="Missões" />
      <div className="seg" role="group">
        <button aria-pressed={tab === "daily"} onClick={() => setTab("daily")} type="button">
          Diárias
        </button>
        <button aria-pressed={tab === "achievements"} onClick={() => setTab("achievements")} type="button">
          Conquistas
        </button>
      </div>
      <div className="stack-sm">
        {list.map((entry) => (
          <section className={`card stack-sm ${entry.complete && !entry.claimed ? "tone-gold" : ""}`} key={entry.id} style={entry.claimed ? { opacity: 0.55 } : undefined}>
            <div className="row between">
              <strong>{entry.title}</strong>
              <span className="tiny num faint">
                {Math.min(entry.progress, entry.target)}/{entry.target}
              </span>
            </div>
            <p className="small muted">{entry.description}</p>
            <Bar max={entry.target} size="thin" tone="gold" value={entry.progress} />
            <div className="row between">
              <span className="tiny">{entry.reward}</span>
              <button className="btn sm primary" disabled={!entry.complete || entry.claimed} onClick={entry.claim} type="button">
                {entry.claimed ? "Coletada" : "Coletar"}
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
