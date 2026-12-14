REQ-425 BLOCKED-WIP setting: no settings key is exposed; pay-per-token endpoints (claude-sonnet-4-5, llama-3-3-70b, gpt-oss-120b, claude-sonnet-4-6) refuse with "disabled for this workspace. Please use Unity Gateway" (enforcement ON)
REQ-425 WIP install: dev b477d4c4d, local build v1.6.2-rc.9, installer run 219042645592208 SUCCESS (first attempt failed: App compute STARTING over 5 min; rerun fine), App inspire-ugw-c73 RUNNING, deployed server equals build
REQ-425 WIP run 690127051160302 INTERNAL_ERROR: harness defect, walk base path lacked /Workspace so the job could not write /Users
REQ-425 WIP run 989016724305133 (1440x900) INTERNAL_ERROR/FAILED: J01 home, J02 getstarted, W01, W02 PASS (0 console errors, 0 4xx/5xx); W03 Data FAIL: Data step listed catalogs in 33 s but the App SP could not read schema _upg_c72_src (installer gave it no data grants on that catalog; not gateway-caused); W04-W09 FAIL as a consequence
REQ-425 WIP fix: granted App SP USE SCHEMA + SELECT on the one scratch schema, relaunched
REQ-425 WIP run 496497373062751 (1280x800) CANCELLED by me: started before the grant, would have hit the same W03 failure
REQ-425 WIP current runs: 38021463747303 (1440x900), 789742986574878 (1280x800)
WAITING 38021463747303
