"use client";

// The drill while it runs (PRD 5.5 and 5.6): the waiting card, the paused card, one card per step, and the bar with
// Next and Stop. Stop is always in the same place, bottom right, from the moment Start is pressed.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import dialData from "@/data/dials.json";
import drillData from "@/data/drill.json";
import { useT } from "@/components/kit/providers";
import { Button } from "@/components/ui/button";
import type { State } from "@/lib/drill/types.ts";
import { rules } from "@/lib/drill-data";
import { useSetup } from "@/components/site/site-state";
import { stepExtra } from "@/components/drill/link-note";
import { ReadButton } from "@/components/drill/read-aloud";
import { speechText } from "@/lib/read-aloud";

export const wrap = "h-auto! max-w-full py-2 text-center whitespace-normal";
const small = `${wrap} min-h-touch aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:text-muted-foreground`;
// Large text on a narrow phone: both bar buttons shrink as far as their word, so Stop never leaves the screen.
const barButton = "h-14 min-w-min shrink grow-0 basis-28 px-1.5 text-lg";
const SURPRISE = dialData.dials.find((d) => d.id === "surprise")!.levels.map((l) => l.id);

/**
 * Moves keyboard and screen reader focus to a heading each time `key` changes. When the card first appears, focus
 * waits `drill.focus.afterMountMs`, so screen readers have handled the screen it replaced and announce the heading.
 * That late focus only lands where focus was lost with the old screen: it never takes it back from a control the
 * student has already moved to. Every later change of `key` moves focus at once.
 */
export function useFocusOnChange(key: string): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(key);
  const moved = useRef(false);
  useEffect(() => {
    const focus = () => ref.current?.focus({ preventScroll: true });
    if (key !== first.current) moved.current = true;
    if (moved.current) return focus();
    const id = window.setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body || !active.isConnected) focus();
    }, drillData.focus.afterMountMs);
    return () => window.clearTimeout(id);
  }, [key]);
  return ref;
}

/** A card under the scene. One level, no card inside it. */
export function Card({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <div className="mx-auto max-w-content px-5 pt-4 sm:px-8" data-testid={testId}>
      <div className="max-w-line rounded-xl border-2 border-input bg-surface p-5 sm:p-7">{children}</div>
    </div>
  );
}

const headingClass = "text-3xl font-bold tracking-display outline-none";

/** The session clock, redrawn a few times a second while `on`. */
function useClock(on: boolean) {
  const [now, setNow] = useState(() => performance.now() / 1000);
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setNow(performance.now() / 1000), drillData.waiting.redrawS * 1000);
    return () => window.clearInterval(id);
  }, [on]);
  return now;
}

/** Surprise above zero: the alarm starts later. Level 1 counts down; 2 and 3 show a time bar; 4 shows no clock at all. */
export function Waiting({ state, awake, onStartNow }: { state: State; awake: boolean; onStartNow: () => void }) {
  const { t } = useT();
  const level = state.lastRun!.surprise;
  const id = SURPRISE[level];
  const heading = useFocusOnChange(`waiting-${id}`);
  const now = useClock(level < 4);
  const [, longest] = rules.windows[level];
  const began = state.window![1] - longest;
  const shown = Math.min(1, Math.max(0, (now - began) / longest));
  const left = Math.max(1, Math.ceil(state.alarmAt! - now));
  return (
    <Card testId="drill-waiting">
      {/* Read once, when the card appears; the seconds themselves are not announced. */}
      <h2 ref={heading} tabIndex={-1} className={headingClass}>{t(`drill.wait.${id}`)}</h2>
      {level === 1 ? (
        <p aria-hidden="true" className="mt-4 text-7xl font-bold tabular-nums" data-testid="countdown">{t("drill.wait.seconds", { n: left })}</p>
      ) : null}
      {level === 2 || level === 3 ? (
        <div aria-hidden="true" className="mt-5 h-3 overflow-hidden rounded-full border-2 border-input" data-testid="time-bar">
          <div className="h-full origin-left bg-primary" style={{ transform: `scaleX(${shown})` }} />
        </div>
      ) : null}
      {level === 4 ? <p className="mt-3">{t("drill.wait.fiveBody")}</p> : null}
      {!awake ? <p className="mt-3 text-sm text-muted-foreground">{t("drill.wait.dark")}</p> : null}
      <Button type="button" size="lg" className={`${wrap} mt-5 min-h-touch`} onClick={onStartNow}>{t("drill.wait.now")}</Button>
    </Card>
  );
}

