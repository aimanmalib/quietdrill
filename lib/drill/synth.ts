// Every sound is a pure function: one loop, peak exactly 1.0. The player only multiplies it by gains below 1,
// so the loudness limit is arithmetic. Pass the sample rate of the audio context.
import type { SoundId } from "./types.ts";

const TAU = Math.PI * 2;

/** Scales a loop so its peak is 1.0. Also used on the recorded voice after it is decoded. */
export function normalize(samples: Float32Array): Float32Array {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < samples.length; i++) samples[i] /= peak;
  return samples;
}

/** 0 outside on..off, 1 inside, with short slopes so nothing clicks. */
const pulse = (t: number, on: number, off: number, attack = 0.012, release = 0.02) =>
  t < on || t >= off ? 0 : Math.min(1, (t - on) / attack, (off - t) / release);

const loop = (seconds: number, rate: number, at: (t: number) => number) => {
  const out = new Float32Array(Math.round(seconds * rate));
  for (let i = 0; i < out.length; i++) out[i] = at(i / rate);
  return normalize(out);
};

/** Three-pulse pattern: half a second on, half a second off, three times, then a pause. */
const threeBeeps = (rate: number) =>
  loop(4, rate, (t) => {
    const level = pulse(t, 0, 0.5) + pulse(t, 1, 1.5) + pulse(t, 2, 2.5);
    return level && level * (Math.sin(TAU * 3000 * t) + Math.sin(TAU * 9000 * t) / 3);
  });

function bell(rate: number) {
  const seconds = 2;
  const strike = 0.08;
  const out = new Float32Array(Math.round(seconds * rate));
  // frequency in Hz, strength, decay in seconds
  const partials = [[700, 1, 0.3], [1405, 0.8, 0.22], [1680, 0.6, 0.18], [2110, 0.5, 0.14], [3150, 0.4, 0.1], [3735, 0.3, 0.07]];
  // Strikes before zero leave their tail in the loop, so the seam is not audible.
  for (let k = -12; k < Math.round(seconds / strike); k++) {
    const start = k * strike;
    for (const [hz, strength, decay] of partials) {
      for (let i = Math.max(0, Math.round(start * rate)); i < out.length; i++) {
        const u = i / rate - start;
        if (u > decay * 7) break;
        out[i] += strength * Math.min(1, Math.max(0, u) / 0.0015) * Math.exp(-u / decay) * Math.sin(TAU * hz * u);
      }
    }
  }
  return normalize(out);
}

const longHorn = (rate: number) =>
  loop(1, rate, (t) => {
    let sum = 0;
    for (const hz of [440, 554]) for (let h = 1; h * hz < 4500; h++) sum += Math.sin(TAU * hz * h * t) / h;
    return sum;
  });

function slowWhoop(rate: number) {
  let phase = 0;
  return loop(4, rate, (t) => {
    phase += (TAU * (t < 3.5 ? 500 + (700 * t) / 3.5 : 1200)) / rate;
    return pulse(t, 0, 3.5, 0.02, 0.03) * (Math.sin(phase) + Math.sin(3 * phase) / 3 + Math.sin(5 * phase) / 5);
  });
}

/** Soft swells at 1000 and 3000 Hz: small phone speakers play these, so the check matches the alarm. */
export const checkTone = (rate: number) =>
  loop(2, rate, (t) => {
    const level = t < 1.4 ? Math.sin((Math.PI * t) / 1.4) ** 2 : 0;
    return level * (Math.sin(TAU * 1000 * t) + 0.5 * Math.sin(TAU * 3000 * t));
  });

/** A full hallway heard from a distance: filtered noise, no words. Same seed, same noise, every time. */
export function murmur(rate: number) {
  const length = 6 * rate;
  const overlap = Math.round(rate / 2);
  const raw = new Float32Array(length + overlap);
  let seed = 20261216;
  const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32) * 2 - 1;
  const kLow = 1 - Math.exp((-TAU * 900) / rate);
  const kHigh = Math.exp((-TAU * 220) / rate);
  let low = 0, high = 0, before = 0;
  for (let i = 0; i < raw.length; i++) {
    low += kLow * (noise() - low);
    high = kHigh * (high + low - before);
    before = low;
    const t = i / rate;
    raw[i] = high * (0.72 + 0.14 * Math.sin((TAU * t * 2) / 3 + 1) + 0.14 * Math.sin((TAU * t * 5) / 3));
  }
  const out = raw.slice(0, length);
  for (let i = 0; i < overlap; i++) out[i] = raw[i] * (i / overlap) + raw[length + i] * (1 - i / overlap);
  return normalize(out);
}

/** The alarms made here. The voice is a short file instead. */
export const ALARMS: Record<Exclude<SoundId, "voice">, (rate: number) => Float32Array> = {
  "three-beeps": threeBeeps,
  bell,
  "long-horn": longHorn,
  "slow-whoop": slowWhoop,
};
