"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import alarmData from "@/data/alarms.json";
import { useT } from "@/components/kit/providers";
import { Button } from "@/components/ui/button";
import { Dial, levelName } from "@/components/drill/dial";
import { Scene } from "@/components/drill/scene";
import { VolumeCheck } from "@/components/drill/volume-check";
import { initialState, isActive } from "@/lib/drill/machine.ts";
import type { Session, Snapshot } from "@/lib/drill/session.ts";
import type { DialId, Level } from "@/lib/drill/types.ts";
import { createBrowserSession } from "@/lib/drill-browser";
import { defaultAlarm, soundOf } from "@/lib/drill-data";

const DIALS: DialId[] = ["sound", "surprise", "crowd"];
const FIRST: Snapshot = { state: initialState(), tone: false, awake: false };
const none = () => () => {};
const wrap = "h-auto max-w-full py-2 text-center whitespace-normal";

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

  const snap = useSyncExternalStore(session?.subscribe ?? none, session?.getSnapshot ?? (() => FIRST), () => FIRST);
  const { state } = snap;
  const send = (action: Parameters<Session["send"]>[0]) => session?.send(action);

  // Esc is Stop, from the moment Start is pressed.
  useEffect(() => {
    if (!isActive(state)) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && session?.send({ type: "STOP" });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, session]);

  const setDial = (dial: DialId, level: Level) => {
    send({ type: "SET", dial, level });
    setMoved((before) => (before.has(dial) ? before : new Set(before).add(dial)));
  };
  const summary = t("home.startLabel", {
    sound: levelName(t, "sound", state.dials.sound),
    surprise: levelName(t, "surprise", state.dials.surprise),
    crowd: levelName(t, "crowd", state.dials.crowd),
  });

  return (
    <section aria-labelledby="home-title" data-phase={state.phase} data-ready={session ? "true" : undefined}>
      <div className="mx-auto max-w-content px-5 pt-2 sm:px-8 wide:grid wide:grid-cols-[1.25fr_1fr] wide:items-end wide:gap-10 wide:pt-2">
        <h1 id="home-title" className="text-7xl font-bold tracking-display">{t("home.title")}</h1>
        <p className="mt-2 max-w-line text-lg leading-[1.4] text-muted-foreground wide:mt-0">{t("home.lead")}</p>
      </div>
      <div className="mt-2 wide:mt-3">
        <Scene dials={state.dials} label={t("home.scene")} you={t("home.you")} />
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
      ) : (
        // Until the eight steps arrive (next slice): the drill is running, and Stop ends it.
        <div className="mx-auto max-w-content px-5 py-6 sm:px-8" data-testid="drill-interim">
          {isActive(state) ? (
            <div className="flex flex-wrap items-center gap-4">
              <p className="max-w-line">{t("drill.interim")}</p>
              <Button type="button" size="lg" className="bg-stop text-stop-foreground hover:bg-stop/90" onClick={() => send({ type: "STOP" })}>
                {t("drill.stop")}
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="lg" onClick={() => send({ type: "HOME" })}>{t("check.back")}</Button>
          )}
        </div>
      )}
    </section>
  );
}
