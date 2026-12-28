# walkmvp1 (REQ-011, 013, 014, 017, 019, 025, 063, 086)
Finding: REQ-011/013/014/017/063/086 live in the generated App (app_shell), REQ-019/025 on the Inspire Review page; all need a built MVP App first.
Build: dev 216e52f09 (v1.6.2-rc.9) on my-gcp, scratch App inspire-c78-walk506b (no job of its service principal running at start). Discover run (journey --phase start, 4 airline_ops sample tables, merged plan) submitted: run 479432216488628.
Next: when Discover finishes, Build MVP on one use case (walk445_mvp.mjs --phase build, ~30 min), then walkmvp1_rows.mjs --session S --uc TITLE (both viewports, all 8 rows).
R011 BLOCKED not walked: needs a built MVP (and a second built MVP to switch)
R013 BLOCKED not walked: needs a built MVP
R014 BLOCKED not walked: needs a built MVP
R017 BLOCKED not walked: needs a built MVP
R019 BLOCKED not walked: needs a built MVP
R025 BLOCKED not walked: needs a built MVP
R063 BLOCKED not walked: needs a built MVP
R086 BLOCKED not walked: needs a built MVP
NOT WORKED ON: product fixes; my-uae and my-aws
WAITING 479432216488628 coordinator: when TERMINATED export results.json (session id), then submit walk445_mvp.mjs --phase build --session S, then walkmvp1_rows.mjs --session S --uc TITLE
