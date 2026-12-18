# q264s result (REQ-264, continuation of q264)

- Step 1: origin/dev 0ff89ebb9 already carries the REQ-264 fix (63622dc3d test, 4ad5700d2 agent, 79e5f634c bundle; later REQ-E2E-01 0e23463ba and REQ-1233 f72623785 touch the same read list). app/agent/tests/unit/fx71_segment_companions_test.py: 7 passed on dev. The December reopen needs a live check, not a code change yet.
- Step 3: scratch release v1.6.2-rc.9-dry built from dev 0ff89ebb9 (leak scan 0 hits); installing on my-uae as App inspire-c98-q264 (catalog inspire_walk_uae2, folder c98q264s).
- Install attempt 1 (run 266412328797579) FAILED: InspireTrustError, tag v1.6.2-rc.9-dry is not the installer's tag v1.6.2-rc.9. Fixed by symlinking my work folder and installing under the plain tag (no code change).
- Install attempt 2: run 614408246754653 on my-uae, App inspire-c98-q264, catalog inspire_walk_uae2, folder /Users/amr.ali@databricks.com/c98q264s. Cleanup (D-33) at the end: delete App inspire-c98-q264, the installer job and the schema it creates, the workspace folder c98q264s.
REQ-264 PENDING 0ff89ebb9 live walk not yet done
WAITING 614408246754653 my-uae when the run is TERMINATED/SUCCESS, read installer output, then walk N06-U01 segment page in inspire-c98-q264 at 1440x900 and 1280x800 (state in ~/c98w/q264s/it)
