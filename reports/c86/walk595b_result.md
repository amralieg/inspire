# walk595b (REQ-595, REQ-C65-006 live walk R03) continues walk595a, scratch workspace my-gcp
Implement start PARTIAL: on the live App, session 1797477355222101230 holds only ONE use case (AI001UC001), not two. Driven through the App API with a person token: create-schema (existing fixture schema, 200), grant-access source_tables (granted 0, already held, 200), submit (202). Implement run 477752413352286 started at 03:34Z and ended SUCCESS (coordinator).
The App ignored my result_table pointing at the read-only fixture schema and kept its managed default result table in the install schema, so the build succeeded: no failed MVP build exists. The unwritable-target approach did not produce a failure.
R03 BLOCKED no run with failed builds; walkc65006 --failedrun was NOT run.
D-33 cleanup NOT DONE (time budget spent): App inspire-c97-walk595a, its installer folder, temp schema with volume rel, fixture schema with grants, walk folders, the App's Discover job, plus the Implement job and dashboard "c97 walk595b dash" from run 477752413352286. All still live and owed.
Not worked on: R01, R02, Medium or lower issues.
Next step for a successor: either a second use case in a new Discover, or force a failure another way (e.g. revoke the App SP's write on the install schema before submit), then walkc65006 --failedrun, then D-33.
BLOCKED time budget spent; no failed-builds run produced; D-33 cleanup owed
