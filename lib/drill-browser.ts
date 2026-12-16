"use client";

// The browser side of the drill: audio, clock, page visibility and screen wake lock, handed to the engine as arguments.
// The engine in lib/drill/ never touches the browser itself.
import { createPlayer } from "@/lib/drill/player.ts";
import { createSession } from "@/lib/drill/session.ts";
import type { SoundId } from "@/lib/drill/types.ts";
import { rules, soundConfig } from "@/lib/drill-data";

type WakeLock = { release: () => Promise<void>; addEventListener: (type: "release", fn: () => void) => void };
type WithWakeLock = Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLock> } };
type WithWebkitAudio = Window & { webkitAudioContext?: typeof AudioContext };

const after = (seconds: number, fn: () => void) => {
  const id = window.setTimeout(fn, Math.max(0, seconds) * 1000);
  return () => window.clearTimeout(id);
};

/** The sound chain with its limits, in this browser. The teacher's Listen button uses it too. */
export function createBrowserPlayer(onProblem: () => void) {
  return createPlayer({
    config: soundConfig,
    createContext: () => new (window.AudioContext ?? (window as WithWebkitAudio).webkitAudioContext!)(),
    loadFile: async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`${response.status} ${path}`);
      return response.arrayBuffer();
    },
    after,
    onProblem,
  });
}

export function createBrowserSession({ alarm, onProblem }: { alarm: () => SoundId; onProblem: () => void }) {
  const player = createBrowserPlayer(onProblem);
  return createSession({
    rules,
    sound: soundConfig,
    player,
    alarm,
    now: () => performance.now() / 1000,
    random: Math.random,
    after,
    page: {
      hidden: () => document.visibilityState === "hidden",
      onChange: (fn) => {
        document.addEventListener("visibilitychange", fn);
        return () => document.removeEventListener("visibilitychange", fn);
      },
    },
    keepAwake: async (onLost) => {
      const api = (navigator as WithWakeLock).wakeLock;
      if (!api) throw new Error("no wake lock");
      const lock = await api.request("screen");
      lock.addEventListener("release", onLost);
      return () => void lock.release().catch(() => {});
    },
  });
}
