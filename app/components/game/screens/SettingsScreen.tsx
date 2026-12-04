"use client";

import { useRef, useState } from "react";
import { getPreferences, type BattleSpeed, type GamePreferences } from "@/src/game";
import { useGameStore } from "@/src/store/gameStore";
import { useConfirmDialog } from "../../ui";
import { useNav } from "../nav";
import { ScreenHead, SectionTitle } from "../ui";

export function SettingsScreen() {
  const state = useGameStore((store) => store.state);
  const saveIssue = useGameStore((store) => store.saveIssue);
  const updatePreference = useGameStore((store) => store.updatePreference);
  const exportSave = useGameStore((store) => store.exportSave);
  const importSave = useGameStore((store) => store.importSave);
  const resetLocalState = useGameStore((store) => store.resetLocalState);
  const confirm = useConfirmDialog();
  const { back } = useNav();
  const fileInput = useRef<HTMLInputElement>(null);
  const [prefs, setPrefs] = useState<GamePreferences>(() => getPreferences());
  const [importText, setImportText] = useState("");

  function setPref(path: string, value: unknown) {
    const result = updatePreference(path, value);
    if (result.preferences) setPrefs(result.preferences);
  }

  async function reset() {
    const ok = await confirm({
      title: "Apagar todo o progresso?",
      description: "Heróis, recursos e andares deste navegador serão perdidos. Exporte o save antes se quiser guardar uma cópia.",
      confirmLabel: "Apagar e recomeçar",
      tone: "danger",
    });
    if (ok) resetLocalState();
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    importSave(text);
  }

  return (
    <div className="stack">
      <ScreenHead eyebrow="Guilda" onBack={back} title="Configurações" />

      <SectionTitle title="Combate" />
      <section className="card">
        <p className="small muted" style={{ marginBottom: 8 }}>
          Velocidade padrão do replay
        </p>
        <div className="seg" role="group">
          {(["1x", "2x", "instant"] as BattleSpeed[]).map((speed) => (
            <button aria-pressed={prefs.battle.defaultSpeed === speed} key={speed} onClick={() => setPref("battle.defaultSpeed", speed)} type="button">
              {speed === "instant" ? "Rápido" : speed}
            </button>
          ))}
        </div>
      </section>

      <SectionTitle title="Visual" />
      <section className="card">
        <label className="switch">
          <span>
            Reduzir animações
            <span className="tiny faint" style={{ display: "block" }}>
              Útil para celulares mais simples
            </span>
          </span>
          <input checked={prefs.visual.reduceAnimations} onChange={(event) => setPref("visual.reduceAnimations", event.target.checked)} type="checkbox" />
        </label>
      </section>

      <SectionTitle title="Save" />
      <section className="card stack-sm">
        <p className="small muted">
          O progresso fica salvo neste aparelho. Para trocar de aparelho ou guardar uma cópia, exporte o arquivo e importe no outro.
        </p>
        {saveIssue ? <p className="notice danger small">O save original não pôde ser carregado. Importe um arquivo válido ou recomece.</p> : null}
        <div className="row">
          <button className="btn grow" onClick={() => exportSave()} type="button">
            Exportar
          </button>
          <button className="btn grow" onClick={() => fileInput.current?.click()} type="button">
            Importar arquivo
          </button>
          <input accept="application/json,.json,.txt" hidden onChange={(event) => onFile(event.target.files?.[0])} ref={fileInput} type="file" />
        </div>
        <label className="field">
          Ou cole o conteúdo do save
          <textarea onChange={(event) => setImportText(event.target.value)} value={importText} />
        </label>
        <button className="btn sm" disabled={!importText.trim()} onClick={() => importSave(importText)} type="button">
          Importar texto
        </button>
        <p className="tiny faint">
          Salvamento automático a cada ação · save v{state.saveVersion}, schema {state.schemaVersion}
        </p>
      </section>

      <button className="btn danger block" onClick={reset} type="button">
        Apagar progresso e recomeçar
      </button>
    </div>
  );
}
