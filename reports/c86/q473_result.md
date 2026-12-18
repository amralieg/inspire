# q473 result (REQ-473: value dialog, remove By group, movement options and the old measure question)

REQ-473 FIXED-ON-DEV 3c086d086 origin/dev already satisfies the row: landed in f5910c4cd, c19831781, 7d155e008, ca25d932f, 3f8e42065, 3c086d086 (all ancestors of origin/dev 92c9a45ed). Closing grep over app/frontend/src and app/backend/src for "measure the value of each record", "By group", "movement": 0 UI strings left, only 4 REQ-473 comments. No code change needed.
REQ-473 TESTS PASS 92c9a45ed valueDialogReq472.ui (6/6), measureParts (6/6), measureSettings (7/7) run locally after npm ci in app/frontend and app/backend.
WAITING-LIVE: scratch App inspire-c98-q473 on my-aws, build v1.6.2-rc.7 dry-run from 92c9a45ed, walk at 1440x900 and 1280x800 pending.
