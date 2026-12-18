# Submission text

The answers for the **Hack4Service: AcessHack** project form on Devpost, one `##` section per field. Each sentence
describes what the live site does at the commit that last changed this file; parts that are not built yet are left
out, not described ahead of time. Every source named in the description links to the page it comes from, and the
same sources are listed in `data/sources.json`. `tests/submission.test.mjs` checks the lengths, the sections and the
links.

## Project name

Quiet Drill

## Tagline

A school fire drill you can practice with the sound, the surprise and the crowd turned down. Three dials, all starting at zero, and only you can turn them up.

## Try it

- Live site: https://quietdrill.aimanmalib.com/
- Repository: https://github.com/aimanmalib/quietdrill

## About the project

<!-- description start -->
I'm a diploma student in Malaysia, and I built Quiet Drill on my own for this hackathon.

### The barrier

Writing for [NeuroClastic](https://neuroclastic.com/autism-fire-alarms-school-fire-drills/), Alex Sprague remembered school drills this way: "I was constantly on alert, trying to be prepared for the sound."

A school fire drill is loud, sudden and crowded, all at once. [New Jersey law](https://www.nj.gov/education/security/drill) asks every school for at least one a month. In the UK, [government fire safety guidance for schools](https://assets.publishing.service.gov.uk/media/5a79a9b9e5274a684690b2f7/fsra-educational-premises.pdf) says there should be one at least once a year, and preferably one a term.

In the CDC's latest estimate, about 1 in 31 children aged 8 has been identified with autism ([CDC](https://www.cdc.gov/autism/data-research/index.html)). About 41% of autistic people have hyperacusis at any given time: everyday sounds feel too loud, or painful. That figure comes from interviews and questionnaires; observation studies give 27.3% ([Williams et al., 2021](https://doi.org/10.1097/AUD.0000000000001005)). In a small US survey of parents and special-education staff, the main worries about fire alarms were the strobe, the sound, and not knowing when it would come, along with too little practice ([Fire Protection Research Foundation, 2017](https://www.maine.gov/dps/fmo/sites/maine.gov.dps.fmo/files/inline-files/research/documents/fire_alarms_at_risk_populations.pdf)).

A [common tip](https://www.autismparentingmagazine.com/using-fire-drill-social-stories/) is for an adult to record the alarm, play it at a lower volume, and raise it slowly. But then someone else is holding the volume.

### What it does

Quiet Drill is for autistic and other neurodivergent students, about 8 to 18, and for anyone who finds a fire drill too loud, too sudden or too crowded. An adult they trust should be nearby. It splits a drill into its three hard parts and gives each one a dial: Sound, Surprise and Crowd. All three start at zero. The page never turns them up.

Press Start and go through eight short steps, from "The alarm starts" to "Go back in only when your teacher says so". Stop whenever you like. At the end, the page asks how it was, and you can skip that question.

Then you can make a one-page plan: what helps you, when you want to be told, who you walk with, and boxes to tick before the next drill. It can add a second page with the eight steps as pictures. Print it and give it to a teacher you trust. The page does not save it.

A teacher can make one link with the school's alarm sound, the meeting place, who leads the line and the next drill date. The link carries that setup inside itself, and it cannot set or suggest a dial.

### Try it in one minute

1. Press Start with everything at zero, then press Next a few times.
2. Press Stop, then choose Back to the dials.
3. Turn Crowd all the way up and look at the hallway.
4. Set Surprise to the 10 second countdown and press Start.
5. When the alarm starts, press Stop.
6. Choose Make my plan, tick a few boxes and press Print my plan to see the one-page plan.

With headphones, you can also turn Sound to Quiet. You will be asked to check your volume first.

### What is different

Picture schedules and social stories for fire drills exist, and a few rehearsal apps for children include a school fire drill as one story among many. One VR study worked on sound sensitivity ([Johnston et al., 2022](https://doi.org/10.3390/ijerph191912474)). I looked for a tool that lets a student control the sound, the timing and the crowd separately, and did not find one.

The goal is not to make anyone put up with more noise. It is to know what happens next, and to have a say in it. Staying at zero is a complete drill.

### Privacy, autonomy and diverse needs

- The student sets every level. Once a drill starts, nothing goes above it. A test checks that rule in 10,000 computer-generated button sequences.
- It works with no sound, with a keyboard, and with large text. It never flashes.
- Each step can be read aloud in your device's own voice. That is off until you turn it on, and Stop ends it.
- Colors and movement can be changed on the page, or follow the device.
- There is no account and no sign-up. Nothing a student types is saved or sent.
- There is a Malay version too.
- The video has captions, and every word of it, with what each scene shows, is written out at https://github.com/aimanmalib/quietdrill/blob/main/docs/VIDEO-TRANSCRIPT.md
- I have checked it with automated tools and the Orca screen reader, not yet with people who use one every day.

### What we know, and what we don't

In one small study, step-by-step practice in person taught young autistic children to leave when an alarm sounds, and the skill carried over to new places ([Garcia et al., 2016](https://doi.org/10.1002/jaba.331)). I don't know yet whether practice on this page carries over to a real drill, and autistic students have not tested it yet.

### Does it keep its promise?

Each row compares the site with the simpler way of building the same thing. Both sides are measured by the tests in the repository.

| Promise | The simpler way | Quiet Drill |
|---|---|---|
| The five alarms are equally loud at the same dial level | 9.12 dB(A) apart | 0.08 to 0.12 dB(A) apart |
| Stop means silence, even while the sound is fading in | The sound came back in 9 of 12 presses | It came back in 0 of 12 |
| The test for "nothing goes above what you set" notices a broken copy | 16 of 17 noticed | 17 of 17 noticed |

### How it meets the judging criteria

*Impact & Relevance.* Neurodivergent students do the same fire drill as everyone else. It is one school routine that keeps coming back, with three hard things in the same minute. Quiet Drill lets a student meet each one alone, starting at zero, and leave with a one-page plan for their teacher. It fits SDG 4.a, which asks for learning environments that are safe and inclusive for all, and SDG 10. A safety drill that every student is asked to join should be one that every student can get ready for.

*Creativity & Originality.* Social stories and picture schedules for fire drills exist. I did not find a tool that gives the student separate control of the sound, the timing and the crowd. Here the student holds all three dials. A teacher's link can carry the school's alarm sound and the meeting place, but it cannot move a dial.

*Execution & Functionality.* The whole drill runs in the browser with no account: eight steps, five alarm sounds, a printable plan and a teacher link. 122 unit tests and 180 browser tests pass. One rule, "nothing goes above what you set", held in 10,000 generated button sequences, and the same test caught 17 of 17 copies I broke on purpose. The five alarms stay within 0.12 dB(A) of each other in Chromium, Firefox and WebKit. The plan prints on exactly one page, in A4 and in Letter.

*Accessibility & Inclusive Design.* I used all four kinds of tools the organizers name: WCAG checks, Lighthouse, WAVE and a screen reader. axe-core (WCAG 2.2 A and AA) found 0 violations in 160 checks: every state, both color themes, both languages, two browser engines. Lighthouse on the live site gives accessibility 100 on all four pages. WAVE shows 0 errors and 0 contrast errors on all four pages. The layout holds at 320 px and at 200% zoom, and Stop is always on the screen. Everything a student reads is at reading grade 0.7. The student sets every level and can stop at any moment. I also went through the whole drill with the Orca screen reader on Linux. People who use a screen reader every day have not tested it yet.

### What's next

Try it with autistic students and a special-education teacher, and measure three things: how stressful the real drill felt before and after, the steps done without help, and whether the plan was used. After that, the same three dials for other loud school moments, such as assemblies.

### How it is built

TypeScript, Next.js and React. Four of the five alarm sounds are made in the browser with the Web Audio API, and all five play through one fixed limit in the code. How loud that is depends on your device, so there is a volume check first. The drill itself is a small state machine with no framework inside it, which is what makes the safety rule testable.
<!-- description end -->

## Built with

TypeScript · Next.js · React · Tailwind CSS · Web Audio API · Screen Wake Lock API · Node.js · Playwright · axe-core · Lighthouse · fast-check · Docker · Cloudflare · ElevenLabs · Claude Code

## Image gallery

Upload in this order, from `docs/images/` (each 1500×1000). The first one leads the gallery, so it is also drawn to be read when it is small.

1. `1-start.png`: The first screen: one line, the school, and three dials that all start at zero.
2. `2-crowd.png`: The Crowd dial turned all the way up: the hallway fills with students and teachers.
3. `3-step-phone.png`: Step 5 of 8 on an iPhone, with Next and Stop always at the bottom.
4. `4-plan-print.png`: My plan, printed on one page: what helps me, who I walk with, what to do next time.
5. `5-teacher.png`: The teacher page: the school's alarm, the meeting place and one link with a QR code.
6. `6-three-screens.png`: The same page on an iPhone, on a 320 px phone in Malay, and in the Dim colors.
7. `7-what-we-measured.png`: What we measured: five numbers from docs/EVIDENCE.md in the repository.
8. `8-picture-steps.png`: The optional second printed page: the eight steps as pictures.
