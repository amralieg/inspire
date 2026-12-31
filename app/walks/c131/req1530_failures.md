# REQ-1530: shell suite failures on dev

Suite: app/agent/agent/app_shell/web, `node --test --test-timeout=120000 "test/*.test.mjs"`. 1539 tests, 1537 pass, 2 fail.

| Test | File | Cause |
|---|---|---|
| (g4) a step whose rows cannot be drawn is hidden in the drawer stack, never shown as "No data to draw" | test/focusJourney.test.mjs | The chart code loads in its own chunk (`useChart`, src/ChartCard.jsx); the count ran before it drew. Flaky under suite load. |
| a line the App fixed shows once at the top, its card shows the chart with no failure note, and a card that was not fixed still shows Try again | test/pageFailure.test.mjs | Same race; fails alone every time. |

Fix (D-C132-1): wait for the chart element before each count. No assertion, threshold or expected value changes.
