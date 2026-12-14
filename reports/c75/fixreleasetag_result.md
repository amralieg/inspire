# C77-RELEASE-BUILD-NO-TAG result

- .github/workflows/release-build.yml: the build step now takes TAG from the tag step output, exits early when it is empty, and passes `--tag "$TAG"` to release.py build.
- Other release.py build calls checked (app/scripts/deploy-inspire-full.sh, app/agent/release/rc_release.py, app/README.md, app/deployment.md): all already pass --tag. kinds_rc.sh calls rc_release.py, which passes it.
- app/installer/test/test_release.py: new WorkflowTagTest (3 tests) parses the workflow, scripts and docs. All 3 fail on the old workflow and pass now.
- Tests: test_release 35 run, OK; noCompanyNames 9 pass, 0 fail.
- Lines: src +4/-1, tests +30/-0.

DONE 519cdad66
