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
### The barrier

A school fire drill is loud, sudden and crowded, all at once. [New Jersey law](https://www.nj.gov/education/security/drill) asks every school for at least one a month.

About 41% of autistic people have hyperacusis at any given time: everyday sounds feel too loud, or painful. That figure comes from interviews and questionnaires; observation studies give 27% ([Williams et al., 2021](https://doi.org/10.1097/AUD.0000000000001005)). In a small US survey of parents and special-education staff, the main worries about fire alarms were the strobe, the sound, and not knowing when it would come, along with too little practice ([Fire Protection Research Foundation, 2017](https://www.maine.gov/dps/fmo/sites/maine.gov.dps.fmo/files/inline-files/research/documents/fire_alarms_at_risk_populations.pdf)). Writing for [NeuroClastic](https://neuroclastic.com/autism-fire-alarms-school-fire-drills/), Alex Sprague remembered school drills this way: "I was constantly on alert, trying to be prepared for the sound."

A [common tip](https://www.autismparentingmagazine.com/using-fire-drill-social-stories/) is for an adult to record the alarm, play it at a lower volume, and raise it slowly. But then someone else is holding the volume.

### What it does

Quiet Drill is for autistic and sound-sensitive students, about 8 to 18, with an adult they trust nearby. It splits a drill into its three hard parts and gives each one a dial: Sound, Surprise and Crowd. All three start at zero. The page never turns them up.

Press Start and go through eight short steps, from "The alarm starts" to "Go back in only when your teacher says so". Stop whenever you like. At the end, the page asks how it was, and you can skip that question.

Then you can make a one-page plan: what helps you, when you want to be told, who you walk with, and boxes to tick before the next drill. It can add a second page with the eight steps as pictures. Print it and give it to a teacher you trust. The page does not save it.

A teacher can make one link with the school's alarm sound, the meeting place, who leads the line and the next drill date. The link carries that setup inside itself, and it cannot set or suggest a dial.

### What is different

Picture schedules and social stories for fire drills exist, and a few rehearsal apps for children include a school fire drill as one story among many. One VR study worked on sound sensitivity ([Johnston et al., 2022](https://doi.org/10.3390/ijerph191912474)). I looked for a tool that lets a student control the sound, the timing and the crowd separately, and did not find one.

The goal is not to make anyone put up with more noise. It is to know what happens next, and to have a say in it. Staying at zero is a complete drill.

### Privacy, autonomy and diverse needs

It works with no sound, with a keyboard, and with large text. It never flashes. Colors and movement can be changed on the page, or follow the device. I have checked it with automated tools and a simulated screen reader, not yet with people who use one. Once a drill starts, nothing goes above the level the student chose. A test checks that rule in 10,000 computer-generated button sequences. There is no account and no sign-up, and nothing a student types is saved or sent. There is a Malay version too. The video has captions, and every word of it, with what each scene shows, is written out at https://github.com/aimanmalib/quietdrill/blob/main/docs/VIDEO-TRANSCRIPT.md

### What we know, and what we don't

In one small study, step-by-step practice in person taught young autistic children to leave when an alarm sounds, and the skill carried over to new places ([Garcia et al., 2016](https://doi.org/10.1002/jaba.331)). I don't know yet whether practice on this page carries over to a real drill, and autistic students have not tested it yet.

### How it meets the judging criteria

*Impact & Relevance.* A fire drill is loud, sudden and crowded at once, and New Jersey law asks every school for at least one a month. Quiet Drill lets a student meet each of those three parts alone, starting at zero.

*Creativity & Originality.* Social stories and picture schedules for fire drills exist. I did not find a tool that gives the student separate control of the sound, the timing and the crowd. Here the student holds all three dials, and a teacher's link cannot move them.

*Execution & Functionality.* The whole drill runs in the browser with no account: eight steps, five alarm sounds, a printable plan and a teacher link. One rule, "nothing goes above what you set", is checked across 10,000 generated button sequences. The sound limit is measured in three browser engines.

*Accessibility & Inclusive Design.* It works with no sound, with a keyboard, and with large text. It never flashes. The student sets every level and can stop at any moment. Nothing they type is saved or sent.

### What's next

Try it with autistic students and a special-education teacher, and measure three things: how stressful the real drill felt before and after, the steps done without help, and whether the plan was used.

### How it is built

TypeScript, Next.js and React. Four of the five alarm sounds are made in the browser with the Web Audio API, and all five play through one fixed limit in the code. How loud that is depends on your device, so there is a volume check first. The drill itself is a small state machine with no framework inside it, which is what makes the safety rule testable.

### Try it in one minute

1. Press Start with everything at zero, then press Next a few times.
2. Press Stop, then choose Back to the dials.
3. Turn Crowd all the way up and look at the hallway.
4. Set Surprise to the 10 second countdown and press Start.
5. When the alarm starts, press Stop.
6. Choose Make my plan, tick a few boxes and press Print my plan to see the one-page plan.

With headphones, you can also turn Sound to Quiet. You will be asked to check your volume first.
<!-- description end -->

## Built with

TypeScript · Next.js · React · Tailwind CSS · Web Audio API · Screen Wake Lock API · Playwright · fast-check · Docker · ElevenLabs · Claude Code
