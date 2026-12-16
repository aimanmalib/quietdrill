// Connects the pure machine to the outside world: clock, page visibility, screen wake lock and the player.
// Everything from outside arrives as an argument, so the whole session runs in a test without a browser.
import { initialState, isActive, loudness, reduce } from "./machine.ts";
import type { Player } from "./player.ts";
import type { DialId, Feel, Level, Rules, SoundConfig, SoundId, State } from "./types.ts";

/** What a button or key can ask for. The session adds the time. */
export type Action =
  | { type: "SET"; dial: DialId; level: Level }
  | { type: "FEEL"; feel: Feel }
  | { type: "START" | "CHECKED" | "SKIP_SOUND" | "RESUME" }
  | { type: "RECHECK" }
  | { type: "START_NOW" | "NEXT" | "BACK" | "QUIETER" | "STOP" | "HOME" };

export type Snapshot = {
  state: State;
  /** The soft tone of the volume check is playing. */
  tone: boolean;
  /** The screen is kept on. False when the browser refuses or cannot. */
  awake: boolean;
};

export type SessionDeps = {
  rules: Rules;
  sound: SoundConfig;
  player: Pick<Player, "unlock" | "prepare" | "play" | "playCheckTone" | "lowerTo" | "stop">;
  /** Which alarm to play. Read once, when a drill begins. */
  alarm: () => SoundId;
  /** Seconds, never going backwards. */
  now: () => number;
  /** 0 to 1. */
  random: () => number;
  after: (seconds: number, fn: () => void) => () => void;
  page: { hidden: () => boolean; onChange: (fn: () => void) => () => void };
  /** Asks the browser to keep the screen on. Rejects when it will not. */
  keepAwake: (onLost: () => void) => Promise<() => void>;
};

export function createSession({ rules, sound, player, alarm, now, random, after, page, keepAwake }: SessionDeps) {
  let snapshot: Snapshot = { state: initialState(), tone: false, awake: false };
  let chosen = alarm();
  let carriedOn = false;
  let cancelTick = () => {};
  let release: (() => void) | null = null;
  let wakeTurn = 0;
  const listeners = new Set<() => void>();

  const publish = (change: Partial<Snapshot>) => {
    snapshot = { ...snapshot, ...change };
    for (const listener of listeners) listener();
  };

  const letSleep = () => {
    wakeTurn++;
    release?.();
    release = null;
    if (snapshot.awake) publish({ awake: false });
  };
  const stayAwake = async () => {
    letSleep();
    const turn = wakeTurn;
    const lost = () => {
      if (turn !== wakeTurn) return;
      release = null;
      publish({ awake: false });
    };
    try {
      const done = await keepAwake(lost);
      if (turn !== wakeTurn) return done(); // the drill ended while the browser was deciding
      release = done;
      publish({ awake: true });
    } catch {
      lost();
    }
  };

  const schedule = (state: State) => {
    cancelTick();
    cancelTick = () => {};
    if (state.phase !== "waiting") return;
    cancelTick = after(Math.max(0, state.alarmAt! - now()), () => {
      dispatch({ type: "TICK", now: now() });
      if (snapshot.state.phase === "waiting") schedule(snapshot.state); // a timer may fire a little early
    });
  };

  /** The sound follows the state. There is no other way to start, lower or stop the alarm. */
  const follow = (before: State, state: State) => {
    const from = loudness(before);
    const to = loudness(state);
    if (from === 0 && to > 0) {
      const normal = sound.fadeIn[state.lastRun!.surprise];
      const fadeIn = carriedOn ? Math.max(normal, sound.resumeFadeIn) : normal;
      void player.play({ sound: chosen, level: state.live.sound, crowd: state.live.crowd, fadeIn });
    } else if (to === 0 && from > 0) player.stop();
    else if (to < from) player.lowerTo(state.live.sound);
  };

  function dispatch(event: Parameters<typeof reduce>[1]) {
    const before = snapshot.state;
    const state = reduce(before, event, rules);
    if (state === before) return;
    const begins = !isActive(before) && isActive(state);
    if (begins) {
      chosen = alarm();
      carriedOn = false;
    }
    if (before.phase === "paused" && isActive(state)) carriedOn = true;
    const leavesCheck = before.phase === "check";
    if (leavesCheck && snapshot.tone) player.stop();
    if ((begins || before.phase === "paused") && state.live.sound > 0) {
      player.unlock();
      player.prepare(chosen, state.live.crowd);
    }
    follow(before, state);
    publish({ state, tone: leavesCheck ? false : snapshot.tone });
    schedule(state);
    if (begins || (before.phase === "paused" && isActive(state))) void stayAwake();
    else if (isActive(before) && !isActive(state)) letSleep();
  }

  const stopTone = () => {
    if (!snapshot.tone) return;
    player.stop();
    publish({ tone: false });
  };

  const offPage = page.onChange(() => {
    if (!page.hidden()) return;
    stopTone();
    dispatch({ type: "HIDE", now: now() });
  });

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    send(action: Action) {
      switch (action.type) {
        case "START":
        case "CHECKED":
        case "SKIP_SOUND":
          return dispatch({ type: action.type, now: now(), random: random() });
        case "RESUME":
          return dispatch({ type: "RESUME", now: now() });
        default:
          return dispatch(action);
      }
    },
    /** The soft tone exists only inside the volume check. */
    playTone() {
      if (snapshot.state.phase !== "check" || snapshot.tone) return;
      player.unlock();
      void player.playCheckTone();
      publish({ tone: true });
    },
    stopTone,
    dispose() {
      offPage();
      cancelTick();
      letSleep();
      player.stop();
      listeners.clear();
    },
  };
}

export type Session = ReturnType<typeof createSession>;
