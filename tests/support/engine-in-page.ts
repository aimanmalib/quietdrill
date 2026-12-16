import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import ts from "typescript";

const root = join(__dirname, "..", "..");
const json = (file: string) => JSON.parse(readFileSync(join(root, file), "utf8"));
const PREFIX = "/__engine/";

/**
 * Serves the real engine files to a page as modules, with the types removed and nothing else changed, so the sound is
 * measured in the browser that will play it. `change` edits one file first, to prove that a broken engine is noticed.
 */
export async function openEngine(page: Page, change?: { file: string; edit: (code: string) => string }) {
  await page.route(`**${PREFIX}**`, (route) => {
    const file = new URL(route.request().url()).pathname.slice(PREFIX.length);
    let code = readFileSync(join(root, file), "utf8");
    if (change?.file === file) {
      const edited = change.edit(code);
      if (edited === code) throw new Error(`the change to ${file} matched nothing`);
      code = edited;
    }
    if (file.endsWith(".ts")) {
      code = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    }
    return route.fulfill({ contentType: "text/javascript", body: code });
  });
  await page.goto("/about"); // any page of this site: the modules and the voice file need its address
  await page.evaluate(
    async ([prefix, drill, dials, alarms]) => {
      const load = (file: string) => import(prefix + file);
      const [player, synth, schedule, ruler] = await Promise.all(
        ["lib/drill/player.ts", "lib/drill/synth.ts", "lib/drill/schedule.ts", "scripts/loudness.mjs"].map(load),
      );
      const config = schedule.soundConfigFrom(drill, dials, alarms);
      const rate = 48_000;
      const made = new Map<string, Promise<Float32Array>>();
      const samples = (id: string) => {
        if (!made.has(id)) {
          made.set(id, (async () => {
            if (id === "check-tone") return synth.checkTone(rate);
            if (id === "murmur") return synth.murmur(rate);
            if (!config.files[id]) return synth.ALARMS[id](rate);
            const file = await (await fetch(config.files[id])).arrayBuffer();
            const decoded = await new OfflineAudioContext(1, rate, rate).decodeAudioData(file);
            return synth.normalize(decoded.getChannelData(0).slice());
          })());
        }
        return made.get(id)!;
      };
      /** Renders a chain the way the player builds it. `presses` are the moments Stop or "turn down" is pressed. */
      const render = async (o: { sound: string; level: number; trim?: number; crowd?: number; fadeIn?: number; seconds: number; presses?: [number, "stop" | number][] }) => {
        const ctx = new OfflineAudioContext(1, o.seconds * rate, rate);
        const tone = o.sound === "check-tone";
        const chain = player.buildChain(ctx, {
          config,
          main: player.toBuffer(ctx, await samples(o.sound)),
          trim: o.trim ?? (tone ? config.checkToneTrim : config.trims[o.sound]),
          crowd: o.crowd ? { buffer: player.toBuffer(ctx, await samples("murmur")), level: o.crowd } : undefined,
          level: o.level,
          fadeIn: o.fadeIn ?? 0.001,
          at: 0,
        });
        for (const [at, what] of o.presses ?? []) what === "stop" ? chain.stop(at) : chain.lowerTo(what, at);
        return (await ctx.startRendering()).getChannelData(0);
      };
      const peak = (y: Float32Array, from = 0, to = y.length / rate) => {
        let max = 0;
        for (let i = Math.max(0, Math.ceil(from * rate)); i < Math.min(y.length, to * rate); i++) max = Math.max(max, Math.abs(y[i]));
        return max;
      };
      Object.assign(window, { engine: { config, rate, samples, render, peak, loudnessDb: ruler.loudnessDb } });
    },
    [PREFIX, json("data/drill.json"), json("data/dials.json"), json("data/alarms.json")] as const,
  );
}

export type Engine = {
  config: { caps: number[]; trims: Record<string, number>; fadeIn: number[]; settle: number };
  rate: number;
  render: (o: { sound: string; level: number; trim?: number; crowd?: number; fadeIn?: number; seconds: number; presses?: [number, "stop" | number][] }) => Promise<Float32Array>;
  peak: (y: Float32Array, from?: number, to?: number) => number;
  loudnessDb: (y: Float32Array, rate: number) => number;
};
