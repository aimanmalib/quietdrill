# Decisions

One row per decision, newest last. A later row may replace an earlier one; it then says so.

| # | Decision | Why |
|---|---|---|
| D1 | Start from an existing Next.js starter (listed in [THIRD_PARTY.md](../THIRD_PARTY.md)) and replace its sample product. | Deploy, rollback, design tokens, two languages and browser tests already work there, so the event time goes into the drill itself. The starter is its own commit, so the history shows what came before and what was written here. |
| D2 | The container checks its own health every 2 seconds while it starts and every 2 minutes after that. | A deploy sees a healthy container within seconds, and an idle site costs the shared server almost nothing. |
