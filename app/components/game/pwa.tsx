"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    listeners.forEach((listener) => listener());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((listener) => listener());
  });
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function useInstallState() {
  const [, force] = useState(0);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setStandalone(isStandalone());
    setIos(isIos());
    const listener = () => force((value) => value + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    standalone,
    ios,
    canPrompt: Boolean(deferredPrompt),
    async install() {
      if (!deferredPrompt) return false;
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      force((value) => value + 1);
      return choice.outcome === "accepted";
    },
  };
}

/** Registra o service worker (só em produção, para não cachear o servidor de desenvolvimento). */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  }, []);
  return null;
}

export function InstallCard({ compact }: { compact?: boolean }) {
  const { standalone, ios, canPrompt, install } = useInstallState();
  if (standalone) return null;
  if (!canPrompt && !ios) {
    if (compact) return null;
    return (
      <section className="card flat stack-sm">
        <strong>Instalar como app</strong>
        <p className="small muted">No Chrome do Android, abra o menu ⋮ e toque em “Instalar app” ou “Adicionar à tela inicial”.</p>
      </section>
    );
  }

  return (
    <section className="card tone-arcane stack-sm">
      <div className="row between">
        <strong>Instale o jogo</strong>
        <span className="chip arcane">funciona offline</span>
      </div>
      {canPrompt ? (
        <>
          <p className="small muted">Abra direto da tela inicial, em tela cheia, sem a barra do navegador.</p>
          <button className="btn arcane" onClick={() => install()} type="button">
            Instalar agora
          </button>
        </>
      ) : (
        <p className="small muted">
          No iPhone: toque em <strong>Compartilhar</strong> (□↑) e depois em <strong>Adicionar à Tela de Início</strong>.
        </p>
      )}
    </section>
  );
}
