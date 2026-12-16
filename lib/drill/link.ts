// A teacher's setup inside a link: /#s=<base64url of UTF-8 JSON>. The part after # never reaches a server.
// A link can set the alarm sound and the school details. It cannot carry a dial level.

export type SetupRules = {
  version: number;
  linkMax: number;
  meetAtMax: number;
  leaderMax: number;
  minutes: number[];
  times: string[];
  noteMax: number;
};

export type Setup = {
  alarm?: string;
  meetAt?: string;
  leader?: string;
  minutes?: number;
  /** YYYY-MM-DD */
  date?: string;
  time?: string;
  note?: string;
};

export type Decoded = { status: "none" } | { status: "broken" } | { status: "ok"; setup: Setup };

const PREFIX = "s=";
// Control characters, line separators, text-direction overrides and halves of broken characters.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]|[\ud800-\udfff]/gu;
const HALVES = /[\ud800-\udfff]/gu;

/** One line of plain text, at most `max` characters. */
export const cleanText = (text: string, max: number) =>
  text.replace(UNSAFE, " ").replace(/\s+/g, " ").trim().slice(0, max).replace(HALVES, "").trim();

const toBase64Url = (text: string) => {
  let bytes = "";
  for (const b of new TextEncoder().encode(text)) bytes += String.fromCharCode(b);
  return btoa(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (text: string) => {
  const bytes = Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
};

export function isDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** The fragment for a setup, without "#". Empty fields are left out. */
export function encodeSetup(setup: Setup, rules: SetupRules): string {
  const data = {
    v: rules.version,
    a: setup.alarm || undefined,
    m: cleanText(setup.meetAt ?? "", rules.meetAtMax) || undefined,
    l: cleanText(setup.leader ?? "", rules.leaderMax) || undefined,
    t: setup.minutes || undefined,
    d: setup.date || undefined,
    p: (setup.date && setup.time) || undefined,
    n: cleanText(setup.note ?? "", rules.noteMax) || undefined,
  };
  return PREFIX + toBase64Url(JSON.stringify(data));
}

/**
 * Reads a fragment. Anything of the wrong type, too long or unknown makes the whole link "broken"; extra keys are ignored.
 * `today` is YYYY-MM-DD in the reader's time zone: a drill date that has passed is dropped.
 */
export function decodeSetup(fragment: string, rules: SetupRules, alarms: string[], today: string): Decoded {
  const text = fragment.replace(/^#/, "");
  if (!text.startsWith(PREFIX)) return { status: "none" };
  const broken: Decoded = { status: "broken" };
  if (text.length > rules.linkMax) return broken;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(fromBase64Url(text.slice(PREFIX.length)));
  } catch {
    return broken;
  }
  if (typeof data !== "object" || data === null || Array.isArray(data) || data.v !== rules.version) return broken;

  const { a, m, l, t, d, p, n } = data;
  const textOk = (value: unknown, max: number) => value === undefined || (typeof value === "string" && value.length <= max);
  const valid =
    (a === undefined || alarms.includes(a as string)) &&
    textOk(m, rules.meetAtMax) &&
    textOk(l, rules.leaderMax) &&
    textOk(n, rules.noteMax) &&
    (t === undefined || rules.minutes.includes(t as number)) &&
    (d === undefined || (typeof d === "string" && isDate(d))) &&
    (p === undefined || rules.times.includes(p as string));
  if (!valid) return broken;

  const setup: Setup = {};
  const put = (key: "meetAt" | "leader" | "note", value: unknown, max: number) => {
    const clean = cleanText((value as string | undefined) ?? "", max);
    if (clean) setup[key] = clean;
  };
  if (a !== undefined) setup.alarm = a as string;
  put("meetAt", m, rules.meetAtMax);
  put("leader", l, rules.leaderMax);
  if (t !== undefined) setup.minutes = t as number;
  if (d !== undefined && (d as string) >= today) {
    setup.date = d as string;
    if (p !== undefined) setup.time = p as string;
  }
  put("note", n, rules.noteMax);
  return { status: "ok", setup };
}
