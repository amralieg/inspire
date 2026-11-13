# v1.5.3-rc.1 release plan

Status: phase 1 prepared. Phase 2 (squash to dev, publish, install) waits for `GO rc.1 <sha>`.

## Facts checked

| Item | Value |
|---|---|
| origin/dev head | `44e1a77bc` (v1.5.3-rc.0 squash) |
| rc.1 candidate head | `236c5803f` (146 commits above 44e1a77bc, not on dev) |
| rc.0 pre-release | `v1.5.3-rc.0` on amralieg/inspire, pre-release, not latest |
| latest release | `v1.4.0` (the `latest_tag` guard) |
| Version constant | stays `v1.5.3` (see below) |
| Settings for rc.1 | `/private/tmp/inspire_rc1_build/r153/settings_v153rc1.json` (copy of settings_v153rc0 with compare_to `v1.5.3-rc.0`, own work folder) |
| Asset build | `/private/tmp/inspire_rc1_build/r153/assets_out/inspire-assets.tar` built from 236c5803f, 414,668,800 bytes, 69 files extracted |

### Version bump: no file changes needed

The requested bump to `v1.5.3-rc.1` is not possible and not needed.

- `app/installer/release.py` `agent_version()` accepts only `^__AGENT_VERSION__ = "(v[0-9]\.[0-9]\.[0-9])"$`. A value with `-rc.1` raises `ReleaseFailure`.
- `rc_release.py` checks `tag.split("-rc.")[0] == manifest["version"]`, so the manifest version must be `v1.5.3`.
- Precedent: the v1.5.2-rc.1 to rc.9 tags all shipped with the constant `v1.5.2`. The rc.0 bump (6afadd2fa, landed as 44e1a77bc) set `v1.5.3` in the 10 files it touched.
- The rc.1 head already has `__AGENT_VERSION__ = "v1.5.3"` (`app/agent/agent/dbx_inspire_ai_agent.ipynb`), `INSPIRE_AGENT_VERSION = 'v1.5.3'` in the backend, and `version: 1.5.3` in `app/databricks.yml` and `openapi.yaml`.

Step 3 of the brief is a no-op. The tag `v1.5.3-rc.1` carries the rc identity. Confirm with the coordinator before GO if a different convention is wanted.

## Phase 2 command list (after GO)

Set once:

```
REPO=<MAC_HOME>/Documents/projects/inspire
R=/private/tmp/inspire_rc1_build/r153
PY=/opt/homebrew/bin/python3
export INSPIRE_RC_SETTINGS=$R/settings_v153rc1.json
S=$(git -C $REPO rev-parse <GO-sha>^{commit})
```

1. Confirm the GO head is the tree that was dry-run:
   `git -C $REPO merge-base --is-ancestor 44e1a77bc $S` and `git -C $REPO rev-parse $S^{tree}` equals the dry-run tree. If the head moved, rerun step 3 before continuing.
2. Squash onto dev, without a checkout:
   ```
   git -C $REPO fetch -q origin dev
   MSG=$R/commit_msg.txt   # starts "agent: v1.5.3-rc.1:", lists every REQ, ends "Co-authored-by: Isaac <<ISAAC_NOREPLY>>"
   NEW=$(git -C $REPO commit-tree $S^{tree} -p origin/dev -F $MSG)
   ```
3. Leak scan of the new commit, then the notes scan (both before the push):
   ```
   git -C $REPO worktree add $R/leakwt $NEW
   $PY ~/.claude/inspire-ai/release/leak_scan.py $R/leakwt origin/dev
   $PY ~/.claude/inspire-ai/release/local_check.py --notes $R/release_notes_v153rc1.md
   ```
   The `leak_scan.py` diff runs on the worktree, so the notes must be scanned separately. Remove the worktree afterwards.
4. Push, only if the scan passes, as a fast-forward to dev (never main):
   ```
   $PY ~/.claude/inspire-ai/release/leak_scan.py $R/leakwt origin/dev && \
   GH_TOKEN=$(gh auth token --user amralieg) git -C $REPO -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin $NEW:refs/heads/dev
   ```
