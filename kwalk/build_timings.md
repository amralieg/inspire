# MVP build timings (REQ-120 input)

Source: App steps endpoint (`/api/inspire/steps`), restricted to each run's window (Jobs API run start and end). Durations are from the first `started` to the first matching `ended_*` record for the same stage, step and sub-step (sub-step status prefix removed). Times are UTC. Records with no end are listed as open.

## rc.6 MVP (Win back lapsed passengers, N01-U01)

- Run `946663195384337`; window 10:41:27 to 12:31:25 UTC (110.0 min)
- Outcome: SUCCESS, App published (rc.6); about 110 min per coordinator

Three longest completed steps:

| Stage / step | Sub-step | Start | End | Duration |
|---|---|---|---|---|
| Implement Use Cases / Inspire is working on genie build | n01-u01 | 10:49:58 | 11:49:39 | 59.7 min |
| Implement Use Cases / Inspire is working on preview run | n01-u01 | 11:49:39 | 11:59:44 | 10.1 min |
| Implement Use Cases / Inspire is working on app | n01-u01 | 12:18:22 | 12:26:23 | 8.0 min |

All completed steps:

| Start | End | Duration | Stage / step | Sub-step | End status |
|---|---|---|---|---|---|
| 10:44:31 | 10:44:31 | 0.0 min | Setup / Inspire is working on database setup | inspire kinds rc7. inspire | ended_success |
| 10:45:18 | 10:45:44 | 0.4 min | Use Case Prioritization / Checking the Data Signal | signal check | ended_success |
| 10:45:44 | 10:49:08 | 3.4 min | Implement Use Cases / Inspire is working on instruction | n01-u01 | ended_success |
| 10:45:58 | 10:49:00 | 3.0 min | Inspire Progress / Processing USE CASE GENIE CODE INSTRUCTION GEN | genie instruction n01-u01 | ended_success |
| 10:49:26 | 10:49:33 | 0.1 min | Implement Use Cases / Inspire is working on genie code | n01-u01 | ended_success |
| 10:49:58 | 11:49:39 | 59.7 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_success |
| 11:49:39 | 11:59:44 | 10.1 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 12:00:00 | 12:07:26 | 7.4 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_warning |
| 12:07:33 | 12:13:51 | 6.3 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 12:14:55 | 12:18:04 | 3.1 min | Implement Use Cases / Inspire is working on genie agent | n01-u01 | ended_success |
| 12:18:22 | 12:26:23 | 8.0 min | Implement Use Cases / Inspire is working on app | n01-u01 | ended_warning |

Open (no end record in the window):

- 10:44:31 Inspire Journey / Inspire pipeline started / start
- 10:45:44 Generate Implement / Inspire is working on regeneration / started

Genie round markers (messages mentioning rounds):

- 12:31:08 Inspire is working on done / ended_warning: Inspire has completed done with caution: Notebook: Genie's last build round left these unfixed: widget k_candidates has allowed 'a data value', which is not one

## rc.9 MVP (Tokyo Tidbits, N01-U01)

- Run `1007858151476487`; window 19:11:47 to 19:58:22 UTC (46.6 min)
- Outcome: TERMINATED SUCCESS, App NOT published (page.json 240-char refusal), 15 rows

Three longest completed steps:

| Stage / step | Sub-step | Start | End | Duration |
|---|---|---|---|---|
| Implement Use Cases / Inspire is working on genie build | n01-u01 | 19:22:10 | 19:36:49 | 14.7 min |
| Implement Use Cases / Inspire is working on instruction | n01-u01 | 19:15:54 | 19:21:21 | 5.5 min |
| Implement Use Cases / Inspire is working on genie agent | n01-u01 | 19:48:47 | 19:53:18 | 4.5 min |

All completed steps:

| Start | End | Duration | Stage / step | Sub-step | End status |
|---|---|---|---|---|---|
| 19:15:05 | 19:15:05 | 0.0 min | Setup / Inspire is working on database setup | inspire kinds rc7. inspire | ended_success |
| 19:15:49 | 19:15:54 | 0.1 min | Use Case Prioritization / Checking the Data Signal | signal check | ended_success |
| 19:15:54 | 19:21:21 | 5.5 min | Implement Use Cases / Inspire is working on instruction | n01-u01 | ended_success |
| 19:16:25 | 19:19:52 | 3.5 min | Inspire Progress / Processing USE CASE GENIE CODE INSTRUCTION GEN | genie instruction n01-u01 | ended_success |
| 19:19:52 | 19:21:10 | 1.3 min | Inspire Progress / Processing USE CASE GENIE CODE INSTRUCTION GEN | genie instruction n01-u01 repair | ended_success |
| 19:21:39 | 19:21:44 | 0.1 min | Implement Use Cases / Inspire is working on genie code | n01-u01 | ended_success |
| 19:22:10 | 19:36:49 | 14.7 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_success |
| 19:36:55 | 19:39:58 | 3.0 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 19:40:14 | 19:44:21 | 4.1 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_success |
| 19:44:24 | 19:47:25 | 3.0 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 19:48:47 | 19:53:18 | 4.5 min | Implement Use Cases / Inspire is working on genie agent | n01-u01 | ended_success |
| 19:53:37 | 19:57:25 | 3.8 min | Implement Use Cases / Inspire is working on app | n01-u01 | ended_error |

