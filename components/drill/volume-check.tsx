"use client";

import { useEffect, useRef } from "react";
import { useT } from "@/components/kit/providers";
import { Button } from "@/components/ui/button";
import { wrap as wrapText } from "@/components/drill/steps";

const STEPS = ["down", "play", "up"] as const;
const NOTES = ["cant", "nothing", "iphone", "ear"] as const;
const wrap = `${wrapText} min-h-touch`;

/** Shown in the page, not as a pop-up, the first time Start is pressed with Sound above zero. */
export function VolumeCheck({ tone, onPlay, onStopTone, onDone, onSoundOff, onBack }: {
  tone: boolean;
  onPlay: () => void;
  onStopTone: () => void;
  onDone: () => void;
  onSoundOff: () => void;
  onBack: () => void;
}) {
  const { t } = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-labelledby="check-title" className="mx-auto max-w-content px-5 py-6 sm:px-8" data-testid="volume-check">
      <div className="max-w-line rounded-xl border-2 border-input bg-surface p-5 sm:p-7">
        <h2 id="check-title" ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-display outline-none">
          {t("check.title")}
        </h2>
        <ol className="mt-4 grid gap-2">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-input font-bold" aria-hidden="true">{i + 1}</span>
              <span className="pt-0.5">{t(`check.steps.${step}`)}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="lg" className={wrap} aria-pressed={tone} onClick={tone ? onStopTone : onPlay}>
            {t(tone ? "check.stopTone" : "check.play")}
          </Button>
          <Button type="button" size="lg" className={wrap} onClick={onDone}>
            {t("check.done")}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5">
          <Button type="button" variant="link" className={`${wrap} px-0`} onClick={onSoundOff}>{t("check.soundOff")}</Button>
          <Button type="button" variant="link" className={`${wrap} px-0`} onClick={onBack}>{t("check.back")}</Button>
        </div>
        <ul className="mt-4 grid gap-1.5 border-t-2 border-border pt-4 text-sm text-muted-foreground">
          {NOTES.map((note) => (
            <li key={note}>{t(`check.notes.${note}`)}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
