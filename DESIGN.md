# Design

Read this before writing a screen. The tests enforce the parts that can be measured.

## The idea: an exit sign, slowed down

The world of Quiet Drill is one long horizontal strip, like a green exit sign stretched out: a side view of a school from classroom to hallway to door to outside. The people in it are simple pictograms. The same strip appears on the site, the printed plan and the share card.

The mark is a doorway whose arch is a dial. The knob rests at zero, and a person walks (never runs) out through it.

## Tokens

`design/tokens.json` (values) and `kit.config.json` (name, corner radius) → `npm run tokens` → `app/tokens.css` and `app/icon.svg` → mapped to Tailwind names in `app/globals.css`. Components contain no color or size literal; `npm test` fails if one appears.

| Role | Tailwind name | Light | Use |
|---|---|---|---|
| Page | `background` | `#F1F6F3` | page |
| Ink | `foreground` | `#0E3B2E` | text |
| Second text | `muted-foreground` | `#2B5545` | lead sentences, notes |
| Accent | `primary` | `#0B5F43` | the one primary button, the student |
| Control line | `input` | `#567A6B` | outlines of controls |
| Practice strip | `strip` | `#F6D98B` | the strip on top of every page, text selection, the sun |
| Outside | `outside` | `#F5F1DE` | daylight behind the door in the scene (Dim `#21362A`) |

Text is at least 7:1 on the page, controls at least 3:1. The student, the crowd and the alarm box are at least 3:1 on every ground of the scene: wall, floor and outside.

## Rules

- The practice strip is on top of every page. It never says "real alarm": someone who reads literally could decide that a drill alarm at school is not one.
- No flashing, anywhere. No animated blur. Motion only answers something the person did, and stops when they ask for less motion.
- One primary button per screen. Every control is at least 44 px, and Stop and Next are at least 56 px.
- No gradients, glass, cards inside cards, rows of icons, emoji as icons, capital-letter labels above headings, decorative numbers, or puzzle pieces.
- Write "autistic students". Student sentences stay under 15 words.
- All visible text lives in `messages/en.json` and `messages/ms.json` with the same keys.
