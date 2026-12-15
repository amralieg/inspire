C78-CI-TMP-COLLISION FIXED
Root cause: CI shards share /tmp. test_read_catalogs wrote /tmp/feat420_app.yaml (PermissionError, file owned by another job/user). The installer stage /tmp/inspire_release was shared, so download failed before the opener ran and test_local_files asked GitHub 0 times (0 != 1). _unpack_bundle used fixed /tmp/inspire_ws_zip_stage (rmtree race).
Sites: inspire_installer.py STAGE (per-user); inspire_setup.py _unpack_bundle (private mkdtemp, removed); test_local_files (own STAGE), test_read_catalogs (TemporaryDirectory); agent tests v110, v111, v130, v140, v163 (mkdtemp).
Closing grep (fixed writer paths named above): 0. Remaining /tmp strings are mock values never written, or uuid-unique names.
Tests: new StageFolderIsPrivateTest and UnpackBundleStageTest fail before, pass after; installer test_local_files, test_read_catalogs, test_setup pass; agent v110/v111/v130 33 pass; v140/v163 59 failures identical before and after (local sqlglot missing). noCompanyNames 9 pass; notebook copies identical. Serverless proof not run.
Not fixed: v155/v120 tests use product-written /tmp/<customer> backup paths (product behaviour, out of scope).
SHA: 600298f0b8
DONE 600298f0b8
