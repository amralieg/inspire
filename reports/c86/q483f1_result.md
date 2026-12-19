REQ-483 PASS-PENDING 357905845 origin/dev already satisfies the row: grantee fix (admins dropped, users = account users) is b125117fa, an ancestor of dev 357905845, on top of 09f5438c6/fc6a47de1 (Build never disabled by app read access) and 7859d5c7d (owned-table grants). No code change.
Fail-first test: backend/test/appReadsUser.test.js "REQ-483: the workspace groups admins and users ..." Local on dev 357905845: 13 pass, 0 fail.
Earlier live walk (q483nsr7, my-uae): B01-B05 PASS at 1440x900 and 1280x800, B06 FAIL only on walker expecting Dashboard/Alert.
Live proof on my-aws: scratch release v1.6.2-rc.9 (dry-run, built from dev 357905845) installing as App inspire-c98-q483f1; walk pending.
