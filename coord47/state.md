# coordinator 47 state log
- 17:03Z start; GitHub + my-uae PASS; 0 active runs.
- 17:08Z cleared email subscriber on job 25266857853401; paused schedule of job 1056620571045164.
- 17:10Z archived coordinators 43-46 and 58 workers; no Omnigent scheduled tasks.
- 17:12Z serverless smoke SUCCESS (828023040342298), probe SUCCESS (889928108645291).
- 17:15Z full CI of integ28 b1f0c4d0 submitted: run 729204057558157 (44 tasks). Cost ~$2.
- 17:45Z CI run 1080942354951122 mostly env-red: loopback refused for browsers/relay, node wrong arch on aarch64, jsonschema missing, leak scanner stale; runner fixed for the last three, loopback diag run 489074435769856. Load <24: starting WS-TRIAGE, WS-LEDGER, WS-DEPLOYWALK.
- 18:10Z WS-TRIAGE 47.1 (3518174583375252) refused by Opus 5.5 safety classifier [cyber] on first message: TRI-01/02/04 BLOCKED for Amr, session archived. WS-LEDGER 47.2 (3518174583375254) and WS-DEPLOYWALK 47.3 (3518174583375260) ACK, right model+host. Host load ~65 so their builders are held. my-uae busy with ~100 Semunity runs. Cost c47 $7.7.
- 18:45Z P0-04 DONE: integ28 b1f0c4d0 live on inspire-rc2g-uae (WS-DEPLOYWALK, run 1012739331746600). loopdiag hung >1h, cancelled; loopdiag2 615704601920659 with timeouts.
- 18:52Z loopback root cause: serverless refuses 127.0.0.1; runner now sets INSPIRE_TEST_HOST=eth0 IP (D-C47-03). Full CI r3 668709586434893 submitted.
