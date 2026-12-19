REQ-483 PASS-PENDING 85941850f origin/dev already satisfies the row: grantee fix (admins dropped, users = account users) is b125117fa (ancestor of dev), on top of 09f5438c6/fc6a47de1 (Build never disabled by app read access) and 7859d5c7d (owned-table grants). No code change.
Fail-first test: backend/test/appReadsUser.test.js "REQ-483: the workspace groups admins and users ..." Local on dev 85941850f: 13 pass, 0 fail.
Earlier live proof: q483nsr7 (my-uae) B01-B05 PASS; q483f1r4 (my-aws) B01, B02 PASS, B03-B06 FAIL only on an 8-row fixture (Segmentation needs 50 rows).
h483: building a dry-run release from dev 85941850f for scratch App inspire-c98-h483 on my-aws (settings ~/rcset_h483.json, work ~/c98w/h483/work); fixture must have 50+ rows.
D-33 cleanup owed: App inspire-c98-h483, workspace folder c98h483, installer job, fixture schema, Discover/MVP jobs, walk folders.
