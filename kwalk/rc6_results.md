# rc.6 results (inspire-kinds-rc7, my-uae)

Session 179447559083574586. rc.6 installed 10:45 GMT (coordinator verified 6/6).

## Build

| Item | Value |
|---|---|
| Use case | N01-U01, Win back lapsed high-tier passengers who allow marketing contact (Segmentation, pax_profile) |
| Settings | Default |
| Run id | 946663195384337 (job 804077461228631), started about 10:42 GMT |
| State at 11:34 GMT | 🟡 RUNNING, about 52 min in, past the 11:22 cutoff |
| MVP App URL | none yet (not published) |
| Ask Genie | ⚫ NOT RUN (no App) |

## REQ rows

| REQ | State | Evidence |
|---|---|---|
| REQ-105 Remove Build next from Start | 🟢 PASS | Read-only check at 10:43 GMT: the Start page has no "Build next" text. Screenshot `/tmp/rc4_walk_discover/out/rc6_start.png`. |
| REQ-104 Build next on the Build page | ⚫ NOT RUN | Needs a published App with a sibling use case. |
| REQ-110 Feedback in Settings | ⚫ NOT RUN | Needs a published App. |
| REQ-111 Centred title in the MVP App | ⚫ NOT RUN | Needs a published App. |
| REQ-019 Open MVP and asset links | ⚫ NOT RUN | Needs a published App. |
| REQ-020 Archive / unarchive | ⚫ NOT RUN | Write action; not reached before cutoff. |
| REQ-023 Rename pencil | ⚫ NOT RUN | Write action; not reached before cutoff. |
| REQ-063 App title equals use case name | ⚫ NOT RUN | Needs WALK_063_EXPECTED_NAME and a published App. |

## Tags

Build job `804077461228631` carries the `dbx_inspire_ai_` keys: session, session_id, usecase_id (N01-U01), run_type (implement), spec_version, test, type, usecases, version, business, launcher_source, notebook, plus unprefixed `inspire_version`. No app_name, asset, genie or dashboard keys. The App-level tags are not visible through the Apps API.

## Open items

- Build 946663195384337 has run past 50 minutes. No App published yet. The cause of the delay is not known.
- The rc.5 build for N03-U03 failed the Genie readiness check on "open first-time buyers" (measured 0, required 1). The copies are complete. Root cause not confirmed.
- system.query.history and system.billing.usage remain INSUFFICIENT_PERMISSIONS for this identity.