Open (no end record in the window):

- 19:15:05 Inspire Journey / Inspire pipeline started / start
- 19:15:54 Generate Implement / Inspire is working on regeneration / started

Genie round markers (messages mentioning rounds):

- 19:57:25 Inspire is working on app / ended_error: Inspire needs attention while app: round 3 of up to 4 failed, no rounds left: page.json does not fit the App: the page question is longer than 240 characters
- 19:57:30 Inspire is working on app / ended_error: Inspire needs attention while app: the App still failed after 3 Genie rounds: page.json does not fit the App: the page question is longer than 240 characters
- 19:58:09 Inspire is working on done / ended_warning: Inspire has completed done with caution: App not published: the App still failed after 3 Genie rounds: page.json does not fit the App: the page question is long

## rc.9 backup MVP (amex and visa, N01-U01)

- Run `1117183078967002`; window 19:51:27 to 20:43:16 UTC (51.8 min)
- Outcome: TERMINATED SUCCESS, App NOT published (same refusal), 1000 rows

Three longest completed steps:

| Stage / step | Sub-step | Start | End | Duration |
|---|---|---|---|---|
| Implement Use Cases / Inspire is working on genie build | n01-u01 | 19:58:16 | 20:19:12 | 20.9 min |
| Implement Use Cases / Inspire is working on genie build | n01-u01 | 20:22:30 | 20:27:00 | 4.5 min |
| Implement Use Cases / Inspire is working on self-repair | n01-u01 | 20:38:39 | 20:43:07 | 4.5 min |

All completed steps:

| Start | End | Duration | Stage / step | Sub-step | End status |
|---|---|---|---|---|---|
| 19:54:43 | 19:54:43 | 0.0 min | Setup / Inspire is working on database setup | inspire kinds rc7. inspire | ended_success |
| 19:55:15 | 19:57:27 | 2.2 min | Implement Use Cases / Inspire is working on instruction | n01-u01 | ended_success |
| 19:55:28 | 19:57:18 | 1.8 min | Inspire Progress / Processing USE CASE GENIE CODE INSTRUCTION GEN | genie instruction n01-u01 | ended_success |
| 19:57:39 | 19:57:51 | 0.2 min | Implement Use Cases / Inspire is working on genie code | n01-u01 | ended_success |
| 19:58:16 | 20:19:12 | 20.9 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_success |
| 20:19:20 | 20:22:10 | 2.8 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 20:22:30 | 20:27:00 | 4.5 min | Implement Use Cases / Inspire is working on genie build | n01-u01 | ended_success |
| 20:27:03 | 20:29:30 | 2.5 min | Implement Use Cases / Inspire is working on preview run | n01-u01 | ended_success |
| 20:30:41 | 20:34:52 | 4.2 min | Implement Use Cases / Inspire is working on genie agent | n01-u01 | ended_success |
| 20:35:08 | 20:38:31 | 3.4 min | Implement Use Cases / Inspire is working on app | n01-u01 | ended_error |
| 20:38:39 | 20:43:07 | 4.5 min | Implement Use Cases / Inspire is working on self-repair | n01-u01 | ended_warning |
| 20:39:24 | 20:42:20 | 2.9 min | Implement Use Cases / Inspire is working on app | n01-u01 | ended_error |

Open (no end record in the window):

- 19:54:43 Inspire Journey / Inspire pipeline started / start
- 19:55:15 Generate Implement / Inspire is working on regeneration / started

Genie round markers (messages mentioning rounds):

- 20:38:31 Inspire is working on app / ended_error: Inspire needs attention while app: round 3 of up to 4 failed, no rounds left: page.json does not fit the App: the page question is longer than 240 characters
- 20:42:20 Inspire is working on app / ended_error: Inspire needs attention while app: round 3 of up to 4 failed, no rounds left: page.json does not fit the App: the page question is longer than 240 characters
- 20:42:22 Inspire is working on app / ended_error: Inspire needs attention while app: Inspire tried 2 times and could not build it: the App still failed after 3 Genie rounds: page.json does not fit the App: the 
- 20:43:00 Inspire is working on done / ended_warning: Inspire has completed done with caution: App not published: Inspire tried 2 times and could not build it: the App still failed after 3 Genie rounds: page.json d

