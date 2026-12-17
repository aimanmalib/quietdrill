# Contributing

Thank you for looking. Quiet Drill is small on purpose, and a few rules keep it safe for the students it is for.

## Rules that do not bend

- Every dial starts at zero, and only the student can turn it up. Nothing may raise a dial after Start: not the page, not a teacher's link, not a saved setting.
- Nothing flashes. Real alarms often do; on this site the light is only drawn.
- No account, no analytics, no requests to other sites. What a student types is never saved or sent.
- Every claim about people or research links to its source in `data/sources.json`. No claims that the site reduces stress or is a therapy.
- Text lives in `messages/en.json` and `messages/ms.json` with the same keys. Values that may change (steps, levels, alarms, plan options) live in `data/*.json`.

## Before you open a pull request

```bash
npm ci
npm test                 # unit tests, including the 10,000-sequence safety test
npm run typecheck
npm run build
npx playwright install chromium webkit firefox
npm run e2e              # browser tests against the build (Firefox runs the drill and the sound)
```

A change to the drill engine (`lib/drill/`) needs a test that fails on the old code. A change to anything a student sees
needs to pass the axe and layout tests in both Chromium and WebKit, in English and Malay.

Keep sentences short. The reading-level check (`node scripts/reading-level.mjs`) fails above grade 3.

`WAVE_API_KEY=… node scripts/wave.mjs` (needs your own WAVE API key; without one it does nothing).

## Reporting a problem

Open an issue with what you did, what you expected and what happened, plus the browser and device. For anything
that could put a student at risk (a dial that goes up by itself, a sound above the level chosen, a flash), see
[SECURITY.md](SECURITY.md).

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
