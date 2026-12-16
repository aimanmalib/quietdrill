// Fills video/filem.json with what the film must not have typed by hand: the numbers on the card "What we measured"
// (from docs/EVIDENCE.md), the site's colors (design/tokens.json) and the places on the printed plan (video/assets/record.json).
// Also copies the font and the logo, and makes the whisper of the alarm with the site's own sound code.
//   node video/facts.mjs            write
//   node video/facts.mjs --check    fail if the card no longer matches docs/EVIDENCE.md
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALARMS } from "../lib/drill/synth.ts";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const film = JSON.parse(read("video/filem.json"));
const evidence = read("docs/EVIDENCE.md");
const row = (id) => evidence.split("\n").find((line) => line.startsWith(`| ${id} |`)).split("|").at(-2);
const number = (id, pattern) => {
  const found = row(id).match(pattern);
  if (!found) throw new Error(`docs/EVIDENCE.md ${id} no longer says ${pattern}`);
  return found[1];
};
const scores = [...row("H11").matchAll(/(\d+) \/ \d+/g)].map((m) => m[1]);
const pages = [...row("H9").matchAll(/(?:A4|Letter): (\d+)/g)].map((m) => m[1]);
if (scores.length !== 4 || new Set(scores).size !== 1 || pages.length !== 4 || new Set(pages).size !== 1) throw new Error("H9 or H11 is not one number any more");
const card = {
  card_1: `${number("H4", /^ (\d+) violations in/)} accessibility violations in ${number("H4", /in (\d+) checks/)} automated checks`,
  card_1_note: "axe-core, WCAG 2.2 A and AA",
  card_2: `Lighthouse accessibility ${scores[0]} on all four pages`,
  card_3: `${number("H2", /^ (\d+) broken/)} of ${number("H2", /broken in ([\d,]+)/)} generated button sequences went above the chosen level`,
  card_4: `5 alarm sounds within ${number("H3", /differ by ([\d.]+) dB/)} dB(A) of each other`,
  card_4_note: number("H3", /in (Chromium, Firefox and WebKit)/),
  card_5: `The plan prints on exactly ${pages[0]} page`,
};

if (process.argv.includes("--check")) {
  const old = Object.keys(card).filter((key) => film.teks[key] !== card[key]);
  for (const key of old) console.error(`video card is old: "${film.teks[key]}" should be "${card[key]}"`);
  process.exit(old.length ? 1 : 0);
}

const { light, strip } = JSON.parse(read("design/tokens.json")).color;
const colors = Object.fromEntries(["background", "text", "soft", "accent", "accentSoft", "control", "surface"].map((name) => [`c_${name}`, light[name]]));
const { sheet } = JSON.parse(read("video/assets/record.json"));
const percent = (n) => (n * 100).toFixed(2);
const spots = {};
for (const [key, line] of Object.entries(sheet.lines)) {
  for (const side of ["x", "y", "width", "height"]) spots[`${key}_${side}`] = percent(line[side]);
}
Object.assign(film.teks, card, colors, { c_strip: strip.background }, spots);
writeFileSync(join(root, "video/filem.json"), `${JSON.stringify(film, null, 1)}\n`);
copyFileSync(join(root, "public/fonts/atkinson-hyperlegible-next-latin.woff2"), join(root, "video/assets/atkinson.woff2"));
copyFileSync(join(root, "brand/logo.svg"), join(root, "video/assets/logo.svg"));

// The whisper: the site's own three beeps, quiet from the first moment and gone the moment Stop is pressed.
const RATE = 48_000;
const { seconds, peakDb, fadeInS } = film.whisper;
const beeps = ALARMS["three-beeps"](RATE);
const wav = Buffer.alloc(44 + Math.round(seconds * RATE) * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
const gain = 10 ** (peakDb / 20);
for (let i = 0; i < (wav.length - 44) / 2; i++) {
  const t = i / RATE;
  wav.writeInt16LE(Math.round(32767 * gain * Math.min(1, t / fadeInS, (seconds - t) / 0.05) * beeps[i % beeps.length]), 44 + i * 2);
}
writeFileSync(join(root, "video/assets/whisper.wav"), wav);
console.log(Object.values(card).join("\n"));
