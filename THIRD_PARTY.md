# Third-party code

Code and assets in this repository that we did not write. Our own starter kit is listed at the end. Everything else was written for this entry.

## Copied into the repository

| Path | Source | License | Changes |
|---|---|---|---|
| `components/ui/button.tsx` | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) @ `0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4`, added with `shadcn` CLI 4.23.1 (style `new-york`) | MIT, © 2023 shadcn (`components/ui/LICENSE-shadcn.md`) | Sizes raised to the 44 px touch floor; colors limited to tokens; dark-mode classes removed |
| `public/fonts/atkinson-hyperlegible-next-latin.woff2` | [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), copied from `@fontsource-variable/atkinson-hyperlegible-next` 5.3.1 | SIL OFL 1.1 (`public/fonts/OFL-Atkinson-Hyperlegible-Next.txt`) | Latin subset, variable weight; replaces the starter's Figtree |

## Installed from npm (not copied)

| Package | Version | License |
|---|---|---|
| next | 16.4.6 | MIT |
| react, react-dom | 19.3.1 | MIT |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | MIT |
| radix-ui | 1.8.1 | MIT |
| cn | 0.5.2 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| qrcode-generator | 2.0.4 | MIT |
| fast-check (tests only) | 4.11.0 | MIT |
| @playwright/test (tests only) | 1.65.1 | Apache-2.0 |
| @axe-core/playwright, with axe-core (tests only) | 4.14.1 | MPL-2.0 |
| @guidepup/virtual-screen-reader (tests only) | 0.33.0 | MIT |
| syllable (tests only) | 5.0.1 | MIT |
| typescript (build only) | 5.9.3 | Apache-2.0 |

`public/audio/practice-voice.mp3` is synthetic speech from a stock text-to-speech voice, made for this project. The sentence is ours. Every other sound is computed in `lib/drill/synth.ts`.

`scripts/live-checks.mjs` also runs [Lighthouse](https://github.com/GoogleChrome/lighthouse) 13.8.0 (Apache-2.0) with `npx`. It is not a dependency.

Licenses were read from each package's `package.json` in `node_modules` at install time.

## Our own pre-event code

This repository started from our own starter kit (`mula/app` at kit commit `11799f28398b2f0e8bb349bbae3a26566248f57b`, copied 2026-12-16): design tokens, `components/kit`, the test floor, the deploy template and a sample product (`components/product`, `messages/`, `data/demo.json`).

Replaced during the event so far: the sample product is gone (`components/product`, `data/demo.json`, `/try`, `/stage`, and the kit parts only it used). Every page under `app/(site)`, both files in `messages/`, the share card, the mark, the colors in `design/tokens.json`, the header, practice strip and footer (`components/kit/site-chrome.tsx`), the content policy in `proxy.ts`, the browser tests, the test gate and the color half of `scripts/tokens.mjs` were rewritten for Quiet Drill.

Still from the starter, with small edits: `Dockerfile`, `deploy/`, `lib/i18n*.ts`, `scripts/og.mjs`, `components/kit/{lang-toggle,logo,providers}.tsx`, `tests/static.test.mjs` and the configuration files.
