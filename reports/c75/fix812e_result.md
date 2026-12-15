REQ-812-D1 tooltip PASS-LIVE on base c79_fix812d build: tip inside the chart at both viewports in the R04 walk (run 94376479124566, App inspire-c81-fix812e, session of 30 use cases); no tip failure line.
REQ-812-D2 FIXED root cause: tags were spaced for a 14 px box, the drawn 12 px bold text is 16.5 px tall (live walk: "tag boxes intersect AI008UC008/AI008UC009, ..." at both viewports). HEIGHT 14 -> 18, baseline centred, near offsets 11; fail-first test "labels stay apart at the drawn text height of 16.5 px in a 30-bubble cluster" in c66Wave812Labels.test.mjs: 8 pass 1 fail before, 9/9 after; with req812ValueMapTipTags.ui + req511ValueMap.ui 15/15; commit 547508521 on origin/scratch/c81_fix812e.
CLOSING-GREP placeTags/valueMapTags used only by ValueMap.jsx; one placer.
R04_valuemap_1440x900 FAIL first walk (base build, run 94376479124566): tag boxes intersect (4 pairs); screenshot reports/c75/shots/R04_valuemap_desktop_run1.png; re-walk of fix 547508521 pending
R04_valuemap_1280x800 FAIL first walk (same run): tag boxes intersect (5 pairs); re-walk pending
NOT-FIXED (non-goal, noted): tags can sit on top of tier-name text ("Invest", "Plan", "Investigate") in the dense left cluster.
CI not run by this builder: coordinator runs full CI on serverless.
WAITING install run 113206193219138 (App inspire-c81-fix812e, my-gcp) then walk R04 again
