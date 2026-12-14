# C77-INSTALL-GAPS (Medium): deploy-inspire-full.sh install gaps

Branch scratch/c77_fixinstalltag. Only `app/scripts/deploy-inspire-full.sh` changed in behaviour; `inspire_installer.py` and `release.py` are untouched.

## Root cause per gap
1. **No --tag.** `release.py build` requires `--tag` (the installer is stamped with its own release tag, CLAUDE.md section 5), but the script never passed one, so the build failed. Now `--tag <tag>` / `--tag=<tag>` or `INSPIRE_RELEASE_TAG` is required, checked against the installer's tag shape (a v-prefixed three-number version with an optional rc suffix; "latest" is refused), and passed to the build. Unknown arguments exit 2.
2. **Files over 50 MB.** The loop sent every file through `workspace import`, which the API caps at 50 MB (assets tar about 350 MB). Now any file over `INSPIRE_IMPORT_LIMIT_BYTES` (default 52428800) is copied with `fs cp` to `INSPIRE_STAGE_VOLUME` (a volume folder), then one short serverless run (`inspire_stage_files` notebook) copies it into the installer folder. The installer's existing "files next to this installer" path (`acquire_local`, sha256 checked) is reused unchanged: no second install path. A large file with no `INSPIRE_STAGE_VOLUME` stops with a message before the installer runs.
3. **Registry env.** The frontend build (via `package-for-workspace.sh`, run by `release.py build`) now inherits `npm_config_replace_registry_host=always` (default, overridable) and `INSPIRE_ASSETS_PYPI` derived from pip's configured index (same method as `kinds_rc.sh`; overridable). No host is written in the script. Documented in the script header, README, deployment.md, .env.example.

## Files changed
app/scripts/deploy-inspire-full.sh, app/installer/test/test_release.py, app/README.md, app/deployment.md, app/.env.example (docs also gained the missing `--tag` on the `release.py build` examples).
Lines (src+docs / tests): +70 -7 / +70 -0.

## Closing grep
`git grep -n "release.py build"`: only `.github/workflows/release-build.yml:54` still has no `--tag` (CI release path, out of scope here: no release work; flagged below). `git grep -n deploy-inspire-full`: script, package.json, DeployScriptTest; all covered.

## Tests
`python3 -m unittest test_release` from app/installer/test.
- Before the script change (new tests on old script): DeployScriptTest 9 run, 5 fail (tag required/passed, registry env, large file via volume, large file without volume, small-file run), 4 old tests pass.
- After: test_release 32 run, OK.
- `node --test backend/test/noCompanyNames.test.js backend/test/plainSetupWords.test.js`: 14 pass, 0 fail.
- No decided test edited; the existing DeployScriptTest tests pass unchanged.
- Not proven: the real serverless copy run and a real 350 MB workspace-file write (no walk, per non-goals); covered only against a fake CLI.

## Not done / flagged
- `.github/workflows/release-build.yml` runs `release.py build` without `--tag` (looks broken the same way); not touched (release path). Needs an owner decision.
- No destructive steps skipped. The staged copy in the volume is left in place (overwritten next run).

Head SHA of the change (this result file is added in the next commit): c3c913493627af65eb808dd50bf0c1d7e5325fb7

DONE c3c913493627af65eb808dd50bf0c1d7e5325fb7
