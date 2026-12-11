# WS-CUJ-C buildpage results (builder 'buildpage')
Walks on DEPLOYWALK session 179667240474257831 (run "C47 bakery walk", 15 use cases, 0 MVPs), App v1.6.2-rc.7, 3 viewports x light/dark, final jobs 304720086108034 (desktop), 328015820329170 (laptop), 744095894340340 (phone). Script coord47/walk/cuj_c/cujc_buildpage.mjs. Journey: Home > Get Started > Start list > Open run > Review > bulk select > Build tab (no deep link in the final walk; the explore walk used one for diagnosis only).

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C01 | Build page, card state "Not built" (Build button label, value line "Set a money rule", no overlapping controls REQ-145, 0 console/4xx) | state/c47-cuj-c-buildpage | see push | PARTIAL: 6 cells PASS for Build state; Rebuild / Open MVP / spinner NOT-RUN (no MVP on any readable run; own run builds blocked, see setup file) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_buildpage_{desktop,laptop,phone}_*/results.json, rows C01_* |
| C47-CUJ-C19 | Bulk build: tick 2 use cases, "Build MVP for 2", wizard opens with "Building MVP 1 of 2", Cancel closes, nothing built | same | see push | PARTIAL: PASS in 6 cells for select/open/cancel. Wizard was still "Loading the use case..." when shot (implement/context slow, setup F01), so the last wizard step was never reached; the final Build was not pressed (not our run). Own-run bulk build waits on setup | rows C19_*, wizard_*.txt |
| C47-CUJ-C22 | Rename | | | NOT STARTED: needs our own built MVP (setup: build refused, Permission Required, no READ METADATA grant) | |
| C47-CUJ-C16 | Build next | | | NOT STARTED: needs our own built MVP | |

Observation (not a red): in the phone/dark bulk wizard the "Building MVP 1 of 2" pill sits on the dialog bottom edge and covers the last line of the page behind it (shot C19_dialog_phone_dark). Overlap checker (REQ-145) finds no two visible controls overlapping in any row; header/nav excluded.
Earlier red-looking rows were harness faults (nav tabs under sticky header, waits), fixed in the script, not product defects.
notify_audit: not run, no job or MVP build was created by these walks.
