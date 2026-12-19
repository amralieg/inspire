REQ-671 PASS dev had no rule (grep AMBER/re-queue in CLAUDE.md empty; dev commits naming REQ-671 are walk results only). Behaviour tests T-640-01 (d4Domains) and REQ-649 (r593DataWire) already cover dedupe/same-path in code. Added the process rule to CLAUDE.md live walks; repoLedger.test.js new case red on origin/dev (1 fail), green with fix (backend repoLedger + noCompanyNames: 16 pass, 0 fail). Closing grep: AMBER/re-queue/DOM/timing in CLAUDE.md section 3 only. No agent or UI change, no notebook regen. NOT-WALKED (process row, no UI).
APP 2c3ead78f
DONE 2c3ead78f
