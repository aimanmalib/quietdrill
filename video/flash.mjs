// Looks for flashes in the finished film with the same rule the site is tested with (scripts/flash-check.mjs), as seen in
// a 1280 x 720 player. Ends with an error when there is one.
//   node video/flash.mjs [film.mp4]        needs ffmpeg
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { flashDetector } from "../scripts/flash-check.mjs";

const film = process.argv[2] ?? fileURLToPath(new URL("demo.mp4", import.meta.url));
const FPS = 30, CELL = 4, columns = 1280 / CELL, rows = 720 / CELL, size = columns * rows * 3;
const detector = flashDetector({ columns, rows, cell: CELL });
const ffmpeg = spawn("ffmpeg", ["-v", "error", "-i", film, "-vf", `fps=${FPS},scale=${columns}:${rows}:flags=area`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { stdio: ["ignore", "pipe", "inherit"] });
let left = Buffer.alloc(0), frame = 0;
for await (const chunk of ffmpeg.stdout) {
  left = Buffer.concat([left, chunk]);
  for (; left.length >= size; left = left.subarray(size)) detector.add({ at: frame++ / FPS, rgb: left.subarray(0, size) });
}
const result = detector.result();
console.log(JSON.stringify(result));
if (!result.frames || result.flashes.length) process.exitCode = 1;
