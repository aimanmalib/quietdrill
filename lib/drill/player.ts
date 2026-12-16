// Plays the alarm. Three gains in series, one job each: fade in (0 to 1), level (only goes down), stop (1 to 0).
// Each of fade and stop is scheduled once per chain. With a single gain, a Stop pressed during the fade-in is undone by it.
import { ALARMS, checkTone, murmur, normalize } from "./synth.ts";
import type { Level, SoundConfig, SoundId } from "./types.ts";

export type Chain = {
  lowerTo(level: Level, at?: number): void;
  stop(at?: number): void;
  /** Silence now, without a ramp. For an audio context that is not running, where a ramp would wait and play later. */
  cut(): void;
};

type ChainOptions = {
  config: SoundConfig;
  main: AudioBuffer;
  trim: number;
  /** Hallway murmur; leave out for the check tone. */
  crowd?: { buffer: AudioBuffer; level: Level };
  level: Level;
  fadeIn: number;
  at?: number;
};

export function toBuffer(ctx: BaseAudioContext, samples: Float32Array): AudioBuffer {
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

export function buildChain(ctx: BaseAudioContext, { config, main, trim, crowd, level, fadeIn, at = ctx.currentTime }: ChainOptions): Chain {
  const fade = ctx.createGain();
  const loud = ctx.createGain();
  const halt = ctx.createGain();
  fade.connect(loud).connect(halt).connect(ctx.destination);
  fade.gain.setValueAtTime(0, at);
  fade.gain.linearRampToValueAtTime(1, at + fadeIn);
  let target = config.caps[level];
  let rampEnd = at;
  loud.gain.setValueAtTime(target, at);
  halt.gain.setValueAtTime(1, at);

  const sources: AudioBufferSourceNode[] = [];
  const add = (buffer: AudioBuffer, share: number) => {
    const source = ctx.createBufferSource();
    const mix = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    mix.gain.setValueAtTime(share, at);
    source.connect(mix).connect(fade);
    source.start(at);
    sources.push(source);
  };
  add(main, config.mix.alarm * trim);
  if (crowd && config.murmur[crowd.level] > 0) add(crowd.buffer, config.mix.murmur * config.murmur[crowd.level]);

  let stopped = false;
  return {
    lowerTo(next, now = ctx.currentTime) {
      const value = config.caps[next];
      if (stopped || value >= target) return;
      // A second press waits for the first ramp, then still arrives within the settle time.
      const start = Math.max(now, rampEnd);
      const end = Math.max(Math.min(start + config.ramp, now + config.settle), start + config.shortestRamp);
      loud.gain.setValueAtTime(target, start);
      loud.gain.linearRampToValueAtTime(value, end);
      target = value;
      rampEnd = end;
    },
    stop(now = ctx.currentTime) {
      if (stopped) return;
      stopped = true;
      halt.gain.setValueAtTime(1, now);
      halt.gain.linearRampToValueAtTime(0, now + config.ramp);
      for (const source of sources) source.stop(now + config.settle);
    },
    cut() {
      stopped = true;
      halt.disconnect();
      for (const source of sources) source.stop();
    },
  };
}

export type PlayRequest = { sound: SoundId; level: Level; crowd: Level; fadeIn: number };

export type PlayerDeps = {
  config: SoundConfig;
  createContext: () => AudioContext;
  loadFile: (path: string) => Promise<ArrayBuffer>;
  /** Runs `fn` after some seconds; returns a cancel function. */
  after: (seconds: number, fn: () => void) => () => void;
  /** Sound could not start. Everything else keeps working. */
  onProblem: () => void;
};

export function createPlayer({ config, createContext, loadFile, after, onProblem }: PlayerDeps) {
  let ctx: AudioContext | null = null;
  let chain: Chain | null = null;
  /** Stopped, but maybe still fading. */
  let leaving: Chain | null = null;
  let cancelWatch = () => {};
  /** What should be playing. A newer request, or a stop, makes an older one stale. */
  let wanted: { level: Level } | null = null;
  const buffers = new Map<string, Promise<AudioBuffer>>();

  const make = (key: string, build: (c: AudioContext) => AudioBuffer | Promise<AudioBuffer>) => {
    let buffer = buffers.get(key);
    if (!buffer) {
      buffer = (async () => build(ctx!))();
      buffers.set(key, buffer);
      buffer.catch(() => buffers.delete(key)); // a failed download may be tried again
    }
    return buffer;
  };
  const alarm = (id: SoundId) =>
    make(id, async (c) => {
      const file = config.files[id];
      if (!file) return toBuffer(c, ALARMS[id as Exclude<SoundId, "voice">](c.sampleRate));
      const decoded = await c.decodeAudioData(await loadFile(file));
      return toBuffer(c, normalize(decoded.getChannelData(0).slice()));
    });

  const silence = () => {
    cancelWatch();
    wanted = null;
    if (ctx && chain) {
      if (ctx.state === "running") chain.stop();
      else chain.cut();
    }
    leaving = chain ?? leaving;
    chain = null;
  };

  /** Starts once the buffers are ready, and only if nothing newer was asked for meanwhile. */
  const begin = async (level: Level, build: (c: AudioContext, level: Level) => Promise<(level: Level) => Chain>) => {
    silence();
    if (level === 0) return;
    const request = { level };
    wanted = request;
    try {
      if (!ctx) throw new Error("no audio");
      const c = ctx;
      const start = await build(c, level);
      if (wanted !== request) return;
      chain = start(request.level);
      cancelWatch = after(config.startTimeout, () => {
        if (wanted === request && c.state !== "running") {
          silence();
          onProblem();
        }
      });
    } catch {
      if (wanted !== request) return;
      wanted = null;
      onProblem();
    }
  };

  return {
    /** Call inside a click or key press: browsers only allow sound that a person asked for. */
    unlock() {
      try {
        ctx ??= createContext();
        if (ctx.state === "running") return;
        // Phones put audio to sleep when the page is hidden, sometimes in the middle of a fade. Drop what is left of it,
        // or it would be heard for a moment on waking up.
        leaving?.cut();
        leaving = null;
        ctx.resume().catch(onProblem);
      } catch {
        ctx = null;
        onProblem();
      }
    },
    /** Makes the sounds ahead of time, so the alarm starts on the second it should. */
    prepare(sound: SoundId, crowd: Level) {
      if (!ctx) return;
      alarm(sound).catch(() => {}); // play() reports it if it still fails then
      if (crowd > 0) make("murmur", (c) => toBuffer(c, murmur(c.sampleRate))).catch(() => {});
    },
    play({ sound, level, crowd, fadeIn }: PlayRequest) {
      return begin(level, async (c) => {
        const main = await alarm(sound);
        const people = crowd > 0 ? { buffer: await make("murmur", (x) => toBuffer(x, murmur(x.sampleRate))), level: crowd } : undefined;
        return (now) => buildChain(c, { config, main, trim: config.trims[sound], crowd: people, level: now, fadeIn });
      });
    },
    playCheckTone() {
      return begin(config.checkToneLevel, async (c) => {
        const main = await make("check-tone", (x) => toBuffer(x, checkTone(x.sampleRate)));
        return (now) => buildChain(c, { config, main, trim: config.checkToneTrim, level: now, fadeIn: config.ramp });
      });
    },
    lowerTo(level: Level) {
      if (!wanted || level >= wanted.level) return;
      if (level === 0) return silence();
      wanted.level = level;
      chain?.lowerTo(level);
    },
    stop: silence,
    close() {
      silence();
      const old = ctx;
      ctx = null;
      buffers.clear();
      old?.close().catch(() => {});
    },
  };
}

export type Player = ReturnType<typeof createPlayer>;
