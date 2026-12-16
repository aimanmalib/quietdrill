// Writes video/demo.srt and docs/VIDEO-TRANSCRIPT.md from the film's own captions and script, so they cannot drift apart.
//   node video/words.mjs        after the video kit has made video/index.html
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const film = JSON.parse(read("video/filem.json"));
const script = JSON.parse(read("video/skrip.json")).baris;
const plain = (html) => html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const captions = [...read("video/index.html").matchAll(/class="clip cap" data-start="([\d.]+)" data-duration="([\d.]+)"[^>]*><span>(.*?)<\/span>/g)]
  .map(([, start, length, text]) => ({ start: +start, end: +start + +length, text: plain(text) }))
  .map((cue, i, all) => ({ ...cue, end: Math.min(cue.end, all[i + 1]?.start ?? cue.end) })); // two lines never share the screen
if (captions.map((c) => c.text).join(" ") !== script.map((line) => line.sari).join(" ")) throw new Error("the captions in video/index.html are not the script: make index.html again");
const stamp = (seconds) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace(".", ",");
writeFileSync(join(root, "video/demo.srt"), captions.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join("\n"));

const { teks } = film;
const card = [1, 2, 3, 4, 5].map((n) => teks[`card_${n}`] + (teks[`card_${n}_note`] ? ` (${teks[`card_${n}_note`]})` : "")).join("; ");
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const parts = script.map((line) => {
  const { mula } = film.suara.find((voice) => voice.id === line.id);
  return `## ${clock(mula)}\n\n**Voice:** ${line.sari}\n\n**Picture:** ${line.gambar.replace("{card}", card)}\n`;
});
writeFileSync(join(root, "docs/VIDEO-TRANSCRIPT.md"), `# Video transcript

Quiet Drill, the demo video: ${film.tempoh} seconds, made for ${teks.event}. [Watch it](../video/demo.mp4) ·
[caption file](../video/demo.srt)

Everything in the window is the live site, https://${teks.url}, recorded at normal speed. The captions are part of the
picture. There is no music and nothing flashes. The alarm is heard once, for under three seconds at about
${clock(+teks.whisper_at)}, far below the voice.

${parts.join("\n")}`);
console.log(`${captions.length} captions, ${script.length} parts`);
