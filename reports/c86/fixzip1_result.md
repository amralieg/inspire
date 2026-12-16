# fixzip1 (C93-ZIP-UNPACK, High)
Root cause: the workspace unpacks an uploaded .zip, so inspire-app.zip in the install folder was not the release bytes and the installer manifest check failed. Walk installs stage release files in one helper, app/agent/release/rc_install.py (the whole-set upload loop), plus rc_stage_remote.py (the offline job). submit_walk.py and the walk scripts never upload the zip. inspire_installer.py is unchanged.
Fix: rc_install.stage_zip uploads inspire-app.zip as inspire-app.zip.bin, a serverless job copies it to inspire-app.zip with a sha256 check, then the .bin and the job notebook are deleted. rc_stage_remote.py does the same for the .zip in whole mode. The --unzip mode still imports the zip on purpose (it tests the UI path).
Closing grep: no hand copy (stage_app.bin, copy notebooks) exists in the repo; the hand fixes lived only in builder workspaces and reports. No other zip upload site remains.
Test: app/agent/tests/unit/test_split_upload.py, 2 new cases (the fake workspace unpacks .zip uploads); they FAIL without the fix (2 failed, 14 passed) and PASS with it (16 passed). noCompanyNames and notebook cmp/bundle: clean.
Not proven: no live serverless run of stage_zip (local stubs only); the coordinator's serverless CI is the proof. Cleanup D-33: nothing created.
DONE 8c6414794
