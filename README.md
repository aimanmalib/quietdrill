<p align="center"><img src="brand/logo-512.png" width="112" height="112" alt="Quiet Drill logo: a person walking through a doorway, with a small yellow light by the frame"></p>

<h1 align="center">Quiet Drill</h1>

<p align="center"><a href="https://quietdrill.aimanmalib.com"><img src="https://img.shields.io/badge/live-quietdrill.aimanmalib.com-0B5F43" alt="Live site"></a> <img src="https://img.shields.io/badge/accounts-none-0B5F43" alt="No accounts"> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0B5F43" alt="License: MIT"></a></p>

<p align="center"><b>Practice the fire drill before the fire drill. Three dials, all starting at zero, and only you can turn them up.</b> · <i>Cuba dahulu sebelum latihan kebakaran. Tiga dail, semua bermula pada kosong, dan hanya kamu boleh menaikkannya.</i><br>
<a href="video/demo.mp4">▶︎ demo video, 88 s</a> · <a href="https://youtu.be/6aZ-_zeGKkU">on YouTube</a> · <a href="docs/VIDEO-TRANSCRIPT.md">transcript</a><br>
<a href="https://quietdrill.aimanmalib.com">▶︎ Live site, no sign-up</a> · <a href="JUDGE.md">Judge guide (2 minutes)</a> · <a href="docs/EVIDENCE.md">Evidence</a> · <a href="#limits">Limits</a> · <a href="README.ms.md">Bahasa Melayu</a><br>
Built in Malaysia by <a href="https://aimanmalib.com">Aiman Malib</a>, a diploma student working alone</p>

Built for **Hack4Service: AcessHack** (December 2026).

![The first screen of Quiet Drill on a laptop: the line "Practice the fire drill before the fire drill.", a side view of a school with a classroom, a hallway and the meeting place outside, and three dials named Sound, Surprise and Crowd, each at zero](docs/images/1-start.png)

Quiet Drill is a web page where autistic and sound-sensitive students, about 8 to 18, can try a school fire drill
with an adult they trust nearby. A real drill is loud, sudden and crowded, all at once. Here each of those parts has
its own dial: **Sound**, **Surprise** and **Crowd**. All three start at zero. The page never turns them up, and a
teacher's link can't either.

| Measured on the live site and in the tests | Result |
|---|---|
| Nothing goes above what the student set, and nothing goes up after Start | 0 broken rules in 10,000 generated button sequences; 17 of 17 deliberately broken copies caught |
| The five alarm sounds at the same dial level | within 0.12 dB(A) of each other, in Chromium, Firefox and WebKit |
| Automatic accessibility check (axe-core, WCAG 2.2 A and AA) | 0 violations in 160 checks: every state, both color themes, both languages, two browser engines |
| Flashes (WCAG 2.3.1) | 0 in four 60-second recordings with every dial at the top |
| Lighthouse on the live site, mobile | Accessibility 100 and Performance 100 on all four pages |
| Reading level of everything a student reads | Flesch-Kincaid grade 0.7; no sentence over 15 words |

Every number comes from [docs/EVIDENCE.md](docs/EVIDENCE.md), which a script writes from the test output. Nothing in it
is typed by hand.

## Try it in one minute

Open **https://quietdrill.aimanmalib.com**. There is no account, and nothing you type leaves your device.

1. Press **Start the drill** with everything at zero, then press **Next** a few times.
2. Press **Stop**, then choose **Back to the dials**.
3. Turn **Crowd** all the way up and look at the hallway.
4. Set **Surprise** to the 10 second countdown and press **Start the drill**.
5. When the alarm starts, press **Stop**.
6. Choose **Make my plan**, tick a few boxes and press **Print my plan** to see the one-page plan.

With headphones, you can also turn **Sound** to Quiet. You will be asked to check your volume first.
A shorter walk-through for judges is in [JUDGE.md](JUDGE.md).

![The hallway with the Crowd dial turned all the way up: a line of students and teachers fills the corridor between the classroom and the exit door](docs/images/2-crowd.png)

## The barrier

