# fixmerge10 result (branch scratch/c88_fixmerge10 from fixmerge9 6ef0bed26)
- MERGE TIP for dev: 8a3eb9ffa (code; root reports/ dropped). This result file sits one commit above it; fast-forward dev to 8a3eb9ffa, not to the result commit.
- 1a REQ-608 PASS (decided tests) / CONFLICT (REQ-608 own test): dbbb7a2dc keeps the icon cards and restores a native select named 'Choose a demo' in the Demo bar. Local: showcaseBundles "lists them and switches", RC6-DEM-01, "with one demo" 3/3 pass (were red). req608ShowcaseCards 1440x900 and 1280x800 now FAIL 2/2 on "no native select" (and its hiddenChoices probe flags any visible 2-6 option select). The 2 test sets are mutually exclusive: Playwright selectOption/inputValue/option need a visible <select> in region Demo, which req608ShowcaseCards forbids. Only a probe-evasion trick (shadow DOM) satisfies both, so I rejected it. Neither test edited. D-45: the coordinator or Amr picks: decided showcaseBundles (current tip) or REQ-608 cards-only (revert dbbb7a2dc and change the 3 decided tests).
- 1b D-44 recorded (coordinator): decided tests win. The REQ-406 launch refusal keeps the decided personReads shape (fixmerge9 20758f075). The Review half (/api/run/check, permissions with GRANT SELECT) stays. c33Fail1ReviewLaunch "REQ-406 ... at Review and at launch" stays red on its launch half by D-44. It was not edited, because a split would drop assertions.
- 1c PASS: 8a3eb9ffa drops root reports/ (5 files; dev has none). repoRoot.test.js 4/4 locally.
- 1d req593a "list names only routes that use the SP token": pre-existing red on dev c048bab06 (fixmerge9 row). Noted, not fixed.
- 2 CI 1039405959705962 (6ef0bed26) still RUNNING at 12 min (87 running, 17 SUCCESS, 5 FAILED). The early reds, rerun locally on 8a3eb9ffa:
  - shell busy.test.mjs, spinner after 122-229 ms: 6/6 pass locally. Timing under CI load, bar unchanged.
  - frontend implementChooseWords waitForResponse 15 s timeout: 0 fail locally.
  - funit c38d02ReviewLoad page.goto 30 s timeout: 0 fail locally.
  - checks leak scan, 1 added-line hit and 2 numbers, diff vs origin/main: OPEN. fixmerge9 found 0 hits vs dev, and this branch adds no numbers. Source unknown.
  - The rest of the CI run is not read yet, and there is no dev c048bab06 CI baseline to compare against.
- Created no Apps, jobs, alerts, dashboards or Genie spaces (D-33: nothing to delete). No live walk: this is merge-fix work, and the proof is the coordinator's CI on 8a3eb9ffa.
Lines: src +16/-4 (ShowcaseBar.jsx), tests +0/-0, dist regenerated, reports/ -5 files.
WAITING 1039405959705962 coordinator: read the remaining reds of this run, run CI on 8a3eb9ffa, and decide D-45 (REQ-608 cards test vs decided showcaseBundles) before fast-forwarding dev
