"use client";

import { useEffect, type ReactNode } from "react";
import type { Hero } from "@/src/game";

export const CLASS_GLYPH: Record<string, string> = {
  warrior: "⚔",
  guardian: "⛨",
  archer: "➶",
  mage: "✦",
  priest: "✚",
  rogue: "◆",
};

export const CLASS_LABEL: Record<string, string> = {
  warrior: "Guerreiro",
  guardian: "Guardião",
  archer: "Arqueiro",
  mage: "Mago",
  priest: "Sacerdote",
  rogue: "Ladino",
};

export function fmt(value: number): string {
  const n = Math.floor(Number(value) || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(".0", "")}k`;
  return n.toLocaleString("pt-BR");
}

export function formatMs(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

export function Stars({ count }: { count: number }) {
  return <span className="stars" aria-label={`${count} estrelas`}>{"★".repeat(Math.max(0, Math.min(5, count)))}</span>;
}

export function Crest({
  hero,
  classKey,
  name,
  size,
  badge,
  enemy,
}: {
  hero?: Pick<Hero, "classKey" | "name"> | null;
  classKey?: string;
  name?: string;
  size?: "sm" | "lg";
  badge?: ReactNode;
  enemy?: boolean;
}) {
  const key = hero?.classKey ?? classKey ?? "";
  const label = hero?.name ?? name ?? "";
  if (!hero && !classKey && !name) {
    return (
      <span className={`crest empty ${size ?? ""}`} aria-hidden="true">
        +
      </span>
    );
  }
  const glyph = enemy ? label.charAt(0).toUpperCase() : (CLASS_GLYPH[key] ?? label.charAt(0));
  return (
    <span className={`crest ${enemy ? "cls-enemy" : `cls-${key}`} ${size ?? ""}`} aria-hidden="true">
      {glyph}
      {badge !== undefined && badge !== null ? <span className="crest-badge">{badge}</span> : null}
    </span>
  );
}

export function Bar({ value, max = 100, tone, size }: { value: number; max?: number; tone?: string; size?: "thin" | "thick" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`bar ${tone ?? ""} ${size ?? ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function HpBar({ current, max, size }: { current: number; max: number; size?: "thin" | "thick" }) {
  const ratio = max > 0 ? current / max : 0;
  const tone = ratio <= 0.3 ? "hp crit" : ratio < 0.7 ? "hp warn" : "hp";
  return <Bar value={current} max={max} tone={tone} size={size} />;
}

export function ScreenHead({ eyebrow, title, onBack, aside }: { eyebrow?: string; title: string; onBack?: () => void; aside?: ReactNode }) {
  return (
    <div className="stack-sm">
      {onBack ? (
        <button className="back" onClick={onBack} type="button">
          ‹ Voltar
        </button>
      ) : null}
      <header className="screen-head">
        <div>
          {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          <h1>{title}</h1>
        </div>
        {aside}
      </header>
    </div>
  );
}

export function SectionTitle({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {aside}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  system,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  /** Janela de sistema no estilo do jogo: título entre colchetes e moldura arcana. */
  system?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <section aria-label={title} aria-modal="true" className={`sheet ${system ? "system" : ""}`} onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="sheet-grip" />
        <div className="sheet-head">
          <div>
            {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
            <h2>{system ? `[ ${title} ]` : title}</h2>
          </div>
          <button aria-label="Fechar" className="icon-btn" onClick={onClose} type="button">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Kv({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}
