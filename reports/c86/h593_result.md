# h593 result

REQ-593 DUPLICATE scratch/c98_h593 c873f7c8a REQ-593 is an umbrella row (38 todos C1-C6, D1-D12, W1-W6, P1-P6, M1-M4, B1-B4) with no acceptance check of its own; every todo is tracked by a sub-row: REQ-593a (DONE, live walk), REQ-593e (DONE, live walk), REQ-593b (superseded by REQ-593d), REQ-593d, REQ-593f, REQ-593g, REQ-593g-2, REQ-593g-3 (own rows and own walks). Its OPEN EVIDENCE note "build walk B04 FAIL" is stale: REQ-1421/REQ-1436 fixed B04 (open_mvp PASS at 1440x900 and 1280x800). Earlier builders wb26r2/r3/r4 and h1103 reached the same finding (umbrella, not walkable). Reopening it as its own work item would only repeat the sub-rows' walks; the coordinator can close the row when its sub-rows are DONE. Row id of the superseding set: REQ-593a/b/d/e/f/g.
No code change, no App, job, schema or folder created (nothing to clean up under D-33). Origin/dev base: c873f7c8a.
DONE c873f7c8a
