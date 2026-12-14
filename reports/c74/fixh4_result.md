# fixh4 result (branch scratch/c74_fixh4)

Root cause: the Data step read the 403 from /api/run/check correctly (StartWizard useRunCheck sets unreadable and the error line), but CatalogGrid never received the refused tables, so a refused table kept its earlier green "Accessible" tick from the listing probe; the server's refusal line sat in SelectionBar below the access note, outside the first screen, and the step stayed pending with no visible reason. Not proven live (the live walk was not run).
Fix: CatalogGrid takes `refused` and renders those rows as not readable by the App (state app, "go/inspire cannot read this yet", no tick, no checkbox); AccessNote carries the server's refusal text and scrolls into view. Closing grep: the only DataStep-bound grid is `<CatalogGrid ... refused={shown}>` in DataStep.jsx; the other grid (FindDataStep) never receives a run check answer.
Test: req825RunCheck403.ui.test.mjs gains "C70-READREFUSAL-WORDING" (403 with unreadable [t]: row not green, server text in note, note inside 1280x800, Next off). Fails on the base (note lacks the server text), passes with the fix; the 2 tests in the file pass. noCompanyNames 9/9, cmp ok, bundle script no diff, npm run build ok.

C70-READREFUSAL-WORDING FIXED (UI test only) code commit f15d24ac0; live walk NOT RUN: no installed scratch App on this build, no run ids, no shots (time budget 2400s spent on setup after the Arclet wipe: npm ci, Playwright, and a push declined for commit email, fixed with the noreply address).
REQ-593a (refusal leg) BLOCKED live walk not run, so no build SHA from /api/defaults and no live proof that Request Access shows. UI test only (req825RunCheck403, code f15d24ac0): the access note for a refused table renders the Request Access bar, and the grid row offers "Let go/inspire read".
Not worked on: building the release files, installing on a scratch App on my-gcp, the H4 walk at 1440x900 and 1280x800.

SUBMIT-CI f15d24ac00dab11f21d85a45f3da2f5a8bbe64bb
BLOCKED live walk not run (time budget); code fix f15d24ac0 pushed
