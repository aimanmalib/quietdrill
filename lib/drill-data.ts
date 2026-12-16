import alarms from "@/data/alarms.json";
import dials from "@/data/dials.json";
import drill from "@/data/drill.json";
import { rulesFrom, soundConfigFrom, soundFor } from "@/lib/drill/schedule.ts";

// The data files, read once and typed for the engine. The engine itself takes them as arguments.
export const rules = rulesFrom(drill, dials);
export const soundConfig = soundConfigFrom(drill, dials, alarms);
export const alarmChoices = alarms.choices.map((choice) => choice.id);
export const defaultAlarm = alarms.default;
export const soundOf = (choice: string) => soundFor(alarms, choice);
