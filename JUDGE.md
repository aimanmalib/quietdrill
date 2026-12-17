# Quiet Drill in two minutes

For the judges of **Hack4Service: AcessHack**. Everything below runs on the live site, with no account and no
install: **https://quietdrill.aimanmalib.com**. Sound starts at zero, so you can do all of this without headphones.

## What to look for

A school fire drill is loud, sudden and crowded at once. Quiet Drill gives each of those parts to the student as a
dial (**Sound**, **Surprise**, **Crowd**). All three start at zero, and only the student can turn them up.

## The path (about 2 minutes)

1. **The first screen, before any click.** Read the line at the top and look at the school drawn from the side.
   Turn **Crowd** all the way up and watch the hallway fill, then turn it back to zero. Nothing has started yet, and
   nothing was saved.
2. **The steps.** Press **Start the drill**. You are on step 1 with one click. Press **Next** a few times. The
   student and teacher walk through the building. **Next** and **Stop** stay at the bottom of the screen; the
   keyboard works too (Tab, Enter, and Esc: one key stops the drill from any step).
3. **Stop.** Press **Stop**, then **Back to the dials**. Nothing is lost and nothing went up.
4. **One dial.** Set **Surprise** to the 10 second countdown and press **Start the drill**. When the alarm starts,
   it is silent, because Sound is still at zero.
5. **The plan.** Press **Stop**, choose **Make my plan**, tick a few boxes and press **Print my plan**. The print
   preview shows one page.
6. **For teachers.** Open **For teachers** in the menu. Pick an alarm and a meeting place for your own school: the link and its QR code
   update as you type. Open the link and the first screen shows the school's setup, with every dial still at zero.
7. **About.** The sources for every claim, the privacy statement, and a table of the eight W3C objectives for
   people with cognitive and learning disabilities.

Optional, with headphones: turn **Sound** to Quiet. The page asks you to check your volume first.

## What is measured

All twelve promises and their results are in [docs/EVIDENCE.md](docs/EVIDENCE.md), written by a script from the test
output. The short version:

| Promise | Measured |
|---|---|
| Nothing goes above what the student set | 0 broken rules in 10,000 generated button sequences; 17 of 17 broken copies caught |
| Automatic accessibility check (axe-core, WCAG 2.2 A and AA) | 0 violations in 160 checks, Chromium and WebKit |
| Never flashes | 0 flashes in four 60-second recordings with every dial at the top |
| Privacy | 0 requests to other sites; 0 of 12 marked texts sent or stored |
| Lighthouse, mobile, live site | Accessibility 100 and Performance 100 on all four pages |

## What it does not claim

Autistic students have not tested it yet, and the screen reader checks are a simulated screen reader and one run of Orca on Linux, not people who use one every day. It is a place to practice at the student's own level, not a treatment. The limits are listed in the
[README](README.md#limits).
