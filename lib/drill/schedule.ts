// Turns the data files into the numbers the engine uses, and picks the moment the alarm starts.
import type { Level, Rules, SoundConfig, SoundId, StepSound } from "./types.ts";

type DialLevel = { id: string; capDb?: number | null; windowS?: number[]; fadeInS?: number; people?: number; murmur?: number };
export type DialsData = { dials: { id: string; levels: DialLevel[] }[] };
export type DrillData = {
  steps: { id: string; scene: string; sound?: string }[];
  resume: { minWaitS: number; fadeInS: number };
  sound: {
    mix: { alarm: number; murmur: number };
    rampS: number;
    settleS: number;
    shortestRampS: number;
    checkToneLevel: number;
    previewLevel: number;
    startTimeoutS: number;
  };
};
export type AlarmsData = {
  default: string;
  choices: { id: string; plays: string }[];
  sounds: Record<string, { trimDb: number; file?: string }>;
  checkTone: { trimDb: number };
};

export const gain = (db: number) => 10 ** (db / 20);

const levelsOf = (data: DialsData, id: string) => {
  const dial = data.dials.find((d) => d.id === id);
  if (!dial) throw new Error(`dials.json has no "${id}" dial`);
  return dial.levels;
};

export function rulesFrom(drill: DrillData, dials: DialsData): Rules {
  return {
    windows: levelsOf(dials, "surprise").map((l) => [l.windowS![0], l.windowS![1]]),
    steps: drill.steps.map((s) => ({ sound: s.sound as StepSound | undefined })),
    resumeMinS: drill.resume.minWaitS,
  };
}

export function soundConfigFrom(drill: DrillData, dials: DialsData, alarms: AlarmsData): SoundConfig {
  const sounds = Object.entries(alarms.sounds);
  return {
    caps: levelsOf(dials, "sound").map((l) => (l.capDb == null ? 0 : gain(l.capDb))),
    murmur: levelsOf(dials, "crowd").map((l) => l.murmur!),
    fadeIn: levelsOf(dials, "surprise").map((l) => l.fadeInS!),
    resumeFadeIn: drill.resume.fadeInS,
    mix: drill.sound.mix,
    trims: Object.fromEntries(sounds.map(([id, s]) => [id, gain(s.trimDb)])) as Record<SoundId, number>,
    checkToneTrim: gain(alarms.checkTone.trimDb),
    files: Object.fromEntries(sounds.flatMap(([id, s]) => (s.file ? [[id, s.file]] : []))),
    ramp: drill.sound.rampS,
    settle: drill.sound.settleS,
    shortestRamp: drill.sound.shortestRampS,
    checkToneLevel: drill.sound.checkToneLevel as Level,
    previewLevel: drill.sound.previewLevel as Level,
    startTimeout: drill.sound.startTimeoutS,
  };
}

/** Which sound a choice plays: "Not sure" plays the three beeps. */
export const soundFor = (alarms: AlarmsData, choice: string) =>
  (alarms.choices.find((c) => c.id === choice) ?? alarms.choices.find((c) => c.id === alarms.default)!).plays as SoundId;

/** Picks the start once, inside the window the student is shown. `random` is 0 to 1. */
export function pickStart([from, to]: [number, number], now: number, random: number): { window: [number, number]; alarmAt: number } {
  return { window: [now + from, now + to], alarmAt: now + from + random * (to - from) };
}

/** After a pause: keep the time that was left, but never less than `min` seconds. The window moves with the alarm. */
export function moveStart(alarmAt: number, window: [number, number], pausedAt: number, now: number, min: number) {
  const next = Math.max(alarmAt + (now - pausedAt), now + min);
  const shift = next - alarmAt;
  return { alarmAt: next, window: [window[0] + shift, window[1] + shift] as [number, number] };
}
