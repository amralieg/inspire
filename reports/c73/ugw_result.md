REQ-425 BLOCKED-WIP setting: no settings key is exposed; pay-per-token endpoints (claude-sonnet-4-5, llama-3-3-70b, gpt-oss-120b, claude-sonnet-4-6) refuse with "disabled for this workspace. Please use Unity Gateway" (enforcement ON)
REQ-425 WIP install: dev b477d4c4d, local build v1.6.2-rc.9, installer run 219042645592208 SUCCESS (first attempt failed: App compute STARTING over 5 min; rerun fine), App inspire-ugw-c73 RUNNING, deployed server equals build
REQ-425 WIP run 690127051160302 INTERNAL_ERROR: harness defect, walk base path lacked /Workspace so the job could not write /Users
REQ-425 WIP run 989016724305133 (1440x900) INTERNAL_ERROR/FAILED: J01 home, J02 getstarted, W01, W02 PASS (0 console errors, 0 4xx/5xx); W03 Data FAIL: Data step listed catalogs in 33 s but the App SP could not read schema _upg_c72_src (installer gave it no data grants on that catalog; not gateway-caused); W04-W09 FAIL as a consequence
REQ-425 WIP fix: granted App SP USE SCHEMA + SELECT on the one scratch schema, relaunched
REQ-425 WIP run 496497373062751 (1280x800) CANCELLED by me: started before the grant, would have hit the same W03 failure
REQ-425 WIP current runs: 38021463747303 (1440x900), 789742986574878 (1280x800)
REQ-425 PARTIAL 1440x900 start phase PASS run 38021463747303 (J01,J02,W01-W09,M01 all PASS, 0 console errors, 0 4xx/5xx); Data step W03 16 s; Discover launched (session 1797255001724165990, job run 943980685365494); served assets index-BjLwG32I.js/index-Bfb111OH.css; shot reports/c73/ugw_shots/REQ-425_1440.png (Monitor)
REQ-425 PARTIAL 1280x800 start phase PASS run 789742986574878 (same 12 rows PASS, 0 errors); Discover launched (session 1797255020022197370, job run 749927835401795); shot reports/c73/ugw_shots/REQ-425_1280.png
REQ-425 WIP review phase (use cases list, open one, value dialog read-only): runs 1000029649344244 (1440) and the laptop twin, waiting for Discover to finish; no Ask Genie control exists in the walk harness or the Review UI, row not yet defined
WAITING 1000029649344244