A school fire drill is loud, sudden and crowded, all at once. [New Jersey law](https://www.nj.gov/education/security/drill)
asks every school for at least one fire drill a month. In the UK, [government fire safety guidance for schools](https://assets.publishing.service.gov.uk/media/5a79a9b9e5274a684690b2f7/fsra-educational-premises.pdf)
says there should be a fire drill at least once a year, and preferably one a term.

About 41% of autistic people have hyperacusis at any given time: everyday sounds feel too loud, or painful. That
figure comes from interviews and questionnaires; observation studies give 27.3% ([Williams et al., 2021](https://doi.org/10.1097/AUD.0000000000001005)).
In the US monitoring network, about 1 in 31 children aged 8 was identified with autism in 2022
([Shaw et al., 2025](https://doi.org/10.15585/mmwr.ss7402a1);
[CDC data page](https://www.cdc.gov/autism/data-research/index.html)).

Writing for [NeuroClastic](https://neuroclastic.com/autism-fire-alarms-school-fire-drills/), Alex Sprague remembered
school drills this way: "I was constantly on alert, trying to be prepared for the sound."

A [common tip](https://www.autismparentingmagazine.com/using-fire-drill-social-stories/) is for an adult to record the
alarm, play it at a lower volume, and raise it slowly ([another guide](https://vizyplan.com/blog/fire-drills-autistic-students-teachers)
says the same). But then someone else is holding the volume.

## What people asked for, and what it does

Parents of 88 autistic children and young adults most often named loud, sudden and high-pitched sounds as distressing,
and warning the child beforehand was among the strategies they used most ([Scheerer et al., 2022](https://doi.org/10.1007/s10803-021-05282-4)).
In a small US survey of parents and special-education staff, the main worries about fire alarms were the strobe, the
sound, and not knowing when it would come, along with too little practice
([Fire Protection Research Foundation, 2017](https://www.maine.gov/dps/fmo/sites/maine.gov.dps.fmo/files/inline-files/research/documents/fire_alarms_at_risk_populations.pdf)).
How bearable a sound is also changes with how predictable it is ([Vega and Vega, 2026](https://doi.org/10.1159/000552498)).

So Quiet Drill splits a drill into those parts and gives the student each one:

- **Sound**: Off, Whisper, Quiet, Medium or "Loudest here", for one of five alarm types (three beeps, a bell, a
  long horn, a slow whoop and a spoken message). Even "Loudest here" stays under one fixed limit in the code, and a
  real alarm is much louder.
- **Surprise**: you start it, a 10 second countdown, or some time within 30 seconds, 2 minutes or 5 minutes.
- **Crowd**: just you and your teacher, a few classmates, your whole class, two classes, or a full hallway of 40
  other students.

Then there are eight short steps, from "The alarm starts" to "Go back in only when your teacher says so". **Stop** is
always on the screen, and **Esc** does the same. At the end the page asks how it was, and you can skip that.

![Step 5 of 8 on an iPhone: "Walk out with your teacher." The student and teacher stand by the lockers in the hallway, and Next and Stop sit in a bar at the bottom of the screen](docs/images/3-step-phone.png)

**My plan** turns the practice into one printed page: what helps me, when I want to be told, who I walk with, and
what to do before the next drill. It can add a second page with the eight steps as pictures. The page does not save it.

![A filled-in printed plan, "My drill plan" for Sam: what helps me, please tell me before a drill, I walk with Jordan, before the next drill, what I practiced, and the line "When the fire alarm sounds, I leave the building. Every time, drill or not."](docs/images/4-plan-print.png)

![The second printed page, "The eight steps": eight small pictures of the school, from "The alarm starts." in the classroom to "Go back in only when your teacher says so." at the meeting place, each with its number and one short line](docs/images/8-picture-steps.png)

**For teachers**: in about a minute, a teacher picks the school's alarm, the meeting place, who leads the line and the
date of the next drill, and gets one link (and a QR code) to share. The setup travels inside the link itself, after
the `#`, so nothing is sent anywhere. The link cannot set or suggest a dial.

![The teacher page: the school's alarm is a bell, the class meets at "The big oak by the gate", Ms. Rivera leads the line, and the link to share is shown with its QR code](docs/images/5-teacher.png)

### What is different

Picture schedules and social stories for fire drills exist, and a few rehearsal apps for children include a school
fire drill as one story among many. One VR study worked on sound sensitivity ([Johnston et al., 2022](https://doi.org/10.3390/ijerph191912474)).
I looked for a tool that lets a student control the sound, the timing and the crowd separately, and did not find one.

The goal is not to make anyone put up with more noise. It is to know what happens next, and to have a say in it.
Staying at zero is a complete drill.

## What we know, and what we don't

In one small study, step-by-step practice in person taught young autistic children to leave when an alarm sounds, and
the skill carried over to new places and held at a five-week check ([Garcia et al., 2016](https://doi.org/10.1002/jaba.331)).
Twenty autistic participants who found sounds hard to bear reported less negative emotion over several sessions of
controlled sound in a VR game ([Johnston et al., 2022](https://doi.org/10.3390/ijerph191912474)).

I don't know yet whether practice on this page carries over to a real drill, and autistic students have not tested
it yet. People who use a screen reader every day have not tested it either: the screen reader checks here are a
simulated screen reader and one run of the Orca screen reader on Linux. That is why every plan ends with a real step: walk the way out once, on a quiet day, with an adult you trust.

## How it works

```
app/            Next.js pages: /, /plan, /teacher, /about (English and Malay)
components/     the scene, the dials, the drill steps, the plan sheet, the teacher form
lib/drill/      the drill engine: plain TypeScript, no React or Next.js inside
data/*.json     steps, dial levels, alarm types, plan options, sources, W3C objectives
messages/       every sentence, in en.json and ms.json with the same keys
scripts/        evidence, flash check, reading level, Lighthouse, share card, pictures
tests/          unit tests (node --test) and browser tests (Playwright)
```

- **The drill is a small state machine** in `lib/drill/machine.ts` with no framework inside it. Every press is an
  event, and the machine refuses any change that would raise a level after Start. That is what makes the safety rule
  testable: `tests/drill-machine.test.mjs` throws 10,000 generated button sequences at it with
  [fast-check](https://fast-check.dev/), and 17 deliberately broken copies of the rules must each be caught.
- **Four of the five alarm sounds are made in the browser** with the Web Audio API (`lib/drill/synth.ts`). All five
  play through three gain stages in a row: one for the level, one for the fade-in and one for Stop, so Stop means
  silence even while the sound is still fading in. Each alarm has a measured trim so they are equally loud.
- **The teacher link** (`lib/drill/link.ts`) is checked strictly: unknown keys, broken text, links over 1,200
  characters or past dates are ignored, and nothing in it can touch a dial.
- **The scene** is one SVG drawn from `components/drill/scene.tsx`. It has no flashing light; the alarm is shown as
  still rings around the alarm box.
- **Text and values live outside the code**: sentences in `messages/`, numbers and lists in `data/`, colors and sizes
  in `design/tokens.json`. The Light, Dim, More contrast and Windows contrast themes all come from that one file.
- **Privacy** is enforced by a content security policy in `proxy.ts` that only allows this site.

The decisions and the reasons for them are in [docs/DECISIONS.md](docs/DECISIONS.md). The design rules are in
[DESIGN.md](DESIGN.md).

## Run it

Node 22 or newer.

```bash
npm ci
npm run build
npm run start        # http://localhost:3000
```

## Tests and evidence

```bash
npm test                        # unit tests: the engine, the 10,000 sequences, sound, links, tokens, text
npm run typecheck
npx playwright install chromium webkit firefox
npm run e2e                     # browser tests against the build above: Chromium, WebKit (iPhone 13),
                                # and Firefox for the drill and the sound
```

On a bare Linux machine, use `npx playwright install --with-deps chromium webkit firefox`, which also installs the
system libraries the browsers need.

`bash scripts/gerbang-ujian.sh` runs all of it, with the type check and the build, and fails if no test ran.
`node scripts/evidence.mjs --check` tells you whether [docs/EVIDENCE.md](docs/EVIDENCE.md) still describes the code
(documents, pictures and the video may change after it was measured).
`WAVE_API_KEY=… node scripts/wave.mjs` (needs your own WAVE API key; without one it does nothing).

[docs/EVIDENCE.md](docs/EVIDENCE.md) has twelve promises (H1 to H12), each with its goal and the measured result.
[docs/SCREEN-READER.md](docs/SCREEN-READER.md) is the full transcript of a simulated screen reader going through a drill.
[docs/SCREEN-READER-ORCA.md](docs/SCREEN-READER-ORCA.md) is what the Orca screen reader said on the live site, from its own log.
[docs/VIDEO-TRANSCRIPT.md](docs/VIDEO-TRANSCRIPT.md) has every word of the demo video and what each scene shows.

![A card titled "What we measured": 0 accessibility violations in 160 automated checks (axe-core, WCAG 2.2 A and AA); Lighthouse accessibility 100 on all four pages; 0 of 10,000 generated button sequences went above the chosen level; 5 alarm sounds within 0.12 dB(A) of each other (Chromium, Firefox and WebKit); the plan prints on exactly 1 page](docs/images/7-what-we-measured.png)

The card is drawn by `scripts/capture.mjs` from [docs/EVIDENCE.md](docs/EVIDENCE.md), and `npm test` fails when the two
no longer agree.

### Does it keep its promise?

Each row compares Quiet Drill with the simpler way of building the same thing. Both sides are measured by the tests
in this repository.

| Promise | The simpler way | Quiet Drill |
|---|---|---|
| The five alarms are equally loud on the same dial level | Without a trim per alarm: 9.12 dB(A) apart | With the measured trims: 0.08 to 0.12 dB(A) apart |
| Stop means silence, also while the sound is still fading in | One gain for fade and Stop: the sound came back in 9 of 12 presses, at up to -17.4 dBFS | Three gains in a row: it came back in 0 of 12 |
| The test for "nothing goes above what you set" notices a broken copy | Random presses only: 16 of 17 noticed | Half of the sequences start with a whole drill: 17 of 17 noticed |

## Accessibility

![Three screens side by side: the first page on an iPhone, the same page in Malay on a 320 px wide phone, and the Dim color theme](docs/images/6-three-screens.png)

- **No sound needed.** Sound starts at zero, and every step works that way. The alarm is shown as a picture.
- **Keyboard only.** The whole way from the first screen to the print preview. On every step, Next is the first Tab
  and Stop the second. Esc stops the drill in every phase.
- **Large text and small screens.** No sideways scrolling at 320 px or at 200% zoom, and Stop stays fully on the
  screen in 144 of 144 layouts, including 150% text. Touch targets are at least 44 px; Next and Stop at least 56 px.
- **Never flashes.** Checked frame by frame against a rule stricter than WCAG 2.3.1.
- **Colors and movement.** Light, Dim and More contrast (7:1 or more), plus Windows contrast themes; movement can be
  turned off, and the page follows the device's settings by default.
- **Easy to read.** Flesch-Kincaid grade 0.7 over 1,224 words of student text, no sentence over 15 words, in
  [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next).
- **Two languages.** English and Malay, everywhere, including the printed plan.

Check this page in WAVE: [WAVE report for quietdrill.aimanmalib.com](https://wave.webaim.org/report#/https://quietdrill.aimanmalib.com/).
Through the WAVE API, on the live site (v1.2.1), WAVE shows 0 errors and 0 contrast errors on all four pages (`/`, `/plan`, `/teacher`, `/about`); every run is in [docs/WAVE.json](docs/WAVE.json).

The [W3C guidance on making content usable for people with cognitive and learning disabilities](https://www.w3.org/TR/coga-usable/)
lists eight objectives. This is our own reading of what Quiet Drill does for each one, not a certificate. The About
page has the same table in English and Malay.

| W3C objective | What Quiet Drill does |
|---|---|
| Help users understand what things are and how to use them | Each dial says its level in words, and the picture shows what it does. |
| Help users find what they need | The drill is the first thing on the first page. The other pages are linked from every page. |
| Use clear and understandable content | Short sentences, everyday words and one step at a time. If you want, a button reads each step aloud in your device's own voice. |
| Help users avoid mistakes and know how to correct them | You can go back a step, and Stop always works. The volume check comes before any alarm. Not yet: undo after you clear the plan. |
| Help users focus | Nothing flashes. During a drill the menu is hidden, so only the step and its buttons stay. |
| Ensure processes do not rely on memory | No account and no password. The plan puts what helps you on paper, with the steps as pictures if you want them. |
| Provide help and support | A teacher's link adds the meeting place and who leads the line. Not yet: a person to ask on this site. |
| Support adaptation and personalization | Sound, surprise, crowd, text size, colors, contrast, spacing and movement are all yours to set. |

## Privacy

- No account, no sign-up, no analytics, and no requests to any other site. The content security policy allows only
  this site, and a browser test checks it.
- Nothing a student types is saved or sent. The plan lives in the page until you close it or print it.
- The only cookie is `lang`, for English or Malay. Display choices stay in the browser and can be cleared with
  **Forget everything**.
- A teacher's setup travels inside the link they share, after the `#`, which browsers do not send to the server.
- The site is delivered through Cloudflare, which, like any web host, sees your IP address when you load a page.

The test for this (H7) types 12 marked texts into every field and searches every request, the storage and the cookies
for them, as written, URL-encoded and base64url. It found 0 of 12, on the test build and on the live site.

## Limits

- **Not tested with the people it is for.** Autistic students, their families and teachers have not used it yet.
  People who use a screen reader every day have not tested it; the checks are a simulated screen reader and one Orca run.
- **It does not claim to help.** We do not know yet whether practice on a screen carries over to a real drill. Every
  plan ends with a real walk-through for that reason.
- **Loudness depends on the device.** The limit is measured inside the browser. How loud that is in the room depends
  on the speakers or headphones, which is why there is a volume check before any sound.
- **Printing is measured in Chromium only.** The one-page plan is checked with Chromium's PDF output; other browsers
  may lay it out differently.
- **Firefox runs the drill and the sound tests**, but not the whole browser suite.
- **Fire drills only.** Lockdown, earthquake and storm drills are not covered.
- **Not a real alarm.** Only five synthetic alarm types; no recordings of real alarms.

## Third-party code

The repository started from our own Next.js starter kit; everything listed in [THIRD_PARTY.md](THIRD_PARTY.md) with
its license (the font, one UI component, and the npm packages). Everything else was written for this entry during the
event. Contributions: [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md).

## License

MIT. See [LICENSE](LICENSE). The font is under the SIL Open Font License 1.1.
