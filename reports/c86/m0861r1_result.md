# m0861r1 - REQ-0861 (Medium issue)
REQ-0861 already satisfied on origin/dev 85941850f: both fixes landed. dbllaunch 1199d5755 (joined launch returns the run's real session_id; test backend/test/launchLedger.test.js) and mvpperm 4a3cdf37b via merge 8674b5d57 (schema mode gives the App principal CAN_MANAGE on <App folder>/mvp; tests agent/tests/unit/v154_mvp_folder_test.py, installer/test/test_setup.py). No code change needed on this branch.
Local re-run on origin/dev 85941850f: launchLedger.test.js 21 pass / 0 fail; v154_mvp_folder_test.py + installer test_setup.py 196 pass / 0 fail (pytest).
REQ-0861 NOT-WALKABLE 85941850f the open acceptance (mvpperm) needs a schema-mode reinstall plus a live Implement MVP build, and dbllaunch needs a live discovery launch; neither is a UI click-walk within this budget. The passing tests above are the proof. No live walk was run; no App, job, alert, dashboard or Genie space was created (D-33: nothing to delete).
Not done: ledger status change (coordinator decides REQ-0861 closure).
DONE 9552b829a
