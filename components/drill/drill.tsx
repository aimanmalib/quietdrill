"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import alarmData from "@/data/alarms.json";
import { useT } from "@/components/kit/providers";
import { Button } from "@/components/ui/button";
import { Dial, levelName } from "@/components/drill/dial";
import { Scene } from "@/components/drill/scene";
import { VolumeCheck } from "@/components/drill/volume-check";
import { DrillBar, Paused, SmallControls, StepCard, Waiting, wrap } from "@/components/drill/steps";
import { Ending } from "@/components/drill/ending";
import { LinkNote } from "@/components/drill/link-note";
import { useSetup, useSiteState } from "@/components/site/site-state";
import drillData from "@/data/drill.json";
import { initialState, isActive, loudness } from "@/lib/drill/machine.ts";
import type { Session, Snapshot } from "@/lib/drill/session.ts";
import type { DialId, Level } from "@/lib/drill/types.ts";
import { createBrowserSession } from "@/lib/drill-browser";
import { defaultAlarm, soundOf } from "@/lib/drill-data";

const DIALS: DialId[] = ["sound", "surprise", "crowd"];
const FIRST: Snapshot = { state: initialState(), tone: false, awake: false };
const none = () => () => {};
type Zone = keyof typeof drillData.camera.zones;

const zoneOf = (step: number) => drillData.camera.zones[drillData.steps[step].scene as Zone] as [number, number];

/** Seconds for a move to this step from either side: the camera keeps one calm speed, so a longer way takes longer. */
function moveSeconds(step: number) {
  const ways = [step - 1, step + 1].filter((other) => drillData.steps[other]).map((other) => Math.abs(zoneOf(other)[0] - zoneOf(step)[0]));
  return Math.max(drillData.camera.leastMoveS, ...ways.map((way) => way / drillData.camera.unitsPerS));
}

/** Where the drill is in the scene. Before the first step (waiting), the student is still in the classroom. */
function placeOf(state: Snapshot["state"]) {
  const at = Math.max(1, state.step) - 1;
  const step = drillData.steps[at];
  return { zone: step.scene as Zone, place: { zone: zoneOf(at), you: step.you, teacher: step.teacher, moveS: moveSeconds(at) } };
}