5. Build A and B and compare, with the kinds wrapper's own steps (its step 1 passes once NEW is on origin/dev):
   `kinds_rc.sh $NEW v1.5.3-rc.1 --dry-run` from a dev checkout of `app/agent/release/` (the main clone is on `main`, so use `git archive origin/dev app/agent/release` or the worktree above).
   This runs the asset build (PyPI through the pip index mirror, the wrapper sets `INSPIRE_ASSETS_PYPI` itself), builds A and B with `rc_release.py --dry-run --compare-to v1.5.3-rc.0`, and reports determinism (`SAME`/`DIFF`) per file.
6. Local check of the built folder:
   `$PY ~/.claude/inspire-ai/release/local_check.py $R/work/<...>/release` (expects exactly the four files, zip and manifest consistent).
7. Publish as a pre-release, never latest, target = the SHA:
   `kinds_rc.sh $NEW v1.5.3-rc.1 --publish-only`
   This runs `rc_release.py --skip-build --target $SHA`, which must print `7 of 7 checks OK`. Then the tag check: `gh api repos/amralieg/inspire/git/ref/tags/v1.5.3-rc.1 --jq .object.sha` must equal `$NEW`. Then `curl -sSI https://github.com/amralieg/inspire/releases/latest` must still redirect to `v1.4.0`. Then `curl -sSL https://github.com/amralieg/inspire/releases/download/v1.5.3-rc.1/inspire_installer.py | grep '^RELEASE_TAG = '` must print `RELEASE_TAG = "v1.5.3-rc.1"`.
8. Install the way a customer with internet does. Do NOT use `--tag-links` and do NOT set a release key. The wrapper's step 7 hardcodes `--tag-links`, so run this by hand:
   ```
   $PY $ROOT/isolation.py snapshot $R/iso_before_<app>.json
   $PY $ROOT/rc_install.py v1.5.3-rc.1 all --app <app> --label <label> --work <WORK_A> --online --catalog <catalog>
   $PY $ROOT/isolation.py snapshot $R/iso_after_<app>.json && $PY $ROOT/isolation.py diff $R/iso_before_<app>.json $R/iso_after_<app>.json
   ```
   Run once per App. Before each install check no App-SP job is starting (`rc_install.busy_protected_runs`; exit 3 means active runs, which must not be cancelled).
9. Verify 6/6 per App: the wrapper's step 8 check (install SUCCESS, `GET /api/defaults` 200, `envSkipsSetupWizard` true, `agentVersion` = `v1.5.3`, deployed server == build, landing assets == build, every asset landed, no installer errors) plus the isolation diff at 0.
10. Open each installed App in the external browser: `open "<app-url>"`, then message the coordinator.

## Items to settle before GO

| # | Item | Why it matters |
|---|---|---|
| 1 | Target Apps | The brief names `inspire-kinds` and `inspire-cust-rehearsal`. `inspire-kinds` is in `protected_apps` in the settings, and the wrapper refuses a protected name. rc.0 was installed on `inspire-kinds-rc7` (scratch App). Coordinator to confirm which Apps, and the `--catalog` for the cust-rehearsal App. |
| 2 | Version constant | Keep `v1.5.3` (see above). |
| 3 | Installer pin | Commit `61771ea79` (pin each installer to its own tag, from rc12/fix-installer-pin) is NOT in the rc.1 head. The build stamps `RELEASE_TAG` from `--tag`, and the rc.0 pre-release was built that way. Confirm the rc.1 installer reads only its own tag (no `releases/latest`) before publishing. |
| 4 | Install safety guard | Commit `635098804` (rc_install before-snapshot guard) is NOT in the rc.1 head. rc_install on dev already has `before_snapshot`; check whether the guard that refuses a missing snapshot is present before the install step. |
| 5 | Unlisted REQ | Commit titles on the head include REQ-042 (Permission Required opens once on the failed App read). It is not in the brief's REQ list. Coordinator to confirm it is in scope for the notes. |
| 6 | PyPI | pypi.org returns 503 on cssselect2. The build works through `pypi-proxy` (the pip index base). The wrapper does this itself. |
