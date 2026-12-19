REQ-1107 is the walk879 --unreadable row (its walk script expected 403 for the App-side scenario). Superseded by REQ-0879, which is walked PASS on dev; no product change and no new code needed.
Root cause (earlier attempts q1107r3, a0wm1a): walker premise. The 403 "ask the owner for SELECT" is the person-identity refusal (POST /api/grouping/profile); the submit route is App-identity (REQ-418, 409 by design).
Fix already on origin/dev 65749d6aa: 1e9604a18 (--route profile), fdf28c2e3 (provoked 403 declared expected), merged with c7de343d1 (q879fr7). walk879.test.mjs on dev: 12/12 pass (run here).
REQ-1107 DUPLICATE c7de343d1 superseded by REQ-0879: eighth walk run 321620493668311 (my-uae), 1440x900 and 1280x800 both PASS: 403 "You can't read 1 source table; ask the owner for SELECT.", 0 console errors, 0 unexpected 4xx/5xx; shots reports/c86/shots/q879fr7_REQ-0879_desktop.png and _laptop.png (from q879fr7 result, DONE f91e656a4).
Lines added/removed: src 0/0, tests 0/0. Created nothing live (no App, job, schema); D-33 cleanup n/a (q879fr7 already cleaned its my-uae App, jobs, schema).
DONE 774e26faa
