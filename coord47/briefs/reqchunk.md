# Builder brief: one REQ chunk (coordinator 49 builders c49-b1a..b6)

Rewritten 2026-12-08 by coordinator 49. The 12-07 brief (~/c47/briefs/reqchunk.md) was lost with the old host. Chunks b2 (REQ-353..459) and b3 (REQ-468..519) were killed mid-run, and b1, b4 and b5 never pushed a lane, so every chunk starts over from integ31.

## Your input
- A REQ range (your chunk) and a builder id `c49-<id>`.
- REQ ledger: `app/docs/requirements/ledger.md` on inspire `lane/c47_integ31` (10c97ed1). Rows are `| REQ | Asked | Ask | State | Lane / branch | Evidence | Live acceptance check | Release |`.
- Work ledger: inspire-ops `state/coord47:coord47/ledger.md` (Amr's decisions D-AMR-01..04: a newer ask beats a decided test, D-AMR-02).

## Setup (once)
```
mkdir -p ~/c49/coord && cd ~/workspace/inspire && git fetch -q origin
git worktree add ~/c49/coord/<id> -b lane/c49_<id>_scratch origin/lane/c47_integ31
cd ~/c49/coord/<id> && git config gc.auto 0 && git config maintenance.auto false
```
Never run git gc or repack. Never use git stash (shared across worktrees): use a WIP commit. Never change the branch of `~/workspace/inspire` or `~/workspace/inspire-ops` themselves. These worktrees are lost if the Arclet stops, so push early and often.

## Method, per row in your range whose State is not LIVE-PASS / DONE / OUT / DECIDED / MERGED
1. Skip the row if someone already owns it. That means any of: a `lane/c47_*` or `lane/c49_*` branch named for it (`git branch -r | grep -i <req number>`), a row in coord47/ledger.md, or a row on a `state/c47-*` results branch (`git -C ~/workspace/inspire-ops grep -l REQ-nnn $(git -C ~/workspace/inspire-ops for-each-ref --format='%(refname)' refs/remotes/origin/state/)`). Record it as OWNED-ELSEWHERE <where>.
2. Read the ask, then check the code and tests on integ31. Classify the row:
   - MET: the code does it and a test asserts it. Cite file:line for both.
   - NEEDS-TEST: the code does it, but no test asserts it. Write the test. It must pass on integ31; prove it would fail if the behaviour were reverted (state how you checked).
   - NEEDS-CODE: the code does not do it. Write a fail-first test, then the smallest fix.
   - NEEDS-LIVE: only a walk on the deployed App can show it. Name the CUJ to walk (CUJ-A/B/C).
   - CONTRADICTION: two asks or an ask and a decided test disagree. Quote both. D-AMR-02 says the newer ask wins.
   - BLOCKED: give the exact reason.
3. Make one lane per root cause: `lane/c49_<id>_<topic>`, based on `origin/lane/c47_integ31`. Follow inspire CLAUDE.md: fail-before then pass-after, never weaken an assertion, smallest change, commit prefix with the REQ ids. Don't commit app/frontend/dist, embeds, bundles or regenerated notebooks: the integrator regenerates them. Commit with `git -c user.name="inspire coordinator 49" -c user.email=16246309+amralieg@users.noreply.github.com commit`, and end the message with `Co-authored-by: Isaac <no-reply@databricks.com>`.
4. Testing. Locally, run syntax checks and at most 3 targeted test files. Run everything else on serverless: `python3 ~/workspace/inspire-ops/coord47/ci/submit_ci.py origin/<lane> --only <suite> --label c49-<id>`, or `--uifile <file>` for one UI test file. Push first, because the runner clones from GitHub. Then run `python3 ~/workspace/inspire-ops/coord47/ci/collect_ci.py <run_id>`. In `--uifile` runs, the loopdiag 'Connection refused' block at the top is expected noise. A red that looks environmental (missing lib, arch, clone) goes in your report. Don't change product code for it.
5. Gates. Start no local test while MemAvailable < 8 GB (`free -g`). Never run full suites locally.

## Deliverable
- Push each lane, then confirm it with `git ls-remote origin <lane>`.
- Write a chunk report on inspire-ops branch `state/c49-<id>`, file `coord47/ws/c49_<id>.md` (create it from `origin/state/coord47` in your own clone `~/c49/coord/<id>-ops`). It has one row per REQ: `| REQ | Class | Lane | SHA | Evidence (file:line, run id, fail-before/pass-after lines) |`. Push it at least every 30 minutes.
- Final answer, kept short: `DONE|PARTIAL|BLOCKED`, a count per class, then one line per lane: `<lane> <sha> REQ ids; fail-before/pass-after; suites to run`.
- Stop after about 2.5 hours of work or when the chunk is done, whichever comes first. Push before you stop.