/** The product: scene, three dials and Start on one screen. The drill itself runs on the same page. */
export function Drill() {
  const { t } = useT();
  const [session, setSession] = useState<Session | null>(null);
  const [alarm, setAlarm] = useState(defaultAlarm);
  const [moved, setMoved] = useState<Set<DialId>>(() => new Set());
  const [problem, setProblem] = useState(false);
  const [recheckAsked, setRecheckAsked] = useState(false);
  const alarmRef = useRef(alarm);
  alarmRef.current = alarm;

  useEffect(() => {
    const created = createBrowserSession({ alarm: () => soundOf(alarmRef.current), onProblem: () => setProblem(true) });
    setSession(created);
    return () => created.dispose();
  }, []);

  // A teacher's link fills in the alarm sound first; the student can still change it.
  const linkAlarm = useSetup().alarm;
  useEffect(() => {
    if (linkAlarm) setAlarm(linkAlarm);
  }, [linkAlarm]);

  const snap = useSyncExternalStore(session?.subscribe ?? none, session?.getSnapshot ?? (() => FIRST), () => FIRST);
  const { state } = snap;
  // My plan can add the dials of the last drill. They stay in page memory only.
  const { setLastRun } = useSiteState();
  useEffect(() => {
    if (state.lastRun) setLastRun(state.lastRun);
  }, [state.lastRun, setLastRun]);
  const send = (action: Parameters<Session["send"]>[0]) => session?.send(action);

  // Esc is Stop, from the moment Start is pressed. In the volume check nothing has started yet: Esc goes back to the dials.
  useEffect(() => {
    const inCheck = state.phase === "check";
    if (!inCheck && !isActive(state)) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && session?.send({ type: inCheck ? "HOME" : "STOP" });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, session]);

  // A drill starts at the top of the page, with the scene in view.
  const active = isActive(state);
  useEffect(() => {
    if (active) window.scrollTo({ top: 0 });
  }, [active]);

  const setDial = (dial: DialId, level: Level) => {
    send({ type: "SET", dial, level });
    setMoved((before) => (before.has(dial) ? before : new Set(before).add(dial)));
  };
  const summary = t("home.startLabel", {
    sound: levelName(t, "sound", state.dials.sound),
    surprise: levelName(t, "surprise", state.dials.surprise),
    crowd: levelName(t, "crowd", state.dials.crowd),
  });

  const home = state.phase === "ready" || state.phase === "check";
  const { zone, place } = placeOf(state);
  return (
    <section aria-labelledby={home ? "home-title" : undefined} aria-label={home ? undefined : t("home.title")} data-phase={state.phase} data-ready={session ? "true" : undefined} data-drill-active={active || undefined}>
      {home ? (
        <div className="mx-auto max-w-content px-5 pt-2 sm:px-8 wide:grid wide:grid-cols-[1.25fr_1fr] wide:items-end wide:gap-10 wide:pt-2">
          <h1 id="home-title" className="text-7xl font-bold tracking-display">{t("home.title")}</h1>
          <p className="mt-2 max-w-line text-lg leading-[1.4] text-muted-foreground wide:mt-0">{t("home.lead")}</p>
          <LinkNote />
        </div>
      ) : null}
      <div className={home ? "mt-2 wide:mt-3" : undefined}>
        {home ? (
          <Scene dials={state.dials} label={t("home.scene")} you={t("home.you")} />
        ) : (
          <Scene dials={state.live} rings={loudness(state)} place={place} label={t("drill.scene", { where: t(`drill.where.${zone}`) })} you={t("home.you")} />
        )}
      </div>

      {problem ? (
        <p role="status" className="mx-auto mt-3 max-w-content px-5 font-semibold sm:px-8">{t("check.problem")}</p>
      ) : null}

      {state.phase === "check" ? (
        <VolumeCheck
          tone={snap.tone}
          onPlay={() => session?.playTone()}
          onStopTone={() => session?.stopTone()}
          onDone={() => send({ type: "CHECKED" })}
          onSoundOff={() => send({ type: "SKIP_SOUND" })}
          onBack={() => send({ type: "HOME" })}
        />
      ) : state.phase === "ready" ? (
        <>
          <div role="group" aria-label={t("home.dialsLabel")} className="mx-auto max-w-content px-5 pb-2 sm:px-8 wide:grid wide:grid-cols-3 wide:gap-10">
            {DIALS.map((id) => (
              <Dial key={id} id={id} level={state.dials[id]} moved={moved.has(id)} onSet={(level) => setDial(id, level)}>
                {id === "sound" && state.dials.sound > 0 ? (
                  <label className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold">{t("alarm.label")}</span>
                    <select
                      value={alarm}
                      onChange={(e) => setAlarm(e.target.value)}
                      className="min-h-touch min-w-0 max-w-full rounded-lg border-2 border-input bg-surface px-3 text-foreground"
                    >
                      {alarmData.choices.map((choice) => (
                        <option key={choice.id} value={choice.id}>{t(`alarm.choices.${choice.id}`)}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {id === "sound" && (state.checked || recheckAsked) ? (
                  <div className="mt-2">
                    {state.checked ? (
                      <>
                        <Button type="button" variant="link" className={`${wrap} min-h-touch px-0`} onClick={() => { send({ type: "RECHECK" }); setRecheckAsked(true); }}>
                          {t("check.again")}
                        </Button>
                        <p className="text-sm text-muted-foreground">{t("check.againNote")}</p>
                      </>
                    ) : (
                      <p role="status" className="text-sm font-semibold">{t("check.againDone")}</p>
                    )}
                  </div>
                ) : null}
              </Dial>
            ))}
          </div>
          {/* Sticky inside the product only, so it never covers the story below. */}
          <div className="sticky bottom-0 z-10 mt-1 border-t-2 border-border bg-background" data-testid="start-bar">
            <div className="mx-auto flex max-w-content flex-col gap-1 px-5 py-2 sm:px-8 wide:flex-row wide:items-center wide:gap-5">
              <Button type="button" size="lg" className={`${wrap} min-h-start text-lg max-wide:w-full`} aria-describedby="start-summary" onClick={() => send({ type: "START" })}>
                {t("home.start")}
              </Button>
              <span id="start-summary" className="sr-only">{summary}</span>
              <p className="text-center text-xs text-muted-foreground wide:text-left wide:text-sm">{t("home.promise")}</p>
            </div>
          </div>
        </>
      ) : state.phase === "waiting" ? (
        <>
          <Waiting state={state} awake={snap.awake} onStartNow={() => send({ type: "START_NOW" })} />
          <DrillBar state={state} onNext={() => send({ type: "NEXT" })} onStop={() => send({ type: "STOP" })} />
          <div className="h-bar" />
        </>
      ) : state.phase === "paused" ? (
        <>
          <Paused onCarryOn={() => send({ type: "RESUME" })} />
          <DrillBar state={state} onNext={() => send({ type: "NEXT" })} onStop={() => send({ type: "STOP" })} />
          <div className="h-bar" />
        </>
      ) : state.phase === "running" ? (
        <>
          <StepCard state={state} />
          {/* In the DOM after the step and before the small buttons: Tab goes Next, Stop, Read this step (when on), Back, Turn the sound down. */}
          <DrillBar state={state} onNext={() => send({ type: "NEXT" })} onStop={() => send({ type: "STOP" })} />
          <SmallControls state={state} onBack={() => send({ type: "BACK" })} onQuieter={() => send({ type: "QUIETER" })} />
        </>
      ) : (
        <Ending
          state={state}
          onFeel={(feel) => send({ type: "FEEL", feel })}
          onDown={(dial, level) => send({ type: "SET", dial, level })}
          onHome={() => send({ type: "HOME" })}
        />
      )}
    </section>
  );
}
