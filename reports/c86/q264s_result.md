# q264s result (REQ-264, continuation of q264)

- Step 1: origin/dev 0ff89ebb9 already carries the REQ-264 fix (63622dc3d test, 4ad5700d2 agent, 79e5f634c bundle; later REQ-E2E-01 0e23463ba and REQ-1233 f72623785 touch the same read list). app/agent/tests/unit/fx71_segment_companions_test.py: 7 passed on dev. The December reopen needs a live check, not a code change yet.
- Step 3: scratch release v1.6.2-rc.9-dry built from dev 0ff89ebb9 (leak scan 0 hits); installing on my-uae as App inspire-c98-q264 (catalog inspire_walk_uae2, folder c98q264s).
REQ-264 PENDING 0ff89ebb9 install running
WAITING install my-uae check installer run state in ~/c98w/q264s/it/install.log then walk N06-U01 segmentation at 1440x900 and 1280x800
