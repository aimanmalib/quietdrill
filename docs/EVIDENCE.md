# Evidence

Written by `scripts/evidence.mjs` from the output of the tests and the live checks. No number here was typed by hand.

- Measured at commit `1224ccd3384442b6e9c0005847e13bef42d75616`, live as v1.2.1 on 2026-12-18 (UTC).
- 122 unit tests and 180 browser tests passed, none skipped.
- `node scripts/evidence.mjs --check` fails as soon as the code has changed since that commit. Documents, pictures and the video may change.

## Results

| # | Promise | Goal | Measured |
|---|---|---|---|
| H1 | A judge reaches the first step on the live site | 2 clicks and 10 s at most, no account | 1 click, 2.4 s in WebKit, 1.3 s in Chromium |
| H2 | Nothing goes above what the student set, and nothing goes up after Start | 0 broken rules in 10,000 sequences | 0 broken in 10,000 generated sequences (seed 20261216); 17 of 17 deliberately broken copies noticed |
| H3 | The sound limit | Never above the limit, level 0 is exactly zero, alarms within 1 dB(A) of each other, silent 150 ms after Stop | 5 alarms x 5 levels in Chromium, Firefox and WebKit: 0 over the limit, level 0 peaks at 0, alarms differ by 0.12 dB(A); Stop pressed at 0.1, 0.5, 1, 1.9 s leaves 0 after 150 ms |
| H4 | Automatic accessibility check (axe-core, WCAG 2.2 A and AA) | 0 violations in every state, theme and language | 0 violations in 160 checks: 20 states x 2 themes x 2 languages x Chromium and WebKit |
| H5 | Keyboard only | The whole way to the print preview; Next is the first Tab and Stop the second; Esc works in four phases | first screen to print preview in Chromium and WebKit; Next first and Stop second on 8 of 8 steps; Esc works in check, waiting, running, paused |
| H6 | Nothing flashes (WCAG 2.3.1) | 0 flashes in 60 s with every dial at the top, Light and Dim | 0 flashes in 4 recordings of 60 s or more (4,756 frames, Chromium, 1440x900 and 390x664) |
| H7 | Privacy | 0 requests to other hosts, only GET, 0 of 12 marked texts sent or stored, one cookie (`lang`) | 0 other hosts, 0 requests that are not GET, 0 of 12 marks found in 244 requests, storage and cookies; Chromium and WebKit, test build and live site |
| H8 | Easy to read | Grade 3 or lower, no sentence over 15 words | Flesch-Kincaid grade 0.7 over 1,224 words, 1 counting full sentences only; hardest part ("home") 2.6; longest sentence 15 words |
| H9 | The printed plan | Exactly 1 page, A4 and Letter, every field full | Pages: EN A4: 1, EN Letter: 1, BM A4: 1, BM Letter: 1 (Chromium only, printed at 150% text in Dim) |
| H10 | Layout | No sideways scrolling at 320 px and at 200% zoom; Stop wholly on the screen; touch targets 44 px, Next and Stop 56 px | Stop on the screen in 144 of 144 layouts, 0 pages scroll sideways in 32 checks; Chromium and WebKit |
| H11 | Lighthouse on the live site, mobile | Accessibility 100; Performance 90 or more, median of 3 runs | `/` 100 / 100, `/plan` 100 / 100, `/teacher` 100 / 100, `/about` 100 / 100 (accessibility / performance, Lighthouse 13.8.0, on a machine with a speed index of 3,757; 1,000 is the least Lighthouse asks for) |
| H12 | Going back to the last version | Up, back and up again; every page answers 200 each time | up v1.2.1: 200 200 200 200; back v1.2.0: 200 200 200 200; up again v1.2.1: 200 200 200 200 |

## Does it keep its promise?

Each row compares the site with the simpler way of building the same thing. Both sides are measured by the tests in this repository.

| Promise | The simpler way | Quiet Drill |
|---|---|---|
| The five alarms are equally loud on the same dial level | Without a trim per alarm: 9.12 dB(A) apart | With the measured trims: 0.08 to 0.12 dB(A) apart |
| Stop means silence, also while the sound is still fading in | One gain for fade and Stop: the sound came back in 9 of 12 presses, at up to -17.4 dBFS | Three gains in a row: it came back in 0 of 12 |
| The test for "nothing goes above what you set" notices a broken copy | Random presses only, up to 40 in a row: 16 of 17 noticed; 17 of 10,000 sequences reach step 6 with the sound on | Half of them start with a whole drill: 17 of 17 noticed; 2,148 of 10,000 reach it |

## What these numbers do not say

- axe-core finds only some of the problems people meet. It also marked parts it could not decide by itself: `color-contrast` (1,222), counted over all 160 checks.
- Orca 46.1, a real screen reader, went through the live site with Mozilla Firefox 161.0 on Linux; what it said is in [SCREEN-READER-ORCA.md](SCREEN-READER-ORCA.md). The other screen reader was simulated, in Chromium and WebKit. What it said in a whole drill is in [SCREEN-READER.md](SCREEN-READER.md). People who use one have not tested the site yet, and neither have autistic students.
- H1, H7 and H11 on the live site were measured from a data center, on a machine with 8 cores and a load of 0.4. An old phone or a slow connection takes longer.
- H3 is measured inside the browser. How loud that is in the room depends on the device, which is why there is a volume check.
- H6 uses a stricter rule than WCAG: one change there and back within a second, on a quarter of the central field of view, already counts as a flash. Places that change within 0.2 s of each other are added up; someone walking by is movement. The test waits 1.2 s after each press, because each press may change the whole screen. The busiest moment reached 0.88 of that area.
- H9 and H6 need functions only Chromium has.