/** The page was hidden: the sound stopped and the clock waits. */
export function Paused({ onCarryOn }: { onCarryOn: () => void }) {
  const { t } = useT();
  const heading = useFocusOnChange("paused");
  return (
    <Card testId="drill-paused">
      <h2 ref={heading} tabIndex={-1} className={headingClass}>{t("drill.paused")}</h2>
      <Button type="button" size="lg" className={`${wrap} mt-5 min-h-touch`} onClick={onCarryOn}>{t("drill.carryOn")}</Button>
    </Card>
  );
}

/** The words of one step. They change with Crowd at zero, so they match the picture; a teacher's link can add a line. */
function useStepWords(state: State) {
  const { t } = useT();
  const id = drillData.steps[state.step - 1].id;
  const alone = state.live.crowd === 0;
  const title = alone && id === "walk-out" ? "titleAlone" : "title";
  const body = alone && (id === "walk-out" || id === "line-up") ? "bodyAlone" : "body";
  return { heading: t(`drill.steps.${id}.${title}`), body: t(`drill.steps.${id}.${body}`), extra: stepExtra(t, id, useSetup()) };
}

/** One step: where you are, what to do. */
export function StepCard({ state }: { state: State }) {
  const { t } = useT();
  const total = drillData.steps.length;
  const heading = useFocusOnChange(`step-${state.step}`);
  const words = useStepWords(state);
  return (
    <div className="mx-auto max-w-content px-5 pt-4 sm:px-8" data-testid="drill-step" data-step={state.step}>
      <div className="max-w-line">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-muted-foreground">
          <span>{t("drill.stepOf", { n: state.step, total })}</span>
          {state.step === 1 && state.lastRun!.sound === 0 ? (
            <span className="rounded-full border-2 border-input px-3 text-sm text-foreground" data-testid="silent">{t("drill.silent")}</span>
          ) : null}
        </p>
        <h2 ref={heading} tabIndex={-1} className="mt-1 text-step font-bold tracking-display outline-none">{words.heading}</h2>
        <p className="mt-3 text-lg">{words.body}</p>
        {words.extra ? <p className="mt-2 text-lg [overflow-wrap:anywhere]" data-testid="step-extra">{words.extra}</p> : null}
      </div>
    </div>
  );
}

/** The bar fixed to the bottom: Next on the left (empty while waiting or paused), Stop always on the right. */
export function DrillBar({ state, onNext, onStop }: { state: State; onNext: () => void; onStop: () => void }) {
  const { t } = useT();
  const last = state.step === drillData.steps.length;
  return (
    <div role="group" aria-label={t("drill.controls")} className="fixed inset-x-0 bottom-0 z-20 h-bar border-t-2 border-border bg-background" data-testid="drill-bar">
      <div className="mx-auto flex h-full max-w-content items-center gap-2 px-bar-gutter sm:px-8">
        {state.phase === "running" ? (
          <Button type="button" size="lg" className={barButton} onClick={onNext}>{t(last ? "drill.finish" : "drill.next")}</Button>
        ) : null}
        <Button type="button" size="lg" className={`${barButton} ml-auto bg-stop text-stop-foreground hover:bg-stop/90`} onClick={onStop}>
          {t("drill.stop")}
        </Button>
      </div>
    </div>
  );
}

/** Read this step (only when turned on in Display), Back, and Turn the sound down when the drill began with sound.
 * At the end of their range Back and Turn down stay, aria-disabled. */
export function SmallControls({ state, onBack, onQuieter }: { state: State; onBack: () => void; onQuieter: () => void }) {
  const { t } = useT();
  const first = state.step <= 1;
  const silent = state.live.sound === 0;
  const words = useStepWords(state);
  return (
    <div className="mx-auto flex max-w-content flex-wrap gap-3 px-5 pt-5 pb-bar sm:px-8">
      <ReadButton text={speechText([words.heading, words.body, words.extra])} step={`step-${state.step}`} className={small} />
      <Button type="button" variant="outline" className={small} aria-disabled={first || undefined} onClick={() => !first && onBack()}>
        {t("drill.back")}
      </Button>
      {state.lastRun!.sound > 0 ? (
        <Button type="button" variant="outline" className={small} aria-disabled={silent || undefined} onClick={() => !silent && onQuieter()}>
          {t(silent ? "drill.soundIsOff" : "drill.quieter")}
        </Button>
      ) : null}
    </div>
  );
}
