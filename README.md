# Quiet Drill

Practice the fire drill before the fire drill.

A web page where a student can try a school fire drill with the sound, the surprise and the crowd each on their own dial. All three start at zero, and only the student can turn them up.

Built for **Hack4Service: AcessHack** (December 2026).

Work in progress. The live demo, tests and full documentation will be linked here.

## Run it

Node 22 or newer.

```bash
npm ci
npm run build
npm run start        # http://localhost:3000
```

## Test it

```bash
npm test                        # tokens, language keys, text rules
npx playwright install chromium webkit
npm run e2e                     # browser tests, after a build
```

`bash scripts/gerbang-ujian.sh` runs all of it, with a type check and a build.

The starter this grew from and every third-party part are listed in [THIRD_PARTY.md](THIRD_PARTY.md). Design rules are in [DESIGN.md](DESIGN.md), decisions in [docs/DECISIONS.md](docs/DECISIONS.md).

License: MIT. See [LICENSE](LICENSE).
