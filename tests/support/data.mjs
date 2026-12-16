import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rulesFrom, soundConfigFrom } from "../../lib/drill/schedule.ts";

export const root = join(fileURLToPath(import.meta.url), "..", "..", "..");
export const json = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
export const data = Object.fromEntries(["drill", "dials", "alarms", "plan", "sources"].map((name) => [name, json(`data/${name}.json`)]));
export const rules = rulesFrom(data.drill, data.dials);
export const sound = soundConfigFrom(data.drill, data.dials, data.alarms);
