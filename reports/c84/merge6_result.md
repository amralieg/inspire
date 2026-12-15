# merge6 result (REQ-1283, REQ-1285, REQ-1233, REQ-616, REQ-1245)

Head SHA (scratch/c85_merge6): 94dc9fd0fca2a48d81d18b34bc97aaa51d23479f, on 7a68ffff4 (merge4clean).

Per-branch:
- fix/c85_fixruncheck403 (da5e41680): MERGED clean (no-ff, 9d535e22f). Its reports/ file removed in the final commit.
- scratch/c84_fix1233c code commit 291705821: CHERRY-PICKED (1fec788f4). Conflicts only in generated files (app_shell.b64, notebooks, inspire_lib pin line); took ours and regenerated. Source (shell_agent.py, v294 test) applied as-is.
- fix/c85_fix616f (b98db3544): MERGED (5ecc75f3d). Conflicts only in frontend/dist build output; cleared and rebuilt.
- fix/c85_fixlaunch3d (04103dfef): MERGED clean (6934532a1).
- Regen commit 94dc9fd0f: bundle-agent-notebook.mjs, embed.py write, gen_notebooks.py write, npm run build. embed check and gen_notebooks check pass; bundle leaves no diff; both notebooks cmp-equal at 5,896,755 bytes (<6,000,000); every code cell ast.parse OK (magic lines skipped). Repo root: CLAUDE.md LICENSE README.md app inspire_installer.py (no reports/).

Tests run (local, max 3 files per run):
- backend: noCompanyNames, launchLedger, repoRoot: 37 pass / 0 fail
- frontend ui: req825RunCheck403, c29RunCard2: 6 pass / 0 fail
- python: v294_genie_short_answer_test.py (fix1233c): 16 pass / 0 fail
Full CI: coordinator runs on serverless. No live walk requested; no Apps, jobs or dashboards created.

DONE 94dc9fd0fca2a48d81d18b34bc97aaa51d23479f
