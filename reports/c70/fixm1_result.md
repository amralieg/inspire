REQ-0891/0895 fixm1. Fix commit 181f12027 on scratch/c70m1 (pushed).
(g4) a step whose rows cannot be drawn... NOISE passes locally on c70m1 (implementChooseWords+implementApp, 33/33 pass, 1 run; Playwright was missing here, installed)
App look Style A dark mode 4.5:1 NOISE passes locally on c70m1 (same run, 1 run)
App look Style A light mode 4.5:1 NOISE passes locally on c70m1 (same run, 1 run)
C47-CUJ-C-F09 NOISE passes locally on c70m1 (req042 file, 1 run)
C65-CLS5K NOISE passes locally on c70m1 (c37bRunCheck 6/6)
REQ-806 600 use case Review NOISE passes locally on c70m1 (14.1 s test, 1 run)
no MVP yet shows no note (must-exclude) NOISE passes locally on c70m1 (implementApp, 1 run)
recording the demo walks every Results and Build view FIXED 181f12027 (root cause C70-DOCS-WSLIST-404: demo mock root listing lacked docs_42, so the Overview no longer listed it; fixture now lists it, assertions unchanged; needs Opus review per CLAUDE.md 1)
the demo replays every view from the bundle... FIXED 181f12027 (same cause: it depends on the recording test saving the demo)
the recording walk waits for what a slow page draws late NOISE passes locally on c70m1 (showcase file 13/13)
Backend full run c70m1: 31 fail. 30 fail identically on origin/dev on this Arclet (env), K00-01 passes 3/3 alone on c70m1 (NOISE). Not run: 2nd/3rd repeat of UI perf tests; npm run build (no UI src change). Notebook cmp ok, bundle no diff, noCompanyNames 9/9.
DONE 181f12027
