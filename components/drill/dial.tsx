"use client";

import { useId, type ReactNode } from "react";
import { cn } from "cn";
import dialData from "@/data/dials.json";
import { useT } from "@/components/kit/providers";
import type { DialId, Level } from "@/lib/drill/types.ts";

const LEVELS = Object.fromEntries(dialData.dials.map((d) => [d.id, d.levels.map((l) => l.id)])) as Record<DialId, string[]>;
const TOP = (LEVELS.sound.length - 1) as Level;

export const levelName = (t: ReturnType<typeof useT>["t"], dial: DialId, level: Level) => t(`dials.${dial}.levels.${LEVELS[dial][level]}.name`);

function Step({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      // aria-disabled, not disabled: keyboard focus stays on the button at the end of the range.
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && onPress()}
      className="grid size-dial shrink-0 place-items-center rounded-full border-2 border-input bg-surface text-foreground hover:bg-secondary aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:text-muted-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-1/2" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/**
 * One dial: label, the level in words, a native range input (0 to 4) and − / + buttons. The sentence under the track
 * says what the level means. Below the `wide` breakpoint it appears once the dial was moved, so the first screen stays short.
 */
export function Dial({ id, level, moved, onSet, children }: { id: DialId; level: Level; moved: boolean; onSet: (level: Level) => void; children?: ReactNode }) {
  const { t } = useT();
  const labelId = useId();
  const effectId = useId();
  const label = t(`dials.${id}.label`);
  const name = levelName(t, id, level);
  const set = (next: number) => onSet(Math.min(TOP, Math.max(0, next)) as Level);
  return (
    <div className="pt-3" data-testid={`dial-${id}`}>
      <div className="flex items-baseline justify-between gap-3 text-xl">
        <span id={labelId} className="font-bold">{label}</span>
        <span className="text-right font-bold text-primary" aria-hidden="true" data-testid={`dial-${id}-value`}>{name}</span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Step label={t("dials.down", { dial: label })} disabled={level === 0} onPress={() => set(level - 1)}>
          <path d="M5 12h14" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        </Step>
        <div className="relative min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={TOP}
            step={1}
            value={level}
            onChange={(e) => set(Number(e.target.value))}
            aria-labelledby={labelId}
            aria-valuetext={name}
            aria-describedby={effectId}
            className="qd-range"
          />
          {/* Five marks show the levels; no numbers. */}
          <div className="qd-ticks pointer-events-none absolute inset-x-3 bottom-0 flex justify-between" aria-hidden="true">
            {LEVELS[id].map((step, i) => (
              <span key={step} className={cn("h-1.5 w-0.5 rounded-full", i <= level ? "bg-primary" : "bg-input")} />
            ))}
          </div>
        </div>
        <Step label={t("dials.up", { dial: label })} disabled={level === TOP} onPress={() => set(level + 1)}>
          <path d="M5 12h14M12 5v14" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        </Step>
      </div>
      <p id={effectId} className={cn("mt-1 text-muted-foreground", !moved && "max-wide:sr-only")} data-testid={`dial-${id}-effect`}>
        {t(`dials.${id}.levels.${LEVELS[id][level]}.effect`)}
      </p>
      {children}
    </div>
  );
}
