# Decisions

One row per decision, newest last. A later row may replace an earlier one; it then says so.

| # | Decision | Why |
|---|---|---|
| D1 | Start from an existing Next.js starter (listed in [THIRD_PARTY.md](../THIRD_PARTY.md)) and replace its sample product. | Deploy, rollback, design tokens, two languages and browser tests already work there, so the event time goes into the drill itself. The starter is its own commit, so the history shows what came before and what was written here. |
| D2 | The container checks its own health every 2 seconds while it starts and every 2 minutes after that. | A deploy sees a healthy container within seconds, and an idle site costs the shared server almost nothing. |
| D3 | The drill is one pure function, `reduce(state, event, rules)`, in `lib/drill/`. The alarm level is read from the state; no code sends a "play louder" command. | A promise like "nothing goes above what you set" can then be checked over thousands of generated button sequences, without a browser. |
| D4 | Three gains in a row: fade in, level, stop. Each has one job. | With one shared gain, a Stop pressed during the fade-in was undone by the fade, and the sound came back. The browser test still measures that broken version to prove it would notice. |
| D5 | A second "Turn the sound down" waits for the first ramp and then uses a shorter one. | Both presses land within 150 ms of being pressed, and the two ramps never overlap. |
| D6 | Alarm sounds are computed, and each has a measured trim in `data/alarms.json`. The voice is the only file; it is scaled to the same peak after decoding and may not need a trim above 0. | Switching the alarm sound must not make it louder, and a trim above 0 could break the limit. |
| D7 | After a pause, the alarm always fades in over at least 2 seconds, also when the pause happened while waiting. | Someone who just came back to the page should not be startled. |
| D8 | If the audio system is asleep when the sound has to stop, the sound is cut instead of faded. | A fade scheduled in a sleeping audio system would play when it wakes up. |
| D9 | Two themes, Light and Dim, come from one token file. The build fails when text has less than 7:1 contrast or a shape less than 3:1. | The device chooses the theme until the student does. |
| D10 | A school link with a wrong type, an unknown choice or a text that is too long is called broken as a whole. Extra keys are ignored. | Half a setup could look complete. A link can never carry a dial level. |
