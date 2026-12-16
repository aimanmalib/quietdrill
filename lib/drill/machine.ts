// The drill as a pure function: (state, event) -> state. Time and chance arrive inside the event.
// An event that has no meaning in the current phase returns the same state object.
import { moveStart, pickStart } from "./schedule.ts";
import type { Dials, Event, Rules, State } from "./types.ts";

const ZERO: Dials = { sound: 0, surprise: 0, crowd: 0 };

export const initialState = (): State => ({
  phase: "ready",
  resumeTo: null,
  pausedAt: null,
  dials: ZERO,
  live: ZERO,
  lastRun: null,
  step: 0,
  alarmAt: null,
  window: null,
  checked: false,
  feel: null,
});

/** How loud the alarm is right now. It is read from the state, never commanded separately. */
export const loudness = (state: State) => (state.phase === "running" ? state.live.sound : 0);

/** A drill is under way: the menu is hidden and Stop is on screen. */
export const isActive = (state: State) => state.phase === "waiting" || state.phase === "running" || state.phase === "paused";

const lower = (level: number) => Math.max(0, level - 1) as Dials["sound"];

function enter(state: State, rules: Rules, now: number, random: number): State {
  const next: State = { ...state, live: state.dials, lastRun: state.dials, step: 1, alarmAt: null, window: null };
  if (state.dials.surprise === 0) return { ...next, phase: "running" };
  return { ...next, phase: "waiting", ...pickStart(rules.windows[state.dials.surprise], now, random) };
}

function goNext(state: State, rules: Rules): State {
  if (state.step >= rules.steps.length) return { ...state, phase: "after" };
  const step = state.step + 1;
  const effect = rules.steps[step - 1].sound;
  let sound = state.live.sound;
  if (effect === "off") sound = 0;
  // One level under where the drill began, but a drill with sound stays audible here. Going back and forth changes nothing.
  if (effect === "lower") sound = Math.min(sound, Math.max(1, state.lastRun!.sound - 1)) as Dials["sound"];
  return { ...state, step, live: { ...state.live, sound } };
}

export function reduce(state: State, event: Event, rules: Rules): State {
  const { phase } = state;
  switch (event.type) {
    case "SET": {
      const from = state.dials[event.dial];
      const allowed = phase === "ready" || (phase === "after" && event.level < from);
      if (!allowed || event.level === from || ![0, 1, 2, 3, 4].includes(event.level)) return state;
      return { ...state, dials: { ...state.dials, [event.dial]: event.level } };
    }
    case "RECHECK":
      return phase === "ready" && state.checked ? { ...state, checked: false } : state;
    case "START":
      if (phase !== "ready") return state;
      if (state.dials.sound > 0 && !state.checked) return { ...state, phase: "check" };
      return enter(state, rules, event.now, event.random);
    case "CHECKED":
      return phase === "check" ? enter({ ...state, checked: true }, rules, event.now, event.random) : state;
    case "SKIP_SOUND":
      return phase === "check" ? enter({ ...state, dials: { ...state.dials, sound: 0 } }, rules, event.now, event.random) : state;
    case "TICK":
      return phase === "waiting" && event.now >= state.alarmAt! ? { ...state, phase: "running", alarmAt: null, window: null } : state;
    case "START_NOW":
      return phase === "waiting" ? { ...state, phase: "running", alarmAt: null, window: null } : state;
    case "NEXT":
      return phase === "running" ? goNext(state, rules) : state;
    case "BACK":
      return phase === "running" && state.step > 1 ? { ...state, step: state.step - 1 } : state;
    case "QUIETER": {
      if (phase !== "running" || state.live.sound === 0) return state;
      const sound = lower(state.live.sound);
      return { ...state, live: { ...state.live, sound }, dials: { ...state.dials, sound } };
    }
    case "HIDE":
      if (phase !== "waiting" && phase !== "running") return state;
      return { ...state, phase: "paused", resumeTo: phase, pausedAt: event.now };
    case "RESUME": {
      if (phase !== "paused") return state;
      const next: State = { ...state, phase: state.resumeTo!, resumeTo: null, pausedAt: null };
      if (state.alarmAt === null) return next;
      return { ...next, ...moveStart(state.alarmAt, state.window!, state.pausedAt!, event.now, rules.resumeMinS) };
    }
    case "STOP":
      if (!isActive(state)) return state;
      return { ...state, phase: "stopped", live: ZERO, alarmAt: null, window: null, resumeTo: null, pausedAt: null };
    case "FEEL":
      if (phase !== "after") return state;
      return { ...state, feel: event.feel, dials: event.feel === "much" ? ZERO : state.dials };
    case "HOME":
      return phase === "check" || phase === "stopped" || phase === "after" ? { ...state, phase: "ready", feel: null } : state;
    default:
      return state;
  }
}
