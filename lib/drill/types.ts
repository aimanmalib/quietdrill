// The shapes the drill engine works with. No React, no Next, no DOM types in this folder.

export type Level = 0 | 1 | 2 | 3 | 4;
export type DialId = "sound" | "surprise" | "crowd";
export type Dials = Record<DialId, Level>;
export type Phase = "ready" | "check" | "waiting" | "running" | "paused" | "stopped" | "after";
export type Feel = "okay" | "bit" | "much";

export type State = {
  phase: Phase;
  /** Where Carry on goes back to. */
  resumeTo: null | "waiting" | "running";
  pausedAt: number | null;
  /** What the student chose. */
  dials: Dials;
  /** What the current drill uses. Only ever goes down. */
  live: Dials;
  /** The dials at the moment the last drill began. */
  lastRun: Dials | null;
  step: number;
  /** Seconds on the session clock. */
  alarmAt: number | null;
  /** The earliest and latest moment the alarm may start, as shown on screen. */
  window: [number, number] | null;
  /** The volume check was finished since the page was opened. */
  checked: boolean;
  feel: Feel | null;
};

/** Events that can start a drill or move its clock carry the time, so the reducer never reads a clock itself. */
export type Event =
  | { type: "SET"; dial: DialId; level: Level }
  | { type: "RECHECK" }
  | { type: "START" | "CHECKED" | "SKIP_SOUND"; now: number; random: number }
  | { type: "TICK" | "HIDE" | "RESUME"; now: number }
  | { type: "START_NOW" | "NEXT" | "BACK" | "QUIETER" | "STOP" | "HOME" }
  | { type: "FEEL"; feel: Feel };

/** What a step does to the sound: one level lower, or off. Without a value the sound stays as it is. */
export type StepSound = "lower" | "off";

export type Rules = {
  /** For each Surprise level: the earliest and latest start, in seconds after Start. */
  windows: [number, number][];
  steps: { sound?: StepSound }[];
  /** After Carry on, the alarm waits at least this many seconds. */
  resumeMinS: number;
};

export type SoundId = "three-beeps" | "bell" | "long-horn" | "slow-whoop" | "voice";

export type SoundConfig = {
  /** Peak gain for each Sound level (1 = full scale). Level 0 is exactly 0. */
  caps: number[];
  /** Hallway murmur for each Crowd level, 0 to 1. */
  murmur: number[];
  /** Seconds of fade-in for each Surprise level. */
  fadeIn: number[];
  resumeFadeIn: number;
  mix: { alarm: number; murmur: number };
  /** Gain that makes every alarm sound equally loud. */
  trims: Record<SoundId, number>;
  checkToneTrim: number;
  files: Partial<Record<SoundId, string>>;
  ramp: number;
  settle: number;
  shortestRamp: number;
  checkToneLevel: Level;
  previewLevel: Level;
  startTimeout: number;
};
