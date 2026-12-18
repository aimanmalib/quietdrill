# Changelog

Each version was deployed to https://quietdrill.aimanmalib.com, and each one could be rolled back
(`deploy/HISTORY.log` keeps every deploy and rollback). Dates are UTC.

## v1.2.1, 2026-12-18

- The About page now says that the Orca screen reader on Linux went through the whole drill once, as well as the
  simulated one. The drill itself is the same as v1.2.0. The promises are measured again on this version.

## v1.2.0, 2026-12-18

- Checked with a real screen reader, Orca with Firefox on Linux, as well as the simulated one. Orca said nothing when
  Start opened the first step, because the step's heading took focus in the same moment the first screen went away.
  The first card of a drill (and the sound check) now moves focus to its heading a moment later, and Orca reads it.
  What Orca said is in `docs/SCREEN-READER-ORCA.md`.

## v1.1.1, 2026-12-17

- At the largest text size on a 320 px phone, long button labels (Forget everything, Back to the dials, Start with
  sound off, Turn the sound down) now grow taller to hold their words instead of spilling out of the button. With
  Letter spacing Wide at the largest text size, no page scrolls sideways any more (a long heading word breaks, and the
  date field fits). The browser tests now check every button's words at that size, in English and Malay. The promises
  are measured again on this version.

## v1.1.0, 2026-12-17

- Display has two new choices. "Read steps aloud" (off until you turn it on) adds a button on each step that reads it
  in a voice on your device; it never uses a network voice, and Stop, Esc, Next and Back end the reading. "Letter
  spacing" Wide spreads letters and words apart. With both left as they are, every screen is the same as v1.0.0. The
  promises are measured again on this version.

## v1.0.0, 2026-12-17

- The version sent to Hack4Service: AcessHack. The twelve promises are measured again on this version, and the About
  page lists the CDC source on how many children are identified with autism. Every deployed version now has a git tag.

## v0.9.4, 2026-12-16

- A page that does not exist sends the same headers as every other page, so the network in front of the site
  cannot add a script to it. The privacy test and the live checks now visit such a page. The rest of the site is
  the same as v0.9.3, and `package.json` carries the deployed version.

## v0.9.3, 2026-12-16

- The README and the contributing guide install all three browsers that `npm run e2e` uses (Firefox was missing), and a
  test keeps those lines and the browser list the same. The site itself is the same as v0.9.2.

## v0.9.2, 2026-12-16

- `node scripts/evidence.mjs --check` no longer calls the evidence old when only a document or a picture changed. The
  twelve promises are measured again on this version. The site itself is the same as v0.9.1.

## v0.9.1, 2026-12-16

- The share card and the repository card show the real scene with every dial at zero.
- A UK source on how often schools hold fire drills, listed on the About page.
- README, Malay README, judge guide, community files and six pictures taken from the live site.

## v0.9.0, 2026-12-16 (feature freeze)

- The outside of the scene has its own daylight color, a sun and a hedge.
- The example plan on the first page is shown as the sheet alone.

## v0.4.1, 2026-12-16

- My plan can add a second printed page with the eight drill steps as pictures.

## v0.4.0, 2026-12-16

- Works with Windows contrast themes (forced colors). A "More contrast" choice in Display.
- Text spacing (WCAG 1.4.12) checked on every page at 320 px. Firefox runs the drill and the sound tests.

## v0.3.0 to v0.3.3, 2026-12-16

- The rest of the first page, the About page with sources and the eight W3C objectives, and the Display panel.
- Fixes found by measuring: Stop off the screen at large text, a Malay button that overflowed, Esc in the volume
  check, and a phone camera that moved too fast.

## v0.2.0 and v0.2.1, 2026-12-16

- The drill: waiting, eight steps, Stop, Back, Turn the sound down, and what comes after.
- My plan, the printed sheet, and the teacher link with a QR code.

## v0.1.0 and v0.1.1, 2026-12-16

- First deploy, and the first rollback test.
